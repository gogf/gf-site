---
title: "工具帮助-help"
url: "https://goframe.org/docs/cli/help"
markdown_url: "https://goframe.org/docs/cli/help.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "开发工具"
category: "开发工具"
published: "2024-10-21"
updated: "2026-12-18"
description: "GoFrame 框架命令行工具 gf 的帮助命令与全局选项完整使用指南，详细介绍通过 gf -h 查看工具顶层帮助输出的方法。文档覆盖 gf cli v2.10.6 全部 14 个顶层子命令以及跳过确认提示、查看版本、开启详细调试日志、查看帮助等全局通用选项说明，并演示如何使用 gf [COMMAND] -h 及多级子命令（如 gf gen -h、gf gen dao -h、gf tpl parse -h）快速查阅每个命令的用法、参数、配置与示例。"
keywords: ["GoFrame", "GoFrame框架", "CLI工具", "gf命令", "工具帮助", "帮助文档", "gf -h", "全局选项", "多级子命令", "调试模式", "跳过确认", "版本查看", "命令行工具", "开发工具", "gf gen", "gf tpl"]
---

# 工具帮助-help

## 使用方式

- 查看顶层所有子命令与全局选项：`gf -h` 或 `gf --help`
- 查看指定子命令帮助信息：`gf [COMMAND] -h` 或 `gf [COMMAND] --help`
- 查看多级子命令帮助信息：`gf [COMMAND] [SUBCOMMAND] -h`

:::tip
当 `gf` 工具已安装到系统路径后，直接无参数执行 `gf` 也会打印顶层帮助信息；对于仅作为子命令分组的父命令（如 `gf gen`、`gf tpl`），不带子命令直接执行同样会输出其帮助信息。任何不确定的参数用法，优先使用 `-h` 查看本地内置帮助即可。
:::

## 顶层帮助输出

以下为 `gf cli v2.10.6` 执行 `gf -h` 的完整输出，包含全部 `14` 个顶层子命令与全局选项：

```text
$ gf -h
USAGE
    gf COMMAND [OPTION]

COMMAND
    up         upgrade GoFrame version/tool to latest one in current project
    env        show current Golang environment variables
    fix        auto fixing codes after upgrading to new GoFrame version
    run        running go codes with hot-compiled-like feature
    gen        automatically generate go files for dao/do/entity/pb/pbentity
    tpl        template parsing and building commands
    init       create and initialize an empty GoFrame project
    pack       packing any file/directory to a resource file, or a go file
    build      cross-building go project for lots of platforms
    docker     build docker image for current GoFrame project
    install    install gf binary to system (might need root/admin permission)
    version    show version information of current binary
    doc        download https://pages.goframe.org/ to run locally
    agents     link local AI coding-agent paths to .agents and AGENTS.md

OPTION
    -y, --yes        all yes for all command without prompt ask
    -v, --version    show version information of current binary
    -d, --debug      show internal detailed debugging information
    -h, --help       more information about this command

ADDITIONAL
    Use "gf COMMAND -h" for details about a command.
```

## 全局通用选项

以下选项定义在 `gf` 顶层命令中，可用于控制工具的全局行为：

| 选项 | 短选项 | 说明 |
| --- | --- | --- |
| `--yes` | `-y` | 跳过交互确认提示，自动以默认/确认项继续执行（例如 `gf install -y`、`gf pack -y`、`gf init -y`）。在子命令中使用时建议传入短选项 `-y`（或设置环境变量 `GF_CLI_ALL_YES=1`）。 |
| `--version` | `-v` | 查看当前 `gf` 二进制工具及当前项目的版本信息，效果等价于执行 [版本查看-version](https://goframe.org/docs/cli/version)（`gf version`）。 |
| `--debug` | `-d` | 开启内部详细调试日志输出，用于排查命令执行异常或查看内部执行细节。在子命令中开启 `CLI` 日志调试输出时，建议显式传入 `--debug`（或 `--gf.debug`），详见 [调试模式](https://goframe.org/docs/core/debugging)。 |
| `--help` | `-h` | 显示当前命令或子命令的详细帮助信息，包括用法（`USAGE`）、子命令（`COMMAND`）、参数（`ARGUMENT`）、选项（`OPTION`）及示例（`EXAMPLE`）。 |

## 多级子命令帮助查询

部分命令（如 `gen`、`tpl`）包含二级子命令，可以在任意层级末尾追加 `-h` 或 `--help` 逐层查看帮助信息：

```bash
# 查看 gen 命令下的所有代码生成子命令
gf gen -h

# 查看 gen dao 子命令的完整参数、配置项与示例
gf gen dao -h

# 查看 tpl parse 子命令的完整参数与示例
gf tpl parse -h
```

以 `gf gen -h` 为例，输出如下：

```text
$ gf gen -h
USAGE
    gf gen COMMAND [OPTION]

COMMAND
    dao         automatically generate go files for dao/do/entity
    enums       parse go files in current project and generate enums go file
    ctrl        parse api definitions to generate controller/sdk go files
    pb          parse proto files and generate protobuf go files
    pbentity    generate entity message files in protobuf3 format
    service     parse struct and associated functions from packages to generate service go file

OPTION
    -h, --help  more information about this command

DESCRIPTION
    The "gen" command is designed for multiple generating purposes.
    It's currently supporting generating go files for ORM models, protobuf and protobuf entity files.
    Please use "gf gen dao -h" for specified type help.
```
