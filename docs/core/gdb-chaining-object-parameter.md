---
title: "ORM链式操作-对象输入"
url: "https://goframe.org/docs/core/gdb-chaining-object-parameter"
markdown_url: "https://goframe.org/docs/core/gdb-chaining-object-parameter.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "核心组件"
category: "核心组件 / 数据库ORM / ORM链式操作"
published: "2024-10-21"
updated: "2026-12-18"
description: "详细介绍在 GoFrame 框架中使用 ORM 链式操作的对象输入能力，说明 Data、Where、WherePri、WhereOr 等方法对 string/map/slice/struct 及有序容器的支持规则，解析 struct 字段的 orm/gconv/param/c/p/json 标签优先级以及通过 gmap.ListMap/TreeMap 保持 WHERE 条件字段顺序以命中复合索引的技巧。"
keywords: ["GoFrame", "GoFrame框架", "ORM", "ORM链式操作", "对象输入", "struct映射", "orm标签", "gconv标签", "json标签", "Data", "Where", "WherePri", "WhereOr", "有序容器", "ListMap", "TreeMap", "复合索引"]
---

# ORM链式操作-对象输入

`Data`、`Where`、`WherePri`、`WhereOr` 等链式操作方法支持任意的 `string`、`map`、`slice`、`struct`/`*struct` 以及有序容器对象作为输入参数，为 `gdb` 提供了极高的灵活性。

## `struct` 对象映射与标签优先级

当使用 `struct`/`*struct` 对象作为输入参数时，`gdb` 会自动将其解析为字段键值对进行表字段映射：

- 只有 `struct` 的**公开属性**（首字母大写）能够被转换。
- 支持通过 `orm`、`gconv`、`param`、`c`、`p`、`json` 标签指定转换后的数据库表字段名，优先级依次为 `orm` > `gconv` > `param` > `c` > `p` > `json`。
- 将 `struct` 传入 `Where` 时，生成的条件字段会按照结构体字段的定义顺序依次拼接。

示例：

```go
type User struct {
    Uid      int    `orm:"user_id"`
    Name     string `orm:"user_name"`
    NickName string `orm:"nick_name"`
}
// 或者使用 gconv / c 标签
type User struct {
    Uid      int    `gconv:"user_id"`
    Name     string `gconv:"user_name"`
    NickName string `gconv:"nick_name"`
}
// 或者使用 json 标签
type User struct {
    Uid      int    `json:"user_id"`
    Name     string `json:"user_name"`
    NickName string `json:"nick_name"`
}
```

为避免将 `struct` 对象序列化为 `JSON` 返回时与 `JSON` 编码标签产生冲突，推荐优先使用 `orm` 标签定义数据库表字段映射关系。更详细的转换规则请参考 [类型转换-Map转换](https://goframe.org/docs/core/gconv-map) 章节。

## 有序容器输入与复合索引匹配

由于 `Go` 原生 `map` 的遍历顺序是随机的，当需要严格控制 `WHERE` 条件中字段的拼接顺序（例如匹配数据库复合索引的最左前缀顺序）时，可以向 `Where` / `WhereOr` 传入实现了 `Iterator(f func(key, value any) bool)` 接口的有序容器对象，例如 `gmap.ListMap`（按写入顺序遍历）或 `gmap.TreeMap`（按键排序遍历）：

```go
package main

import (
    "github.com/gogf/gf/v2/container/gmap"
    "github.com/gogf/gf/v2/frame/g"
)

func main() {
    // 使用 ListMap 严格保持 WHERE 条件的字段顺序，便于命中复合索引 (tenant_id, status, create_time)
    whereMap := gmap.NewListMap()
    whereMap.Set("tenant_id", 1001)
    whereMap.Set("status", 1)
    whereMap.Set("create_time >=", "2026-01-01 00:00:00")

    // SELECT * FROM `order` WHERE `tenant_id`=1001 AND `status`=1 AND `create_time`>='2026-01-01 00:00:00'
    _, _ = g.Model("order").Where(whereMap).All()
}
```

:::tip
有序容器对象同样支持与 `OmitEmpty`、`OmitEmptyWhere`、`OmitNil`、`OmitNilWhere` 等空值过滤方法组合使用。
:::
