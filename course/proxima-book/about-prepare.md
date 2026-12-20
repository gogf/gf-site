---
title: "1.3.环境准备"
url: "https://goframe.org/course/proxima-book/about-prepare"
markdown_url: "https://goframe.org/course/proxima-book/about-prepare.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "实战教程"
category: "实战教程 / proxima-book / 第一章-基础信息"
published: "2024-12-17"
updated: "2026-12-18"
description: "详细介绍基于 GoFrame v2.10.6 框架开发比邻英语本微服务实战项目所需的完整本地环境准备工作，系统说明 Go >= 1.25.0 工具链与 GoFrame CLI 的版本基线要求及模块依赖兼容性，并逐步演示 gRPC 与 Protobuf 编译器及 Go 代码生成插件的安装验证方法、常见 gRPC 接口测试工具的使用方式、借助 Docker Compose 快速部署 etcd 服务注册中心，以及在微服务架构下分别创建独立数据库 user 与 word 的具体操作步骤。"
keywords: ["GoFrame", "GoFrame框架", "Proxima-Book", "比邻英语本", "微服务环境准备", "Go 1.25.0", "GoFrame v2.10.6", "gRPC", "Protobuf", "protoc", "protoc-gen-go", "protoc-gen-go-grpc", "etcd", "docker-compose", "MySQL", "微服务开发", "开发工具"]
---

# 1.3.环境准备

如果您的工具版本高于本教程的基准版本，通常无需担心，`GoFrame v2` 保持良好的向后兼容性；但请务必满足最低 `Go >= 1.25.0` 的版本要求。

## GoFrame
---
`Golang` 和 `GoFrame` 的安装方式不再赘述。本教程使用的基准版本信息如下：
- `Go >= 1.25.0`（例如 `go version go1.25.0 windows/amd64` 或更高版本）
- `GoFrame v2.10.6`（建议配套安装 `GoFrame CLI v2.10.x`）

:::warning 版本兼容性要求
`GoFrame v2.10.6` 主模块（`github.com/gogf/gf/v2`）以及本教程后续安装的 `contrib/rpc/grpcx/v2`、`contrib/drivers/mysql/v2`、`contrib/registry/etcd/v2` 等扩展模块，其 `go.mod` 均要求最低 `Go` 版本为 **`go 1.25.0`**。

请先使用 `go version` 与 `gf -v` 确认本地环境满足 **`Go >= 1.25.0`**，并在后续初始化项目时将根目录 `go.mod` 中的 `go` 版本设置为 `1.25.0` 及以上，否则在执行 `gf up` 或 `go get` 安装上述 `contrib` 组件时会触发版本不兼容错误。更多跨平台安装指引请参考官方文档 [微服务开发-环境准备](https://goframe.org/docs/micro-service/prepare-environment)。
:::

## gRPC
---
`gRPC` 是一个由 `Google` 开发的远程过程调用（RPC）框架，基于 `HTTP/2`。它使用 `Protobuf` 作为默认的序列化格式。

`Go` 语言通过 `gRPC-go` 插件提供 `gRPC` 代码生成功能。执行命令安装插件：
```bash
$ go install google.golang.org/protobuf/cmd/protoc-gen-go@latest
$ go install google.golang.org/grpc/cmd/protoc-gen-go-grpc@latest
```

:::tip 环境变量提示
通过 `go install` 安装的插件默认位于 `$(go env GOPATH)/bin`（或 `GOBIN`）目录，请确保该目录已加入系统 `PATH` 环境变量，否则执行 `protoc` 或 `gf gen pb` 时会提示找不到插件。
:::

### gRPC测试工具
`gRPC` 接口开发完成后，需要一些测试工具，来检测它是否正常运行。比较流行的测试工具有 `Postman`、`Apifox`、`Apipost` 等，它们大同小异，您可以根据自己的喜好选择一个。

本书统一使用 `json` 展示测试结果，例如：
```json
grpc 127.0.0.1:32001.account.v1.Account.UserRegister
{
    "username": "oldme",
    "password": "123456",
    "email": "tyyn1022@gmail.com"
}
{
    "id": 1
}
```

它们分别代表请求地址、请求参数、响应参数。

## Protobuf
---
`Protobuf` 是 `Google` 设计的数据序列化格式，用于结构化数据的序列化和反序列化。使用 `.proto` 文件定义消息结构，然后通过编译器生成相应语言的代码。

根据不同的操作系统，在 [Protobuf Release](https://github.com/protocolbuffers/protobuf/releases) 下载对应的文件安装。如果是 `macOS` 环境，可以使用 `brew` 工具安装依赖：

```bash
$ brew install grpc protoc-gen-go protoc-gen-go-grpc
```

检测是否安装成功：
```bash
$ protoc --version
libprotoc 26.1
```

## etcd
---
`etcd` 是一个分布式键值存储系统，常用于分布式系统中的服务发现。安装它有多种方式，这里贴出 `docker-compose.yaml` 文件用作参考。

```yaml
version: "3.7"

services:
    etcd:
        image: "bitnami/etcd:3.5"
        container_name: "etcd"
        restart: "always"
        ports:
            - 2379:2379
        environment:
            - TZ=Asia/Shanghai
            - ALLOW_NONE_AUTHENTICATION=yes
            - ETCD_ADVERTISE_CLIENT_URLS=http://etcd:2379
```

如果安装成功，在浏览器访问 `http://<IP>:2379/version`，会出现以下信息：
```json
{"etcdserver": "3.5.17", "etcdcluster": "3.5.0"}
```

如果您想更酷一些，安装个 `etcd` 集群或者学习一下 `etcd` 的基础使用，可以参考 [此文](https://oldme.net/article/32)。

## 数据库
---
`MySQL` 的安装不必多说，使用其他数据库亦可。

需要注意的是，微服务架构下，每个单独的服务都应当有自己的数据库。所以，我们需要建立两个数据库，名称分别是 `user` 和 `word`。

```sql
CREATE DATABASE `user`;
CREATE DATABASE `word`;
```
