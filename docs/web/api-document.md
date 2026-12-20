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

- [接口文档-OpenAPIv3](https://goframe.org/docs/web/api-document-openapiv3.md)：全面介绍GoFrame框架中goai组件基于OpenAPIv3协议自动生成接口文档的机制与配置方法。涵盖g.Meta元数据与协议标签、响应标签、x-扩展标签、整体请求体body:"*"、对象类型Query参数deepObject序列化、u…
- [接口文档-扩展Response](https://goframe.org/docs/web/api-document-extendable-response.md)：详细介绍GoFrame框架中goai组件OpenAPIv3接口文档的Response扩展功能，支持自定义默认响应状态码、多状态码响应结构体与示例数据以及通过resEg从外部资源文件加载示例。重点说明实现IEnhanceResponseSt…
- [接口文档-自定义UI](https://goframe.org/docs/web/api-document-swagger-ui.md)：详细介绍在GoFrame框架中自定义OpenAPI接口文档UI的方法，替代默认内置的Redoc v2.5.3模板，支持切换为SwaggerUI、openapi-ui或接入企业内网静态资源以消除外网依赖。同时说明SetSwaggerUITe…
