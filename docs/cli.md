---
title: "开发工具"
url: "https://goframe.org/docs/cli"
markdown_url: "https://goframe.org/docs/cli.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "开发工具"
category: "开发工具"
published: "2024-10-21"
updated: "2026-02-11"
description: "GoFrame框架提供的功能强大的gf命令行开发辅助工具，是框架生态的重要组成部分。工具旨在简化工程开发流程、提高开发效率，并且支持框架工程设计规范准确落地。工具提供包括项目初始化、代码生成、自动编译、跨平台构建、框架升级等丰富功能。所有命令同时支持命令行参数和配置文件两种参数配置方式，提高易用性。工具版本与框架最新版本保持同步，需要Golang开发环境支持，遇到问题时可开启调试模式获取详细执行日志。"
keywords: ["GoFrame", "GoFrame框架", "gf命令行工具", "开发工具", "CLI工具", "框架设计规范", "命令行参数", "配置文件", "调试模式", "代码生成"]
---

# 开发工具

`GoFrame` 框架提供了功能强大的 `gf` 命令行开发辅助工具，是框架发展的一个重要组成部分，工具地址：

- [https://github.com/gogf/gf/tree/master/cmd/gf](https://github.com/gogf/gf/tree/master/cmd/gf)

工具安装请参考仓库页面。工具安装成功后，可以通过 `gf` 或者 `gf -h` 查看所有支持的命令。复杂的命令可以通过 `gf COMMAND -h` 查看更详细的使用帮助信息，例如： `gf gen -h`。

## 工具职责

1. 简化工程开发，提高开发效率
2. 支持框架工程设计规范准确落地

## 注意事项

1. 部分命令需要您先安装好 `Golang` 基础的开发环境，环境安装具体请参考 [环境安装](https://goframe.org/docs/install-go/index) 章节。
2. 最新的 `CLI` 工具版本会随着最新的框架版本走。

## 配置支持

**工具的所有命令均同时支持命令行及配置文件配置参数，以提高易用性。当给定命令行参数时优先读取命令行参数，如果命令行参数不存在时，自动读取配置文件中对应的参数名称。**

配置文件路径优先查找当前目录下的 `hack` 目录（ `hack/config.yaml`），其次按照框架默认的配置路径检索配置文件。框架默认的配置文件检索路径请参考章节： [配置管理-文件配置](https://goframe.org/docs/core/gcfg-file)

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

注意以上配置示例仅供参考，具体配置项请参考具体命令帮助。

## 工具调试

当在工具的使用中遇到问题时，可以尝试打开工具的调试模式获得更详细的工具执行日志信息，打开工具调试模式可以通过 `debug` 命令行选项开启，例如：

```bash
gf build main.go --debug
```

由于 `gf` 工具也是使用 `GoFrame` 框架开发，因此调试信息的开启也是同框架方式一致，更详细的介绍请参考框架介绍文档： [调试模式](https://goframe.org/docs/core/debugging)

## 命令总览

当前帮助文档以 `gf cli v2.0.0` 版本为例进行简单的介绍，详细的介绍信息请查看命令行帮助信息。本章内容信息可能会有滞后，最新的具体详细介绍请查看工具帮助信息。

```text
$ gf
USAGE
   gf COMMAND [OPTION]

COMMAND
   env        show current Golang environment variables
   run        running go codes with hot-compiled-like feature
   gen        automatically generate go files for dao/dto/entity/pb/pbentity...
   init       create and initialize an empty GoFrame project
   pack       packing any file/directory to a resource file, or a go file
   build      cross-building go project for lots of platforms
   docker     build docker image for current GoFrame project
   install    install gf binary to system (might need root/admin permission)
   version    show version information of current binary

OPTION
   -y, --yes        all yes for all command without prompt ask
   -v, --version    show version information of current binary
   -d, --debug      show internal detailed debugging information
   -h, --help       more information about this command

ADDITIONAL
    Use "gf COMMAND -h" for details about a command.
```

## 相关文档

## 目录导航

- [工具安装-install](https://goframe.org/docs/cli/install.md)：GoFrame框架命令行工具gf的安装指南，提供多种安装方式包括预编译二进制文件下载和通过go install命令安装。支持MacOS、Linux和Windows等多种操作系统，对于Mac/Linux系统提供一键快捷下载命令。instal…
- [版本查看-version](https://goframe.org/docs/cli/version.md)：GoFrame命令行工具的版本信息查看命令，通过gf -v或gf version查看gf工具的详细版本信息。命令会显示多项关键信息：CLI工具本身的编译版本、当前项目go.mod中使用的GoFrame框架版本、Go编译器版本、Git提交版…
- [框架升级-up](https://goframe.org/docs/cli/up.md)：GoFrame框架提供的一键升级命令工具，从v2.3版本开始提供。通过gf up命令可以将项目中的GoFrame主框架和社区组件同时升级至最新版本，并且能够智能识别和自动修复版本升级过程中的不兼容代码变更。支持多种升级选项：单独升级框架版…
- [项目创建-init](https://goframe.org/docs/cli/init.md)：GoFrame框架提供的项目初始化命令工具，通过gf init命令快速创建标准化的GoFrame项目脚手架。从v2版本开始，项目模板已内置于工具二进制文件中，创建速度极快。支持创建SingleRepo单仓项目、MonoRepo大仓项目和M…
- [交叉编译-build](https://goframe.org/docs/cli/build.md)：GoFrame提供的gf build命令是go build的强大封装工具，支持多平台多架构的交叉编译。该命令可自动嵌入编译变量（Go版本、GoFrame版本、Git Commit、编译时间等），支持配置文件和命令行参数，支持资源文件打包，…
- **[代码生成-gen(🔥重点🔥)](https://goframe.org/docs/cli/gen.md)** (7 篇)：GoFrame框架CLI工具的核心代码生成功能模块，从v2版本开始提供的自动化代码生成能力，包含dao/do/entity数据模型生成、protobuf协议编译、接口控制器生成、业务服务接口生成、枚举值维护等多种代码生成命令。该工具旨在规…
- [自动编译-run](https://goframe.org/docs/cli/run.md)：GoFrame框架提供的自动编译运行命令工具，通过gf run命令实现类似热编译的开发体验。需要注意Golang本身不支持真正的热编译，gf run实际是通过监控项目go文件变化来自动触发重新编译和运行，从而避免手动停止、编译、启动的重复…
- [资源打包-pack](https://goframe.org/docs/cli/pack.md)：GoFrame框架提供的资源打包命令工具，通过gf pack命令将项目中的任意文件或目录（如静态资源、模板文件、配置文件等）打包成二进制资源文件或Go代码文件。打包后的资源文件可以嵌入到可执行文件中，实现单一可执行文件部署，无需另外携带资…
- [镜像编译-docker](https://goframe.org/docs/cli/docker.md)：GoFrame提供的gf docker命令用于将Go项目编译并打包成Docker镜像。该命令支持自动执行二进制编译、镜像构建和推送等操作，支持通过命令行参数或配置文件管理构建选项。从v2.5版本起，推荐使用Makefile脚本组合gf…
- [兼容修复-fix](https://goframe.org/docs/cli/fix.md)：GoFrame提供的gf fix命令用于自动修复GoFrame版本升级过程中的代码兼容性问题。该命令从v2.3版本开始提供，可自动检测项目中使用的GoFrame版本，并应用相应的兼容性修复规则，支持重复执行且无副作用。在框架难以保证完全向…
- [文档下载-doc](https://goframe.org/docs/cli/doc.md)：GoFrame命令行工具的文档下载命令，通过gf doc将pages.goframe.org官方文档下载到本地并启动本地HTTP服务离线阅读。支持中文、英文、中英双语，支持最新版本与历史版本快照，支持lite按语言下载与full完整下载两…
- [工具帮助-help](https://goframe.org/docs/cli/help.md)：GoFrame命令行工具的帮助命令使用指南，通过gf -h查看gf工具的所有命令列表和基本使用说明，通过gf [COMMAND] -h查看特定命令的详细帮助信息和参数说明。帮助命令是快速掌握工具使用方法的最佳途径，对于初学者或遇到使用问题…
