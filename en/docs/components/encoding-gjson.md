---
title: "General Codec"
url: "https://goframe.org/en/docs/components/encoding-gjson"
markdown_url: "https://goframe.org/en/docs/components/encoding-gjson.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Components"
category: "Components / Encoding & Decoding / 通用编解码-gjson"
published: "2024-11-24"
updated: "2024-11-27"
description: "The gjson module in the GoFrame framework provides powerful data encoding and parsing capabilities, supporting the mutual conversion of multiple data formats, including JSON, XML, INI, YAML, TOML, etc. The gjson module is especially suitable for scenarios that require data hierarchy retrieval and dynamic creation or modification of data objects. It also supports runtime data modification, making it an ideal choice for building websites."
keywords: ["GoFrame", "GoFrame framework", "gjson", "data encoding", "data parsing", "data format conversion", "JSON", "XML", "dynamic creation", "data hierarchy retrieval"]
---

# General Codec

The `gjson` module implements powerful data encoding/parsing functions, supporting data hierarchy retrieval, dynamic creation and modification of `Json` objects, and features such as parsing and conversion of common data formats.

Features:

1. Supports data hierarchy retrieval;
2. Supports runtime data modification;
3. Supports dynamic creation of hierarchical data structures and conversion to supported data formats;
4. Supports conversion among `JSON`, `XML`, `INI`, `YAML/YML`, `TOML`, `PROPERTIES`, `Struct` data formats;
:::info
Note that the `gjson` package supports reading, writing, and conversion of multiple data formats, not limited to the `json` format.
:::
## **Usage**:

```go
import "github.com/gogf/gf/v2/encoding/gjson"
```

**API Documentation**:

[https://pkg.go.dev/github.com/gogf/gf/v2/encoding/gjson](https://pkg.go.dev/github.com/gogf/gf/v2/encoding/gjson)

## Documentation

## Directory Index

- [General Codec - Creation](https://goframe.org/en/docs/components/encoding-gjson-creation.md): Using the gjson module of the GoFrame framework to create JSON objects. Supports multiple data formats such as JSON and…
- [General Codec - Nested Visiting](https://goframe.org/en/docs/components/encoding-gjson-nested-visiting.md): Using gjson for hierarchical access in the GoFrame framework, accessing unknown data structures through flexible…
- [General Codec - Struct](https://goframe.org/en/docs/components/encoding-gjson-struct-converting.md): Using the Struct method in the GoFrame framework to convert JSON data into a specified data format or object. The…
- [General Codec - Dynamic Creation and Modification](https://goframe.org/en/docs/components/encoding-gjson-dynamic-creating-and-editing.md): Using gjson in the GoFrame framework for dynamic data creation and modification. gjson not only parses and retrieves…
- [General Codec - Data Format](https://goframe.org/en/docs/components/encoding-gjson-format-converting.md): Data format conversion using the GoFrame framework, including mutual conversion among JSON, XML, YAML, TOML, and other…
- [General Codec - Methods](https://goframe.org/en/docs/components/encoding-gjson-funcs.md): Various methods for general encoding and decoding using the GoFrame framework, including the creation of Json objects,…
- [General Codec - FAQ](https://goframe.org/en/docs/components/encoding-gjson-faq.md): The potential issue of loss of large number precision when handling JSON data with the GoFrame framework, along with…
