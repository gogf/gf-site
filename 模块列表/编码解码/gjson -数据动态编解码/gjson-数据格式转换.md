---
title: "gjson-数据格式转换"
url: "https://goframe.org/模块列表/编码解码/gjson -数据动态编解码/gjson-数据格式转换"
markdown_url: "https://goframe.org/模块列表/编码解码/gjson -数据动态编解码/gjson-数据格式转换.md"
locale: "zh-Hans"
version: "1.16.x"
section: "文档"
category: "文档"
published: "2024-10-31"
updated: "2024-10-31"
description: "数据格式转换有很多方法，具体请查看接口文档： https://godoc.org/github.com/gogf/gf/encoding/gjson"
---

# gjson-数据格式转换

数据格式转换有很多方法，具体请查看接口文档： [https://godoc.org/github.com/gogf/gf/encoding/gjson](https://godoc.org/github.com/gogf/gf/encoding/gjson)

这里需要注意的是，有一些 `Must*` 转换方法，这些方法保证必须转换为指定的数据格式，否则直接 `panic`。

我们就来一个例子说明即可。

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

`gjson` 支持将 `JSON` 转换为其他常见的数据格式，目前支持： `JSON`、 `XML`、 `INI`、 `YAML/YML`、 `TOML`、 `Struct` 数据格式之间的相互转换。
