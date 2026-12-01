---
title: "Type Conversion"
url: "https://goframe.org/en/docs/core/gconv"
markdown_url: "https://goframe.org/en/docs/core/gconv.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Core Components"
category: "Core Components / Type Conversion"
published: "2024-11-24"
updated: "2024-11-27"
description: "The gconv package in the GoFrame framework provides efficient type conversion functionality, supporting conversion from common data types to specified types, and can convert any type to a struct object. gconv extensively uses assertion, effectively enhancing program performance, making it an ideal choice for developers to achieve type conversion."
keywords: ["GoFrame", "GoFrame Framework", "Type Conversion", "gconv", "Efficient Conversion", "Struct Conversion", "Data Types", "Programming Efficiency", "API Documentation", "Seamless Conversion"]
---

# Type Conversion

## Introduction

The `GoFrame` framework provides a very powerful and easy-to-use type conversion package `gconv`, which can convert common data types into specified data types, seamlessly converting between common basic data types, and also supports conversion of any type to a `struct` object. Since the `gconv` module internally prioritizes the use of assertions over reflection, the execution efficiency is very high.

**Notes:**

The primary goal of the `gconv` package is to provide simple and efficient type conversion functionality. Developers should be aware of the input parameters for the conversion and the current business scenario being used. If some methods fail to convert, the method will not return the reason for the error, nor will it cause a `panic`, but will directly return the value after the conversion fails. Therefore, developers often need to comprehensively judge the correctness of the result based on the return value and the current business scenario.

**Usage:**

```go
import "github.com/gogf/gf/v2/util/gconv"
```

**API Documentation**:

[https://pkg.go.dev/github.com/gogf/gf/v2/util/gconv](https://pkg.go.dev/github.com/gogf/gf/v2/util/gconv)

**Method List:**

The method list may lag behind the code, please refer to the API documentation for details.

## Documentation

## Directory Index

- [Type Conversion - Types](https://goframe.org/en/docs/core/gconv-basic.md): The method of common basic type conversion using the GoFrame framework. Focuses on the application of the gconv package…
- [Type Conversion - Map](https://goframe.org/en/docs/core/gconv-map.md): Use the gconv.Map method in the GoFrame framework for type conversion, including converting any map or struct/*struct…
- [Type Conversion - Struct](https://goframe.org/en/docs/core/gconv-struct.md): Using the gconv module of GoFrame for struct conversion, including mapping from various data types to structs,…
- [Type Conversion - Structs](https://goframe.org/en/docs/core/gconv-structs.md): Type conversion methods in the GoFrame framework, focusing on using the Structs method for the conversion of struct…
- [Type Conversion - Scan](https://goframe.org/en/docs/core/gconv-scan.md): Learn how to use the powerful Scan method in the GoFrame framework to automatically convert arbitrary parameters into…
- [Type Conversion - Interface](https://goframe.org/en/docs/core/gconv-unmarshal-value.md): Use the gconv module in the GoFrame framework for type conversions, especially custom conversions through the…
- [Type Conversion - Performance](https://goframe.org/en/docs/core/gconv-benchmark.md): A detailed introduction and analysis of the basic type conversion usage in the GoFrame framework through performance…
- [Type Conversion - Converter](https://goframe.org/en/docs/core/gconv-converter.md): Implement rigorous type conversion using the gconv.Converter interface in the GoFrame framework, supporting error…
- [Type Conversion - Custom Type Conversion](https://goframe.org/en/docs/core/gconv-register-converter-func.md): GoFrame custom type conversion provides flexible mechanisms for implementing conversions between complex data types,…
