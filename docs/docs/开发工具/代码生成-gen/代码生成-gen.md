---
slug: '/docs/cli/gen'
title: '代码生成-gen(🔥重点🔥)'
sidebar_position: 5
hide_title: true
keywords: [GoFrame, GoFrame框架, gf gen, 代码生成, CLI工具, gen dao, gen ctrl, gen service, gen pb, gen pbentity, gen enums, gen tpl, 模板生成, 项目开发, 企业级项目, 代码规范, 团队协作, 开发效率, ORM模型, protobuf文件]
description: 'GoFrame框架CLI工具的核心代码生成功能模块，从v2版本开始提供自动化代码生成能力，涵盖dao/do/entity数据模型生成、protobuf协议编译、pbentity实体生成、接口控制器与SDK生成、业务服务接口生成、枚举值维护以及基于自定义模板的模板代码生成等子命令。该工具旨在规范化项目代码编写、简化开发复杂度并让开发者聚焦业务逻辑实现，特别适用于企业级项目和多人协作团队。通过统一的代码风格和目录结构确保团队编码一致，显著提升开发效率和代码质量。'
---
:::info
从 `v2` 版本开始，最新的 `CLI` 工具版本功能会随着 `GoFrame` 框架的最新版本一起编译发布。因此如果本地 `CLI` 工具自动生成的代码与当前项目的 `GoFrame` 框架版本出现兼容性问题，建议升级项目框架版本，或者安装与项目框架版本匹配的旧版本 `v2 CLI` 工具：前往 [GoFrame Releases](https://github.com/gogf/gf/releases) 下载对应版本的预编译二进制，或执行 `go install github.com/gogf/gf/cmd/gf/v2@v2.x.y`（支持 `v2.5.5` 及以上版本），详细安装方式请参考 [工具安装-install](../工具安装-install.md)。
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
    tpl         automatically generate template files

DESCRIPTION
    The "gen" command is designed for multiple generating purposes.
    It's currently supporting generating go files for ORM models, protobuf and protobuf entity files.
    Please use "gf gen dao -h" for specified type help.
```

## 相关文档

import DocCardList from '@theme/DocCardList';

<DocCardList />
