---
title: "HTTP服务-ghttp"
url: "https://goframe.org/docs/components/net-ghttp"
markdown_url: "https://goframe.org/docs/components/net-ghttp.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "组件列表"
category: "组件列表 / 网络组件"
published: "2026-12-18"
updated: "2026-12-18"
description: "GoFrame框架中net/ghttp HTTP服务端组件的导航桥接与核心能力概览，涵盖多实例管理、规范路由与分组/域名路由、中间件与Hook机制、请求参数绑定与校验、自动化OpenAPIv3接口文档、Session会话、静态文件服务、平滑重启及OpenTelemetry可观测性特性。"
keywords: ["GoFrame", "GoFrame框架", "ghttp", "HTTP服务", "Web服务开发", "ghttp.Server", "GetServer", "规范路由", "分组路由", "域名路由", "中间件", "请求校验", "OpenAPIv3", "Swagger", "Session", "平滑重启", "网络组件"]
---

# HTTP服务-ghttp

## 基本介绍

`ghttp` 组件位于 `github.com/gogf/gf/v2/net/ghttp`，是 `GoFrame` 框架核心的企业级 `HTTP`/`HTTPS` 服务端实现。`ghttp.Server` 在标准库 `net/http` 的基础上深度扩展了路由管理、请求参数解析与校验、接口文档自动生成、中间件拦截器、会话管理、静态资源托管、平滑重启与可观测性等完整 `Web` 开发能力。通过 `ghttp.GetServer(name...)`（或 `g.Server(name...)`）即可按名称单例化管理多个独立的 `HTTP` 服务实例。

**接口文档**：[https://pkg.go.dev/github.com/gogf/gf/v2/net/ghttp](https://pkg.go.dev/github.com/gogf/gf/v2/net/ghttp)

关于 `HTTP` 服务的完整开发指南，请参考 [WEB服务开发](https://goframe.org/docs/web) 章节。

## 核心能力

- **多实例与配置化管理**：支持通过 `ghttp.GetServer(name...)` / `g.Server(name...)` 创建并独立管理多个 `Server` 实例，支持代码配置与配置文件（`ServerConfig`）驱动，提供 `Start()`（非阻塞启动）与 `Run()`（阻塞运行）及 `Shutdown()` 优雅关闭。
- **强大灵活的路由体系**：支持函数注册、对象注册、分组路由（`Group`）、域名路由（`Domain`）与**规范路由**；支持全链路中间件（`Use` / `Middleware`）以及四个阶段的事件钩子（`HookBeforeServe`、`HookAfterServe`、`HookBeforeOutput`、`HookAfterOutput`）。
- **自动化请求解析与数据校验**：支持自动从 `Query`、`Form`、`Path`、`Header`、`Cookie`、`JSON`/`XML` 请求体中提取参数并绑定到请求结构体，内置默认值绑定与 `gvalid` 声明式校验规则自动执行。
- **多样化数据返回**：`Response` 支持缓冲输出控制、`JSON`/`XML` 序列化、`gview` 模板渲染、文件下载、重定向以及 `SSE` 流式输出（`Stream`）。
- **自动生成接口文档**：内置 `goai.OpenApiV3` 引擎与内嵌 `Swagger UI`，配置 `OpenApiPath` 与 `SwaggerPath` 后自动依据规范路由生成 `OpenAPI 3.0` 文档，并可通过 `GetOpenApi()` 进一步扩展。
- **会话、安全与高级特性**：原生集成 `Cookie` 与 `gsession.Manager` 会话管理、静态文件目录托管、文件上传、`CORS` 跨域、`BasicAuth`、`HTTPS`/`TLS`、`PProf` 性能分析、`Plugin` 插件扩展与平滑重启（`Graceful Reload`）。
- **微服务与可观测性集成**：支持通过 `SetRegistrar` 结合 `gsvc` 实现服务自动注册与注销；默认启用 `OpenTelemetry` 链路跟踪中间件（`gtrace`），并与 `gmetric` 集成自动采集服务端监控指标。

## 相关文档

- [WEB服务开发](https://goframe.org/docs/web)
- [开始使用](https://goframe.org/docs/web/start)
- [服务配置](https://goframe.org/docs/web/server-config)
- [路由管理](https://goframe.org/docs/web/router)
- [请求输入](https://goframe.org/docs/web/request)
- [数据返回](https://goframe.org/docs/web/response)
- [接口文档](https://goframe.org/docs/web/api-document)
- [Cookie](https://goframe.org/docs/web/cookie)
- [Session](https://goframe.org/docs/web/session)
- [高级特性](https://goframe.org/docs/web/senior)
