---
title: "开发工具"
url: "https://goframe.org/docs/cli"
markdown_url: "https://goframe.org/docs/cli.md"
locale: "zh-Hans"
version: "2.7.x"
section: "文档"
category: "文档"
published: "2024-11-13"
updated: "2024-11-13"
description: "GoFrame框架提供的gf命令行开发工具，涵盖了工具职责、注意事项、配置支持、工具调试和命令总览等方面的详细信息。gf工具旨在简化工程开发和提高效率，并支持通过命令行及配置文件方式进行参数配置，以增强工具的易用性。"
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

- [工具安装-install](https://goframe.org/docs/cli/install.md)：在不同操作系统上安装GoFrame工具，包括MacOS和Windows系统的安装方法。提供了预编译二进制文件的下载地址以及通过go install命令进行安装的方法，确保gf工具能够正确安装并在系统环境变量中使用。
- [版本查看-version](https://goframe.org/docs/cli/version.md)：使用GoFrame命令行工具查看版本信息，包括gf -v和gf version的使用方式。内容涵盖不同版本的使用示例，展示GoFrame在项目中的具体版本信息，并说明CLI编译细节和注意事项，帮助用户准确理解GoFrame版本与Golan…
- [框架升级-up](https://goframe.org/docs/cli/up.md)：使用GoFrame框架的gf up命令进行版本升级。gf up命令可以同时更新主框架和CLI工具版本，并自动修复升级过程中的不兼容代码变更。本文提供详细的使用方式、命令选项及使用示例，帮助用户安全高效地完成升级操作。
- [项目创建-init](https://goframe.org/docs/cli/init.md)：使用GoFrame框架提供的gf init命令创建项目。自v2版本起，项目创建更快速，不再依赖远端，模板已内置于二进制文件中。您可以按照需要选择初始化单仓或大仓项目模式，并灵活调整生成的目录结构以适应实际业务需求。
- [交叉编译-build](https://goframe.org/docs/cli/build.md)：使用GoFrame框架进行交叉编译。通过gf build命令，可以快速生成带有当前Go版本、GoFrame版本、Git Commit等信息的可执行文件。支持同时从命令行和配置文件指定参数，满足不同操作系统和平台的编译需求，为开发者提供便捷…
- **[代码生成-gen(🔥重点🔥)](https://goframe.org/docs/cli/gen.md)** (7 篇)：从v2版本开始，CLI工具结合GoFrame框架最新版本，为开发者提供代码生成功能，以规范化项目代码编写和简化开发复杂度。特别在企业级和团队项目中，CLI工具能明显提升开发效率，使得开发者专注于业务逻辑。
- [自动编译-run](https://goframe.org/docs/cli/run.md)：在使用GoFrame框架构建项目时，如何通过gf run命令实现自动编译功能。虽然Go语言本身不支持热编译特性，但gf run命令可实现当项目中的go文件发生变更时，自动编译并运行新版本程序的功能，旨在提高开发效率。
- [资源打包-pack](https://goframe.org/docs/cli/pack.md)：该文档介绍了如何使用GoFrame框架中的gf pack命令将任意文件打包为资源文件或Go代码文件。通过该工具，用户可以实现资源打包和随可执行文件一同发布。此外，gf pack命令还能与build命令结合，实现打包和编译的一步操作。文档中…
- [镜像编译-docker](https://goframe.org/docs/cli/docker.md)：使用GoFrame框架的gf docker命令编译和生成Docker镜像。在v2.5版本之后，建议通过Makefile脚本组合使用gf build, gf gen enums, gf docker等命令。这种方式更为灵活易于维护，文中提供…
- [兼容修复-fix](https://goframe.org/docs/cli/fix.md)：GoFrame框架提供的兼容修复命令gf fix，帮助在框架升级过程中解决向下兼容性问题。该命令自v2.3版本起提供，通过自动更新本地代码，处理较小兼容性问题，并可重复执行以确保无副作用。
- [工具帮助-help](https://goframe.org/docs/cli/help.md)：使用GoFrame框架的CLI工具的帮助命令，通过输入gf -h或gf [COMMAND] -h来获取帮助信息。如果您在使用过程中遇到问题，可随时使用help命令查询相关帮助。在这里，您还可以了解到具体的sidebar位置的相关信息。
