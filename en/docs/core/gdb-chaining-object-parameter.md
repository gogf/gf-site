---
title: "ORM Model - Object Input"
url: "https://goframe.org/en/docs/core/gdb-chaining-object-parameter"
markdown_url: "https://goframe.org/en/docs/core/gdb-chaining-object-parameter.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Core Components"
category: "Core Components / Database ORM / ORM链式操作"
published: "2024-11-24"
updated: "2026-12-18"
description: "Detailed guide on object input parameters for ORM chaining operations in GoFrame. Explains how Data, Where, WherePri, and WhereOr accept string, map, slice, struct, and ordered containers, details struct field tag precedence (orm > gconv > param > c > p > json), and shows how gmap.ListMap/TreeMap preserve WHERE column order for composite indexes."
keywords: ["GoFrame", "GoFrame Framework", "ORM", "ORM Chaining Operations", "Object Input", "Struct Mapping", "orm Tag", "gconv Tag", "json Tag", "Data", "Where", "WherePri", "WhereOr", "Ordered Container", "ListMap", "TreeMap", "Composite Index"]
---

# ORM Model - Object Input

Chaining methods such as `Data`, `Where`, `WherePri`, and `WhereOr` accept `string`, `map`, `slice`, `struct`/`*struct`, and ordered container objects as input parameters, giving `gdb` a high degree of flexibility.

## `struct` Mapping & Tag Priority

When a `struct` or `*struct` is passed as an input parameter, `gdb` automatically converts it into key-value pairs for table column mapping:

- Only **exported** (capitalized) `struct` fields are converted.
- Field mapping tags are resolved in the following priority order: `orm` > `gconv` > `param` > `c` > `p` > `json`.
- When passing a `struct` to `Where`, the generated condition columns follow the declaration order of fields in the struct.

Examples:

```go
type User struct {
    Uid      int    `orm:"user_id"`
    Name     string `orm:"user_name"`
    NickName string `orm:"nick_name"`
}
// Or using gconv / c tags
type User struct {
    Uid      int    `gconv:"user_id"`
    Name     string `gconv:"user_name"`
    NickName string `gconv:"nick_name"`
}
// Or using json tags
type User struct {
    Uid      int    `json:"user_id"`
    Name     string `json:"user_name"`
    NickName string `json:"nick_name"`
}
```

To avoid conflicts with `JSON` serialization tags when returning structs in API responses, using the `orm` tag for database column mapping is recommended. For detailed conversion rules, see [Type Conversion - Map](https://goframe.org/en/docs/core/gconv-map).

## Ordered Container Input & Composite Indexes

Because Go's built-in `map` iterates in random order, if you need deterministic column ordering in `WHERE` clauses (for example, to align with a composite index's leftmost prefix), you can pass an ordered container implementing `Iterator(f func(key, value any) bool)` — such as `gmap.ListMap` (insertion order) or `gmap.TreeMap` (key-sorted order) — directly to `Where` or `WhereOr`:

```go
package main

import (
    "github.com/gogf/gf/v2/container/gmap"
    "github.com/gogf/gf/v2/frame/g"
)

func main() {
    // Use ListMap to preserve WHERE column order for composite index (tenant_id, status, create_time)
    whereMap := gmap.NewListMap()
    whereMap.Set("tenant_id", 1001)
    whereMap.Set("status", 1)
    whereMap.Set("create_time >=", "2026-01-01 00:00:00")

    // SELECT * FROM `order` WHERE `tenant_id`=1001 AND `status`=1 AND `create_time`>='2026-01-01 00:00:00'
    _, _ = g.Model("order").Where(whereMap).All()
}
```

:::tip
Ordered container inputs also work seamlessly with empty/nil filtering methods such as `OmitEmpty`, `OmitEmptyWhere`, `OmitNil`, and `OmitNilWhere`.
:::
