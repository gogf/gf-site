---
title: "General Codec - Data Format"
url: "https://goframe.org/en/docs/components/encoding-gjson-format-converting"
markdown_url: "https://goframe.org/en/docs/components/encoding-gjson-format-converting.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Components"
category: "Components / Encoding & Decoding / 通用编解码-gjson"
published: "2024-11-24"
updated: "2024-11-24"
description: "Data format conversion using the GoFrame framework, including mutual conversion among JSON, XML, YAML, TOML, and other formats, with an example code provided. Using the gjson library, the Must* methods can ensure safe data format conversion."
keywords: ["GoFrame", "GoFrame Framework", "Data Format Conversion", "gjson", "JSON", "XML", "YAML", "TOML", "Codec", "API Documentation"]
---

# General Codec - Data Format

There are many methods for data format conversion, please refer to the API documentation: [https://pkg.go.dev/github.com/gogf/gf/v2/encoding/gjson](https://pkg.go.dev/github.com/gogf/gf/v2/encoding/gjson)

It is important to note that there are some `Must*` conversion methods which ensure conversion to the specified data format, otherwise a `panic` occurs.

Let's look at an example to illustrate.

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

`gjson` supports converting `JSON` to other common data formats, currently supporting mutual conversion among: `JSON`, `XML`, `INI`, `YAML/YML`, `TOML`, `PROPERTIES`, and `Struct` data formats.
