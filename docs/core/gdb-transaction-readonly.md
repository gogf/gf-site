---
title: "ORM事务处理-只读模式"
url: "https://goframe.org/docs/core/gdb-transaction-readonly"
markdown_url: "https://goframe.org/docs/core/gdb-transaction-readonly.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "核心组件"
category: "核心组件 / 数据库ORM / ORM事务处理"
published: "2025-03-17"
updated: "2026-12-18"
description: "详细介绍 GoFrame ORM 事务只读模式（ReadOnly），包括通过 TxOptions 在 BeginWithOptions 和 TransactionWithOptions 中开启只读事务、MySQL 只读事务底层机制、主节点连接行为说明、报表导出等实战示例，以及只读事务与 DryRun 空跑特性在实现与作用域上的完整对比。"
keywords: ["GoFrame", "GoFrame框架", "ORM", "事务", "只读模式", "ReadOnly", "TxOptions", "BeginWithOptions", "TransactionWithOptions", "数据库", "事务安全", "数据一致性", "DryRun", "SetDryRun", "主从路由", "查询缓存"]
---

# ORM事务处理-只读模式

## 基本介绍

事务只读模式（`ReadOnly`）是 `GoFrame ORM` 提供的一种事务处理特性，允许开发者将事务标记为只读状态。在只读事务中，数据库引擎会禁止任何数据修改操作（如 `INSERT`、`UPDATE`、`DELETE` 等），只允许执行查询操作。`GoFrame ORM` 通过 `gdb.TxOptions` 结构体的 `ReadOnly` 字段支持此功能，并在开启事务时透传至标准库 `sql.TxOptions{ReadOnly: opts.ReadOnly}`。

## 只读模式的优点

1. **提高安全性**：在数据库引擎层面防止意外的数据修改操作，确保事务中只能进行读取操作。
2. **优化性能**：数据库引擎可以针对只读事务进行特定优化，例如 InnoDB 对非锁定只读事务避免分配事务 ID（`TRX_ID`），减少锁竞争与内部事务链表开销。
3. **减少资源消耗**：只读事务通常消耗更少的数据库事务维护资源，特别是在高并发只读场景下。
4. **提高并发度**：多个只读快照查询事务可以并行执行而互不阻塞。
5. **配合外部代理实现读写分离**：当架构中部署了支持识别只读事务属性的外部数据库代理中间件时，代理层可依据事务的只读标记进行副本路由（详见下文“注意事项”中的框架层连接说明）。

## 应用场景

1. **数据报表生成**：生成复杂报表时需要执行多条关联查询以获取一致快照，且不需要修改数据。
2. **数据导出功能**：导出数据时确保跨表数据一致性，同时防止意外写入。
3. **复杂数据查询**：需要在事务中执行多个相关查询以保证同一快照视角下的数据一致性。
4. **只读 API 接口**：为仅提供数据查询的接口提供事务级一致性保障。
5. **数据分析操作**：执行复杂统计分析查询时确保不会误触发数据修改。
6. **审计和日志查询**：查看历史记录与审计日志时防止意外修改。

## 基本使用

`GoFrame ORM` 提供了简洁的 API 创建只读事务：在 `BeginWithOptions` 或 `TransactionWithOptions` 中传入 `gdb.TxOptions{ReadOnly: true}` 即可启用只读模式。

### 使用 `BeginWithOptions`

```go
// 开启一个只读事务
tx, err := db.BeginWithOptions(ctx, gdb.TxOptions{
	ReadOnly: true,
})
if err != nil {
	return err
}
// 确保事务发生异常时能够正确回滚
defer func() {
	if p := recover(); p != nil {
		_ = tx.Rollback()
		panic(p)
	}
}()

// 执行查询操作
users, err := tx.Model("user").All()
// SQL: SELECT * FROM `user`
if err != nil {
	_ = tx.Rollback()
	return err
}
fmt.Println("users count:", len(users))

// 尝试执行修改操作会返回数据库错误
if _, err = tx.Update("user", g.Map{"status": "active"}, "id=1"); err != nil {
	_ = tx.Rollback()
	return err
}

// 提交事务
if err = tx.Commit(); err != nil {
	_ = tx.Rollback()
	return err
}
```

### 使用 `TransactionWithOptions`（推荐）

```go
// 使用事务闭包函数开启只读事务
err := db.TransactionWithOptions(ctx, gdb.TxOptions{
	ReadOnly: true,
}, func(ctx context.Context, tx gdb.TX) error {
	// 执行查询操作
	users, err := tx.Model("user").Where("status", "active").All()
	// SQL: SELECT * FROM `user` WHERE `status`='active'
	if err != nil {
		return err
	}

	// 处理查询结果
	fmt.Println("Active users count:", len(users))

	// 尝试执行修改操作会返回错误，闭包返回非 nil error 后框架将自动回滚事务
	_, err = tx.Model("user").Data(g.Map{"login_time": gtime.Now()}).Where("id", 1).Update()
	return err
})
```

### 结合隔离级别与事务传播使用

`ReadOnly` 可以与 `TxOptions` 中的 `Isolation`（隔离级别）和 `Propagation`（传播行为）组合使用：

```go
err := db.TransactionWithOptions(ctx, gdb.TxOptions{
	ReadOnly:    true,
	Isolation:   sql.LevelRepeatableRead,
	Propagation: gdb.PropagationRequiresNew,
}, func(ctx context.Context, tx gdb.TX) error {
	// 在全新的可重复读只读事务中执行一致性快照查询
	users, err := tx.Model("user").Where("status", "active").All()
	if err != nil {
		return err
	}
	fmt.Println("Active users count:", len(users))
	return nil
})
```

## `MySQL` 中的只读事务

在 `MySQL` 中，驱动层会将 `ReadOnly: true` 转换为只读事务语句执行，等价于以下 `SQL` 流程：

```sql
-- 开始一个只读事务
SET TRANSACTION READ ONLY;
START TRANSACTION;

-- 执行查询操作
SELECT * FROM user;

-- 尝试执行修改操作会失败
UPDATE user SET status = 'active' WHERE id = 1;
-- 错误: ERROR 1792 (25006): Cannot execute statement in a READ ONLY transaction.

-- 提交事务
COMMIT;
```

## 注意事项

1. 在只读事务中尝试执行数据修改操作会由数据库引擎直接返回错误，若使用 `TransactionWithOptions` 闭包且将该错误返回，事务会自动回滚。
2. 不同数据库及驱动对 `sql.TxOptions.ReadOnly` 的支持程度不同（例如部分驱动可能不支持只读标志或会返回不支持错误），使用前请确认目标数据库驱动行为。
3. 只读事务主要用于保证事务只读语义与利用数据库引擎内部优化，不能替代数据库账号权限控制（ACL）。
4. **`gdb` 应用层连接路由说明**：在 `GoFrame ORM` 源码（`Core.doBeginCtx`）中，**所有事务（包括 `ReadOnly: true` 的只读事务）在框架应用层始终通过 `Master()` 获取主节点连接开启**，框架本身**不会**将只读事务自动路由至配置的 `slave` 从节点。如果希望将只读事务真正分流到只读副本以减轻主库压力，可以：
   - 在数据库架构侧使用支持识别只读事务属性的外部代理中间件进行路由；或
   - 在配置中定义一个独立的只读数据库分组（将只读副本配置为该分组的主节点），通过 `g.DB("readonly")` 显式开启只读事务。
5. `ReadOnly` 选项仅在**创建新的数据库事务**时生效（例如顶层事务或 `PropagationRequiresNew`）；若内层调用加入了外层已有事务（如 `PropagationRequired` / `PropagationNested`），仍沿用外层事务的读写属性。
6. 在只读事务中执行查询时，与普通事务一致，`Model.Cache` / `Model.PageCache` 查询缓存会自动禁用（包括通过 `ctx` 传递事务的 `db.Model(...).Ctx(ctx)`），确保事务内多条查询均基于数据库当前事务快照返回一致结果。

## 实际应用示例

### 报表生成

```go
// 使用只读事务生成销售报表
err := db.TransactionWithOptions(ctx, gdb.TxOptions{
	ReadOnly:  true,
	Isolation: sql.LevelRepeatableRead,
}, func(ctx context.Context, tx gdb.TX) error {
	// 1. 查询总销售额
	totalSales, err := tx.Model("order").Where("status", "completed").Sum("amount")
	// SQL: SELECT SUM(amount) FROM `order` WHERE `status`='completed'
	if err != nil {
		return err
	}

	// 2. 查询各产品销售情况
	productSales, err := tx.Model("order_item").
		Fields("product_id, SUM(quantity) as total_quantity, SUM(amount) as total_amount").
		Group("product_id").
		Order("total_amount DESC").
		All()
	// SQL: SELECT product_id, SUM(quantity) as total_quantity, SUM(amount) as total_amount
	//      FROM `order_item` GROUP BY product_id ORDER BY total_amount DESC
	if err != nil {
		return err
	}

	// 3. 查询热门客户
	topCustomers, err := tx.Model("order").
		Fields("customer_id, COUNT(*) as order_count, SUM(amount) as total_spent").
		Group("customer_id").
		Order("total_spent DESC").
		Limit(10).
		All()
	// SQL: SELECT customer_id, COUNT(*) as order_count, SUM(amount) as total_spent
	//      FROM `order` GROUP BY customer_id ORDER BY total_spent DESC LIMIT 10
	if err != nil {
		return err
	}

	// 生成报表逻辑...
	fmt.Println(totalSales, len(productSales), len(topCustomers))
	return nil
})
```

### 数据导出

```go
// 使用只读事务导出用户数据
err := db.TransactionWithOptions(ctx, gdb.TxOptions{
	ReadOnly:  true,
	Isolation: sql.LevelRepeatableRead,
}, func(ctx context.Context, tx gdb.TX) error {
	// 查询用户基本信息
	users, err := tx.Model("user").All()
	// SQL: SELECT * FROM `user`
	if err != nil {
		return err
	}

	// 对每个用户查询其详细信息
	for _, user := range users {
		userId := user["id"]

		// 查询用户地址
		address, err := tx.Model("user_address").Where("user_id", userId).One()
		// SQL: SELECT * FROM `user_address` WHERE `user_id`=?
		if err != nil {
			return err
		}

		// 查询用户订单
		orders, err := tx.Model("order").Where("user_id", userId).All()
		// SQL: SELECT * FROM `order` WHERE `user_id`=?
		if err != nil {
			return err
		}

		// 导出数据处理逻辑...
		fmt.Println(userId, address, len(orders))
	}

	return nil
})
```

## 事务只读模式与 `DryRun` 特性的区别

`GoFrame ORM` 除了提供事务只读模式外，还提供了 `DryRun` 空跑特性（详见 [ORM高级特性-空跑特性](https://goframe.org/docs/core/gdb-senior-dry-run)）。虽然两者都能避免修改数据库数据，但它们在实现机制、应用场景和影响范围上有本质区别：

### 实现机制

1. **只读事务（`ReadOnly`）**：
   - 在数据库引擎层面实现，通过 `sql.TxOptions{ReadOnly: true}` 声明事务只读属性。
   - 由数据库引擎强制校验，尝试执行写操作时会立即返回数据库错误。
   - 通过 `gdb.TxOptions` 的 `ReadOnly` 字段按单次事务启用。

2. **`DryRun` 特性**：
   - 在 `ORM` 框架层面实现，是一种模拟执行（空跑）机制。
   - 查询类语句（`SELECT`）仍会正常发往数据库执行，而写入类语句（`INSERT`/`UPDATE`/`DELETE` 等 `Exec` 操作）由 `GoFrame` 拦截并直接返回空 `SqlResult`，不会真正提交到数据库执行。
   - 既支持通过节点配置 `dryRun: true` 或 `db.SetDryRun(true)` **按单个数据库实例/分组**控制，也支持通过命令行参数 `--gf.gdb.dryrun=true` 或环境变量 `GF_GDB_DRYRUN=true` **全局**启用。

### 应用场景

1. **只读事务适用于**：
   - 生产环境中需要保证跨查询数据快照一致性的只读操作（报表、导出、对账等）。
   - 需要在数据库层面严防意外写入的只读业务逻辑。
   - 配合外部数据库代理或独立只读库分组（`g.DB("readonly")`）执行高并发只读查询。

2. **`DryRun` 特性适用于**：
   - 开发和测试环境中验证生成的 SQL 语句是否正确。
   - 调试写入业务逻辑但不想真正改动数据库数据。
   - 演示环境或批处理脚本上线前的预演检查。

### 影响范围

1. **只读事务**：
   - 仅影响指定的单个事务实例（仅限于该事务内）。
   - 可以与普通读写事务在同一数据库实例上安全并存。
   - 需在每次开启事务时显式指定 `ReadOnly: true`。

2. **`DryRun` 特性**：
   - 影响目标作用域内的所有数据库写操作（包括非事务操作和事务内操作）。
   - 通过配置文件 `dryRun: true` 或运行时调用 `db.SetDryRun(true)` 时，仅影响对应的**单个数据库实例**（`c.config.DryRun`）。
   - 通过命令行参数 `--gf.gdb.dryrun=true` 或环境变量 `GF_GDB_DRYRUN=true` 启用时，**全局**影响所有数据库实例（`allDryRun`）。

### 错误处理

1. **只读事务**：
   - 尝试执行写操作会立即返回数据库错误。
   - 在 `TransactionWithOptions` 中返回该错误会触发事务回滚。
   - 应用程序可明确捕获并处理该异常。

2. **`DryRun` 特性**：
   - 写操作不会返回错误，而是被框架静默跳过并返回空的 `sql.Result`。
   - 应用程序会认为写操作已成功执行。
   - 通常配合 `debug: true` 调试日志查看实际生成的 SQL 语句。

### 配置方式

1. **只读事务**：

   ```go
   // 通过代码按单次事务配置，仅影响当前事务
   tx, err := db.BeginWithOptions(ctx, gdb.TxOptions{
   	ReadOnly: true,
   })
   ```

2. **`DryRun` 特性**：

   ```yaml
   # 方式 1：通过配置文件针对单个数据库分组启用
   database:
     default:
       - link: "mysql:root:password@tcp(127.0.0.1:3306)/db"
         debug: true
         dryRun: true
   ```

   ```go
   // 方式 2：通过代码针对单个数据库实例动态启停
   g.DB("default").SetDryRun(true)
   ```

   ```bash
   # 方式 3：通过命令行参数全局启用（影响所有数据库实例）
   $ ./app --gf.gdb.dryrun=true

   # 方式 4：通过环境变量全局启用（影响所有数据库实例）
   $ export GF_GDB_DRYRUN=true
   $ ./app
   ```

### 如何选择

- 如果需要在**生产环境**中保证多条查询的事务一致性并严防误写入，选择**只读事务**。
- 如果是在**开发/测试环境**中调试 SQL 或演练写入逻辑而不改动数据，选择 **`DryRun` 特性**。
- 如果需要**事务级细粒度控制**只读行为，选择**只读事务**。
- 如果需要**针对单个数据库实例或整个应用禁止写操作**，选择 **`DryRun` 特性**。

两者也可以结合使用，例如在开发环境通过 `db.SetDryRun(true)` 保护某实例数据，同时在测试环境中针对特定流程使用只读事务验证数据库错误回滚逻辑。

## 总结

事务只读模式是 `GoFrame ORM` 提供的实用事务特性，通过将事务标记为只读状态，能够在数据库引擎层杜绝意外写入并利用数据库针对只读事务的内部优化。

在实际应用中，建议在以下场景考虑使用只读事务：

- 需要在事务内执行多条关联查询以确保快照数据一致性（如报表生成、数据导出、审计核对）。
- 需要在数据库层面明确限制某段事务逻辑禁止任何写操作。
- 若需将只读事务流量真正分流至只读副本，请结合外部数据库代理或配置独立的只读数据库分组（`g.DB("readonly")`），而非依赖 `gdb` 对 `slave` 节点的自动路由。
