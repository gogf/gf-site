---
slug: '/docs/components/net-ghttp'
title: 'HTTP Server'
sidebar_position: 3
hide_title: true
keywords: [GoFrame, GoFrame Framework, ghttp, HTTP Server, Web Development, ghttp.Server, GetServer, Strict Routing, Router Group, Domain Routing, Middleware, Validation, OpenAPIv3, Swagger, Session, Graceful Reload, Network Component]
description: 'Overview and navigation bridge for GoFrame net/ghttp HTTP server component, summarizing multi-instance management, strict/group/domain routing, middleware and hooks, request binding and validation, automatic OpenAPIv3 generation, sessions, static file serving, graceful reload, and OpenTelemetry observability.'
---

## Introduction

The `ghttp` component (`github.com/gogf/gf/v2/net/ghttp`) is GoFrame's core enterprise HTTP/HTTPS server implementation. Built on top of Go's standard `net/http`, `ghttp.Server` provides full-featured web capabilities including routing, automatic request parsing and validation, automatic OpenAPI documentation generation, middleware interceptors, session management, static file serving, graceful reload, and built-in observability. Multiple named server singletons can be managed independently via `ghttp.GetServer(name...)` (or `g.Server(name...)`).

**API Reference**: [https://pkg.go.dev/github.com/gogf/gf/v2/net/ghttp](https://pkg.go.dev/github.com/gogf/gf/v2/net/ghttp)

For complete guides on building web services with `ghttp`, please refer to the [WEB Service Development](../../WEB服务开发/WEB服务开发.md) section.

## Core Capabilities

- **Multi-Instance & Config-Driven Management**: Create and manage isolated named `Server` singletons via `ghttp.GetServer(name...)` / `g.Server(name...)`, configure programmatically or through configuration files (`ServerConfig`), and control lifecycle with `Start()` (non-blocking), `Run()` (blocking), and `Shutdown()`.
- **Flexible Routing System**: Supports handler registration, controller object binding, route groups (`Group`), domain routing (`Domain`), and **strict routing**, along with middleware chains (`Use` / `Middleware`) and four lifecycle hook points (`HookBeforeServe`, `HookAfterServe`, `HookBeforeOutput`, `HookAfterOutput`).
- **Automatic Request Parsing & Validation**: Automatically extracts parameters from `Query`, `Form`, `Path`, `Header`, `Cookie`, and `JSON`/`XML` bodies into Go structs, applying default values and executing declarative `gvalid` validation rules.
- **Rich Response Handling**: Buffered output control on `Response`, `JSON`/`XML` marshaling, `gview` template rendering, file downloads, redirects, and streaming (`SSE`) responses.
- **Automatic API Documentation**: Integrates `goai.OpenApiV3` and embedded `Swagger UI`; configuring `OpenApiPath` and `SwaggerPath` automatically generates OpenAPI 3.0 specifications from strict routes, customizable via `GetOpenApi()`.
- **Sessions, Security & Advanced Features**: Built-in `Cookie` and `gsession.Manager` support, static file hosting, file uploads, `CORS`, `BasicAuth`, `HTTPS`/`TLS`, `PProf` profiling, `Plugin` extensions, and graceful reload.
- **Microservices & Observability**: Integrates with `gsvc` (`SetRegistrar`) for automatic service registration/deregistration; enables `OpenTelemetry` tracing middleware (`gtrace`) by default and collects built-in server metrics via `gmetric`.

## Related Documentation

- [WEB Service Development](../../WEB服务开发/WEB服务开发.md)
- [Getting Started](../../WEB服务开发/开始使用.md)
- [Configuration](../../WEB服务开发/服务配置/服务配置.md)
- [Router 🔥](../../WEB服务开发/路由管理/路由管理.md)
- [Request 🔥](../../WEB服务开发/请求输入/请求输入.md)
- [Response](../../WEB服务开发/数据返回/数据返回.md)
- [API Document](../../WEB服务开发/接口文档/接口文档.md)
- [Cookie](../../WEB服务开发/Cookie.md)
- [Session](../../WEB服务开发/Session/Session.md)
- [Advanced Features](../../WEB服务开发/高级特性/高级特性.md)
