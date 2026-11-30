---
title: "接口文档"
url: "https://goframe.org/docs/web/api-document"
markdown_url: "https://goframe.org/docs/web/api-document.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "WEB 服务开发"
category: "WEB 服务开发 / 接口文档"
published: "2024-10-21"
updated: "2024-11-11"
description: "使用GoFrame框架生成自动化接口文档的功能。GoFrame框架支持通过OpenAPIv3协议的标准化方式生成接口文档，确保代码与文档同步更新。建议用户在使用此功能前，先了解框架的规范路由特性，以便于更好地管理路由和注册接口。"
keywords: ["GoFrame", "GoFrame框架", "接口文档", "自动化", "OpenAPIv3", "API文档生成", "路由特性", "框架规范", "代码同步", "文档维护"]
---

# 接口文档

## 基本介绍

`GoFrame` 框架支持全自动化的接口文档生成，保障代码与接口文档同步维护，自动生成的接口文档采用的是标准的 `OpenAPIv3` 协议。在介绍 `OpenAPIv3` 协议之前，建议您先阅读了解框架的规范路由特性： [路由注册-规范路由](https://goframe.org/docs/web/router-registering-strict-router) 。

![](https://goframe.org/markdown/487a4457a16a6cf2c86a7d706ce0d9cd.png)

## 相关文档

## 目录导航

- [接口文档-OpenAPIv3](https://goframe.org/docs/web/api-document-openapiv3.md)：在GoFrame框架中使用OpenAPIv3协议来规范接口文档的生成。通过嵌入g.Meta元数据结构体，可以自动生成包含协议标签的接口信息。此外，文中还展示了如何自定义扩展标签和手动完善接口文档。
- [接口文档-扩展Response](https://goframe.org/docs/web/api-document-extendable-response.md)：GoFrame框架中OpenAPIv3接口文档的Response扩展功能，支持自定义HTTP状态码、响应结构体和示例数据。通过实现IEnhanceResponseStatus接口，开发者可以为API添加多种响应状态，增强接口文档的完整性和…
- [接口文档-自定义UI](https://goframe.org/docs/web/api-document-swagger-ui.md)：在GoFrame框架中使用SwaggerUI自定义接口文档UI，以替代默认的Redoc组件UI。通过示例代码展示如何快速实现接口文档的替换，连接企业内部资源，避免外网依赖。详细演示了接口文档与第三方平台的对接，使用GoFrame…
