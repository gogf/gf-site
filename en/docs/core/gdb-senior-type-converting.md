---
title: "ORM Senior - Type Conversion"
url: "https://goframe.org/en/docs/core/gdb-senior-type-converting"
markdown_url: "https://goframe.org/en/docs/core/gdb-senior-type-converting.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Core Components"
category: "Core Components / Database ORM / ORM高级特性"
published: "2024-11-24"
updated: "2026-12-18"
description: "A practical guide to record value type conversion in GoFrame gdb. Explains how gdb.Value aliases *gvar.Var to provide dozens of built-in conversion methods, and walks through a complete MySQL table definition and GoFrame v2 chaining query example using WherePri, One, and IsEmpty safely."
keywords: ["GoFrame", "GoFrame Framework", "ORM", "gdb", "Type Conversion", "Value", "Record", "Result", "gvar.Var", "WherePri", "One", "IsEmpty", "Float64", "Float32", "Int", "String", "Data Type Conversion"]
---

# ORM Senior - Type Conversion

## Introduction

Query results in `gdb` are represented by three core types (defined in `database/gdb/gdb.go`):

- `gdb.Value`: type alias for `*gvar.Var`, representing a single column value;
- `gdb.Record`: `map[string]Value`, representing a single row;
- `gdb.Result`: `[]Record`, representing a slice of rows.

Because `Value` is an alias for `*gvar.Var`, it inherits dozens of built-in type conversion methods such as `Int()`, `Int64()`, `Uint()`, `Float32()`, `Float64()`, `String()`, `Bool()`, `GTime()`, `Bytes()`, and `Struct()`. For the complete method reference, see [Generic](https://goframe.org/en/docs/components/container-gvar).

:::tip
To see how database column types are automatically recognized as local Go types (for instance, keeping `decimal` as `string` to preserve precision), refer to [ORM Senior - Type Recognition](https://goframe.org/en/docs/core/gdb-senior-type-recognization). For bidirectional custom type conversion, see [ORM Senior - Custom Type Conversion](https://goframe.org/en/docs/core/gdb-senior-custom-type-converting).
:::

## Usage Example

### Table Structure

```sql
CREATE TABLE `goods` (
  `id` int(10) unsigned NOT NULL AUTO_INCREMENT,
  `title` varchar(300) NOT NULL DEFAULT '' COMMENT 'Product Name',
  `price` decimal(10,2) NOT NULL DEFAULT '0.00' COMMENT 'Product Price',
  PRIMARY KEY (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=1 DEFAULT CHARSET=utf8mb4;
```

Suppose the table contains the following row:

```text
id   title     price
1    IPhoneX   5999.99
```

### Sample Code

```go
package main

import (
	"fmt"

	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/os/gctx"
)

func main() {
	var ctx = gctx.New()

	r, err := g.Model("goods").Ctx(ctx).WherePri(1).One()
	if err != nil {
		g.Log().Error(ctx, err)
		return
	}
	if !r.IsEmpty() {
		fmt.Printf("goods    id: %d\n", r["id"].Int())
		fmt.Printf("goods title: %s\n", r["title"].String())
		fmt.Printf("goods price: %.2f\n", r["price"].Float64())
	}
}
```

After execution, the output is:

```text
goods    id: 1
goods title: IPhoneX
goods price: 5999.99
```

:::note
1. When no matching row exists, `One()` returns `(nil, nil)`. Always check `!r.IsEmpty()` before indexing fields such as `r["id"]`.
2. `decimal` columns are recognized internally as `string` in `gdb` to prevent floating-point rounding errors. In the example above, `r["price"].Float64()` converts the price for display; for exact monetary arithmetic, pass `r["price"].String()` directly to a decimal library.
:::
