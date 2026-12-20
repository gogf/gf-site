---
title: "ORM链式操作-字段获取"
url: "https://goframe.org/docs/core/gdb-chaining-fields-retrieving"
markdown_url: "https://goframe.org/docs/core/gdb-chaining-fields-retrieving.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "核心组件"
category: "核心组件 / 数据库ORM / ORM链式操作"
published: "2024-10-21"
updated: "2026-12-18"
description: "详细介绍 GoFrame 框架 ORM 链式操作中的字段获取与表元数据查询方法，包括 GetFieldsStr 与 GetFieldsExStr 的完整方法签名、返回值差异、标识符安全引号与表别名前缀（如 u.）拼接规则，以及 HasField、Model.TableFields 和 Core.GetPrimaryKeys 等同类实用方法的示例用法。"
keywords: ["GoFrame", "GoFrame框架", "ORM", "gdb", "链式操作", "字段获取", "GetFieldsStr", "GetFieldsExStr", "HasField", "TableFields", "GetPrimaryKeys", "TableField", "字段前缀", "字段排除", "表别名", "数据库字段"]
---

# ORM链式操作-字段获取

## `GetFieldsStr` 与 `GetFieldsExStr`

### 方法定义

```go
// GetFieldsStr retrieves and returns all fields from the table, joined with char ','.
// The optional parameter `prefix` specifies the prefix for each field, eg: GetFieldsStr("u.").
func (m *Model) GetFieldsStr(prefix ...string) string

// GetFieldsExStr retrieves and returns fields which are not in parameter `fields` from the table,
// joined with char ','.
// The parameter `fields` specifies the fields that are excluded.
// The optional parameter `prefix` specifies the prefix for each field, eg: GetFieldsExStr("id", "u.").
func (m *Model) GetFieldsExStr(fields string, prefix ...string) (string, error)
```

**核心行为与差异说明：**

| 方法 | 返回值 | 异常处理 | 说明 |
| --- | --- | --- | --- |
| `GetFieldsStr(prefix ...string)` | `string` | 表字段查询失败或字段为空时触发 `panic` | 获取当前表全部字段，按列定义顺序（`TableField.Index`）以 `,` 拼接并自动调用驱动安全引号转义（`QuoteString`）。 |
| `GetFieldsExStr(fields string, prefix ...string)` | `(string, error)` | 返回 `error`（不 `panic`） | 获取排除 `fields`（多个字段名用 `,` 分隔，自动去空格）后的其余字段，以 `,` 拼接并自动添加安全引号。 |

:::tip 标识符安全引号与表别名前缀
两个方法返回的字符串均会经过 `Core.QuoteString` 处理，根据当前数据库驱动自动添加安全标识符引号（例如 `MySQL` 使用反引号 `` ` ``，`PostgreSQL` 使用双引号 `"`）。在多表关联查询（`JOIN`）场景中，最常见的是传入带点号的表别名前缀（如 `"u."`），方法会自动将其格式化为 `` `u`.`uid`,`u`.`nickname`,... ``。
:::

### `GetFieldsStr` 示例

假设 `MySQL` 中的 `user` 表包含 4 个字段：`uid`、`nickname`、`passport`、`password`。

```go
var ctx = gctx.New()

// 1. 获取全部字段（自动添加安全引号）
// 输出: `uid`,`nickname`,`passport`,`password`
fields := g.Model("user").Ctx(ctx).GetFieldsStr()

// 2. 为字段添加表别名前缀（常用于 JOIN 查询）
// 输出: `u`.`uid`,`u`.`nickname`,`u`.`passport`,`u`.`password`
aliasFields := g.Model("user").Ctx(ctx).GetFieldsStr("u.")

// 3. 为字段添加自定义字符串前缀
// 输出: `gf_uid`,`gf_nickname`,`gf_passport`,`gf_password`
prefixedFields := g.Model("user").Ctx(ctx).GetFieldsStr("gf_")
```

### `GetFieldsExStr` 示例

```go
var ctx = gctx.New()

// 1. 排除敏感字段（如 passport、password），注意返回 (string, error) 双值
// 输出: `uid`,`nickname`
fields, err := g.Model("user").Ctx(ctx).GetFieldsExStr("passport, password")
if err != nil {
	g.Log().Fatal(ctx, err)
}

// 2. 排除字段并指定表别名前缀，直接用于多表联查
// 输出: `u`.`uid`,`u`.`nickname`
uFields, err := g.Model("user").Ctx(ctx).GetFieldsExStr("passport, password", "u.")
if err != nil {
	g.Log().Fatal(ctx, err)
}

result, err := g.Model("user u").Ctx(ctx).
	LeftJoin("user_detail d", "u.uid=d.uid").
	Fields(uFields + ", d.address").
	All()
```

## 字段判断与表元数据获取方法

除拼接字段字符串外，`gdb` 还提供了以下同类实用方法用于判断字段是否存在、获取完整列元数据以及查询主键列。

### 方法定义

```go
// HasField determines whether the field exists in the model's table.
func (m *Model) HasField(field string) (bool, error)

// TableFields retrieves and returns the fields' information of specified table of current schema.
// Automatically handles schema quotes, table aliases, and sharding table/schema routing.
func (m *Model) TableFields(tableStr string, schema ...string) (fields map[string]*TableField, err error)

// GetPrimaryKeys retrieves and returns the primary key field names of the specified table.
// The parameter `schema` is optional; if not specified it uses the default schema.
func (c *Core) GetPrimaryKeys(ctx context.Context, table string, schema ...string) ([]string, error)
```

- **`Model.HasField(field)`**：判断指定列名是否存在于当前模型的数据表中。内部会自动去除传入列名的标识符引号，并按驱动规则折叠标识符大小写（例如 `Oracle` 自动转大写匹配），同样也可以通过 `g.DB().GetCore().HasField(ctx, table, field, schema...)` 直接按表名调用。
- **`Model.TableFields(tableStr, schema...)`**：获取指定表的完整列元数据映射 `map[string]*gdb.TableField`（包含 `Index`、`Name`、`Type`、`Null`、`Key`、`Default`、`Extra`、`Comment` 等信息），在存在分库分表或表别名时会自动解析实际库名与表名。
- **`Core.GetPrimaryKeys(ctx, table, schema...)`**：从表字段元数据中提取全部主键列名（大小写不敏感匹配 `TableField.Key == "PRI"`），返回 `[]string`，支持单主键与联合主键场景。

### 使用示例

```go
package main

import (
	"fmt"

	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/os/gctx"
)

func main() {
	var ctx = gctx.New()

	// 1. 判断字段是否存在
	exists, err := g.Model("user").Ctx(ctx).HasField("nickname")
	if err != nil {
		g.Log().Fatal(ctx, err)
	}
	fmt.Println("has nickname:", exists)

	// 2. 获取表全部字段元数据
	tableFields, err := g.Model("user").Ctx(ctx).TableFields("user")
	if err != nil {
		g.Log().Fatal(ctx, err)
	}
	for name, field := range tableFields {
		fmt.Printf("index=%d name=%s type=%s key=%s null=%v\n",
			field.Index, name, field.Type, field.Key, field.Null,
		)
	}

	// 3. 获取表的主键列名列表
	pks, err := g.DB().GetCore().GetPrimaryKeys(ctx, "user")
	if err != nil {
		g.Log().Fatal(ctx, err)
	}
	fmt.Println("primary keys:", pks)
}
```

:::tip 相关高级特性
上述方法均基于 `gdb` 的表字段元数据缓存机制实现。如需了解自动字段映射规则、刷新元数据缓存或离线手动预注册表结构，请参考：
- [ORM高级特性-字段映射](https://goframe.org/docs/core/gdb-senior-fields-mapping)
- [ORM高级特性-表字段元数据注册](https://goframe.org/docs/core/gdb-senior-table-fields)
:::
