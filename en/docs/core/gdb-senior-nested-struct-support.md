---
title: "ORM Senior - Embedded Struct"
url: "https://goframe.org/en/docs/core/gdb-senior-nested-struct-support"
markdown_url: "https://goframe.org/en/docs/core/gdb-senior-nested-struct-support.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Core Components"
category: "Core Components / Database ORM / ORM高级特性"
published: "2024-11-24"
updated: "2024-11-24"
description: "The ORM component in the GoFrame framework supports advanced features for embedded structs, including parameter passing and result processing. Examples demonstrate how to apply these features in practice, supporting multi-level struct nesting and enhancing development efficiency."
keywords: ["GoFrame", "GoFrame framework", "ORM", "embedded struct", "parameter passing", "result processing", "struct", "nested struct", "advanced features", "database support"]
---

# ORM Senior - Embedded Struct

The `GoFrame ORM` component provides excellent support for `struct` embedded structures, including parameter passing and result processing. For example:

```go
type Base struct {
    Uid        int         `orm:"uid"`
    CreateAt   *gtime.Time `orm:"create_at"`
    UpdateAt   *gtime.Time `orm:"update_at"`
    DeleteAt   *gtime.Time `orm:"delete_at"`
}
type User struct {
    Base
    Passport   string `orm:"passport"`
    Password   string `orm:"password"`
    Nickname   string `orm:"nickname"`
}
```

Furthermore, regardless of how many levels of `struct` nesting there are, `ORM` supports parameter passing and result processing.
