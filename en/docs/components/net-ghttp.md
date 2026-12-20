---
title: "HTTP Server"
url: "https://goframe.org/en/docs/components/net-ghttp"
markdown_url: "https://goframe.org/en/docs/components/net-ghttp.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Components"
category: "Components / Networking"
published: "2026-12-18"
updated: "2026-12-18"
description: "Overview and navigation bridge for GoFrame net/ghttp HTTP server component, summarizing multi-instance management, strict/group/domain routing, middleware and hooks, request binding and validation, automatic OpenAPIv3 generation, sessions, static file serving, graceful reload, and OpenTelemetry observability."
keywords: ["GoFrame", "GoFrame Framework", "ghttp", "HTTP Server", "Web Development", "ghttp.Server", "GetServer", "Strict Routing", "Router Group", "Domain Routing", "Middleware", "Validation", "OpenAPIv3", "Swagger", "Session", "Graceful Reload", "Network Component"]
---

# HTTP Server

## Introduction

The `ghttp` component (`github.com/gogf/gf/v2/net/ghttp`) is GoFrame's core enterprise HTTP/HTTPS server implementation. Built on top of Go's standard `net/http`, `ghttp.Server` provides full-featured web capabilities including routing, automatic request parsing and validation, automatic OpenAPI documentation generation, middleware interceptors, session management, static file serving, graceful reload, and built-in observability. Multiple named server singletons can be managed independently via `ghttp.GetServer(name...)` (or `g.Server(name...)`).

**API Reference**: [https://pkg.go.dev/github.com/gogf/gf/v2/net/ghttp](https://pkg.go.dev/github.com/gogf/gf/v2/net/ghttp)

For complete guides on building web services with `ghttp`, please refer to the [WEB Service Development](https://goframe.org/en/docs/web) section.

## Core Capabilities

- **Multi-Instance & Config-Driven Management**: Create and manage isolated named `Server` singletons via `ghttp.GetServer(name...)` / `g.Server(name...)`, configure programmatically or through configuration files (`ServerConfig`), and control lifecycle with `Start()` (non-blocking), `Run()` (blocking), and `Shutdown()`.
- **Flexible Routing System**: Supports handler registration, controller object binding, route groups (`Group`), domain routing (`Domain`), and **strict routing**, along with middleware chains (`Use` / `Middleware`) and four lifecycle hook points (`HookBeforeServe`, `HookAfterServe`, `HookBeforeOutput`, `HookAfterOutput`).
- **Automatic Request Parsing & Validation**: Automatically extracts parameters from `Query`, `Form`, `Path`, `Header`, `Cookie`, and `JSON`/`XML` bodies into Go structs, applying default values and executing declarative `gvalid` validation rules.
- **Rich Response Handling**: Buffered output control on `Response`, `JSON`/`XML` marshaling, `gview` template rendering, file downloads, redirects, and streaming (`SSE`) responses.
- **Automatic API Documentation**: Integrates `goai.OpenApiV3` and embedded `Swagger UI`; configuring `OpenApiPath` and `SwaggerPath` automatically generates OpenAPI 3.0 specifications from strict routes, customizable via `GetOpenApi()`.
- **Sessions, Security & Advanced Features**: Built-in `Cookie` and `gsession.Manager` support, static file hosting, file uploads, `CORS`, `BasicAuth`, `HTTPS`/`TLS`, `PProf` profiling, `Plugin` extensions, and graceful reload.
- **Microservices & Observability**: Integrates with `gsvc` (`SetRegistrar`) for automatic service registration/deregistration; enables `OpenTelemetry` tracing middleware (`gtrace`) by default and collects built-in server metrics via `gmetric`.

## Related Documentation

- [WEB Service Development](https://goframe.org/en/docs/web)
- [Getting Started](https://goframe.org/en/docs/web/start)
- [Configuration](https://goframe.org/en/docs/web/server-config)
- [Router 🔥](https://goframe.org/en/docs/web/router)
- [Request 🔥](https://goframe.org/en/docs/web/request)
- [Response](https://goframe.org/en/docs/web/response)
- [API Document](https://goframe.org/en/docs/web/api-document)
- [Cookie](https://goframe.org/en/docs/web/cookie)
- [Session](https://goframe.org/en/docs/web/session)
- [Advanced Features](https://goframe.org/en/docs/web/senior)
