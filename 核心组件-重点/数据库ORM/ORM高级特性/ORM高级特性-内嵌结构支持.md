---
title: "ORM高级特性-内嵌结构支持"
url: "https://goframe.org/核心组件-重点/数据库ORM/ORM高级特性/ORM高级特性-内嵌结构支持"
markdown_url: "https://goframe.org/核心组件-重点/数据库ORM/ORM高级特性/ORM高级特性-内嵌结构支持.md"
locale: "zh-Hans"
version: "2.2.x"
section: "文档"
category: "文档"
published: "2024-10-31"
updated: "2024-10-31"
description: "GoFrame ORM 组件针对于 struct 内嵌结构提供了良好的支持，包括参数传递、结果处理。例如："
---

# ORM高级特性-内嵌结构支持

`GoFrame ORM` 组件针对于 `struct` 内嵌结构提供了良好的支持，包括参数传递、结果处理。例如：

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

并且，无论多少层级的 `struct` 嵌套， `ORM` 的参数传递和结果处理都支持。
