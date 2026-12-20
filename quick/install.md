---
title: "下载与使用"
url: "https://goframe.org/quick/install"
markdown_url: "https://goframe.org/quick/install.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "快速开始"
category: "快速开始"
published: "2024-11-04"
updated: "2026-12-18"
description: "GoFrame 框架的快速开始与下载安装指南。GoFrame 是一款模块化、低耦合设计的 Go 语言开发框架，包含常用基础组件和开发工具，既可作为完整业务项目框架，也可按需引用独立组件。本文介绍 Go 1.25+ 环境要求、使用 go get 安装最新正式版 v2.10.6 以及运行首个版本验证程序的完整步骤。"
keywords: ["GoFrame", "GoFrame框架", "安装GoFrame", "下载GoFrame", "Go 1.25", "v2.10.6", "go get", "go.mod", "gf CLI", "模块化框架", "低耦合设计", "Web Server接口开发", "Go语言环境", "项目框架", "基础组件", "HTTP Server"]
---

# 下载与使用

大家好，欢迎访问 `GoFrame` 框架的快速开始章节！
由于 `GoFrame` 是一款模块化、低耦合设计的开发框架，包含了常用的基础组件和开发工具，既可以作为完整的业务项目框架使用，也可以作为独立的组件库使用。

我们本章节从框架的下载安装使用开始，到指导大家完成一个较完善的 `Web Server` 接口开发。

:::info
如果您还未准备好 `Go` 开发环境，建议您在进一步开始之前，先查阅环境安装文档：[环境安装](https://goframe.org/docs/install-go)，了解一些基础的 `Go` 语言知识再进行下一步。

如果您在快速开始的任何章节中遇到任何问题，欢迎在评论区留言💬，我们将尽可能及时为您提供解答🌟🌟。
:::

## 限制

为保证框架的稳定性和安全性，`GoFrame` 框架要求的最低基础 `Go` 语言版本通常会比最新的 `Go` 语言版本低 `1~3` 个版本。

当前最新框架版本（`v2.10.5+` / `v2.10.6`）要求的最低 `Go` 语言版本：

```bash
Go >= 1.25.0
```

:::tip 提示
如果本机 `Go` 版本低于 `1.25.0`，在拉取 `GoFrame v2.10.5+` 时可能会报错或触发 `Go` 自动下载工具链，建议提前升级至 `Go 1.25` 或更高版本。
:::

## 安装

初始化 `go.mod`：

```bash
go mod init hello
```

下载框架最新正式版本：

```bash
go get -v github.com/gogf/gf/v2@latest
```

:::tip 提示
- 推荐使用 `github.com/gogf/gf/v2@latest` 而非 `-u` 参数，以避免在已有项目中连带升级无关的间接依赖。
- 如需使用脚手架创建项目或代码生成能力，可同时安装 `gf` 命令行工具：`go install github.com/gogf/gf/cmd/gf/v2@latest`。
:::

## 运行

我们尝试运行以下代码：

```go title="main.go"
package main

import (
    "fmt"

    "github.com/gogf/gf/v2"
)

func main() {
    fmt.Println("Hello GoFrame:", gf.VERSION)
}
```

这段简单的代码示例用于打印当前引入的 `GoFrame` 框架版本。通过以下命令执行：

```bash
go run main.go
```

您将会在终端看到：

```bash
Hello GoFrame: v2.10.6
```

恭喜您！这表示您已经成功引用了 `GoFrame` 到当前项目中。

下一步，我们将使用 `GoFrame` 开发一个简单的 `HTTP Server` 服务。
