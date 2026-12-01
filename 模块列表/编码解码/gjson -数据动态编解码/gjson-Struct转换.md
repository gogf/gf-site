---
title: "gjson-Struct转换"
url: "https://goframe.org/模块列表/编码解码/gjson -数据动态编解码/gjson-Struct转换"
markdown_url: "https://goframe.org/模块列表/编码解码/gjson -数据动态编解码/gjson-Struct转换.md"
locale: "zh-Hans"
version: "1.16.x"
section: "文档"
category: "文档"
published: "2024-10-31"
updated: "2024-10-31"
description: "Struct 转换"
---

# gjson-Struct转换

## `Struct` 转换

`Struct` 方法用于将整个 `Json` 包含的数据内容转换为指定的数据格式或者对象。

```go
data :=
    `
{
    "count" : 1,
    "array" : ["John", "Ming"]
}`
if j, err := gjson.DecodeToJson(data); err != nil {
    panic(err)
} else {
    type Users struct {
        Count int
        Array []string
    }
    users := new(Users)
    if err := j.Struct(users); err != nil {
        panic(err)
    }
    fmt.Printf(`%+v`, users)
}

// Output:
// &{Count:1 Array:[John Ming]}

```

## `GetStruct` 转换

`Get*` 方法用于获得指定层级的节点数据，并将该数据转换为指定的结构体对象。

```go
data :=
    `{
    "users" : {
        "count" : 1,
        "array" : ["John", "Ming"]
    }
}`
if j, err := gjson.DecodeToJson(data); err != nil {
    panic(err)
} else {
    type Users struct {
        Count int
        Array []string
    }
    users := new(Users)
    if err := j.GetStruct("users", users); err != nil {
        panic(err)
    }
    fmt.Printf(`%+v`, users)
}

// Output:
// &{Count:1 Array:[John Ming]}

```
