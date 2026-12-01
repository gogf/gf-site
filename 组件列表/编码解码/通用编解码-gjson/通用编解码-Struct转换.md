---
title: "通用编解码-Struct转换"
url: "https://goframe.org/组件列表/编码解码/通用编解码-gjson/通用编解码-Struct转换"
markdown_url: "https://goframe.org/组件列表/编码解码/通用编解码-gjson/通用编解码-Struct转换.md"
locale: "zh-Hans"
version: "2.1.x"
section: "文档"
category: "文档"
published: "2024-10-31"
updated: "2024-10-31"
description: "Struct 转换"
---

# 通用编解码-Struct转换

## `Struct` 转换

`Struct` 方法用于将整个 `Json` 包含的数据内容转换为指定的数据格式或者对象。

```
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
    if err := j.Scan(users); err != nil {
        panic(err)
    }
    fmt.Printf(`%+v`, users)
}

// Output:
// &{Count:1 Array:[John Ming]}
```
