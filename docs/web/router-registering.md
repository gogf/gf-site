---
title: "路由管理-路由注册"
url: "https://goframe.org/docs/web/router-registering"
markdown_url: "https://goframe.org/docs/web/router-registering.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "WEB 服务开发"
category: "WEB 服务开发 / 路由管理 / 路由管理-路由注册"
published: "2024-10-21"
updated: "2024-11-11"
description: "在GoFrame框架中如何进行路由注册和管理。WebServer通过ghttp包提供多种路由注册模式，提供强大的接口功能。特别是从框架v2版本开始，加入了规范路由的特性，旨在增强项目的工程化能力和复杂业务场景的适配。建议开发者在复杂业务中使用规范路由。"
keywords: ["GoFrame", "GoFrame框架", "路由管理", "路由注册", "WebServer", "ghttp", "路由模式", "接口功能", "规范路由", "goframe"]
---

# 路由管理-路由注册

## 基本介绍

`WebServer` 提供服务需要方法/对象的支持， `ghttp` 包支持多种路由注册模式，为开发者提供非常强大和灵活的接口功能。

路由注册是整个 `WebServer` 最核心的部分，也是 `goframe` 框架中最精心设计的一个模块。

接口文档： [https://pkg.go.dev/github.com/gogf/gf/v2/net/ghttp](https://pkg.go.dev/github.com/gogf/gf/v2/net/ghttp)

## 注意事项

从框架 `v2` 版本开始，增加了 **规范路由** 的特性，更符合业务项目工程化的场景，推荐在复杂的业务项目中使用规范路由： [路由注册-规范路由](https://goframe.org/docs/web/router-registering-strict-router)

## 相关文档

## 目录导航

- [路由注册-函数注册](https://goframe.org/docs/web/router-registering-callback.md)：在GoFrame框架中进行路由注册，主要探讨了函数注册方法的灵活性。通过实例展示了如何利用包方法和对象方法进行路由函数的注册，以及如何确保并发安全。示例包括生成简单的“Hello World”和计算总访问量的方法，实现了通过并发安全类型g…
- [路由注册-对象注册](https://goframe.org/docs/web/router-registering-struct.md)：对象注册通过实例化的对象来执行路由注册，每个请求交由该对象处理，保持常驻内存不释放。该文档介绍了GoFrame框架中对象注册的相关方法，例如BindObject、BindObjectMethod、BindObjectRest等，并详细说明…
- [路由注册-分组路由](https://goframe.org/docs/web/router-registering-group.md)：在GoFrame框架中使用分组路由进行路由注册。分组路由是一种推荐的路由注册方式，支持层级和批量注册。用户可以为每个路由设置独特的HTTP Method以及应用中间件。通过这些特性，开发者能更高效地管理和优化项目的路由结构。
- **[路由注册-规范路由](https://goframe.org/docs/web/router-registering-strict-router.md)** (4 篇)：GoFrame框架的规范路由注册方式，适合复杂项目和团队协作。新版本从v2.0开始支持，涵盖API结构化设计、参数风格定义、接口文档自动生成及同步维护等特性。
