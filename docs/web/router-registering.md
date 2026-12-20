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

- [路由注册-函数注册](https://goframe.org/docs/web/router-registering-callback.md)：详细介绍 GoFrame 框架中基于 BindHandler 的函数注册方式，涵盖标准请求处理函数与规范路由函数的双重支持，通过 Hello World、包方法、对象方法（结合并发安全类型 gtype.Int）及规范路由示例演示灵活的路由…
- [路由注册-对象注册](https://goframe.org/docs/web/router-registering-struct.md)：对象注册通过实例化的对象来执行路由注册，每个请求交由同一常驻内存的对象处理。本文基于 GoFrame v2 源码详细介绍 BindObject、BindObjectMethod 与 BindObjectRest 的准确方法签名及用法，说明…
- [路由注册-分组路由](https://goframe.org/docs/web/router-registering-group.md)：详细介绍 GoFrame 框架中基于 RouterGroup 的分组路由注册与管理机制，全面涵盖 Server.Group、Domain.Group、嵌套子分组与 Clone 克隆方法，完整列出支持链式调用的 Bind、ALL/GET/P…
- **[路由注册-规范路由](https://goframe.org/docs/web/router-registering-strict-router.md)** (4 篇)：GoFrame框架的规范路由注册方式，适合复杂项目和团队协作。新版本从v2.0开始支持，涵盖API结构化设计、参数风格定义、接口文档自动生成及同步维护等特性。
- [路由注册-域名路由](https://goframe.org/docs/web/router-registering-domain.md)：详细介绍GoFrame框架中基于Server.Domain的多域名路由注册与管理机制。完整覆盖Domain对象支持的分组路由（Domain.Group）、域名级中间件（Use/BindMiddleware/BindMiddlewareDe…
