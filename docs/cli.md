---
title: "开发工具"
url: "https://goframe.org/docs/cli"
markdown_url: "https://goframe.org/docs/cli.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "开发工具"
category: "开发工具"
published: "2024-10-21"
updated: "2026-12-21"
description: "GoFrame 框架提供了功能强大的 gf 命令行开发辅助工具，是框架工程生态的重要组成部分。工具涵盖项目初始化、代码生成、自动编译、交叉编译、资源打包、Docker 镜像构建、模板解析、离线文档服务、AI 编码助手链接、Golang 环境变量查看、框架一键升级与兼容修复等 14 个核心子命令，全面支持命令行参数与 hack/config.yaml 配置文件两种配置方式及调试模式，助力团队规范高效地推进工程开发。"
keywords: ["GoFrame", "GoFrame框架", "gf命令行工具", "开发工具", "CLI工具", "框架设计规范", "命令行参数", "配置文件", "调试模式", "代码生成", "交叉编译", "自动编译", "模板解析", "离线文档", "编码助手", "环境变量"]
---

# 开发工具

`GoFrame` 框架提供了功能强大的 `gf` 命令行开发辅助工具，是框架发展的一个重要组成部分，工具源码地址：

- [https://github.com/gogf/gf/tree/master/cmd/gf](https://github.com/gogf/gf/tree/master/cmd/gf)

工具安装请参考 [工具安装-install](https://goframe.org/docs/cli/install) 或源码仓库页面。安装成功后，可以通过 `gf` 或者 `gf -h` 查看所有支持的命令；具体子命令可通过 `gf COMMAND -h` 查看更详细的使用帮助信息，例如：`gf gen -h`。

## 工具职责

1. 简化工程开发，提高开发效率；
2. 支持框架工程设计规范准确落地。

## 注意事项

1. 部分命令需要您先安装好 `Golang` 基础开发环境，环境安装具体请参考 [环境安装](https://goframe.org/docs/install-go/index) 章节。
2. 最新的 `CLI` 工具版本会随最新框架版本同步发布。

## 配置支持

**工具的所有命令均同时支持命令行及配置文件配置参数，以提高易用性。当给定命令行参数时优先读取命令行参数，如果命令行参数不存在时，自动读取配置文件中对应的参数名称。**

配置文件路径优先查找当前目录下的 `hack` 目录（`hack/config.yaml`），其次按照框架默认的配置路径检索配置文件。框架默认的配置文件检索路径请参考章节：[配置管理-文件配置](https://goframe.org/docs/core/gcfg-file)。

配置文件的格式示例：

```yaml
# GoFrame CLI tool configuration.
gfcli:
  gen:
    dao:
    - link:            "mysql:root:12345678@tcp(127.0.0.1:3306)/test"
      tables:          "user"
      removePrefix:    "gf_"
      descriptionTag:  true
      noModelComment:  true

  docker:
    build: "-a amd64 -s linux -p temp"
    tagPrefixes:
    - ccr.ccs.tencentyun.com/xxx
    - hkccr.ccs.tencentyun.com/xxx
    - sgccr.ccs.tencentyun.com/xxx
```

注意以上配置示例仅供参考，具体配置项请参考对应命令的文档与帮助说明。

## 工具调试

当在工具的使用中遇到问题时，可以尝试打开工具的调试模式以获取更详细的执行日志信息。通过 `-d`/`--debug` 命令行选项即可开启调试模式，例如：

```bash
gf build main.go --debug
```

由于 `gf` 工具本身也是基于 `GoFrame` 框架开发，调试信息的开启方式与框架保持一致，更详细的介绍请参考文档：[调试模式](https://goframe.org/docs/core/debugging)。

## 命令总览

当前帮助文档以 `gf cli v2.10.7` 版本为例进行介绍，最新详细选项请以本地执行的命令行帮助信息为准。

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
    doc        download https://pages.goframe.org/ documentation with an interactive wizard
    agents     link local AI coding-agent paths to .agents and AGENTS.md

OPTION
    -y, --yes        all yes for all command without prompt ask
    -v, --version    show version information of current binary
    -d, --debug      show internal detailed debugging information
    -h, --help       more information about this command

ADDITIONAL
    Use "gf COMMAND -h" for details about a command.
```

### 命令导航

| 命令 | 文档章节 | 功能简介 |
| --- | --- | --- |
| `gf install` | [工具安装-install](https://goframe.org/docs/cli/install) | 将 `gf` 二进制安装到系统路径（可能需要管理员权限） |
| `gf version` | [版本查看-version](https://goframe.org/docs/cli/version) | 查看当前 `gf` 工具版本及运行环境详情 |
| `gf up` | [框架升级-up](https://goframe.org/docs/cli/up) | 一键升级当前项目中的 `GoFrame` 框架依赖及 `CLI` 工具 |
| `gf init` | [项目创建-init](https://goframe.org/docs/cli/init) | 创建并初始化空的 `GoFrame` 单仓库/大仓项目脚手架 |
| `gf build` | [交叉编译-build](https://goframe.org/docs/cli/build) | 多平台、多架构交叉编译项目并注入内置构建变量 |
| `gf gen` | [代码生成-gen](https://goframe.org/docs/cli/gen) | 自动生成 `dao`/`do`/`entity`/`ctrl`/`service`/`pb`/`pbentity`/`enums` 等代码 |
| `gf run` | [自动编译-run](https://goframe.org/docs/cli/run) | 监听 `.go` 文件变更自动编译并重启程序（类热编译体验） |
| `gf pack` | [资源打包-pack](https://goframe.org/docs/cli/pack) | 将任意文件或目录打包为二进制资源文件或 `Go` 源码文件 |
| `gf docker` | [镜像编译-docker](https://goframe.org/docs/cli/docker) | 为当前 `GoFrame` 项目构建并推送 `Docker` 镜像 |
| `gf fix` | [兼容修复-fix](https://goframe.org/docs/cli/fix) | 升级到新版本 `GoFrame` 后自动修复代码不兼容变更 |
| `gf -h` | [工具帮助-help](https://goframe.org/docs/cli/help) | 查看 `gf` 命令行工具及各子命令的详细帮助信息 |
| `gf tpl` | [模板解析-tpl](https://goframe.org/docs/cli/tpl) | 基于 `gview` 模板引擎解析与构建单文件或目录模板 |
| `gf doc` | [文档下载-doc](https://goframe.org/docs/cli/doc) | 交互式下载中文/英文/双语官方静态文档并在本地启动离线 `HTTP` 文档服务 |
| `gf agents` | [编码助手-agents](https://goframe.org/docs/cli/agents) | 将本地 `AI` 编码助手配置路径软链至 `.agents` 与 `AGENTS.md` |
| `gf env` | [环境变量-env](https://goframe.org/docs/cli/env) | 以表格形式展示当前 `Golang` 环境变量信息 |

## 相关文档

## 目录导航

- [工具安装-install](https://goframe.org/docs/cli/install.md)：GoFrame 框架命令行工具 gf 的安装指南，介绍预编译二进制文件下载安装与通过 go install 从源码编译安装两种方式，涵盖 macOS、Linux 与 Windows 平台。详细说明 install 命令将二进制安装到系统环…
- [版本查看-version](https://goframe.org/docs/cli/version.md)：GoFrame 框架命令行工具的版本信息查看命令使用指南，通过 gf -v 或 gf version 快速查看当前本地运行环境、项目依赖与 gf 二进制工具自身的详细版本信息。输出结果包含环境详情（当前 Go 编译器版本以及自动解析 go…
- [框架升级-up](https://goframe.org/docs/cli/up.md)：GoFrame CLI 工具提供的 gf up 命令从 v2.3 版本开始支持一键升级当前项目中的 GoFrame 主框架及社区组件依赖至最新版本，并可选同步升级 gf CLI 工具及自动执行代码兼容修复。支持通过…
- [项目创建-init](https://goframe.org/docs/cli/init.md)：GoFrame 框架提供的项目初始化命令工具，通过 gf init 快速创建标准化的 GoFrame 项目脚手架。从 v2 版本开始，内置模板已打包至二进制文件中，支持 SingleRepo 单仓、MonoRepo 大仓及…
- [交叉编译-build](https://goframe.org/docs/cli/build.md)：GoFrame CLI 工具提供的 gf build 命令是 go build 的强大封装，专为多平台多架构交叉编译而设计。该命令支持在编译时自动嵌入 Go 版本、GoFrame 版本、Git Commit、编译时间以及编译版本号…
- **[代码生成-gen(🔥重点🔥)](https://goframe.org/docs/cli/gen.md)** (7 篇)：GoFrame框架CLI工具的核心代码生成功能模块，从v2版本开始提供自动化代码生成能力，涵盖dao/do/entity数据模型生成、protobuf协议编译、pbentity实体生成、接口控制器与SDK生成、业务服务接口生成以及枚举值维…
- [自动编译-run](https://goframe.org/docs/cli/run.md)：GoFrame CLI 工具提供的 gf run 命令用于以类热编译方式自动编译并运行 Go 程序。该命令默认递归监听当前工作目录中的 .go 文件变更（写入、创建、删除、重命名），自动防抖后重新编译并重启进程，退出时自动清理临时二进制文…
- [资源打包-pack](https://goframe.org/docs/cli/pack.md)：GoFrame 框架提供的资源打包命令工具，通过 gf pack 将项目中的任意文件或目录（如静态资源、模板文件、配置文件等）打包为二进制资源文件或 Go 源码文件，便于随可执行文件一同发布。文档详细说明参数与选项含义、DST 为 .go…
- [镜像编译-docker](https://goframe.org/docs/cli/docker.md)：GoFrame CLI 工具提供的 gf docker 命令用于将 GoFrame 项目打包为 Docker 镜像并支持自动推送至单个或多个镜像仓库。自 v2.5 版本起默认不执行二进制编译（仅在显式配置 -b/--build 且入口文件…
- [兼容修复-fix](https://goframe.org/docs/cli/fix.md)：GoFrame CLI 工具提供的 gf fix 命令用于自动修复 GoFrame 版本升级过程中的代码兼容性问题。该命令从 v2.3 版本开始提供，默认自动读取项目 go.mod 检测当前 GoFrame 版本（也可通过…
- [文档下载-doc](https://goframe.org/docs/cli/doc.md)：GoFrame命令行工具的文档下载命令，通过gf doc将pages.goframe.org官方文档下载到本地并启动本地HTTP服务离线阅读。支持中文、英文、中英双语，支持最新版本与历史版本快照，支持lite按语言下载与full完整下载两…
- [工具帮助-help](https://goframe.org/docs/cli/help.md)：GoFrame 框架命令行工具 gf 的帮助命令与全局选项完整使用指南，详细介绍通过 gf -h 查看工具顶层帮助输出的方法。文档覆盖 gf cli v2.10.6 全部 14 个顶层子命令以及跳过确认提示、查看版本、开启详细调试日志、查…
- [模板解析-tpl](https://goframe.org/docs/cli/tpl.md)：GoFrame CLI 工具提供的 gf tpl 命令基于框架内置的 gview 模板引擎，支持对单个模板文件或整个模板目录进行多格式变量解析与产物生成。通过 gf tpl parse 子命令，开发者可加载 JSON、XML、YAML、T…
- [编码助手-agents](https://goframe.org/docs/cli/agents.md)：GoFrame CLI 工具自 v2.10.4 版本起提供 gf agents 命令，用于将 Claude Code、Cursor、Codex、Gemini CLI、Antigravity、Windsurf、Trae、Qwen Code、…
- [环境变量-env](https://goframe.org/docs/cli/env.md)：GoFrame CLI 工具提供的 gf env 命令封装了原生 go env 命令，并基于 tablewriter 将当前 Golang 环境变量格式化为对齐清晰的 ASCII 表格输出。自 GoFrame v2.10.0（#4635）…
