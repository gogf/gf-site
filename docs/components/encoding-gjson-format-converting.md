---
title: "通用编解码-数据格式转换"
url: "https://goframe.org/docs/components/encoding-gjson-format-converting"
markdown_url: "https://goframe.org/docs/components/encoding-gjson-format-converting.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "组件列表"
category: "组件列表 / 编码解码 / 通用编解码-gjson"
published: "2024-10-21"
updated: "2024-11-11"
description: "使用GoFrame框架进行数据格式转换，包括JSON、XML、YAML、TOML等多种格式的相互转换，并提供一个示例代码。使用gjson库，可以利用Must*方法确保数据格式的安全转换。"
keywords: ["GoFrame", "GoFrame框架", "数据格式转换", "gjson", "JSON", "XML", "YAML", "TOML", "编解码", "接口文档"]
---

# 通用编解码-数据格式转换

数据格式转换有很多方法，具体请查看接口文档： [https://pkg.go.dev/github.com/gogf/gf/v2/encoding/gjson](https://pkg.go.dev/github.com/gogf/gf/v2/encoding/gjson)

这里需要注意的是，有一些 `Must*` 转换方法，这些方法保证必须转换为指定的数据格式，否则直接 `panic`。

我们就来一个例子说明即可。

```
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
    fmt.Println("JSON:")
    fmt.Println(j.MustToJsonString())
    fmt.Println("======================")

    fmt.Println("XML:")
    fmt.Println(j.MustToXmlString())
    fmt.Println("======================")

    fmt.Println("YAML:")
    fmt.Println(j.MustToYamlString())
    fmt.Println("======================")

    fmt.Println("TOML:")
    fmt.Println(j.MustToTomlString())
}

// Output:
// JSON:
// {"users":{"array":["John","Ming"],"count":1}}
// ======================
// XML:
// <users><array>John</array><array>Ming</array><count>1</count></users>
// ======================
// YAML:
// users:
//     array:
//       - John
//       - Ming
//     count: 1
//
// ======================
// TOML:
// [users]
//   array = ["John", "Ming"]
//   count = 1.0
```

`gjson` 支持将 `JSON` 转换为其他常见的数据格式，目前支持： `JSON`、 `XML`、 `INI`、 `YAML/YML`、 `TOML`、 `PROPERTIES`、 `Struct` 数据格式之间的相互转换。
