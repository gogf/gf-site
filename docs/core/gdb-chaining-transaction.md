---
title: "ORM链式操作-事务处理"
url: "https://goframe.org/docs/core/gdb-chaining-transaction"
markdown_url: "https://goframe.org/docs/core/gdb-chaining-transaction.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "核心组件"
category: "核心组件 / 数据库ORM / ORM链式操作"
published: "2024-10-21"
updated: "2026-12-18"
description: "详细介绍在 GoFrame 框架 ORM 链式操作中进行事务处理的方法，包括 Model.Transaction 与 Model.TransactionWithOptions 方法签名及行为、通过 tx.Model 与 Model.TX 绑定事务对象、通过 tx.GetCtx() 传播事务上下文，以及事务作用域内自动禁用查询缓存的机制说明。"
keywords: ["GoFrame", "GoFrame框架", "ORM链式操作", "事务处理", "Transaction", "TransactionWithOptions", "TxOptions", "Model.TX", "gdb.TX", "Begin", "Commit", "Rollback", "GetCtx", "查询缓存", "TXFromCtx"]
---

# ORM链式操作-事务处理

`Model` 对象既可以通过 `DB` 数据库对象创建，也可以通过 `TX` 事务接口（`tx.Model(...)`）或链式方法 `Model.TX(tx)` 创建与绑定。通过事务对象创建的 `Model` 对象与通过 `DB` 对象创建的 `Model` 对象功能一致，只不过前者的所有操作均在当前事务中执行。当事务提交（`Commit`）或回滚（`Rollback`）后，对应的 `TX` 接口及绑定了该 `TX` 的 `Model` 对象均不可再继续使用，否则会返回错误。

本章节重点介绍链式操作涉及的事务处理方法，更多完整的事务机制请参考 [ORM事务处理](https://goframe.org/docs/core/gdb-transaction) 章节。

## 一、相关方法签名

在 `GoFrame ORM` 中，`DB` 接口与 `*Model` 均提供了闭包事务方法，`*Model` 还提供了显式绑定事务对象的 `TX` 方法：

```go
// DB 接口的事务闭包方法
Transaction(ctx context.Context, f func(ctx context.Context, tx TX) error) error
TransactionWithOptions(ctx context.Context, opts TxOptions, f func(ctx context.Context, tx TX) error) error

// Model 链式对象的事务闭包方法
func (m *Model) Transaction(ctx context.Context, f func(ctx context.Context, tx TX) error) (err error)
func (m *Model) TransactionWithOptions(ctx context.Context, opts TxOptions, f func(ctx context.Context, tx TX) error) (err error)

// Model 显式绑定事务对象
func (m *Model) TX(tx TX) *Model
```

:::note
关于 `Model.Transaction` 与 `Model.TransactionWithOptions` 的行为说明：
- 当传入的 `ctx` 为 `nil` 时，会自动回退使用 `m.GetCtx()`。
- 若当前 `Model` 尚未显式绑定 `TX`（即 `m.tx == nil`，例如 `g.Model("user")` 或 `dao.User.Ctx(ctx)`），会委托给 `m.db.Transaction` / `m.db.TransactionWithOptions`，完整支持 `TxOptions` 中的事务传播（`Propagation`）、隔离级别（`Isolation`）与只读模式（`ReadOnly`）。
- 若当前 `Model` 已通过 `tx.Model(...)` 或 `Model.TX(tx)` 绑定了事务对象（即 `m.tx != nil`），则会直接在该事务上调用 `m.tx.Transaction(ctx, f)` 开启嵌套保存点事务。
:::

## 二、示例 1：通过 `Transaction` 闭包操作（推荐）

当给定的闭包函数返回的 `error` 为 `nil` 时，闭包执行结束后当前事务自动执行 `Commit` 提交操作；若返回非 `nil` 错误，则自动执行 `Rollback` 回滚操作。

:::tip
如果闭包内部操作产生 `panic` 中断，该事务同样会自动进行回滚并将异常转为 `error` 返回，以保证数据一致性与连接安全。
:::

```go
func Register(ctx context.Context) error {
	return g.DB().Transaction(ctx, func(ctx context.Context, tx gdb.TX) error {
		// 写入用户基础数据
		result, err := tx.Model("user").Insert(g.Map{
			"name":  "john",
			"score": 100,
		})
		if err != nil {
			return err
		}
		// 获取上一次写入得到的自增用户 uid
		uid, err := result.LastInsertId()
		if err != nil {
			return err
		}
		// 写入用户详情数据
		_, err = tx.Model("user_detail").Insert(g.Map{
			"uid":   uid,
			"phone": "18010576258",
		})
		return err
	})
}
```

也可以直接通过 `Model`（或 `DAO`）调用 `TransactionWithOptions` 指定事务选项（隔离级别、只读模式或传播行为）：

```go
func RegisterWithOptions(ctx context.Context) error {
	return g.Model("user").TransactionWithOptions(ctx, gdb.TxOptions{
		Isolation:   sql.LevelRepeatableRead,
		Propagation: gdb.PropagationRequired,
	}, func(ctx context.Context, tx gdb.TX) error {
		uid, err := tx.Model("user").InsertAndGetId(g.Map{
			"name":  "john",
			"score": 100,
		})
		if err != nil {
			return err
		}
		_, err = tx.Model("user_detail").Insert(g.Map{
			"uid":   uid,
			"phone": "18010576258",
		})
		return err
	})
}
```

## 三、示例 2：通过 `TX` 链式操作

我们也可以在链式操作中通过 `Model.TX(tx)` 方法显式绑定事务对象，使多次链式操作共享同一个事务对象：

```go
func Register(ctx context.Context) (err error) {
	tx, err := g.DB().Begin(ctx)
	if err != nil {
		return err
	}
	// 方法退出时校验 panic 与返回值：
	// 若无异常且返回 nil 则执行 tx.Commit() 提交，
	// 否则执行 tx.Rollback() 回滚操作。
	defer func() {
		if p := recover(); p != nil {
			_ = tx.Rollback()
			panic(p)
		} else if err != nil {
			_ = tx.Rollback()
		} else {
			err = tx.Commit()
		}
	}()

	// 写入用户基础数据
	uid, err := AddUserInfo(tx, g.Map{
		"name":  "john",
		"score": 100,
	})
	if err != nil {
		return err
	}
	// 写入用户详情数据，使用上一次写入得到的用户 uid
	err = AddUserDetail(tx, g.Map{
		"uid":   uid,
		"phone": "18010576259",
	})
	return err
}

func AddUserInfo(tx gdb.TX, data g.Map) (int64, error) {
	result, err := g.Model("user").TX(tx).Data(data).Insert()
	if err != nil {
		return 0, err
	}
	uid, err := result.LastInsertId()
	if err != nil {
		return 0, err
	}
	return uid, nil
}

func AddUserDetail(tx gdb.TX, data g.Map) error {
	_, err := g.Model("user_detail").TX(tx).Data(data).Insert()
	return err
}
```

:::tip
除了通过 `.TX(tx)` 显式绑定事务对象外，在调用 `tx, err := g.DB().Begin(ctx)` 后，`tx.GetCtx()` 中已自动注入当前事务对象。因此也可以直接通过 `g.Model("user").Ctx(tx.GetCtx())` 或 `dao.User.Ctx(tx.GetCtx())` 将操作纳入当前事务中执行，无需层层透传 `gdb.TX` 参数。
:::

## 四、事务中的查询缓存自动禁用

在链式操作中，如果 `Model` 使用了 `Cache(...)` 或 `PageCache(...)` 查询缓存特性，当该查询处于事务中执行时，**查询缓存会被自动禁用**。

具体而言，`GoFrame ORM` 在读取和写入查询缓存前，不仅会检查当前 `Model` 是否直接绑定了事务对象（`m.tx != nil`，如 `tx.Model(...)` 或 `Model.TX(tx)`），还会通过 `gdb.TXFromCtx(ctx, group)` 检查上下文 `ctx` 中是否存在活跃事务（如 `db.Model(...).Ctx(ctx)`、`dao.Xxx.Ctx(ctx)`）。只要满足任一条件，框架就会跳过缓存读取与缓存写入，直接向当前事务连接发起查询：

```go
cacheOpt := gdb.CacheOption{
	Duration: time.Second * 10,
	Name:     "user_info_1",
}

err := g.DB().Transaction(ctx, func(ctx context.Context, tx gdb.TX) error {
	// 1. 即使链式调用了 Cache(...)，由于 ctx 携带活跃事务，本次查询不会读缓存也不会写缓存
	one, err := g.Model("user").Ctx(ctx).Cache(cacheOpt).Where("id", 1).One()
	if err != nil {
		return err
	}
	fmt.Println("更新前:", one["name"])

	// 2. 在同一事务内更新该记录
	_, err = tx.Model("user").Data(g.Map{"name": "john_updated"}).Where("id", 1).Update()
	if err != nil {
		return err
	}

	// 3. 再次使用相同的 CacheOption 查询，因缓存被事务作用域禁用，可立即读到事务内更新后的最新值
	one, err = g.Model("user").Ctx(ctx).Cache(cacheOpt).Where("id", 1).One()
	if err != nil {
		return err
	}
	fmt.Println("更新后:", one["name"])
	return nil
})
```

该机制能够同时避免两类常见一致性问题：
1. **避免事务内读到过期缓存**：事务内总是读取自身事务视图中的数据（包含当前事务尚未提交的修改），不会被事务前的旧缓存遮蔽。
2. **避免未提交或已回滚数据污染缓存**：如果事务最终回滚，事务期间查询到的临时数据绝不会被写入查询缓存而影响其他请求。
