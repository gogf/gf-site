---
title: "Command"
url: "https://goframe.org/en/docs/core/gcmd"
markdown_url: "https://goframe.org/en/docs/core/gcmd.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Core Components"
category: "Core Components / Command Line"
published: "2024-11-24"
updated: "2024-11-27"
description: "The command line management component gcmd in the GoFrame framework. gcmd provides powerful command line management features, including flexible parameter management, custom parsing, multi-level command management, automatic type conversion, parameter validation, reading configuration component parameters, tracing, and automatic generation of command line help information."
keywords: ["GoFrame", "GoFrame Framework", "gcmd", "Command Line Management", "Command Line Parameters", "Command Line Parsing", "Cobra", "Parameter Validation", "Tracing", "Command Line Help"]
---

# Command

## Introduction

Programs need to manage program start entries through command lines, making command line management components one of the core components of the framework. The `GoFrame` framework provides a powerful command line management module, implemented by the `gcmd` component.

**Usage:**

```go
import "github.com/gogf/gf/v2/os/gcmd"
```

**API Documentation:**

[https://pkg.go.dev/github.com/gogf/gf/v2/os/gcmd](https://pkg.go.dev/github.com/gogf/gf/v2/os/gcmd)

## Features

The `gcmd` component has the following notable features:

- Easy to use and powerful
- Flexible command line parameter management
- Support for flexible custom parsing through `Parser`
- Support for multi-level command line management and richer command line information
- Structured input/output management for large-scale command lines using object mode
- Automatic type conversion and validation for structured parameters
- Ability to read data from configuration components in a structured manner
- Automatic generation of command line help information
- Terminal input functionality support

## Comparison with `Cobra`

`Cobra` is a widely used command line management library in `Golang`. The open-source project can be found here: [https://github.com/spf13/cobra](https://github.com/spf13/cobra)

When compared to `Cobra`, the `gcmd` command line component of the `GoFrame` framework shows similarities in basic functions, but with significant differences in parameter management and observability support:

- The `gcmd` component supports structured parameter management with hierarchical object command line management, and method automatic generation without manual definition and parsing of parameter variables by developers.
- The `gcmd` component supports automated parameter type conversion for both basic and complex types.
- The `gcmd` component provides configurable common parameter validation capabilities to enhance parameter maintenance efficiency.
- The `gcmd` component allows reading parameters via configuration components when there are no terminal arguments.
- The `gcmd` component supports tracing to facilitate the transfer of trace information between parent and child processes.

## Documentation

## Directory Index

- [Command - Concepts](https://goframe.org/en/docs/core/gcmd-intro.md): Basic concepts of command line arguments and options in the GoFrame framework, discussing the definition and…
- [Command - Methods](https://goframe.org/en/docs/core/gcmd-funcs.md): Basic functions of the gcmd component in the GoFrame framework, including how to retrieve command line arguments and…
- [Command - Args Parsing](https://goframe.org/en/docs/core/gcmd-parser.md): The command line parsing feature of the GoFrame framework, focusing on the Parser parsing method of the gcmd component.…
- [Command - Object](https://goframe.org/en/docs/core/gcmd-command.md): Manage command line objects and commands using the gcmd library in the GoFrame framework, covering the definition of…
- [Command - Structure](https://goframe.org/en/docs/core/gcmd-struct.md): Structured parameter processing for command line management through the GoFrame framework. Manage parent and child…
- [Command - Interaction](https://goframe.org/en/docs/core/gcmd-scan.md): The gcmd component in the GoFrame framework is used for interacting with users in a terminal environment. It primarily…
- [Command - Tracing](https://goframe.org/en/docs/core/gcmd-tracing.md): Using the command management component of the GoFrame framework for tracing. Through the OpenTelemetry specification,…
