---
title: "接口开发🌟"
url: "https://goframe.org/quick/scaffold-api"
markdown_url: "https://goframe.org/quick/scaffold-api.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "项目脚手架"
category: "项目脚手架 / 接口开发"
published: "2024-11-15"
updated: "2024-12-09"
description: "学习使用GoFrame框架提供的工具开发CRUD接口，包括API开发的基本步骤和技巧，并提供完整示例源码以供参考，帮助初学者快速上手接口开发。"
keywords: ["接口开发", "Golang", "CRUD接口", "GoFrame", "GoFrame框架", "API开发", "脚手架工具", "快速演示", "源码示例", "Go开发"]
---

# 接口开发🌟

在本章节，我们将学会`Golang`工程师的基本讨饭技能，开发`CRUD`接口。使用`GoFrame`框架提供的脚手架工具开发`API`接口非常简单，我们一起来吧，`Let's Go!`

:::tip
该章节的完整示例源码可以在这里找到：https://github.com/gogf/quick-demo
:::

## 目录导航

- [Step1 - 设计数据表](https://goframe.org/quick/scaffold-api-sql.md)：介绍在 GoFrame 脚手架接口开发前设计并初始化 MySQL 数据表的完整步骤，涵盖兼容 MySQL 8.0+ / 8.4 的无告警建表 SQL（使用 int unsigned 与 utf8mb4 字符集）、通过官方 mysql:8.…
- [Step2 - 生成/dao/do/entity](https://goframe.org/quick/scaffold-api-gen-dao.md)：介绍如何通过 GoFrame 脚手架的 hack/config.yaml 配置与 make dao / gf gen dao 命令自动生成数据表对应的 dao、do 与 entity 代码文件。文档展示最新单仓模板的 CLI 配置以及…
- [Step3 - 编写api接口定义](https://goframe.org/quick/scaffold-api-definition.md)：在项目的api目录下定义CRUD接口，采用RESTful风格的接口设计，使用HTTP Method来规范接口请求。接口定义中使用g.Meta管理元数据信息，包括路由地址、请求方式和接口描述。请求参数和返回数据结构体定义了详细的参数校验规则…
- [Step4 - 生成controller代码](https://goframe.org/quick/scaffold-api-controller.md)：根据API定义生成控制器代码，包括API接口文件、路由对象管理及路由实现代码等内容，利用GoFrame框架的命令工具快速生成相关代码模板，确保接口的完整实现，并展示如何通过一个个文件实现具体业务逻辑。
- [Step5 - 完成接口逻辑实现](https://goframe.org/quick/scaffold-api-implements.md)：介绍如何使用 GoFrame 框架的 DAO 与 ORM 组件快速完成 CRUD 接口的业务逻辑实现。通过脚手架预先生成的接口与控制器骨架，开发者只需聚焦核心逻辑，涵盖创建、删除、更新、单条查询与列表查询接口的实现细节，以及基于请求结构体…
- [Step6 - 配置与路由](https://goframe.org/quick/scaffold-api-config-and-route.md)：介绍在 GoFrame 脚手架项目中引入 MySQL 数据库驱动、区分 hack/config.yaml 工具配置与 manifest/config/config.yaml 业务配置，以及通过 internal/cmd/cmd.go 完成…
- [Step7 - 启动与测试](https://goframe.org/quick/scaffold-api-run-and-test.md)：通过命令行启动 GoFrame HTTP 服务并查看自动生成的 OpenAPI 与 Swagger UI 接口文档，随后使用规范的 curl 命令（携带 Content-Type: application/json 请求头）逐一测试用户创…
