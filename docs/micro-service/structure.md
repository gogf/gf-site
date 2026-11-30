---
title: "工程管理"
url: "https://goframe.org/docs/micro-service/structure"
markdown_url: "https://goframe.org/docs/micro-service/structure.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "微服务开发"
category: "微服务开发"
published: "2024-10-21"
updated: "2026-02-11"
description: "详细介绍GoFrame框架微服务开发的工程管理规范，包括统一的工程目录结构设计、协议文件的组织管理、接口文件的生成和存放规则。系统讲解如何使用框架内置的gf gen pbentity命令自动生成数据表对应的protobuf协议文件，以及如何通过gf gen pb命令编译proto文件并自动生成接口文件和控制器文件。同时阐述微服务的启动控制机制、接口实现与注册的规范流程，以及标签自动注入和数据校验插件的集成使用方法，帮助开发者快速构建标准化的微服务应用。"
keywords: ["GoFrame", "GoFrame框架", "微服务", "工程目录", "协议文件", "接口文件", "开发工具", "服务启动", "接口实现", "数据校验", "protobuf", "gRPC", "gen pbentity", "gen pb"]
---

# 工程管理

## 基本介绍

基于微服务开发的工程目录采用统一的框架工程目录结构，具体请参考章节： [工程目录设计🔥](https://goframe.org/docs/design/project-structure)

我们这里以项目 [https://github.com/gogf/gf-demo-grpc](https://github.com/gogf/gf-demo-grpc) 为例说明。

## 协议文件

![](https://goframe.org/markdown/016fd519878bf775e744f9f2d1c46cb8.png)

协议文件定义在 `manifest/protobuf` 目录下。协议文件的目录路径遵循规则： `模块名/版本号/xxx.proto`，其中版本号采用 `v1`/ `v2` 的形式进行管理，便于维护接口的版本兼容性。

其中，涉及数据表结构的 `protobuf` 文件，由框架开发工具自动生成后存放在 `manifest/pbentity` 目录下。

## 接口文件

通过 `proto` 协议文件编译生成的接口文档统一存放在 `api` 目录下。

## 开发工具

### 生成数据表结构

我们可以通过 `gf gen pbentity` 命令（或使用 `make pbentity` ）自动根据数据库中的数据表结构生成对应的 `protobuf` 协议文件。该命令会读取数据库表结构信息，并自动生成符合 protobuf 规范的消息定义文件。命令详细介绍请参考章节： [数据表PB-gen pbentity](https://goframe.org/docs/cli/gen-pbentity)

### 编译 `proto` 协议文件

框架提供了 `gf gen pb` 命令（或使用 `make pb` ）自动编译 `proto` 协议文件，并生成对应的接口文件以及控制器文件。该命令会扫描项目中的所有 proto 文件，使用 protoc 编译器生成 Go 语言的 gRPC 接口代码，并自动创建对应的控制器模板文件。

## 服务的启动

服务的启动控制通过 `cmd` 目录进行维护，例如： [https://github.com/gogf/gf-demo-grpc/blob/main/internal/cmd/cmd.go](https://github.com/gogf/gf-demo-grpc/blob/main/internal/cmd/cmd.go)

在 cmd 文件中，我们需要初始化 gRPC 服务器，配置服务地址和端口，并注册所有的服务实现。

## 接口的实现与注册

控制器用于实现 `proto` 文件中定义的接口。控制器文件可以通过 `gf gen pb` 命令自动生成，同时会自动生成 `Register` 方法，该方法用于将具体的接口实现注册到 gRPC 服务对象中。

注册方法示例：

![](https://goframe.org/markdown/50e4eb739f08fcc6479bb32c9e9a6ade.png)

在服务启动时进行注册：

![](https://goframe.org/markdown/5cda3b08b1346f392c4b717b71fa2710.png)

## 标签注入与数据校验

### 标签自动注入

使用 `gf gen pb` 命令（或 `make pb` ）进行 `proto` 文件编译时，支持自动的标签注入功能。只需要通过注释的形式写到 `proto` 文件中，这些注释将会自动作为 `dc` 标签嵌入到生成的结构体属性中。如果注释规则形如 `xxx:yyy`，那么将会自动生成对应的 `xxx` 标签。例如：

![](https://goframe.org/markdown/96c4eaa4ff55045ac0d224539a903a2b.png)

生成后的结构体将包含相应的标签：

![](https://goframe.org/markdown/620e319d848d5b91b93d86c33862f19a.png)

需要注意，在 `gRPC` 协议中，由于输入输出均采用结构体形式，因此无法实现像 `HTTP` 服务那样的默认值特性。

### 数据校验插件

数据校验插件会根据标签中设置的规则对请求进行自动校验。该插件需要在服务端通过拦截器的形式手动引入：

![](https://goframe.org/markdown/a38675f4912ab10e2680814f0dae2e0f.png)
