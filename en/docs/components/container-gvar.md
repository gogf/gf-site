---
title: "Generic"
url: "https://goframe.org/en/docs/components/container-gvar"
markdown_url: "https://goframe.org/en/docs/components/container-gvar.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Components"
category: "Components / Data Structures / 泛型类型-gvar"
published: "2024-11-24"
updated: "2024-11-27"
description: "The gvar type in the GoFrame framework is a runtime generic implementation designed to enhance development convenience and efficiency. gvar supports built-in data type conversion and can serve as an alternative to interface{}, with its concurrency-safe feature making it excellent in scenarios requiring frequent data conversion. Additionally, it introduces the usage of gvar types and related interface documentation."
keywords: ["GoFrame", "GoFrame Framework", "gvar", "Generic Type", "Runtime Generics", "Concurrent Safe", "Data Type Conversion", "g.Var", "Development Efficiency"]
---

# Generic

## Introduction

`gvar` is a **runtime generic** implementation that enhances development convenience and efficiency with minimal runtime overhead. It supports various built-in data type conversions and can be used as an alternative to the `interface{}` type. This type supports concurrency safety toggles.
:::tip
The framework also provides the `g.Var` data type, which is essentially an alias for the `gvar.Var` data type.
:::
**Usage Scenarios**:

Scenarios where `interface{}` is used, various data formats that are not fixed, or scenarios that require frequent data type conversion.

**Usage**:

```go
import "github.com/gogf/gf/v2/container/gvar"
```

**Interface Documentation**:

[https://pkg.go.dev/github.com/gogf/gf/v2/container/gvar](https://pkg.go.dev/github.com/gogf/gf/v2/container/gvar)

## Documentation

## Directory Index

- [Generic - Usage](https://goframe.org/en/docs/components/container-gvar-example.md): When using the GoFrame framework, utilize the gvar.Var container for the basic usage of generic types, including basic…
- [Generic - Methods](https://goframe.org/en/docs/components/container-gvar-funcs.md): Common methods in the GoFrame framework, including operations such as creating new variables, cloning variables,…
- [Generic - Precautions](https://goframe.org/en/docs/components/container-gvar-notice.md): Precautions for using generic types in the GoFrame framework. Although generics improve development convenience, they…
