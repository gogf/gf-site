---
title: "下载与使用"
url: "https://goframe.org/quick/install"
markdown_url: "https://goframe.org/quick/install.md"
locale: "zh-Hans"
version: "2.7.x"
section: "文档"
category: "文档"
published: "2024-11-14"
updated: "2024-11-14"
description: "GoFrame框架的快速开始指南。GoFrame是一款模块化、低耦合设计的开发框架，包含常用基础组件和开发工具，适用于完整业务项目和独立组件库。内容涵盖GoFrame的下载与安装、运行基本操作，并介绍如何开发简易Web Server接口应用。"
keywords: ["GoFrame", "GoFrame框架", "安装GoFrame", "模块化框架", "低耦合设计", "Web Server接口开发", "Go语言环境", "项目框架", "基础组件", "HTTP Server"]
---

# 下载与使用

大家好，欢迎访问 `GoFrame` 框架的快速开始章节！
由于 `GoFrame` 是一款模块化、低耦合设计的开发框架，包含了常用的基础组件和开发工具，既可以作为完整的业务项目框架使用也可以作为独立的组件库使用。

我们本章节从框架的下载安装使用开始，到指导大家完成一个较完善的`Web Server`接口开发。

:::info
如果您还未准备好`Go`语言开发环境，建议您先查阅环境安装文档：[环境安装](https://goframe.org/docs/install-go)
了解一些基础的`Go`语言知识再进行下一步。
:::

## 限制

为保证框架的稳定性和安全性，`GoFrame`框架要求的最低的基础`Go`语言版本通常会比最新的`Go`语言版本低`1~3`个版本。

当前最新框架版本要求的最低`Go`语言版本：
```bash
golang版本 >= 1.20
```

## 安装
您可以通过以下方式安装框架最新版本：
```bash
go get -u -v github.com/gogf/gf/v2
```

通常，在项目的 `go.mod` 中包含并使用 `GoFrame` 的最新版本:

```bash
require github.com/gogf/gf/v2 latest
```
:::note
- 如果您使用的是`Goland IDE`，那么在修改`go.mod`后等待片刻，`IDE`将会自动下载更新最新的`GoFrame`版本。
- 如果您使用的是其他`IDE`，在修改`go.mod`后，你可以在项目目录下执行：
    ```bash
    go mod tidy
    ```
  下载更新最新的`GoFrame`版本。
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
    fmt.Println("Hello GF:", gf.VERSION)
}
```
这段简单的代码示例是打印当前引入的`GoFrame`框架版本。通过以下命令执行：
```bash
go run main.go
```
您将会在终端看到：
```bash
Hello GF: v2.7.4
```

恭喜您！这表示您已经成功引用了`GoFrame`到当前项目中。

下一步，我们将使用`GoFrame`开发一个简单的`HTTP Server`服务。
