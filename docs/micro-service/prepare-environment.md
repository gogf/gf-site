---
title: "环境准备"
url: "https://goframe.org/docs/micro-service/prepare-environment"
markdown_url: "https://goframe.org/docs/micro-service/prepare-environment.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "微服务开发"
category: "微服务开发"
published: "2024-10-21"
updated: "2026-12-18"
description: "介绍GoFrame v2.10.6微服务开发的完整环境准备指南，涵盖Go 1.25.0及以上版本基线要求、macOS与Linux/Windows跨平台安装protoc编译器及protoc-gen-go、protoc-gen-go-grpc插件的通用方法（含go install与环境变量PATH配置），以及推荐升级至最新v2.10.x版本的GoFrame CLI工具与template-mono大仓初始化指引，帮助开发者快速搭建gRPC微服务开发环境。"
keywords: ["环境准备", "微服务", "gRPC协议", "GoFrame", "GoFrame框架", "Go 1.25.0", "依赖安装", "CLI开发工具", "protoc工具", "protoc-gen-go", "protoc-gen-go-grpc", "protobuf", "go install", "brew", "template-mono", "框架工具"]
---

# 环境准备

后续微服务章节主要以 `gRPC` 协议为主，介绍微服务的开发、组件及工具使用。

## `Go` 版本要求

`GoFrame v2.10.6` 核心框架及其微服务脚手架组件（`contrib/rpc/grpcx`）要求使用 **`Go >= 1.25.0`**。请先在终端确认本地 `Go` 工具链版本：

```bash
go version
```

如需升级，请前往 [Go 官方下载页面](https://go.dev/dl/) 安装或升级至 `Go 1.25.0` 及以上版本。

## 依赖安装

在进一步学习之前，请先了解 `gRPC` 相关概念，并在本地开发环境中安装 `protoc` 编译器及 Go 语言代码生成插件：

- [https://grpc.io/](https://grpc.io/)
- [https://grpc.io/docs/languages/go/quickstart/](https://grpc.io/docs/languages/go/quickstart/)

### 方式一：`macOS`（`Homebrew`）

在 `macOS` 环境下，可以直接使用 `brew` 安装 `gRPC`（含 `protoc` 编译器）及 Go 插件：

```bash
brew install grpc protoc-gen-go protoc-gen-go-grpc
```

### 方式二：通用方式（`Linux` / `Windows` / `macOS`）

对于 `Linux`、`Windows` 或希望通过 Go 工具链统一管理插件版本的开发者，推荐按以下两步安装：

1. **安装 `protoc` 编译器**：
   - `Debian` / `Ubuntu`：`sudo apt update && sudo apt install -y protobuf-compiler`
   - `macOS`：`brew install protobuf`
   - `Windows` 或其他系统：从 [Protocol Buffers Releases](https://github.com/protocolbuffers/protobuf/releases) 下载对应平台的预编译包，解压后将 `bin` 目录加入系统 `PATH`。

2. **通过 `go install` 安装 `Go` 插件**：

```bash
go install google.golang.org/protobuf/cmd/protoc-gen-go@latest
go install google.golang.org/grpc/cmd/protoc-gen-go-grpc@latest
```

:::tip 环境变量检查
使用 `go install` 安装的插件默认位于 `$(go env GOPATH)/bin`（或 `GOBIN`）目录。请确保该目录已加入系统环境变量 `PATH`，否则执行 `protoc` 或 `gf gen pb` 时会提示找不到插件：

```bash
export PATH="$PATH:$(go env GOPATH)/bin"
```
:::

### 验证安装结果

安装完成后，执行以下命令确认所有工具均可正常调用：

```bash
protoc --version
protoc-gen-go --version
protoc-gen-go-grpc --version
```

依赖工具安装完成后，可参考 [gRPC Go Quick Start](https://grpc.io/docs/languages/go/quickstart/) 完成基础的 `protoc` 使用学习。

## 框架工具

`GoFrame` 微服务代码生成能力自 `v2.4` 起提供基础支持；配合当前框架 `v2.10.6` 开发时，**建议安装并升级 `GoFrame CLI` 开发工具至最新 `v2.10.x` 版本**，以完整支持最新的 `gf gen pb`、`gf gen pbentity` 及大仓模式（`template-mono`）初始化能力。

可通过以下命令查看当前 `CLI` 版本：

```bash
gf -v
```

工具安装与升级方法请参考章节：[开发工具](https://goframe.org/docs/cli)。

框架工具针对 `gRPC` 微服务开发提供了以下高频命令支持：

- `gf init my-mono -m` / `gf init app/my-svc -a`：基于内置 `template-mono` 与 `template-mono-app` 模板快速初始化多服务大仓工程与子服务（详见 [大仓模式脚手架](https://goframe.org/quick/scaffold-mono)）；
- `gf gen pbentity`：根据数据库表结构自动生成 `protobuf` 实体定义文件（默认输出至 `manifest/protobuf/pbentity`）；
- `gf gen pb`：自动调用 `protoc` 编译 `.proto` 文件，完成结构体标签注入并生成接口与控制器骨架代码（详见 [工程管理](https://goframe.org/docs/micro-service/structure)）。
