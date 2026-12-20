---
title: "ORM事务处理-事务传播"
url: "https://goframe.org/docs/core/gdb-transaction-propagation"
markdown_url: "https://goframe.org/docs/core/gdb-transaction-propagation.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "核心组件"
category: "核心组件 / 数据库ORM / ORM事务处理"
published: "2025-03-17"
updated: "2026-12-18"
description: "全面讲解 GoFrame ORM 事务传播机制，涵盖 7 种事务传播行为（默认 PropagationNested）的原理与对比表、TxOptions/DefaultTxOptions/TransactionWithOptions 及 WithTX/WithoutTX/TXFromCtx 完整 API 签名、各类传播策略的可运行示例与对应 SQL 执行流程。"
keywords: ["GoFrame", "GoFrame框架", "ORM", "事务", "事务传播", "Propagation", "PropagationNested", "PropagationRequired", "PropagationSupports", "PropagationRequiresNew", "PropagationNotSupported", "PropagationMandatory", "PropagationNever", "TxOptions", "DefaultTxOptions", "TransactionWithOptions", "WithTX", "WithoutTX", "TXFromCtx"]
---

# ORM事务处理-事务传播

事务传播（`Transaction Propagation`）是 `GoFrame ORM` 提供的一种高级事务管理机制，用于控制事务方法相互调用时的事务边界与嵌套行为。在复杂的业务场景中，一个事务方法可能会调用其他事务方法，此时需要明确定义事务的传播行为，以确保数据的一致性与业务隔离性。

## 基本介绍

事务传播定义了事务方法被另一个方法（可能已处于事务中，也可能不在事务中）调用时应该如何表现。`GoFrame ORM` 支持以下 7 种事务传播类型：

| 传播类型 | 常量值 | 当前存在事务时的行为 | 当前不存在事务时的行为 |
|---------|--------|----------------------|------------------------|
| `PropagationNested`（默认） | `"NESTED"` | 在当前事务内创建嵌套事务（基于数据库保存点 `SAVEPOINT`） | 创建新事务 |
| `PropagationRequired` | `"REQUIRED"` | 直接加入并复用当前事务（不创建保存点） | 创建新事务 |
| `PropagationSupports` | `"SUPPORTS"` | 加入当前事务 | 以非事务方式执行 |
| `PropagationRequiresNew` | `"REQUIRES_NEW"` | 挂起当前事务上下文（`WithoutTX`），开启全新独立事务 | 创建新事务 |
| `PropagationNotSupported` | `"NOT_SUPPORTED"` | 挂起当前事务上下文（`WithoutTX`），以非事务方式执行 | 以非事务方式执行 |
| `PropagationMandatory` | `"MANDATORY"` | 加入当前事务 | 返回错误（`gcode.CodeInvalidOperation`） |
| `PropagationNever` | `"NEVER"` | 返回错误（`gcode.CodeInvalidOperation`） | 以非事务方式执行 |

:::info
注意事项：为保证与历史版本嵌套事务行为的兼容性，`GoFrame ORM` 默认的事务传播类型为 `PropagationNested`（而非 `PropagationRequired`）。当调用 `TransactionWithOptions` 时，如果 `TxOptions.Propagation` 为空字符串（`""`），框架同样会自动按 `DefaultTxOptions().Propagation`（即 `PropagationNested`）处理。
:::

## 核心类型与函数签名

事务传播相关的类型定义、选项构造方法、执行方法以及上下文辅助函数均位于 `database/gdb` 包中：

```go
// Propagation 定义事务传播行为类型
type Propagation string

const (
	// PropagationNested 默认行为：若当前存在事务则开启嵌套保存点事务，否则开启新事务
	PropagationNested Propagation = "NESTED"

	// PropagationRequired 若当前存在事务则加入该事务，否则开启新事务
	PropagationRequired Propagation = "REQUIRED"

	// PropagationSupports 若当前存在事务则加入该事务，否则以非事务方式执行
	PropagationSupports Propagation = "SUPPORTS"

	// PropagationRequiresNew 挂起当前事务（若存在）并开启一个全新的独立事务
	PropagationRequiresNew Propagation = "REQUIRES_NEW"

	// PropagationNotSupported 挂起当前事务（若存在）并以非事务方式执行
	PropagationNotSupported Propagation = "NOT_SUPPORTED"

	// PropagationMandatory 必须在已有事务中执行，若当前无事务则返回错误
	PropagationMandatory Propagation = "MANDATORY"

	// PropagationNever 必须以非事务方式执行，若当前存在事务则返回错误
	PropagationNever Propagation = "NEVER"
)

// TxOptions 定义事务控制选项
type TxOptions struct {
	// Propagation 指定事务传播行为；为空时默认采用 DefaultTxOptions().Propagation（即 PropagationNested）
	Propagation Propagation
	// Isolation 指定事务隔离级别；为零值时使用驱动或数据库的默认级别
	Isolation sql.IsolationLevel
	// ReadOnly 标记事务是否为只读事务
	ReadOnly bool
}

// DefaultTxOptions 返回默认事务选项（Propagation: PropagationNested）
func DefaultTxOptions() TxOptions
```

带选项的事务执行方法（`DB`、`TX` 与 `*Model` 均提供）：

```go
// DB 接口方法
TransactionWithOptions(ctx context.Context, opts TxOptions, f func(ctx context.Context, tx TX) error) error

// TX 接口方法（内部委托给 tx.db.TransactionWithOptions）
TransactionWithOptions(ctx context.Context, opts TxOptions, f func(ctx context.Context, tx TX) error) error

// Model 链式对象方法
// 注意：若 m 已通过 tx.Model(...) 或 m.TX(tx) 绑定了事务对象（m.tx != nil），将直接调用 m.tx.Transaction(ctx, f)
func (m *Model) TransactionWithOptions(ctx context.Context, opts TxOptions, f func(ctx context.Context, tx TX) error) (err error)
```

上下文事务管理辅助函数：

```go
// WithTX 将指定事务对象及其日志事务 ID 注入上下文并返回新的 context.Context
func WithTX(ctx context.Context, tx TX) context.Context

// WithoutTX 从上下文中移除指定数据库分组（group）的事务对象及事务 ID，并返回新的 context.Context
func WithoutTX(ctx context.Context, group string) context.Context

// TXFromCtx 从上下文中获取指定数据库分组（group）的活跃事务对象；若不存在、已关闭或无底层 *sql.Tx 则返回 nil
func TXFromCtx(ctx context.Context, group string) TX
```

:::note
关于 `TxOptions` 与查询缓存的交互说明：
1. `TxOptions.Isolation` 和 `TxOptions.ReadOnly` 仅在**创建全新数据库事务**时生效（如无外层事务时，或使用 `PropagationRequiresNew` 时）；当加入已有事务或创建保存点时，沿用外层事务的隔离级别与只读属性。
2. 当处于活跃事务中时（`m.tx != nil` 或 `gdb.TXFromCtx(ctx, group) != nil`），`Model.Cache` / `Model.PageCache` 查询缓存会自动禁用，以保证事务内读取一致性并避免脏数据污染缓存；而在 `PropagationNotSupported` 或 `PropagationNever` 中，由于 `WithoutTX` 移除了上下文中的事务对象，查询将以非事务方式执行。
:::

## 使用优势

1. **灵活的事务管理**：根据业务需求选择不同的事务传播行为，实现更精细的事务边界控制。
2. **提高代码复用性**：服务层方法可以独立声明自身所需的事务传播语义，无需关心调用方是否已开启事务。
3. **降低事务冲突**：通过合理的传播策略（如独立事务或非事务执行），缩短长事务持锁时间。
4. **增强错误隔离**：使用独立事务（`PropagationRequiresNew`）或嵌套保存点（`PropagationNested`）可隔离局部错误，避免不必要的整体回滚。
5. **简化复杂业务逻辑**：在复杂业务流程中，不同步骤可以组合不同的事务传播策略，使代码意图清晰明了。

## 应用场景

1. **服务组合**：当一个服务方法调用多个其他服务方法时，按业务一致性要求选择复用事务、嵌套保存点或独立事务。
2. **审计与操作日志记录**：业务操作需要写入审计日志，即使主业务事务最终回滚日志也应保留，可使用 `PropagationRequiresNew`。
3. **批量处理**：批量处理多条任务记录时，希望每条记录在独立事务中提交/回滚、互不影响，可使用 `PropagationRequiresNew`。
4. **嵌套局部回滚**：复杂业务中的非核心子步骤失败后可降级处理、不影响主流程提交，可使用默认的 `PropagationNested`。
5. **前置约束校验**：对于必须依赖外层事务才能安全执行的内部子方法，可使用 `PropagationMandatory` 防止误调用；对于严禁运行在事务内的外部同步或长耗时非事务操作，可使用 `PropagationNever`。

## 使用示例

在开始示例之前，先创建一个用于测试的数据表：

```sql
CREATE TABLE IF NOT EXISTS `user` (
    id INT PRIMARY KEY,
    username VARCHAR(50)
);
```

:::tip
如果您想逐步运行以下示例，需要在每次运行新示例之前清空 `user` 表数据。
:::

### `PropagationNested`（嵌套事务，默认）

如果当前存在事务，则创建嵌套事务（使用数据库保存点 `SAVEPOINT`）；如果不存在事务，则创建新事务。当 `TxOptions.Propagation` 留空时，默认行为与 `PropagationNested` 完全一致。

```go
package main

import (
	_ "github.com/gogf/gf/contrib/drivers/mysql/v2"

	"context"
	"fmt"

	"github.com/gogf/gf/v2/database/gdb"
	"github.com/gogf/gf/v2/frame/g"
)

func main() {
	var (
		ctx = context.Background()
		db  = g.DB()
	)
	db.SetDebug(true)

	// 执行事务
	err := db.Transaction(ctx, func(ctx context.Context, tx gdb.TX) error {
		// 在外层事务中插入数据
		_, err := tx.Insert("user", g.Map{
			"id":       1,
			"username": "outer_user",
		})
		if err != nil {
			return err
		}

		// 嵌套事务 - 默认使用 PropagationNested 创建保存点事务
		err = tx.Transaction(ctx, func(ctx context.Context, tx2 gdb.TX) error {
			// 在嵌套事务中插入数据
			_, err = tx2.Insert("user", g.Map{
				"id":       2,
				"username": "nested_user",
			})
			if err != nil {
				return err
			}

			// 模拟错误，导致嵌套事务回滚到保存点
			return fmt.Errorf("嵌套事务故意失败")
		})

		// 嵌套事务失败并回滚保存点，但外层事务捕获该错误后可继续执行
		fmt.Println("嵌套事务错误:", err)

		// 继续在外层事务中插入数据
		_, err = tx.Insert("user", g.Map{
			"id":       3,
			"username": "outer_after_nested",
		})
		// 外层事务根据本次操作结果提交
		return err
	})

	if err != nil {
		fmt.Println("事务执行失败:", err)
		return
	}

	// 查询结果
	result, err := db.Model("user").All()
	if err != nil {
		fmt.Println("查询失败:", err)
		return
	}

	// 数据中只有 id 为 1 和 3 的记录，没有 id 为 2 的记录
	fmt.Println("查询结果:", result)
}
```

上述代码执行的 `SQL` 语句类似于：

```sql
-- 开始外层事务
BEGIN;
-- 插入外层数据
INSERT INTO `user`(`id`,`username`) VALUES(1,'outer_user');

-- 创建保存点（默认自动命名为 transaction0）
SAVEPOINT `transaction0`;
-- 插入嵌套事务数据
INSERT INTO `user`(`id`,`username`) VALUES(2,'nested_user');
-- 嵌套事务失败，回滚到保存点
ROLLBACK TO SAVEPOINT `transaction0`;

-- 继续外层事务
INSERT INTO `user`(`id`,`username`) VALUES(3,'outer_after_nested');
-- 提交外层事务
COMMIT;
```

### `PropagationRequired`（保证事务）

事务传播类型 `PropagationRequired` 与 `PropagationNested` 的主要区别在于：`PropagationRequired` 在当前存在事务时直接加入该事务，在没有事务时创建新事务，**不会创建嵌套保存点**。

```go
package main

import (
	_ "github.com/gogf/gf/contrib/drivers/mysql/v2"

	"context"
	"fmt"

	"github.com/gogf/gf/v2/database/gdb"
	"github.com/gogf/gf/v2/frame/g"
)

func main() {
	var (
		ctx = context.Background()
		db  = g.DB()
	)
	db.SetDebug(true)

	// 执行事务
	err := db.Transaction(ctx, func(ctx context.Context, tx gdb.TX) error {
		// 在外层事务中插入数据
		// 在事务闭包中使用 tx 对象或传入 ctx 的 db.Model(...).Ctx(ctx) 是等价的
		_, err := tx.Insert("user", g.Map{
			"id":       1,
			"username": "outer_user",
		})
		if err != nil {
			return err
		}

		// 内层调用 - 显式指定使用 PropagationRequired 加入当前事务
		err = tx.TransactionWithOptions(ctx, gdb.TxOptions{
			Propagation: gdb.PropagationRequired,
		}, func(ctx context.Context, tx2 gdb.TX) error {
			// 在同一事务中插入数据（无 SAVEPOINT 开销）
			_, err = tx2.Insert("user", g.Map{
				"id":       2,
				"username": "inner_user",
			})
			return err
		})

		return err
	})
	if err != nil {
		fmt.Println("事务执行失败:", err)
		return
	}

	// 查询结果
	result, err := db.Model("user").All()
	if err != nil {
		fmt.Println("查询失败:", err)
		return
	}

	fmt.Println("查询结果:", result)
}
```

上述代码执行的 `SQL` 语句类似于：

```sql
-- 开始外层事务
BEGIN;
-- 插入外层数据
INSERT INTO `user`(`id`,`username`) VALUES(1,'outer_user');
-- 插入内层数据（直接复用同一事务，无 SAVEPOINT）
INSERT INTO `user`(`id`,`username`) VALUES(2,'inner_user');
-- 提交事务
COMMIT;
```

### `PropagationRequiresNew`（创建新事务）

创建全新的独立事务；如果当前存在事务，则通过 `WithoutTX` 挂起当前事务上下文，使内层事务的提交与回滚完全独立于外层事务。

```go
package main

import (
	_ "github.com/gogf/gf/contrib/drivers/mysql/v2"

	"context"
	"fmt"

	"github.com/gogf/gf/v2/database/gdb"
	"github.com/gogf/gf/v2/frame/g"
)

func main() {
	var (
		ctx = context.Background()
		db  = g.DB()
	)
	db.SetDebug(true)

	// 执行事务
	err := db.Transaction(ctx, func(ctx context.Context, tx gdb.TX) error {
		// 在外层事务中插入数据
		_, err := tx.Insert("user", g.Map{
			"id":       1,
			"username": "outer_user",
		})
		if err != nil {
			return err
		}

		// 使用 PropagationRequiresNew 创建全新独立事务
		err = tx.TransactionWithOptions(ctx, gdb.TxOptions{
			Propagation: gdb.PropagationRequiresNew,
		}, func(ctx context.Context, tx2 gdb.TX) error {
			// 在新事务中插入数据
			_, err = tx2.Insert("user", g.Map{
				"id":       2,
				"username": "new_tx_user",
			})
			if err != nil {
				return err
			}
			// 模拟错误，导致内层独立事务回滚
			return fmt.Errorf("内层事务故意失败")
		})

		// 内层独立事务失败不影响外层事务继续执行
		fmt.Println("内层事务错误:", err)

		// 继续在外层事务中插入数据
		_, err = tx.Insert("user", g.Map{
			"id":       3,
			"username": "outer_after_error",
		})
		// 外层事务正常提交
		return err
	})

	if err != nil {
		fmt.Println("事务执行失败:", err)
		return
	}

	// 查询结果
	result, err := db.Model("user").All()
	if err != nil {
		fmt.Println("查询失败:", err)
		return
	}

	fmt.Println("查询结果:", result)
}
```

上述代码执行的 `SQL` 语句类似于：

```sql
-- 开始外层事务
BEGIN;
-- 插入外层数据
INSERT INTO `user`(`id`,`username`) VALUES(1,'outer_user');

-- 开始新的独立事务（新连接）
BEGIN;
-- 插入内层数据（使用新事务）
INSERT INTO `user`(`id`,`username`) VALUES(2,'new_tx_user');
-- 内层独立事务回滚
ROLLBACK;

-- 继续外层事务
INSERT INTO `user`(`id`,`username`) VALUES(3,'outer_after_error');
-- 提交外层事务
COMMIT;
```

### `PropagationSupports`（支持当前事务）

如果当前存在事务，则加入该事务；如果不存在事务，则以非事务方式执行。

```go
package main

import (
	_ "github.com/gogf/gf/contrib/drivers/mysql/v2"

	"context"
	"fmt"

	"github.com/gogf/gf/v2/database/gdb"
	"github.com/gogf/gf/v2/frame/g"
)

func main() {
	var (
		ctx = context.Background()
		db  = g.DB()
	)
	db.SetDebug(true)

	// 场景 1：有外部事务时，加入外部事务
	err := db.Transaction(ctx, func(ctx context.Context, tx gdb.TX) error {
		// 在外层事务中插入数据
		_, err := tx.Insert("user", g.Map{
			"id":       1,
			"username": "outer_user",
		})
		if err != nil {
			return err
		}

		// 使用 PropagationSupports 加入当前事务
		err = tx.TransactionWithOptions(ctx, gdb.TxOptions{
			Propagation: gdb.PropagationSupports,
		}, func(ctx context.Context, tx2 gdb.TX) error {
			// 在外层事务中插入数据
			_, err = tx2.Insert("user", g.Map{
				"id":       2,
				"username": "supports_user",
			})
			return err
		})

		return err
	})
	if err != nil {
		fmt.Println("场景1执行失败:", err)
		return
	}

	// 查询结果
	result, err := db.Model("user").All()
	if err != nil {
		fmt.Println("查询失败:", err)
		return
	}

	fmt.Println("场景1查询结果:", result)

	// 清空数据表
	_, err = db.Exec(ctx, `TRUNCATE TABLE user`)
	if err != nil {
		fmt.Println("执行失败:", err)
		return
	}

	// 场景 2：没有外部事务时，以非事务方式执行
	err = db.TransactionWithOptions(ctx, gdb.TxOptions{
		Propagation: gdb.PropagationSupports,
	}, func(ctx context.Context, tx gdb.TX) error {
		// 以非事务方式插入数据
		_, err = tx.Insert("user", g.Map{
			"id":       3,
			"username": "non_tx_user",
		})
		return err
	})
	if err != nil {
		fmt.Println("场景2执行失败:", err)
		return
	}

	// 查询结果
	result, err = db.Model("user").All()
	if err != nil {
		fmt.Println("查询失败:", err)
		return
	}

	fmt.Println("场景2查询结果:", result)
}
```

上述代码执行的 `SQL` 语句类似于：

```sql
-- 场景 1：有外部事务
-- 开始外层事务
BEGIN;
-- 插入外层数据
INSERT INTO `user`(`id`,`username`) VALUES(1,'outer_user');
-- 插入内层数据（使用外层事务）
INSERT INTO `user`(`id`,`username`) VALUES(2,'supports_user');
-- 提交事务
COMMIT;

-- 场景 2：没有外部事务
-- 非事务方式直接插入数据
INSERT INTO `user`(`id`,`username`) VALUES(3,'non_tx_user');
```

### `PropagationMandatory`（强制使用事务）

如果当前存在事务，则加入该事务；如果不存在事务，则返回 `gcode.CodeInvalidOperation` 错误，错误信息为：`"transaction propagation MANDATORY requires an existing transaction"`。

```go
package main

import (
	_ "github.com/gogf/gf/contrib/drivers/mysql/v2"

	"context"
	"fmt"

	"github.com/gogf/gf/v2/database/gdb"
	"github.com/gogf/gf/v2/frame/g"
)

func main() {
	var (
		ctx = context.Background()
		db  = g.DB()
	)
	db.SetDebug(true)

	// 场景 1：有外部事务时，加入外部事务
	err := db.Transaction(ctx, func(ctx context.Context, tx gdb.TX) error {
		// 在外层事务中插入数据
		_, err := tx.Insert("user", g.Map{
			"id":       1,
			"username": "outer_user",
		})
		if err != nil {
			return err
		}

		// 使用 PropagationMandatory 强制要求外部事务
		err = tx.TransactionWithOptions(ctx, gdb.TxOptions{
			Propagation: gdb.PropagationMandatory,
		}, func(ctx context.Context, tx2 gdb.TX) error {
			// 在外层事务中插入数据
			_, err = tx2.Insert("user", g.Map{
				"id":       2,
				"username": "mandatory_user",
			})
			return err
		})

		return err
	})

	if err != nil {
		fmt.Println("场景1执行失败:", err)
		return
	}

	// 查询结果
	result, err := db.Model("user").All()
	if err != nil {
		fmt.Println("查询失败:", err)
		return
	}

	fmt.Println("场景1查询结果:", result)

	// 清空数据表
	_, err = db.Exec(ctx, `TRUNCATE TABLE user`)
	if err != nil {
		fmt.Println("执行失败:", err)
		return
	}

	// 场景 2：没有外部事务时，直接返回错误
	fmt.Println("场景2: 没有外部事务时使用 PropagationMandatory")
	err = db.TransactionWithOptions(ctx, gdb.TxOptions{
		Propagation: gdb.PropagationMandatory,
	}, func(ctx context.Context, tx gdb.TX) error {
		// 此处代码不会执行，因当前不存在外部事务，闭包不会被调用
		_, err = tx.Insert("user", g.Map{
			"id":       3,
			"username": "will_not_insert",
		})
		return err
	})

	// 输出：transaction propagation MANDATORY requires an existing transaction
	fmt.Println("场景2错误:", err)
}
```

上述代码执行的 `SQL` 语句与结果类似于：

```sql
-- 场景 1：有外部事务
-- 开始外层事务
BEGIN;
-- 插入外层数据
INSERT INTO `user`(`id`,`username`) VALUES(1,'outer_user');
-- 插入内层数据（使用外层事务）
INSERT INTO `user`(`id`,`username`) VALUES(2,'mandatory_user');
-- 提交事务
COMMIT;

-- 场景 2：没有外部事务
-- 返回错误: "transaction propagation MANDATORY requires an existing transaction"
```

### `PropagationNever`（不允许在事务中执行）

以非事务方式执行；如果当前存在事务，则返回 `gcode.CodeInvalidOperation` 错误，错误信息为：`"transaction propagation NEVER cannot run within an existing transaction"`。

```go
package main

import (
	_ "github.com/gogf/gf/contrib/drivers/mysql/v2"

	"context"
	"fmt"

	"github.com/gogf/gf/v2/database/gdb"
	"github.com/gogf/gf/v2/frame/g"
)

func main() {
	var (
		ctx = context.Background()
		db  = g.DB()
	)
	db.SetDebug(true)

	// 场景 1：有外部事务时，直接返回错误
	fmt.Println("场景1: 有外部事务时使用 PropagationNever")
	err := db.Transaction(ctx, func(ctx context.Context, tx gdb.TX) error {
		// 在外层事务中插入数据
		_, err := tx.Insert("user", g.Map{
			"id":       1,
			"username": "outer_user",
		})
		if err != nil {
			return err
		}

		// 使用 PropagationNever，禁止在事务中运行
		err = tx.TransactionWithOptions(ctx, gdb.TxOptions{
			Propagation: gdb.PropagationNever,
		}, func(ctx context.Context, tx2 gdb.TX) error {
			// 此处代码不会执行，因当前存在外部事务，闭包不会被调用
			_, err := tx2.Insert("user", g.Map{
				"id":       2,
				"username": "will_not_insert",
			})
			return err
		})

		// 输出：transaction propagation NEVER cannot run within an existing transaction
		fmt.Println("嵌套事务错误:", err)

		// 外层事务忽略该错误并继续提交
		return nil
	})
	if err != nil {
		fmt.Println("场景1执行失败:", err)
		return
	}

	// 查询结果
	result, err := db.Model("user").All()
	if err != nil {
		fmt.Println("查询失败:", err)
		return
	}
	// 只有 id=1 的记录
	fmt.Println("场景1查询结果:", result)

	// 清空数据表
	_, err = db.Exec(ctx, `TRUNCATE TABLE user`)
	if err != nil {
		fmt.Println("执行失败:", err)
		return
	}

	// 场景 2：没有外部事务时，以非事务方式执行
	err = db.TransactionWithOptions(ctx, gdb.TxOptions{
		Propagation: gdb.PropagationNever,
	}, func(ctx context.Context, tx gdb.TX) error {
		// 以非事务方式插入数据
		_, err = tx.Insert("user", g.Map{
			"id":       3,
			"username": "non_tx_user",
		})
		return err
	})
	if err != nil {
		fmt.Println("场景2执行失败:", err)
		return
	}

	// 查询结果
	result, err = db.Model("user").All()
	if err != nil {
		fmt.Println("查询失败:", err)
		return
	}
	// 只有 id=3 的记录
	fmt.Println("场景2查询结果:", result)
}
```

上述代码执行的 `SQL` 语句与结果类似于：

```sql
-- 场景 1：有外部事务
-- 开始外层事务
BEGIN;
-- 插入外层数据
INSERT INTO `user`(`id`,`username`) VALUES(1,'outer_user');
-- 返回错误: "transaction propagation NEVER cannot run within an existing transaction"
-- 提交外层事务
COMMIT;

-- 场景 2：没有外部事务
-- 非事务方式直接插入数据
INSERT INTO `user`(`id`,`username`) VALUES(3,'non_tx_user');
```

### `PropagationNotSupported`（非事务方式执行）

以非事务方式执行；如果当前存在事务，则通过 `WithoutTX` 挂起当前事务上下文，使内部操作脱离事务直接执行并提交。

```go
package main

import (
	_ "github.com/gogf/gf/contrib/drivers/mysql/v2"

	"context"
	"fmt"

	"github.com/gogf/gf/v2/database/gdb"
	"github.com/gogf/gf/v2/frame/g"
)

func main() {
	var (
		ctx = context.Background()
		db  = g.DB()
	)
	db.SetDebug(true)

	// 执行事务
	err := db.Transaction(ctx, func(ctx context.Context, tx gdb.TX) error {
		// 在事务中插入数据
		_, err := tx.Insert("user", g.Map{
			"id":       1,
			"username": "tx_user",
		})
		if err != nil {
			return err
		}

		// 使用 PropagationNotSupported 挂起当前事务
		err = tx.TransactionWithOptions(ctx, gdb.TxOptions{
			Propagation: gdb.PropagationNotSupported,
		}, func(ctx context.Context, tx2 gdb.TX) error {
			// 非事务方式写入数据（直接提交到数据库）
			_, err = tx2.Insert("user", g.Map{
				"id":       2,
				"username": "non_tx_user",
			})
			return err
		})
		if err != nil {
			return err
		}

		// 模拟错误，导致外层事务回滚
		return fmt.Errorf("外层事务故意失败")
	})

	fmt.Println("事务执行结果:", err)

	// 查询结果
	result, err := db.Model("user").All()
	if err != nil {
		fmt.Println("查询失败:", err)
		return
	}

	// 只会看到 id=2 的记录，因为 id=1 的记录在外层事务回滚时已被撤销
	fmt.Println("查询结果:", result)
}
```

上述代码执行的 `SQL` 语句类似于：

```sql
-- 开始事务
BEGIN;
-- 插入事务内数据
INSERT INTO `user`(`id`,`username`) VALUES(1,'tx_user');

-- 非事务方式执行（脱离事务直接提交）
INSERT INTO `user`(`id`,`username`) VALUES(2,'non_tx_user');

-- 外层事务回滚
ROLLBACK;
```

## 总结

`GoFrame ORM` 的事务传播功能为开发者提供了灵活的事务管理机制，能够满足复杂业务场景下的事务处理需求。通过合理选择事务传播行为，可以实现更精细的事务边界控制，提高系统的可靠性与可维护性。

在实际应用中，建议根据业务特点选择合适的传播行为：

1. **默认的 `PropagationNested`**（`DefaultTxOptions()` 默认值，也是 `TxOptions.Propagation` 为空时的默认策略）：在已有事务中自动通过保存点实现局部回滚，适合需要嵌套保存点能力的场景。
2. **显式指定 `PropagationRequired`**：当不需要保存点局部回滚、只希望直接复用外层事务以减少 `SAVEPOINT` 开销时，推荐使用 `PropagationRequired`。
3. **`PropagationRequiresNew`**：当需要独立事务隔离错误影响（如审计日志写入、批量独立任务）时使用。
4. **`PropagationNotSupported`**：当某些操作不需要事务保护、希望脱离当前事务直接执行时使用。
5. **`PropagationSupports` / `PropagationMandatory` / `PropagationNever`**：用于根据调用方事务状态进行灵活适配或强制契约校验。
