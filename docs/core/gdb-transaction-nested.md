---
title: "ORM事务处理-嵌套事务"
url: "https://goframe.org/docs/core/gdb-transaction-nested"
markdown_url: "https://goframe.org/docs/core/gdb-transaction-nested.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "核心组件"
category: "核心组件 / 数据库ORM / ORM事务处理"
published: "2024-10-21"
updated: "2026-12-18"
description: "详细讲解在 GoFrame 框架中使用 ORM 处理嵌套事务的原理与实践，包括通过上下文隐式传递事务、Transaction Save Point 机制、db.Begin 与 tx.Begin 的区别、闭包嵌套操作、SavePoint 与 RollbackTo 自定义保存点、工程三层架构实战示例以及事务作用域查询缓存禁用说明。"
keywords: ["GoFrame", "GoFrame框架", "ORM", "嵌套事务", "事务处理", "数据库", "SQL", "事务保存点", "SAVEPOINT", "SavePoint", "RollbackTo", "回滚", "闭包", "gdb.TX", "PropagationNested", "查询缓存"]
---

# ORM事务处理-嵌套事务

`GoFrame ORM` 支持数据库嵌套事务。嵌套事务在业务项目中用得非常多，特别是业务模块之间的相互调用，需要保证各个业务模块的数据库操作都处于同一个事务中，其原理是通过传递的 `context.Context` 上下文来隐式传递和关联同一个事务对象。需要注意的是，大多数数据库服务本身并不支持原生嵌套事务，而是依靠 `ORM` 组件层通过 `Transaction Save Point`（事务保存点）特性实现的。

在 `GoFrame ORM` 中，`db.Transaction` 的默认事务传播策略即为 `PropagationNested`（详见 [ORM事务处理-事务传播](https://goframe.org/docs/core/gdb-transaction-propagation)）。我们强烈推荐使用 `Transaction` 闭包方法来实现嵌套事务操作。为了保证文档的完整性，下文仍从最基本的事务操作方法开始介绍嵌套事务操作。

## 一、示例 SQL

一个简单的示例 `SQL`，包含两个字段 `id` 和 `name`：

```sql
CREATE TABLE `user` (
  `id` int(10) unsigned NOT NULL COMMENT '用户ID',
  `name` varchar(45) NOT NULL COMMENT '用户名称',
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
```

## 二、常规操作（不推荐）

```go
db := g.DB()
table := "user"

tx, err := db.Begin(ctx)
if err != nil {
	panic(err)
}
if err = tx.Begin(); err != nil {
	panic(err)
}
if _, err = tx.Model(table).Data(g.Map{"id": 1, "name": "john"}).Insert(); err != nil {
	panic(err)
}
if err = tx.Rollback(); err != nil {
	panic(err)
}
if _, err = tx.Model(table).Data(g.Map{"id": 2, "name": "smith"}).Insert(); err != nil {
	panic(err)
}
if err = tx.Commit(); err != nil {
	panic(err)
}
```

### 1、`db.Begin` 与 `tx.Begin`

可以看到，在嵌套事务中出现了 `db.Begin(ctx)` 和 `tx.Begin()` 两种事务开启方式，两者有什么区别呢？

- `db.Begin(ctx)` 是在数据库服务上真正开启一个数据库事务，并返回一个 `gdb.TX` 事务操作对象 `tx`（同时自动将该事务对象注入 `tx.GetCtx()`），随后所有的事务操作都可通过该 `tx` 对象或 `tx.GetCtx()` 管理。
- `tx.Begin()` 表示在当前事务操作中开启一层嵌套事务，底层执行 `SAVEPOINT` 语句并递增嵌套计数，默认采用自动命名，命名格式为 `transactionN`，其中的 `N` 表示嵌套的层级序号（从 `0` 开始计算）。如果您看到日志中出现 ``SAVEPOINT `transaction1` ``，表示当前为第 `2` 层嵌套。
- 在嵌套层级大于 `0` 时，`tx.Commit()` 实际执行 ``RELEASE SAVEPOINT `transactionN` `` 释放对应保存点，`tx.Rollback()` 实际执行 ``ROLLBACK TO SAVEPOINT `transactionN` `` 回滚至对应保存点；直到最外层时才真正执行 `COMMIT` 或 `ROLLBACK`。

### 2、更详细的日志

`GoFrame` 的 `ORM` 拥有相当完善的日志记录机制。如果您打开 `SQL` 调试日志（`db.SetDebug(true)`），将会看到以下日志信息，展示了整个数据库请求的详细执行流程：

```text
2021-05-22 21:12:10.776 [DEBU] [  4 ms] [default] [txid:1] BEGIN
2021-05-22 21:12:10.776 [DEBU] [  0 ms] [default] [txid:1] SAVEPOINT `transaction0`
2021-05-22 21:12:10.789 [DEBU] [ 13 ms] [default] [txid:1] SHOW FULL COLUMNS FROM `user`
2021-05-22 21:12:10.790 [DEBU] [  1 ms] [default] [txid:1] INSERT INTO `user`(`id`,`name`) VALUES(1,'john')
2021-05-22 21:12:10.791 [DEBU] [  1 ms] [default] [txid:1] ROLLBACK TO SAVEPOINT `transaction0`
2021-05-22 21:12:10.791 [DEBU] [  0 ms] [default] [txid:1] INSERT INTO `user`(`id`,`name`) VALUES(2,'smith')
2021-05-22 21:12:10.792 [DEBU] [  1 ms] [default] [txid:1] COMMIT
```

其中的 `[txid:1]` 表示 `ORM` 组件记录的事务 ID，多个真实的事务同时操作时，每个事务的 ID 将会不同；在同一个真实事务下的嵌套事务共享相同的事务 ID。

执行后查询数据库结果：

```text
mysql> select * from `user`;
+----+-------+
| id | name  |
+----+-------+
|  2 | smith |
+----+-------+
1 row in set (0.00 sec)
```

可以看到第一个操作被成功回滚，只有第二个操作执行并提交成功。

## 三、闭包操作（推荐）

我们也可以通过闭包操作来实现嵌套事务，同样是通过 `Transaction` 方法实现（注意闭包参数中的事务接口类型为大写的 `gdb.TX`）。

```go
err := db.Transaction(ctx, func(ctx context.Context, tx gdb.TX) error {
	// Nested transaction 1.
	if err := tx.Transaction(ctx, func(ctx context.Context, tx gdb.TX) error {
		_, err := tx.Model(table).Ctx(ctx).Data(g.Map{"id": 1, "name": "john"}).Insert()
		return err
	}); err != nil {
		return err
	}
	// Nested transaction 2, panic.
	if err := tx.Transaction(ctx, func(ctx context.Context, tx gdb.TX) error {
		_, err := tx.Model(table).Ctx(ctx).Data(g.Map{"id": 2, "name": "smith"}).Insert()
		if err != nil {
			return err
		}
		// 触发 panic，该嵌套事务会自动回滚，同时外层捕获到返回的错误后也会自动回滚
		panic("error")
	}); err != nil {
		return err
	}
	return nil
})
```

嵌套事务的闭包嵌套中也可以不显式使用 `tx` 对象，而是直接使用 `db` 对象或者 `dao` 包，这种方式在工程中更常见。特别是在多层方法调用时，开发者无需层层传递 `tx` 对象，也无需关心当前事务是否需要嵌套执行，一切都由组件通过 `ctx` 自动维护，极大减少了开发者的心智负担。**但是务必记得将闭包传入的 `ctx` 上下文变量层层传递下去。** 例如：

```go
err := db.Transaction(ctx, func(ctx context.Context, tx gdb.TX) error {
	// Nested transaction 1.
	if err := db.Transaction(ctx, func(ctx context.Context, tx gdb.TX) error {
		_, err := db.Model(table).Ctx(ctx).Data(g.Map{"id": 1, "name": "john"}).Insert()
		return err
	}); err != nil {
		return err
	}
	// Nested transaction 2, panic.
	if err := db.Transaction(ctx, func(ctx context.Context, tx gdb.TX) error {
		_, err := db.Model(table).Ctx(ctx).Data(g.Map{"id": 2, "name": "smith"}).Insert()
		if err != nil {
			return err
		}
		// 触发 panic，该嵌套事务会自动回滚
		panic("error")
	}); err != nil {
		return err
	}
	return nil
})
```

如果您打开 `SQL` 日志，执行后将会看到以下日志信息，展示了整个数据库请求的详细执行流程：

```text
2021-05-22 21:18:46.672 [DEBU] [  2 ms] [default] [txid:1] BEGIN
2021-05-22 21:18:46.672 [DEBU] [  0 ms] [default] [txid:1] SAVEPOINT `transaction0`
2021-05-22 21:18:46.673 [DEBU] [  0 ms] [default] [txid:1] SHOW FULL COLUMNS FROM `user`
2021-05-22 21:18:46.674 [DEBU] [  0 ms] [default] [txid:1] INSERT INTO `user`(`id`,`name`) VALUES(1,'john')
2021-05-22 21:18:46.674 [DEBU] [  0 ms] [default] [txid:1] RELEASE SAVEPOINT `transaction0`
2021-05-22 21:18:46.675 [DEBU] [  1 ms] [default] [txid:1] SAVEPOINT `transaction0`
2021-05-22 21:18:46.675 [DEBU] [  0 ms] [default] [txid:1] INSERT INTO `user`(`name`,`id`) VALUES('smith',2)
2021-05-22 21:18:46.675 [DEBU] [  0 ms] [default] [txid:1] ROLLBACK TO SAVEPOINT `transaction0`
2021-05-22 21:18:46.676 [DEBU] [  1 ms] [default] [txid:1] ROLLBACK
```

:::warning
假如 `ctx` 上下文变量没有层层传递下去，那么该数据库操作将脱离当前事务上下文，导致回滚失效。我们来看一个错误的例子：

```go
err := db.Transaction(ctx, func(ctx context.Context, tx gdb.TX) error {
	// Nested transaction 1.
	if err := db.Transaction(ctx, func(ctx context.Context, tx gdb.TX) error {
		_, err := db.Model(table).Ctx(ctx).Data(g.Map{"id": 1, "name": "john"}).Insert()
		return err
	}); err != nil {
		return err
	}
	// Nested transaction 2, panic.
	if err := db.Transaction(ctx, func(ctx context.Context, tx gdb.TX) error {
		// 错误示例：此处漏掉了 .Ctx(ctx)，操作将不在事务中执行！
		_, err := db.Model(table).Data(g.Map{"id": 2, "name": "smith"}).Insert()
		if err != nil {
			return err
		}
		panic("error")
	}); err != nil {
		return err
	}
	return nil
})
```

打开 `SQL` 执行日志，执行后您将会看到以下日志内容：

```text
2021-05-22 21:29:38.841 [DEBU] [  3 ms] [default] [txid:1] BEGIN
2021-05-22 21:29:38.842 [DEBU] [  1 ms] [default] [txid:1] SAVEPOINT `transaction0`
2021-05-22 21:29:38.843 [DEBU] [  1 ms] [default] [txid:1] SHOW FULL COLUMNS FROM `user`
2021-05-22 21:29:38.845 [DEBU] [  2 ms] [default] [txid:1] INSERT INTO `user`(`id`,`name`) VALUES(1,'john')
2021-05-22 21:29:38.845 [DEBU] [  0 ms] [default] [txid:1] RELEASE SAVEPOINT `transaction0`
2021-05-22 21:29:38.846 [DEBU] [  1 ms] [default] [txid:1] SAVEPOINT `transaction0`
2021-05-22 21:29:38.847 [DEBU] [  1 ms] [default] INSERT INTO `user`(`id`,`name`) VALUES(2,'smith')
2021-05-22 21:29:38.848 [DEBU] [  0 ms] [default] [txid:1] ROLLBACK TO SAVEPOINT `transaction0`
2021-05-22 21:29:38.848 [DEBU] [  0 ms] [default] [txid:1] ROLLBACK
```

可以看到，第二条 `INSERT` 操作 ``INSERT INTO `user`(`id`,`name`) VALUES(2,'smith') `` 没有 `[txid:1]` 事务 ID 打印，表示没有使用到事务，因此该操作会被直接提交到数据库执行，无法被回滚。
:::

:::note
关于事务内的查询缓存：在嵌套事务中，当通过 `db.Model(...).Ctx(ctx).Cache(...)` 或 `dao.Xxx.Ctx(ctx).Cache(...)`（含 `PageCache`）查询数据时，只要 `ctx` 中携带了活跃事务（由 `gdb.TXFromCtx` 检测），查询缓存就会自动禁用。即使在多层方法调用中统一启用了缓存，事务内的读取也能看到当前事务（含内层保存点）的最新修改，且一旦内层保存点或外层事务发生回滚，事务内读取的数据也不会残留到缓存中。
:::

## 四、`SavePoint` / `RollbackTo`

开发者也可以灵活使用 `Transaction Save Point` 特性，并实现自定义的 `SavePoint` 命名以及指定保存点回滚操作。

```go
tx, err := db.Begin(ctx)
if err != nil {
	panic(err)
}
defer func() {
	if p := recover(); p != nil {
		_ = tx.Rollback()
	}
}()
if _, err = tx.Model(table).Data(g.Map{"id": 1, "name": "john"}).Insert(); err != nil {
	panic(err)
}
if err = tx.SavePoint("MyPoint"); err != nil {
	panic(err)
}
if _, err = tx.Model(table).Data(g.Map{"id": 2, "name": "smith"}).Insert(); err != nil {
	panic(err)
}
if _, err = tx.Model(table).Data(g.Map{"id": 3, "name": "green"}).Insert(); err != nil {
	panic(err)
}
if err = tx.RollbackTo("MyPoint"); err != nil {
	panic(err)
}
if err = tx.Commit(); err != nil {
	panic(err)
}
```

如果您打开 `SQL` 日志，那么将会看到以下日志信息，展示了整个数据库请求的详细执行流程：

```text
2021-05-22 21:38:51.992 [DEBU] [  3 ms] [default] [txid:1] BEGIN
2021-05-22 21:38:52.002 [DEBU] [  9 ms] [default] [txid:1] SHOW FULL COLUMNS FROM `user`
2021-05-22 21:38:52.002 [DEBU] [  0 ms] [default] [txid:1] INSERT INTO `user`(`id`,`name`) VALUES(1,'john')
2021-05-22 21:38:52.003 [DEBU] [  1 ms] [default] [txid:1] SAVEPOINT `MyPoint`
2021-05-22 21:38:52.004 [DEBU] [  1 ms] [default] [txid:1] INSERT INTO `user`(`id`,`name`) VALUES(2,'smith')
2021-05-22 21:38:52.005 [DEBU] [  1 ms] [default] [txid:1] INSERT INTO `user`(`id`,`name`) VALUES(3,'green')
2021-05-22 21:38:52.006 [DEBU] [  0 ms] [default] [txid:1] ROLLBACK TO SAVEPOINT `MyPoint`
2021-05-22 21:38:52.006 [DEBU] [  0 ms] [default] [txid:1] COMMIT
```

执行后查询数据库结果：

```text
mysql> select * from `user`;
+----+------+
| id | name |
+----+------+
|  1 | john |
+----+------+
1 row in set (0.00 sec)
```

可以看到，通过在第一个 `Insert` 操作后保存了一个名为 `MyPoint` 的 `SavePoint`，随后的两次写入操作都通过 `RollbackTo` 方法被回滚掉了，因此只有第一次 `Insert` 操作被成功提交执行。

## 五、嵌套事务在工程中的参考示例

为了简化示例，我们继续使用用户模块相关的场景：例如用户注册，通过事务操作保存用户基本信息（`user`）和详细信息（`user_detail`）两个表，任一个表操作失败整个注册操作都将失败。为展示嵌套事务效果，我们将用户基本信息管理和用户详细信息管理划分为了两个 `dao` 对象。

假如项目按照 `GoFrame` 标准工程化目录结构分为 `controller` - `service` - `dao` 三层，那么嵌套事务操作示例如下。

### `controller`

```go
// 用户注册 HTTP 接口
func (*cUser) Signup(r *ghttp.Request) {
	// ...
	if err := service.User().Signup(r.Context(), userServiceSignupReq); err != nil {
		r.SetError(err)
	}
	// ...
}
```

承接 `HTTP` 请求，并将 `context.Context` 上下文变量传递给后续业务流程。

### `service`

```go
// 用户注册业务逻辑处理
func (*userService) Signup(ctx context.Context, r *model.UserServiceSignupReq) error {
	return dao.User.Transaction(ctx, func(ctx context.Context, tx gdb.TX) error {
		if _, err := dao.User.Ctx(ctx).Save(r.UserInfo); err != nil {
			return err
		}
		if _, err := dao.UserDetail.Ctx(ctx).Save(r.UserDetail); err != nil {
			return err
		}
		return nil
	})
}
```

可以看到，内部的 `user` 表和 `user_detail` 表通过同一事务上下文统一执行事务操作。注意在闭包内部需要通过 `Ctx(ctx)` 方法将闭包传入的新 `ctx` 传递给下一层级。假如在闭包中存在对其他 `service` 对象的调用（且被调用的 `service` 内部也开启了 `Transaction`），只需继续将 `ctx` 变量传递下去，即可自动触发嵌套保存点事务。例如：

```go
func (*userService) Signup(ctx context.Context, r *model.UserServiceSignupReq) error {
	return dao.User.Transaction(ctx, func(ctx context.Context, tx gdb.TX) (err error) {
		if _, err = dao.User.Ctx(ctx).Save(r.UserInfo); err != nil {
			return err
		}
		if _, err = dao.UserDetail.Ctx(ctx).Save(r.UserDetail); err != nil {
			return err
		}
		if err = service.XXXA().Call(ctx); err != nil {
			return err
		}
		if err = service.XXXB().Call(ctx); err != nil {
			return err
		}
		if err = service.XXXC().Call(ctx); err != nil {
			return err
		}
		return nil
	})
}
```

### `dao`

`dao` 层的代码由 `gf` 命令行工具全自动化生成及维护即可。
