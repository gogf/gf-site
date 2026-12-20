---
title: "资源管理-最佳实践"
url: "https://goframe.org/docs/core/gres-practice"
markdown_url: "https://goframe.org/docs/core/gres-practice.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "核心组件"
category: "核心组件 / 资源管理"
published: "2024-10-21"
updated: "2026-12-18"
description: "详细介绍 GoFrame 框架资源管理的最佳实践流程。资源管理设计目标是在开发阶段不影响静态文件的开发，仅在发布时执行打包。推荐使用官方标准工程目录结构和 CLI 工具创建项目，利用 internal/packed 目录存放打包内容。开发阶段直接通过文件系统访问静态文件；发布时通过在 hack/config.yaml 中配置 packSrc 指定待打包目录（以及可选的 packDst 临时打包文件路径，默认 internal/packed/build_pack_data.go），执行 gf build 自动打包、编译并在完成后清理临时文件。"
keywords: ["资源管理", "GoFrame", "GoFrame框架", "框架工程", "静态文件", "开发阶段", "CLI工具", "交叉编译", "gf build", "packSrc", "packDst", "internal/packed", "hack/config.yaml", "二进制文件", "配置管理", "开发效率"]
---

# 资源管理-最佳实践

资源管理设计的目标之一是在开发阶段不影响静态文件的开发管理，只有在发布的时候执行打包即可，打包完毕后自动清理临时文件，因此只会影响生成的二进制可执行文件，对开发者来说无感知且使用便捷。

## 准备工程

建议大家使用 `GoFrame` 官方提供的工程化目录结构，并且使用 `CLI` 工具来创建自己的项目工程，因为整个框架工程化思想以及一些示例都是基于标准化的工程目录结构，这样更有利于大家学习和使用整个开发框架，提高开发效率。特别是，在工程目录中存在一个 `internal/packed` 目录，用以存放资源管理组件的相关打包内容，在默认情况下，里面是一个空的 `go` 文件，什么都不会做，且 `main.go` 顶部默认已引入该包。

![](https://goframe.org/markdown/f684a4fd1a310e760d058df443cf2108.png)

## 开发阶段

在开发阶段，一般来说，开发者并不需要关心资源管理的事情，按常规方式编写代码即可，静态文件按照建议放到 `resource` 目录下。在开发阶段的静态文件访问都会直接通过本地文件系统访问。

## 准备发布

当开发完毕后，想要将静态文件、模板文件、配置文件等打包到二进制可执行文件中，随着二进制可执行文件一同发布时，资源组件便可以发挥作用。您需要配置交叉编译选项，具体请参考命令行相关章节 [交叉编译-build](https://goframe.org/docs/cli/build)。我们使用 `CLI` 工具来执行可执行文件编译，并将编译配置通过配置文件统一管理（放在 `hack/config.yaml` 文件中），参考配置如下：

```yaml
gfcli:
  build:
    name:      "my-app"
    arch:      "amd64"
    system:    "linux"
    mod:       "none"
    cgo:       0
    packSrc:   "manifest/config,manifest/i18n,resource/public,resource/template"
    packDst:   "internal/packed/build_pack_data.go"
    version:   ""
    output:    "./bin"
    extra:     ""
```

请注意其中的 `packSrc` 配置项，表示在执行编译时自动打包到二进制可执行文件中的源目录列表（多个目录使用英文逗号 `,` 分隔）。此外还支持可选的 `packDst` 配置项，用于指定临时打包生成的 `Go` 文件路径，默认值为 `"internal/packed/build_pack_data.go"`，通常保持默认即可。随后，我们在项目根目录下执行编译命令：

```bash
gf build
```

该命令在编译时会自动调用 `gf pack` 将 `packSrc` 中指定的目录打包成临时的 `Go` 文件（写入 `packDst` 指定路径），再执行编译，编译完毕后若该临时文件原先不存在则自动清理删除。

:::tip
大部分场景下，配置文件可能不需要打包进二进制可执行文件，具体根据您的业务场景自行选择。
:::

## 发布运行

将编译生成的二进制可执行文件发布运行即可。
