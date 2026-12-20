---
title: "Enums Maintenance"
url: "https://goframe.org/en/docs/cli/gen-enums"
markdown_url: "https://goframe.org/en/docs/cli/gen-enums.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Development Tools"
category: "Development Tools / 代码生成-gen"
published: "2024-11-24"
updated: "2026-12-18"
description: "Use GoFrame CLI's gf gen enums command to parse source code in the specified directory and generate an enum registration Go file (defaulting to internal/packed/packed_enums.go) for OpenAPIv3 documentation and enums validation rules. Powered by AST analysis, it automatically discovers and registers enum definitions at startup, reducing manual maintenance overhead and preventing enum mismatches between code and API docs."
keywords: ["GoFrame", "GoFrame Framework", "gf gen enums", "Enum Maintenance", "OpenAPIv3", "API Documentation", "Enum Values", "Source Code Analysis", "AST Parsing", "packed_enums.go", "gtag", "Command Line Tool", "CLI Tool", "Development Efficiency", "Data Validation", "hack/config.yaml"]
---

# Enums Maintenance

:::tip
This feature is an **experimental feature**, available starting from version `v2.4`.
:::
## Introduction

This command analyzes the source code in the specified directory and generates enum metadata and a `Go` registration file according to conventions, **mainly to improve the maintenance of enum values in `OpenAPIv3` documents**, and also to enable automatic enum validation via the `enums` validation rule.

## Addressed Pain Points

### Pain Points Description

- The issue of not displaying the optional items of enum values in the `API` documentation.
- The difficulty in maintaining enum values in the `API` documentation, and the issue of code and documentation being maintained separately, which reduces collaboration efficiency with callers (especially between frontend and backend).

> For example, in the following API definition, tasks have multiple states which are enum values. Maintaining them manually on the backend is costly and error-prone, easily causing incomplete state enum values.

![](https://goframe.org/markdown/3e2d58612c094dcf26ed2f17371ae482.png)

### Pain Points Resolution

The tool parses source code and generates enum values into a startup package `Go` file (by default `internal/packed/packed_enums.go`), automatically registering and loading enum values via `init()` when the service runs, reducing manual maintenance costs and avoiding omitted enum values.

> For example, in the following API definition, using the tool to maintain enum values improves development efficiency.

![](https://goframe.org/markdown/4f5b0d82a3fa65b8c83fcd3f93a8c02a.png)

## Command Usage

```text
$ gf gen enums -h
USAGE
    gf gen enums [OPTION]

OPTION
    -s, --src        source folder path to be parsed (default: "api")
    -p, --path       output go file path storing enums content (default: "internal/packed/packed_enums.go")
    -x, --prefixes   only exports packages that starts with specified prefixes
    -h, --help       more information about this command

EXAMPLE
    gf gen enums
    gf gen enums -p internal/packed/packed_enums.go
    gf gen enums -p internal/packed/packed_enums.go -s .
    gf gen enums -x github.com/gogf
```

:::tip
If you are using the framework's recommended project scaffold and have the `make` tool installed, you can also use the `make enums` shortcut command.
:::

Parameter Description:

| Name | Required | Default | Description |
| --- | --- | --- | --- |
| `src` | No | `api` | Specify the source code directory path for analysis; defaults to the project's `api` directory |
| `path` | No | `internal/packed/packed_enums.go` | Specify the path for the generated enum registration `Go` file |
| `prefixes` | No | - | Only export enum values for packages whose import paths start with the specified prefixes; supports multiple prefixes |

:::info
This command uses `AST` parsing under the hood to recursively analyze `enums` definitions across dependency packages. If your project has complex dependencies, many `enums` may be generated; when you only care about your own project or specific dependency packages, use the `prefixes` option to export only `enums` matching the specified package path prefixes.
:::

Example of the tool configuration in `yaml` format:

```yaml title="hack/config.yaml"
gfcli:
  gen:
    enums:
      src:  "api"
      path: "internal/packed/packed_enums.go"
      prefixes:
        - github.com/gogf
        - myexample/project
```

## Usage of the Generated File

Running `gf gen enums` generates the enum registration file at `internal/packed/packed_enums.go` by default (which registers global enum metadata via `gtag.SetGlobalEnums` inside `init()`).

To ensure the enum definitions are loaded automatically at startup, anonymously import the package containing the generated file in your project's entry file `main.go`:

```go
import (
	_ "project_module_name/internal/packed"
)
```

:::tip
If you are using the official `GoFrame` standard project scaffold, `main.go` already includes `_ "project_module_name/internal/packed"` by default. Running `gf gen enums` or `make enums` takes effect immediately without modifying `main.go` or creating an extra package. If you customize `-p`/`path` to a different output directory (such as `internal/boot/boot_enums.go`), make sure to anonymously import that custom package path in `main.go`.
:::

## Further Reading

### How to Standardize Enum Values

Please refer to the section: [Golang Enums](https://goframe.org/en/docs/design/enums)

### How to Validate Enum Values

If enum values are standardized and the enum maintenance file is generated with this command, you can use the `enums` rule in parameter validation to validate enum value fields. For specific rule details, please refer to the section: [Data Validation - Rules](https://goframe.org/en/docs/core/gvalid-rules)
