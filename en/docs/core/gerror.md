---
title: "Error Handling"
url: "https://goframe.org/en/docs/core/gerror"
markdown_url: "https://goframe.org/en/docs/core/gerror.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Core Components"
category: "Core Components / Error Handling"
published: "2024-11-24"
updated: "2024-11-27"
description: "The GoFrame framework provides powerful error handling capabilities implemented through the gerror component, with all components returning errors accompanied by stack information, allowing developers to quickly pinpoint issues. Using this framework can effectively enhance programming efficiency and application stability."
keywords: ["GoFrame", "GoFrame framework", "error handling", "gerror", "stack information", "developers", "API documentation", "unified error handling", "Go", "programming"]
---

# Error Handling

## Introduction

The `GoFrame` framework offers powerful, rich, and unified error handling capabilities implemented through the `gerror` component. This component is also the unified error handling component of the framework. All components of the framework, if there is an error returned, are accompanied by stack information to facilitate developers in quickly identifying issues.

**Usage**:

```go
import "github.com/gogf/gf/v2/errors/gerror"
```

**API Documentation**:

[https://pkg.go.dev/github.com/gogf/gf/v2/errors/gerror](https://pkg.go.dev/github.com/gogf/gf/v2/errors/gerror)

## Documentation

## Directory Index

- [Error Handling - Methods](https://goframe.org/en/docs/core/gerror-funcs.md): Covers the commonly used error creation and wrapping functions in GoFrame gerror, including New/Newf for creating…
- **[Error Handling - Error Code](https://goframe.org/en/docs/core/gerror-code.md)** (6 docs): Introduces the error code feature and usage of the GoFrame framework's gcode component as a documentation navigation…
- [Error Handling - Stack](https://goframe.org/en/docs/core/gerror-stack.md): In-depth guide to stack tracing and automatic duplicate stack-frame deduplication in the GoFrame gerror component.…
- [Error Handling - Comparison](https://goframe.org/en/docs/core/gerror-comparison.md): Detailed guide to error comparison and type matching in GoFrame gerror, covering Equal and its IEqual interface, Is for…
- [Error Handling - Other Features](https://goframe.org/en/docs/core/gerror-other.md): Detailed guide to advanced features of the GoFrame gerror component, including creating custom error objects with…
- [Error Handling - i18n Support](https://goframe.org/en/docs/core/gerror-i18n.md): Detailed guide to error internationalization support in the GoFrame gerror component (v2.9.8+). Explains how the…
- [Error Handling - Interface Design](https://goframe.org/en/docs/core/gerror-interface.md): A complete reference to all seven public error extension interfaces in GoFrame errors/gerror/gerror.go (IEqual, ICode,…
- [Error Handling - Best Practices](https://goframe.org/en/docs/core/gerror-practice.md): Summarizes key best practices for error handling with GoFrame gerror, focusing on printing stack traces with %+v,…
- [Error Handling - Performance](https://goframe.org/en/docs/core/gerror-benchmark.md): Provides benchmark performance test results for various error handling methods in the GoFrame framework's gerror…
