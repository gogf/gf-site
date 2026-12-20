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

- [Type Conversion - Types](https://goframe.org/en/docs/core/gconv-basic.md): A comprehensive guide to basic scalar and primitive slice type conversion in the GoFrame gconv package. Covers…
- [Type Conversion - Map](https://goframe.org/en/docs/core/gconv-map.md): A detailed guide to map conversion functions in GoFrame gconv, covering Map, MapStrStr, Maps/SliceMap, MapToMap, and…
- [Type Conversion - Struct](https://goframe.org/en/docs/core/gconv-struct.md): A detailed guide to struct conversion in GoFrame gconv with Struct and StructTag. Explains v2 conversion rules (includi…
- [Type Conversion - Structs](https://goframe.org/en/docs/core/gconv-structs.md): A detailed guide to batch struct slice conversion in GoFrame using gconv.Structs, gconv.SliceStruct, and…
- [Type Conversion - Scan](https://goframe.org/en/docs/core/gconv-scan.md): A comprehensive guide to gconv.Scan and gconv.ScanWithOptions in GoFrame for automatic type conversion across basic…
- [Type Conversion - Interface](https://goframe.org/en/docs/core/gconv-unmarshal-value.md): A comprehensive guide to custom unmarshalling interfaces in GoFrame gconv. Covers the exported gconv.IUnmarshalValue…
- [Type Conversion - ScanList](https://goframe.org/en/docs/core/gconv-scan-list.md): A comprehensive guide to gconv.ScanList in GoFrame for complex in-memory slice relational binding. Supports binding any…
- [Type Conversion - Dynamic & Pointer](https://goframe.org/en/docs/core/gconv-dynamic-and-ptr.md): A systematic guide to four high-frequency conversion capabilities in GoFrame gconv: dynamic conversion by type name or…
- [Type Conversion - Converter](https://goframe.org/en/docs/core/gconv-converter.md): A comprehensive guide to the gconv.Converter interface and NewConverter constructor introduced in GoFrame v2.9+. Lists…
- [Type Conversion - Custom Type Conversion](https://goframe.org/en/docs/core/gconv-register-converter-func.md): A complete guide to custom type conversion in GoFrame gconv using RegisterTypeConverterFunc for typed pairs and…
- [Type Conversion - Performance](https://goframe.org/en/docs/core/gconv-benchmark.md): Presents benchmark test results for the GoFrame framework's gconv type conversion component. Covers performance across…
