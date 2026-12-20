---
title: "枚举维护-gen enums"
url: "https://goframe.org/docs/cli/gen-enums"
markdown_url: "https://goframe.org/docs/cli/gen-enums.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "开发工具"
category: "开发工具 / 代码生成-gen"
published: "2024-10-21"
updated: "2026-12-18"
description: "GoFrame框架提供的枚举维护命令工具gf gen enums，通过自动分析指定源码目录生成规范化的枚举值注册Go代码文件（默认输出至internal/packed/packed_enums.go），主要用于完善OpenAPIv3文档中的枚举值展示与参数enums规则校验。该工具借助AST语法树解析技术自动识别和注册枚举值，有效解决代码与API文档脱节、枚举值维护繁琐和遗漏等问题，显著降低手工维护成本，提升前后端协作效率。"
keywords: ["GoFrame", "GoFrame框架", "gf gen enums", "枚举维护", "OpenAPIv3", "API文档", "枚举值", "源码分析", "AST解析", "packed_enums.go", "gtag", "命令行工具", "CLI工具", "开发效率", "数据校验", "hack/config.yaml"]
---

# 枚举维护-gen enums

:::tip
该功能特性为 **实验性特性**，从 `v2.4` 版本开始提供。
:::
## 基本介绍

该命令用于分析指定代码目录源码，按照规范生成枚举值信息以及 `Go` 代码文件，**主要用以完善 `OpenAPIv3` 文档中的枚举值维护**，同时支持在数据校验中使用 `enums` 规则自动校验枚举参数。

## 解决痛点

### 痛点描述

- `API` 文档中枚举值类型参数不展示枚举值可选项的问题。
- `API` 文档中的枚举值维护困难的问题，代码与文档脱离维护的问题，降低了与调用端（特别是前后端）的协作效率。

> 例如，以下接口定义中，任务包含多种状态，这些状态都是枚举值，如果后端手工维护成本比较高，并且容易遗漏状态的维护，造成状态枚举值不完整。

![](https://goframe.org/markdown/3e2d58612c094dcf26ed2f17371ae482.png)

### 痛点解决

通过工具解析源码，将枚举值解析生成到启动包 `Go` 文件中（默认 `internal/packed/packed_enums.go`），在服务运行时通过 `init()` 自动注册加载枚举值，降低手工维护成本，避免枚举值遗漏维护问题。

> 例如，在以下接口定义中，通过工具来维护枚举值，提高了开发效率。

![](https://goframe.org/markdown/4f5b0d82a3fa65b8c83fcd3f93a8c02a.png)

## 命令使用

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
如果使用框架推荐的项目工程脚手架，并且系统安装了 `make` 工具，也可以使用 `make enums` 快捷指令。
:::

参数说明：

| 名称 | 必须 | 默认值 | 含义 |
| --- | --- | --- | --- |
| `src` | 否 | `api` | 指定分析的源码目录路径，默认为项目中的 `api` 目录 |
| `path` | 否 | `internal/packed/packed_enums.go` | 指定生成的枚举值注册 `Go` 代码文件路径 |
| `prefixes` | 否 | - | 仅导出包名前缀匹配指定关键字的枚举值，支持配置多个前缀 |

:::info
该命令底层使用了 `AST` 解析实现，将会递归分析所有依赖包的 `enums` 定义。如果业务项目依赖较复杂，生成的 `enums` 可能会比较多，但绝大部分时候我们只关心自身项目或者个别依赖包的 `enums` 定义，那么这个时候可以使用 `prefixes` 参数来控制只生成特定包名前缀的 `enums`。
:::

工具配置项 `yaml` 格式示例：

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

## 生成文件的使用

执行 `gf gen enums` 命令后，默认会在 `internal/packed/packed_enums.go` 生成枚举注册代码文件（在包 `init()` 函数中调用 `gtag.SetGlobalEnums` 注册全局枚举元数据）。

为使枚举值在程序启动时自动生效，需要在项目入口文件 `main.go` 中匿名引入生成文件所在的包：

```go
import (
	_ "项目模块名/internal/packed"
)
```

:::tip
如果您使用的是 `GoFrame` 官方标准项目脚手架，项目入口文件 `main.go` 已经默认匿名引入了 `_ "项目模块名/internal/packed"`，直接执行 `gf gen enums` 或 `make enums` 即可生效，无需额外手动修改 `main.go` 或新建其他包。如果通过 `-p`/`path` 自定义了其他输出目录（例如 `internal/boot/boot_enums.go`），请确保在 `main.go` 中匿名引入对应的自定义包路径。
:::

## 扩展阅读

### 如何规范定义枚举值

请参考章节：[Golang枚举值管理](https://goframe.org/docs/design/enums)

### 如何对枚举值进行校验

如果规范化定义了枚举值，并且通过命令生成了枚举值维护文件，那么在参数校验中可以使用 `enums` 规则对枚举值字段进行校验，具体规则介绍请参考章节：[数据校验-校验规则](https://goframe.org/docs/core/gvalid-rules)
