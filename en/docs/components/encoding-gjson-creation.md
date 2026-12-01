---
title: "General Codec - Creation"
url: "https://goframe.org/en/docs/components/encoding-gjson-creation"
markdown_url: "https://goframe.org/en/docs/components/encoding-gjson-creation.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Components"
category: "Components / Encoding & Decoding / 通用编解码-gjson"
published: "2024-11-24"
updated: "2024-11-24"
description: "Using the gjson module of the GoFrame framework to create JSON objects. Supports multiple data formats such as JSON and XML, and provides New and Load* methods for users to call. Demonstrates methods for creating JSON objects from JSON, XML, and struct objects with sample code to help developers understand and apply."
keywords: ["GoFrame", "GoFrame Framework", "gjson", "Object Creation", "JSON", "XML", "Data Format", "Struct Objects", "Go Development", "Data Parsing"]
---

# General Codec - Creation

The `gjson` module not only supports creating `Json` objects from the basic `JSON` data format but also supports creating `Json` objects from common data formats. Supported data formats include: `JSON`, `XML`, `INI`, `YAML`, `TOML`, `PROPERTIES`. Additionally, it also supports creating `Json` objects directly from `struct` objects.

The commonly used methods for object creation are `New` and `Load*`. For more methods, please refer to the interface documentation: [https://pkg.go.dev/github.com/gogf/gf/v2/encoding/gjson](https://pkg.go.dev/github.com/gogf/gf/v2/encoding/gjson)

### Creating with the `New` Method

#### Creating from `JSON` Data

```go
jsonContent := `{"name":"john", "score":"100"}`
j := gjson.New(jsonContent)
fmt.Println(j.Get("name"))
fmt.Println(j.Get("score"))
// Output:
// john
// 100
```

#### Creating from `XML` Data

```go
jsonContent := `<?xml version="1.0" encoding="UTF-8"?><doc><name>john</name><score>100</score></doc>`
j := gjson.New(jsonContent)
// Note that there's root node in the XML content.
fmt.Println(j.Get("doc.name"))
fmt.Println(j.Get("doc.score"))
// Output:
// john
// 100
```

#### Creating from a `Struct` Object

```go
type Me struct {
    Name  string `json:"name"`
    Score int    `json:"score"`
}
me := Me{
    Name:  "john",
    Score: 100,
}
j := gjson.New(me)
fmt.Println(j.Get("name"))
fmt.Println(j.Get("score"))
// Output:
// john
// 100
```

#### Custom `Struct` Conversion Tags

```go
type Me struct {
    Name  string `tag:"name"`
    Score int    `tag:"score"`
    Title string
}
me := Me{
    Name:  "john",
    Score: 100,
    Title: "engineer",
}
// The parameter <tags> specifies custom priority tags for struct conversion to map,
// multiple tags joined with char ','.
j := gjson.NewWithTag(me, "tag")
fmt.Println(j.Get("name"))
fmt.Println(j.Get("score"))
fmt.Println(j.Get("Title"))
// Output:
// john
// 100
// engineer
```

### Creating with the `Load*` Method

The most commonly used methods are `Load` and `LoadContent`, the former reads from a file path, and the latter creates a `Json` object from given content. The methods automatically recognize the data format internally, and automatically parse and convert them to `Json` objects.

#### Creating with the `Load` Method

1. `JSON` File

```go
    jsonFilePath := gtest.DataPath("json", "data1.json")
    j, _ := gjson.Load(jsonFilePath)
    fmt.Println(j.Get("name"))
    fmt.Println(j.Get("score"))
```

2. `XML` File

```go
    jsonFilePath := gtest.DataPath("xml", "data1.xml")
    j, _ := gjson.Load(jsonFilePath)
    fmt.Println(j.Get("doc.name"))
    fmt.Println(j.Get("doc.score"))
```

#### Creating with `LoadContent`

```go
jsonContent := `{"name":"john", "score":"100"}`
j, _ := gjson.LoadContent(jsonContent)
fmt.Println(j.Get("name"))
fmt.Println(j.Get("score"))
// Output:
// john
// 100
```
