---
title: "ORM Model - Fields Retrieval"
url: "https://goframe.org/en/docs/core/gdb-chaining-fields-retrieving"
markdown_url: "https://goframe.org/en/docs/core/gdb-chaining-fields-retrieving.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Core Components"
category: "Core Components / Database ORM / ORM链式操作"
published: "2024-11-24"
updated: "2026-12-18"
description: "A detailed guide to retrieving table field lists and column metadata in GoFrame ORM, covering exact signatures and return-value differences between GetFieldsStr and GetFieldsExStr, identifier quoting and table-alias dot prefixes (such as u.), as well as related helpers HasField, Model.TableFields, and Core.GetPrimaryKeys with runnable examples."
keywords: ["GoFrame", "GoFrame Framework", "ORM", "gdb", "Chaining Operations", "Field Retrieval", "GetFieldsStr", "GetFieldsExStr", "HasField", "TableFields", "GetPrimaryKeys", "TableField", "Field Prefix", "Field Exclusion", "Table Alias", "Database Columns"]
---

# ORM Model - Fields Retrieval

## `GetFieldsStr` and `GetFieldsExStr`

### Method Signatures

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

**Behavior & Differences:**

| Method | Return Value | Error Handling | Description |
| --- | --- | --- | --- |
| `GetFieldsStr(prefix ...string)` | `string` | Panics if retrieving table fields fails or the table has no fields | Returns all columns of the table ordered by `TableField.Index`, joined by `,` and safely quoted via `QuoteString`. |
| `GetFieldsExStr(fields string, prefix ...string)` | `(string, error)` | Returns an `error` instead of panicking | Returns all columns excluding `fields` (comma-separated, whitespace trimmed), joined by `,` and safely quoted. |

:::tip Safe Identifier Quoting & Table Alias Prefixes
Both methods pass the resulting field list through `Core.QuoteString`, automatically quoting identifiers using the active driver's quote characters (e.g., backticks `` ` `` for `MySQL`, double quotes `"` for `PostgreSQL`). In `JOIN` queries, the most common pattern is passing a dotted table alias prefix such as `"u."`, which formats cleanly as `` `u`.`uid`,`u`.`nickname`,... ``.
:::

### `GetFieldsStr` Examples

Suppose the `user` table in `MySQL` has 4 columns: `uid`, `nickname`, `passport`, and `password`.

```go
var ctx = gctx.New()

// 1. Retrieve all fields (automatically quoted)
// Output: `uid`,`nickname`,`passport`,`password`
fields := g.Model("user").Ctx(ctx).GetFieldsStr()

// 2. Prefix each field with a table alias (commonly used in JOIN queries)
// Output: `u`.`uid`,`u`.`nickname`,`u`.`passport`,`u`.`password`
aliasFields := g.Model("user").Ctx(ctx).GetFieldsStr("u.")

// 3. Prefix each field with a custom string prefix
// Output: `gf_uid`,`gf_nickname`,`gf_passport`,`gf_password`
prefixedFields := g.Model("user").Ctx(ctx).GetFieldsStr("gf_")
```

### `GetFieldsExStr` Examples

```go
var ctx = gctx.New()

// 1. Exclude sensitive columns (passport, password); note the (string, error) return signature
// Output: `uid`,`nickname`
fields, err := g.Model("user").Ctx(ctx).GetFieldsExStr("passport, password")
if err != nil {
	g.Log().Fatal(ctx, err)
}

// 2. Exclude columns with a table alias prefix for use in a JOIN query
// Output: `u`.`uid`,`u`.`nickname`
uFields, err := g.Model("user").Ctx(ctx).GetFieldsExStr("passport, password", "u.")
if err != nil {
	g.Log().Fatal(ctx, err)
}

result, err := g.Model("user u").Ctx(ctx).
	LeftJoin("user_detail d", "u.uid=d.uid").
	Fields(uFields + ", d.address").
	All()
```

## Field Checks & Table Metadata Methods

Beyond building comma-separated field strings, `gdb` provides complementary helpers to test column existence, inspect full column metadata, and fetch primary key columns.

### Method Signatures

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

- **`Model.HasField(field)`**: checks whether `field` exists in the model's table. It strips identifier quotes and applies driver-specific identifier case folding (such as uppercase folding in `Oracle`). You can also invoke `g.DB().GetCore().HasField(ctx, table, field, schema...)` directly with a table name.
- **`Model.TableFields(tableStr, schema...)`**: returns the full column metadata map `map[string]*gdb.TableField` (`Index`, `Name`, `Type`, `Null`, `Key`, `Default`, `Extra`, `Comment`), automatically resolving schema quotes, table aliases, and sharding routing.
- **`Core.GetPrimaryKeys(ctx, table, schema...)`**: extracts all primary key column names from `TableFields` (matching `TableField.Key == "PRI"` case-insensitively) and returns `[]string`, supporting both single and composite primary keys.

### Usage Example

```go
package main

import (
	"fmt"

	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/os/gctx"
)

func main() {
	var ctx = gctx.New()

	// 1. Check whether a column exists
	exists, err := g.Model("user").Ctx(ctx).HasField("nickname")
	if err != nil {
		g.Log().Fatal(ctx, err)
	}
	fmt.Println("has nickname:", exists)

	// 2. Retrieve full column metadata for the table
	tableFields, err := g.Model("user").Ctx(ctx).TableFields("user")
	if err != nil {
		g.Log().Fatal(ctx, err)
	}
	for name, field := range tableFields {
		fmt.Printf("index=%d name=%s type=%s key=%s null=%v\n",
			field.Index, name, field.Type, field.Key, field.Null,
		)
	}

	// 3. Retrieve primary key column names
	pks, err := g.DB().GetCore().GetPrimaryKeys(ctx, "user")
	if err != nil {
		g.Log().Fatal(ctx, err)
	}
	fmt.Println("primary keys:", pks)
}
```

:::tip Related Senior Features
All of these methods rely on `gdb`'s cached table field metadata. To learn more about automatic field mapping, clearing cached metadata, or pre-registering table definitions offline, see:
- [ORM Senior - Field Mapping](https://goframe.org/en/docs/core/gdb-senior-fields-mapping)
- [ORM Senior - Table Fields Registration](https://goframe.org/en/docs/core/gdb-senior-table-fields)
:::
