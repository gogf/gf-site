---
title: "HTTP Client"
url: "https://goframe.org/en/docs/components/net-gclient"
markdown_url: "https://goframe.org/en/docs/components/net-gclient.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Components"
category: "Components / Networking"
published: "2026-12-18"
updated: "2026-12-18"
description: "Overview and navigation entry for GoFrame net/gclient HTTP client component, summarizing Client constructors (New, NewWithTimeout, NewWithHttpClient, Clone), chainable request APIs, timeout and retry controls, middleware interceptors, service discovery, load balancing, and OpenTelemetry observability."
keywords: ["GoFrame", "GoFrame Framework", "gclient", "HTTP Client", "HTTPClient", "net/http", "NewWithTimeout", "NewWithHttpClient", "Chaining API", "Retry", "Middleware", "Service Discovery", "Load Balancing", "OpenTelemetry", "File Upload", "Client SDK", "Network Component"]
---

# HTTP Client

## Introduction

The `gclient` component (`github.com/gogf/gf/v2/net/gclient`) wraps Go's standard `net/http` client with a fluent chaining API, fine-grained timeout and connection controls, middleware interceptors, service discovery and load balancing integration, and built-in `OpenTelemetry` observability. You can also obtain a fresh client instance quickly via `g.Client()`.

**API Reference**: [https://pkg.go.dev/github.com/gogf/gf/v2/net/gclient](https://pkg.go.dev/github.com/gogf/gf/v2/net/gclient)

For comprehensive usage guides and best practices, please refer to the [HTTPClient](https://goframe.org/en/docs/web/http-client) section.

## Client Constructors

`gclient.Client` embeds Go's standard `http.Client` and provides the following constructors and cloning helpers:

| Signature | Description |
| --- | --- |
| `gclient.New() *Client` | Creates a default HTTP client with a 30-second timeout (equivalent to `NewWithTimeout(30 * time.Second)`). |
| `gclient.NewWithTimeout(timeout time.Duration) *Client` | Creates a client with the specified timeout. Clones `http.DefaultTransport` to preserve standard library defaults (such as Proxy and HTTP/2), then configures connection pooling (`MaxIdleConnsPerHost: 50`, `MaxConnsPerHost: 100`, `DisableKeepAlives: true`) and default `TLS` settings (`InsecureSkipVerify: true`). |
| `gclient.NewWithHttpClient(client *http.Client) *Client` | Wraps a custom `*http.Client` (panics if `nil`), setting the default `User-Agent`, default `gsel` load-balancing builder, and built-in observability and service discovery middleware. |
| `(*Client).Clone() *Client` | Deep-clones the client (including independent `header` and `cookies` maps) for safe concurrent customization. |
| `g.Client() *gclient.Client` | Convenience factory from `frame/g` returning a new `*gclient.Client` instance. |

## Core Features

- **Fluent Request Methods**: Full support for `Get`, `Post`, `Put`, `Delete`, `Patch`, `Head`, `Connect`, `Options`, and `Trace`, along with convenience `*Content`, `*Bytes`, and `*Var` helpers, plus `DoRequestObj` for type-safe calls using standardized request/response structs.
- **Fine-Grained Timeout and Retry**: Supports total timeout (`SetTimeout`), transport-level timeouts (`SetTransportTimeout`, `SetResponseHeaderTimeout`, `SetTLSHandshakeTimeout`, `SetExpectContinueTimeout`), automatic retries (`SetRetry`), redirect limits (`SetRedirectLimit`), and custom `Transport`, `Proxy`, and `TLS` configuration.
- **Middleware Interceptors**: Chainable interceptor pipeline via `Use` and `Next` for unified authentication headers, request logging, circuit breaking, or custom error handling.
- **Service Discovery and Load Balancing**: Built-in discovery middleware integrates with `SetDiscovery` (`gsvc.Discovery`) and `SetBuilder` (`gsel.Builder`) to resolve service names and balance requests automatically.
- **Built-in Observability**: Automatically attaches OpenTelemetry observability middleware for distributed trace propagation (`gtrace`) and HTTP client metrics collection (`gmetric`).
- **Developer Conveniences**: Custom `Header`, `Cookie`, and `ContentType`, `BasicAuth`, URL prefix (`SetPrefix`), browser mode (`SetBrowserMode` for automatic cookie persistence), `@file:` file uploads, and raw request/response inspection.

## Related Documentation

- [HTTPClient](https://goframe.org/en/docs/web/http-client)
- [HTTPClient - Examples](https://goframe.org/en/docs/web/http-client-example)
- [HTTPClient - Timeout & Retry](https://goframe.org/en/docs/web/http-client-timeout-retry)
- [HTTPClient - Middleware](https://goframe.org/en/docs/web/http-client-middleware)
- [HTTPClient - Service Discovery & Load Balancing](https://goframe.org/en/docs/web/http-client-discovery)
- [HTTPClient - Client SDK](https://goframe.org/en/docs/web/http-client-sdk)
- [HTTPClient - Metrics](https://goframe.org/en/docs/web/http-client-metrics)
