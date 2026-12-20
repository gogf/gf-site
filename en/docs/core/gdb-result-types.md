---
title: "ORM Result - Types"
url: "https://goframe.org/en/docs/core/gdb-result-types"
markdown_url: "https://goframe.org/en/docs/core/gdb-result-types.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Core Components"
category: "Core Components / Database ORM / ORM结果处理"
published: "2024-11-24"
updated: "2026-12-18"
description: "A comprehensive overview of core ORM result types in GoFrame, covering Value, Array (gvar.Vars), Record, Result, Map, List, and write-operation SqlResult definitions and methods, along with struct and map-slice scanning rules, gdb.GetConverter, and JSON/XML serialization."
keywords: ["GoFrame", "GoFrame Framework", "ORM", "gdb", "Result Types", "Data Structures", "Value", "Array", "gvar.Vars", "Record", "Result", "Map", "List", "SqlResult", "Structs", "GetConverter", "JSON Serialization", "Database Query"]
---

# ORM Result - Types

## 1. Data Structures

The core result types for query and write operations in `gdb` are defined as follows:

```go
// Core query result types (database/gdb/gdb.go)
type Value  = *gvar.Var        // Single column field value (runtime generic variable)
type Array  = gvar.Vars        // Single-column slice of field values ([]*gvar.Var)
type Record   map[string]Value // Single table row as key-value pairs
type Result   []Record         // List of table rows
type Map    = map[string]any   // Generic map alias holding plain native Go values
type List   = []Map            // Generic map slice alias holding multiple plain rows
```

For write operations (`Insert`, `Update`, `Delete`, `Save`, `Replace`, `Exec`, etc.), `gdb` provides `SqlResult` (implementing the standard library `sql.Result` interface and supporting accumulated `Affected` counts for batch writes):

```go
// Write-operation execution result (database/gdb/gdb_result.go)
type SqlResult struct {
    Result   sql.Result
    Affected int64
}

func (r *SqlResult) RowsAffected() (int64, error) // Returns the number of affected rows
func (r *SqlResult) LastInsertId() (int64, error) // Returns the last auto-increment insert ID
func (r *SqlResult) MustGetAffected() int64       // Returns affected rows, panicking on error
func (r *SqlResult) MustGetInsertId() int64       // Returns last insert ID, panicking on error
```

Key notes on these types:

1. `Value`, `Array`, `Record`, and `Result` are the primary result types for `ORM` queries; `Map` and `List` represent plain `Go` maps/slices without `*gvar.Var` wrappers.
2. `Result` represents **a list of table records**, `Record` represents **a single table record**, `Value` represents **a single field value** in a record, and `Array` represents **a slice of values from a single column**.
3. `Value` is a type alias for `*gvar.Var`, offering rich type conversion and inspection methods (see [Generic](https://goframe.org/en/docs/components/container-gvar)).
4. `Array` is a type alias for `gvar.Vars` (`[]*gvar.Var`), returned uniformly by `Model.Array`, `DB.GetArray`, and `Result.Array`. It provides convenient batch slice conversion methods:
   - Primitive and interface slices: `Strings()`, `Bools()`, `Ints()`, `Int8s()`, `Int16s()`, `Int32s()`, `Int64s()`, `Uints()`, `Uint8s()`, `Uint16s()`, `Uint32s()`, `Uint64s()`, `Float32s()`, `Float64s()`, `Interfaces()`
   - Struct slice scanning: `Scan(pointer any, mapping ...map[string]string) error`

```go
// Convert a single-column query result directly to []int64 or []string without a manual loop
res, err := g.Model("user").Fields("uid").Array()
if err != nil {
    return err
}
uids := res.Int64s()
```

For example:

![](https://goframe.org/markdown/c4af671f6f43d161fc776afdffaaa047.png)

![](https://goframe.org/markdown/73f857180655a5dc19eb8deb79d3a774.png)

![](https://goframe.org/markdown/d8aedba99def08d9ad5e244dd0bde66a.png)

## 2. `Record` Data Record

API documentation: [https://pkg.go.dev/github.com/gogf/gf/v2/database/gdb#Record](https://pkg.go.dev/github.com/gogf/gf/v2/database/gdb#Record)

### Common Methods Overview

| Method Signature | Description |
| --- | --- |
| `Map() Map` | Converts `Record` to a plain `map[string]any` (unwrapping each value via `v.Val()`). |
| `GMap() *gmap.StrAnyMap` | Converts `Record` to a `*gmap.StrAnyMap` instance. |
| `Json() string` | Serializes `Record` to a `JSON` string. |
| `Xml(rootTag ...string) string` | Serializes `Record` to an `XML` string with an optional root tag name. |
| `Struct(pointer any) error` | Converts a single record into a target `struct` (`*struct` / `**struct`); returns `sql.ErrNoRows` if the record is empty and `pointer` points to an already initialized object. |
| `IsEmpty() bool` | Reports whether the record is empty (`len(r) == 0`). |

### Converting to a `Struct` Example

`gdb` provides high flexibility and convenience for working with table records, supporting both map-style access and direct conversion into `struct` types. Here is a simple example.

First, define the `user` table:

```sql
CREATE TABLE `user` (
  `uid` int(10) unsigned NOT NULL AUTO_INCREMENT,
  `name` varchar(30) NOT NULL DEFAULT '' COMMENT 'Nickname',
  `site` varchar(255) NOT NULL DEFAULT '' COMMENT 'Homepage',
  PRIMARY KEY (`uid`)
) ENGINE=InnoDB AUTO_INCREMENT=1 DEFAULT CHARSET=utf8;
```

Suppose the table contains the following row:

```text
uid  name   site
1    john   https://goframe.org
```

Example program:

```go
package main

import (
    "github.com/gogf/gf/v2/frame/g"
    "github.com/gogf/gf/v2/os/gctx"
)

type User struct {
    Uid  int
    Name string
}

func main() {
    var (
        user *User
        ctx  = gctx.New()
    )
    err := g.DB().Model("user").Ctx(ctx).Where("uid", 1).Scan(&user)
    if err != nil {
        g.Log().Header(false).Fatal(ctx, err)
    }
    if user != nil {
        g.Log().Header(false).Print(ctx, user)
    }
}
```

Output:

```json
{"Uid":1,"Name":"john"}
```

Here, the custom `struct` only declares `Uid` and `Name`, rather than every column in the table. This demonstrates one of `ORM`'s key conveniences: automatically selecting and mapping only the fields defined on the target struct.

`gdb.Model.Scan` can convert query results into either a single `struct` object or a slice. Passing `&user` (`**User`) converts into a single **struct object**, while passing a pointer to `[]*User` or `[]User` converts into a **struct slice**. See the examples below and the chaining operations documentation for details.

**Attribute Field Mapping Rules:**

When mapping column keys (`uid`, `name`, `site`) to struct attributes (`Uid`, `Name`), `gdb` follows these rules:

1. Target attributes in the `struct` must be exported (starting with an uppercase letter).
2. Explicit `orm` struct tags take priority (e.g. `` `orm:"user_name"` ``).
3. Without a tag, record key names are matched against `struct` attribute names **case-insensitively**, **ignoring `-`, `_`, and whitespace characters**.
4. Matched keys are converted and assigned to the corresponding attributes; unmatched keys are ignored.

Matching examples:

```text
Key Name      Struct Attribute     Match
name          Name                 match
Email         Email                match
nickname      NickName             match
NICKNAME      NickName             match
Nick-Name     NickName             match
nick_name     NickName             match
nick_name     Nick_Name            match
NickName      Nick_Name            match
Nick-Name     Nick_Name            match
```

:::tip
Under the hood, converting database result sets to structs uses `gdb`'s internal converter `gdb.GetConverter()` (a `gconv.Converter` instance that prioritizes the `orm` tag and includes built-in JSON decoding for slice fields). To register **custom type converters** or learn more about mapping rules, you can customize `gdb.GetConverter()` or refer to [Type Conversion - Struct](https://goframe.org/en/docs/core/gconv-struct) and [Type Conversion - Interface](https://goframe.org/en/docs/core/gconv-unmarshal-value).
:::

## 3. `Result` Data Collection

API documentation: [https://pkg.go.dev/github.com/gogf/gf/v2/database/gdb#Result](https://pkg.go.dev/github.com/gogf/gf/v2/database/gdb#Result)

### Common Methods Overview

`Result` provides rich helpers for collection inspection, field-keyed indexing, in-memory chunking, serialization, and struct/map slice conversion:

| Method Signature | Description |
| --- | --- |
| `IsEmpty() bool` | Reports whether the result set is empty (`r == nil \|\| len(r) == 0`). |
| `Len() int` / `Size() int` | Returns the number of records in the result set (`Size` is an alias for `Len`). |
| `List() List` | Converts `Result` to `[]map[string]any` (calling `Record.Map()` for each row). |
| `Array(field ...string) Array` | Extracts a single column's values as `gdb.Array` (`gvar.Vars`); if `field` is omitted, defaults to the first column of the first row. |
| `Chunk(size int) []Result` | Splits an in-memory `Result` into sub-slices of at most `size` records (`nil` if `size < 1`). |
| `Json() string` | Serializes the result set to a `JSON` array string. |
| `Xml(rootTag ...string) string` | Serializes the result set to an `XML` string. |
| `MapKeyStr(key string) map[string]Map` | Indexes rows into `map[string]Map` using the specified column's string value as key. |
| `MapKeyInt(key string) map[int]Map` | Indexes rows into `map[int]Map` using the specified column's `int` value as key. |
| `MapKeyUint(key string) map[uint]Map` | Indexes rows into `map[uint]Map` using the specified column's `uint` value as key. |
| `MapKeyValue(key string) map[string]Value` | Indexes rows into `map[string]Value` by key; if multiple rows share the same key, values are grouped into a slice. |
| `RecordKeyStr(key string) map[string]Record` | Indexes rows into `map[string]Record` using the specified column's string value as key. |
| `RecordKeyInt(key string) map[int]Record` | Indexes rows into `map[int]Record` using the specified column's `int` value as key. |
| `RecordKeyUint(key string) map[uint]Record` | Indexes rows into `map[uint]Record` using the specified column's `uint` value as key. |
| `Structs(pointer any) error` | Converts the result set into a struct slice (`*[]struct` / `*[]*struct`) or map slice (`*[]map` / `*[]*map`). |
| `ScanList(structSlicePointer any, bindToAttrName string, relationAttrNameAndFields ...string) error` | Binds records onto nested attributes of a target struct slice by relation fields for dynamic association aggregation. |

### Native Types and `JSON` / `XML` Serialization

In `GoFrame v2`, when database rows are scanned (`RowsToResult`), column values are already converted via the driver's `ConvertColumnValueForLocal` into native `Go` types (such as `int64`, `float64`, `string`, `bool`, `*gtime.Time`, etc.) and wrapped as `Value` (`*gvar.Var`). Because `*gvar.Var` natively implements `json.Marshaler`, `Record` and `Result` can be serialized directly to `JSON`.

Helper conversion methods remain handy in the following cases:
- When you need unwrapped plain `map[string]any` / `[]map[string]any` values without `*gvar.Var` wrappers, call `Record.Map()` or `Result.List()`;
- When you want direct string output, call `Record.Json()` / `Record.Xml()` or `Result.Json()` / `Result.Xml()`;
- When you want fast lookup by a business key, use indexing methods like `Result.MapKeyInt("uid")` or `Result.RecordKeyStr("name")`.

### Converting to a `Struct` Slice Example

```go
package main

import (
    "github.com/gogf/gf/v2/frame/g"
    "github.com/gogf/gf/v2/os/gctx"
)

type User struct {
    Uid  int
    Name string
    Site string
}

func main() {
    var (
        users []*User
        ctx   = gctx.New()
    )
    err := g.DB().Model("user").Ctx(ctx).Where("uid", 1).Scan(&users)
    if err != nil {
        g.Log().Header(false).Fatal(ctx, err)
    }
    if len(users) > 0 {
        g.Log().Header(false).Print(ctx, users)
    }
}
```

Output:

```json
[{"Uid":1,"Name":"john","Site":"https://goframe.org"}]
```

### Scanning into `Map` Slices (`*[]map` / `*[]*map`)

In addition to struct slices, `Result.Structs` (as well as `Model.Scan` and `Raw(...).Scan`) also supports scanning directly into `*[]map` and `*[]*map` (such as `[]map[string]any`, `[]*map[string]any`, and `[]map[string]string`). Each map is populated with plain native `Go` values consistent with `Result.List()` rather than `*gvar.Var` wrappers:

```go
// Scan directly into []map[string]any
var rows []map[string]any
err := g.DB().Model("user").Ctx(ctx).Where("uid", 1).Scan(&rows)
if err != nil {
    g.Log().Header(false).Fatal(ctx, err)
}

// Or convert via Result.Structs, including typed maps such as map[string]string
var strRows []map[string]string
res, err := g.DB().Model("user").Ctx(ctx).Where("uid", 1).All()
if err != nil {
    g.Log().Header(false).Fatal(ctx, err)
}
err = res.Structs(&strRows)
```
