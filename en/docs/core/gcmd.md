---
title: "Command"
url: "https://goframe.org/en/docs/core/gcmd"
markdown_url: "https://goframe.org/en/docs/core/gcmd.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Core Components"
category: "Core Components / Command Line"
published: "2024-11-24"
updated: "2026-12-18"
description: "Introduces the gcmd command-line management component of the GoFrame framework, providing structured parameter management, multi-level commands, automatic type conversion, parameter validation, tracing, reading parameters from configuration components, and automatic help generation."
keywords: ["GoFrame", "GoFrame Framework", "gcmd", "Command Line Management", "Command Line Arguments", "Command Line Parsing", "Cobra", "Parameter Validation", "Tracing", "Command Line Help"]
---

# Command

## Introduction

Programs need to manage their startup entry points through the command line, making command-line management one of the core components of the framework. The GoFrame framework provides a powerful command-line management module, implemented by the `gcmd` component.

**Usage:**

```go
import "github.com/gogf/gf/v2/os/gcmd"
```

**API Documentation:**

[https://pkg.go.dev/github.com/gogf/gf/v2/os/gcmd](https://pkg.go.dev/github.com/gogf/gf/v2/os/gcmd)

## Features

The `gcmd` component provides the following notable features:

- Easy to use and powerful
- Flexible command-line parameter management
- Supports flexible custom command-line parsing via `Parser`
- Supports multi-level command-line management with richer command-line metadata
- Supports object-mode structured input/output for managing large sets of commands
- Supports automatic type conversion and automatic validation for structured parameters
- Supports reading structured parameter data from configuration components
- Supports automatic generation of command-line help information
- Supports interactive terminal input

## Comparison with `Cobra`

`Cobra` is a widely used command-line management library in Golang. Open-source repository: [https://github.com/spf13/cobra](https://github.com/spf13/cobra)

Compared with `Cobra`, the GoFrame framework's `gcmd` command-line component offers similar basic functionality, but differs significantly in parameter management and observability support:

- The `gcmd` component supports structured parameter management, hierarchical object-based command management, and automatic command generation from methods, eliminating the need for developers to manually define and parse parameter variables.
- The `gcmd` component supports automatic parameter type conversion for both primitive and complex types.
- The `gcmd` component supports configurable common parameter validation capabilities to improve parameter maintenance efficiency.
- The `gcmd` component supports reading parameters via the configuration component when no terminal arguments are provided.
- The `gcmd` component supports tracing, making it easy to propagate trace information between parent and child processes.

## Related Documentation

## Directory Index

- [Command - Concepts](https://goframe.org/en/docs/core/gcmd-intro.md): Systematic introduction to command-line Arguments and Options in GoFrame gcmd component, explaining argument ordering,…
- [Command - Methods](https://goframe.org/en/docs/core/gcmd-funcs.md): Comprehensive overview of package-level basic functions and context key constants in GoFrame gcmd, covering Init for…
- [Command - Args Parsing](https://goframe.org/en/docs/core/gcmd-parser.md): Detailed guide to the Parser in GoFrame gcmd component, covering Parse, ParseArgs, ParserFromCtx, and MarshalJSON…
- [Command - Object](https://goframe.org/en/docs/core/gcmd-command.md): Comprehensive guide to the Command object in GoFrame gcmd component, covering Command and Argument struct definitions,…
- [Command - Structure](https://goframe.org/en/docs/core/gcmd-struct.md): In-depth guide to object-oriented and structured command-line parameter management in GoFrame gcmd, covering…
- [Command - Interaction](https://goframe.org/en/docs/core/gcmd-scan.md): Detailed guide to terminal interaction in GoFrame gcmd component, explaining the Scan and Scanf function signatures,…
- [Command - Tracing](https://goframe.org/en/docs/core/gcmd-tracing.md): A detailed introduction to the cross-process tracing feature of the GoFrame framework's command management component.…
