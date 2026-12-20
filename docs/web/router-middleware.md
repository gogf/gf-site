---
title: "路由管理-中间件/拦截器"
url: "https://goframe.org/docs/web/router-middleware"
markdown_url: "https://goframe.org/docs/web/router-middleware.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "WEB 服务开发"
category: "WEB 服务开发 / 路由管理 / 路由管理-中间件拦截器"
published: "2024-11-01"
updated: "2025-05-08"
description: "在GoFrame框架中进行路由管理，尤其是中间件和拦截器的使用方法。通过这些功能，开发者可以更好地控制HTTP请求的流程，增强Web应用的安全性和性能。"
keywords: ["路由管理", "中间件", "拦截器", "GoFrame框架", "Web开发", "HTTP请求", "Web路由", "API管理", "后端开发", "应用框架"]
---

# 路由管理-中间件/拦截器

## 文档列表

## 目录导航

- [中间件/拦截器-基本介绍](https://goframe.org/docs/web/router-middleware-intro.md)：系统介绍 GoFrame 框架 net/ghttp 中间件与拦截器的核心原理与使用方法，涵盖洋葱执行模型、前置与后置中间件定义、Server 与 Domain 全局中间件注册（BindMiddleware、BindMiddlewareDe…
- [中间件/拦截器-使用示例](https://goframe.org/docs/web/router-middleware-example.md)：通过完整可运行的 GoFrame v2 示例代码，演示 HTTP 服务中中间件与拦截器的常见实战用法，涵盖允许跨域请求及内置 ghttp.MiddlewareCORS 的使用、分组中间件鉴权与鉴权例外、基于后置中间件的统一错误处理以及基于…
- [中间件/拦截器-常见问题](https://goframe.org/docs/web/router-middleware-faq.md)：总结在 GoFrame 框架中间件中修改请求参数与请求 Body 的常见问题及最佳实践，涵盖自定义参数覆盖（SetParam）、按来源修改参数（SetQuery、SetForm）、修改 RawQuery 与 Body 后调用…
- [中间件/拦截器-内置中间件](https://goframe.org/docs/web/router-middleware-builtin.md)：全面介绍GoFrame框架net/ghttp包提供的全部内置服务端中间件，系统涵盖5个导出内置中间件（MiddlewareHandlerResponse、MiddlewareCORS、MiddlewareGzip、MiddlewareJs…

## 延伸阅读

- [为Go应用增加完整的权限认证能力](https://goframe.org/articles/rbac-permission-authentication-in-go)
