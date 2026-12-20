---
title: "代码生成-gen(🔥重点🔥)"
url: "https://goframe.org/docs/cli/gen"
markdown_url: "https://goframe.org/docs/cli/gen.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "开发工具"
category: "开发工具 / 代码生成-gen"
published: "2024-10-21"
updated: "2026-12-18"
description: "GoFrame框架CLI工具的核心代码生成功能模块，从v2版本开始提供自动化代码生成能力，涵盖dao/do/entity数据模型生成、protobuf协议编译、pbentity实体生成、接口控制器与SDK生成、业务服务接口生成以及枚举值维护等子命令。该工具旨在规范化项目代码编写、简化开发复杂度并让开发者聚焦业务逻辑实现，特别适用于企业级项目和多人协作团队。通过统一的代码风格和目录结构确保团队编码一致，显著提升开发效率和代码质量。"
keywords: ["GoFrame", "GoFrame框架", "gf gen", "代码生成", "CLI工具", "gen dao", "gen ctrl", "gen service", "gen pb", "gen pbentity", "gen enums", "项目开发", "企业级项目", "代码规范", "团队协作", "开发效率", "ORM模型", "protobuf文件"]
---

# 代码生成-gen(🔥重点🔥)

:::info
从 `v2` 版本开始，最新的 `CLI` 工具版本功能会随着 `GoFrame` 框架的最新版本一起编译发布。因此如果本地 `CLI` 工具自动生成的代码与当前项目的 `GoFrame` 框架版本出现兼容性问题，建议升级项目框架版本，或者安装与项目框架版本匹配的旧版本 `v2 CLI` 工具：前往 [GoFrame Releases](https://github.com/gogf/gf/releases) 下载对应版本的预编译二进制，或执行 `go install github.com/gogf/gf/cmd/gf/v2@v2.x.y`（支持 `v2.5.5` 及以上版本），详细安装方式请参考 [工具安装-install](https://goframe.org/docs/cli/install)。
:::
## 重要说明🔥

- `CLI` 工具提供的代码生成功能，目的是 **规范化项目代码编写**、**简化项目开发复杂度**，**让开发者能够把精力聚焦于业务逻辑本身**。
- `CLI` 工具本身会需要有一定前置的学习和理解成本（尽量理解为什么），但在熟练之后，大家的开发工作将会事半功倍。
- `CLI` 工具的代码生成功能针对于企业级项目、多成员的团队性项目中收益会非常高。但针对于单人小型项目，开发者可根据个人意愿评估是否选择使用。`GoFrame` 框架本身只是提供了基础组件，采用了组件化的灵活设计，不会对项目代码做严格的要求；但 `CLI` 工具会有一定的条框限制，目的是使得团队中每个成员的步调和风格一致，不会使得开发者的代码编写过于随意。

## 使用方式

```text
$ gf gen -h
USAGE
    gf gen COMMAND [OPTION]

COMMAND
    ctrl        parse api definitions to generate controller/sdk go files
    dao         automatically generate go files for dao/do/entity
    enums       parse go files in current project and generate enums go file
    pb          parse proto files and generate protobuf go files
    pbentity    generate entity message files in protobuf3 format
    service     parse struct and associated functions from packages to generate service go file

DESCRIPTION
    The "gen" command is designed for multiple generating purposes.
    It's currently supporting generating go files for ORM models, protobuf and protobuf entity files.
    Please use "gf gen dao -h" for specified type help.
```

## 相关文档

## 目录导航

- [接口规范-gen ctrl](https://goframe.org/docs/cli/gen-ctrl.md)：GoFrame框架提供的gf gen ctrl命令用于根据API接口定义自动生成接口契约、控制器代码与HTTP SDK。支持标准三级目录及多级子模块递归解析，要求*Req结构体嵌套g.Meta，支持通过hack/config.yaml的g…
- [数据规范-gen dao](https://goframe.org/docs/cli/gen-dao.md)：GoFrame框架的gf gen dao命令用于根据数据库表结构自动生成dao数据访问对象、do数据转化模型、entity实体数据模型及可选的table字段定义Go代码文件。默认内置支持MySQL、MariaDB、TiDB、Postgre…
- [模块规范-gen service](https://goframe.org/docs/cli/gen-service.md)：GoFrame框架的业务模块规范化管理工具gf gen service，通过AST分析internal/logic业务逻辑层代码自动生成internal/service接口定义与logic.go注册代码，并自动检测更新main.go匿名导…
- [枚举维护-gen enums](https://goframe.org/docs/cli/gen-enums.md)：GoFrame框架提供的枚举维护命令工具gf gen enums，通过自动分析指定源码目录生成规范化的枚举值注册Go代码文件（默认输出至internal/packed/packed_enums.go），主要用于完善OpenAPIv3文档中…
- [协议编译-gen pb](https://goframe.org/docs/cli/gen-pb.md)：GoFrame框架的协议编译命令工具gf gen pb，基于protoc编译proto协议文件并自动生成Go接口代码与gRPC控制器文件。除标准protobuf编译外，还支持将proto字段注释自动注入为Go结构体标签（如v校验标签与dc…
- [数据表PB-gen pbentity](https://goframe.org/docs/cli/gen-pbentity.md)：GoFrame框架提供的数据表结构至Protobuf3文件的自动转换工具gf gen pbentity，通过读取数据库表结构生成对应的proto消息定义文件。支持通过hack/config.yaml中的gfcli.gen.pbentity…
