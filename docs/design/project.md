---
title: "工程开发设计(🔥重点🔥)"
url: "https://goframe.org/docs/design/project"
markdown_url: "https://goframe.org/docs/design/project.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "框架设计"
category: "框架设计 / 工程开发设计"
published: "2024-10-21"
updated: "2026-01-30"
description: "GoFrame框架是一个模块化设计的工具库，适用于开发业务项目特别是微服务项目。本文档提供了工程开发设计和实践，通过丰富的经验帮助开发者解决常见难题，同时强调理解设计背景和思路对推动团队开发的价值。"
keywords: ["GoFrame", "GoFrame框架", "工程开发", "设计实践", "微服务项目", "模块化设计", "工具库", "开箱即用", "项目踩坑", "开发团队"]
---

# 工程开发设计(🔥重点🔥)

## 基本介绍

由于模块化的设计方式， `GoFrame` 框架既可以当做工具库使用，也可以直接用于完整的开发业务项目。

考虑到大家使用框架大部分场景下是用于开发业务项目（微服务项目），因此框架也提供了工程开发的一些设计和实践，便于大家直接开箱即用。

## 注意事项

工程开发设计是很复杂的"学问"，不同的团队有不同的设计风格，甚至某些场景下还和团队 `leader` 喜好有较大关系。

框架官网提供的工程开发设计，是基于编写该章节的作者经验，以及通过 `Go` 实践的项目踩坑而来。她能帮助各位解决常见的工程开发难题，但我们不认为她能符合所有的开发团队的喜好。

查阅这里所有的设计章节，理解每一块设计本身的背景和思路，比直接使用框架组件和工具劳动更有价值。

## 相关文档

## 目录导航

- [代码分层设计](https://goframe.org/docs/design/project-layer.md)：GoFrame框架的代码分层设计，包括MVC设计模式和三层架构设计。MVC设计模式适合需要服务端渲染页面的业务场景，而三层架构设计强调高内聚低耦合的思想，通过将业务逻辑层与数据访问层进行分离，提高项目的维护性和灵活性。
- [工程目录设计🔥](https://goframe.org/docs/design/project-structure.md)：详细介绍GoFrame框架的工程目录设计，基于三层架构模型并结合现代工程实践进行改进，为不同复杂度的业务项目提供通用且灵活的目录结构规范。涵盖api、controller、logic与service接口解耦分层、dao、model、pac…
- **[DAO封装设计](https://goframe.org/docs/design/project-dao.md)** (2 篇)：在GoFrame框架中进行DAO封装设计，详细探讨了数据访问对象设计的各种模式和方法，帮助开发者实现高效的代码封装和数据库操作，提升软件架构的模块化和可维护性。
- [结构化编程设计](https://goframe.org/docs/design/project-struct-parameter.md)：详细介绍在GoFrame框架下如何通过结构化编程提升工程代码质量，对比controller与service层的非结构化痛点，给出标准的GoFrame v2请求响应与业务入参出参结构体示例，讲解v2.10新增的body:"*"整包JSON数…
- [数据模型与业务模型](https://goframe.org/docs/design/project-models.md)：全面介绍GoFrame框架中的数据模型与业务模型分类与规范，包括由gf gen dao自动生成的Entity数据模型（含orm与json标签）、api层版本化接口输入输出模型（XxxReq/XxxRes）、model层业务输入输出模型（X…
- [微服务大仓管理模式](https://goframe.org/docs/design/project-mono-repo.md)：全面介绍GoFrame框架对微服务单仓管理（mono-repo）模式的支持，涵盖大仓与子服务的gf init脚手架初始化命令、go.work多模块协作、仓库职责划分、代码可见性管理、接口兼容性规范、Docker镜像构建与Kustomize…
