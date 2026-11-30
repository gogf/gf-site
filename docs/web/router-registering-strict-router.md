---
title: "路由注册-规范路由"
url: "https://goframe.org/docs/web/router-registering-strict-router"
markdown_url: "https://goframe.org/docs/web/router-registering-strict-router.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "WEB 服务开发"
category: "WEB 服务开发 / 路由管理 / 路由管理-路由注册 / 路由注册-规范路由"
published: "2024-10-21"
updated: "2024-11-11"
description: "GoFrame框架的规范路由注册方式，适合复杂项目和团队协作。新版本从v2.0开始支持，涵盖API结构化设计、参数风格定义、接口文档自动生成及同步维护等特性。"
keywords: ["GoFrame", "GoFrame框架", "路由注册", "规范路由", "API设计", "接口文档", "OpenAPIv3", "SwaggerUI", "HTTP Server", "团队协作"]
---

# 路由注册-规范路由

## 基本介绍

从 `v2.0` 版本开始，框架的 `Server` 组件额外提供了规范化的路由注册方式，更加适合团队规范化的使用场景、业务复杂度更高的项目。规范路由实现了以下特性：

- 规范化 `API` 按照结构化编程设计
- 规范化 `API` 接口方法参数风格定义
- 更加简化的路由注册与维护
- 统一接口返回数据格式设计
- 保障代码与接口文档同步维护
- 自动的 `API` 参数对象化接收与校验
- 自动生成基于标准 `OpenAPIv3` 协议的接口文档
- 自动生成 `SwaggerUI` 页面
:::tip
注意一下哦： **规范路由** 与原有的 **函数、对象、分组** 路由方式都是框架的 `HTTP Server` 组件并存支持的路由注册方式，是为了解决一些规范化和自动化管理接口的场景，更适用于团队多人协作使用。其他的路由方式，特别是框架 `v1` 版本的函数、对象注册方式也是在新版本支持的哈！看个人使用习惯进行合理选择哟。
:::

## 相关文档

## 目录导航

- [规范路由-基本示例](https://goframe.org/docs/web/router-registering-strict-router-example.md)：使用GoFrame框架设置和运行一个简单的Hello服务示例，重点展示了配置文件的使用、路由定义和SwaggerUI页面的自动生成。此外，还探讨了接口文档生成、返回中间件处理以及如何定义规范化接口路径等问题，为开发者提供了一种便捷的方法来…
- [规范路由-如何使用](https://goframe.org/docs/web/router-registering-strict-router-usage.md)：在GoFrame框架下定义路由方法、管理和注册路由，以及请求对象和返回对象的规范化结构。通过使用分组路由的Bind方法和基本的BindHandler方法，我们可以有效地管理路由。还包括如何进行输入数据校验以及使用统一的后置中间件进行数据处…
- [规范路由-常见问题](https://goframe.org/docs/web/router-registering-strict-router-faq.md)：在使用GoFrame框架的规范路由下，如何支持同一接口的多种HTTP Method提交方式。在设计RESTful接口时，每个API应有明确的HTTP Method对应，如创建用户、获取用户列表等。如果需要一个接口支持多个HTTP…
