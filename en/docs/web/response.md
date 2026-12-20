---
title: "Response"
url: "https://goframe.org/en/docs/web/response"
markdown_url: "https://goframe.org/en/docs/web/response.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Web Server"
category: "Web Server / Response Output"
published: "2024-11-24"
updated: "2026-12-18"
description: "A comprehensive guide to HTTP Server response handling in GoFrame using the ghttp.Response object. Covers the buffered output mechanism, Flush for immediate output, accurate v2 method signatures for Write, WriteJson, WriteJsonP, WriteXml, WriteTpl, and WriteStatus, as well as setting HTTP response headers with standard http.Header methods and canonical ghttp.Header* constants."
keywords: ["GoFrame", "GoFrame Framework", "HTTP Server", "ghttp.Response", "Response Output", "Buffer Mechanism", "Flush", "Write Method", "WriteJson", "WriteJsonP", "WriteXml", "WriteTpl", "WriteStatus", "Header Operations", "ghttp.Header Constants"]
---

# Response

## Introduction

In `HTTP Server`, response output is handled by the `ghttp.Response` object, which embeds a buffered writer (wrapping the standard library's `http.ResponseWriter`, accessible via `RawWriter()`). Data output is performed through `Write*` methods with a built-in `Buffer` mechanism: data is first written into an in-memory buffer and sent to the client once request handling finishes, delivering high performance and allowing middleware to inspect or rewrite responses cleanly. At any time, you can call `Flush()` to immediately send buffered data to the client and clear the buffer.

Common methods (for the complete API reference, see [https://pkg.go.dev/github.com/gogf/gf/v2/net/ghttp#Response](https://pkg.go.dev/github.com/gogf/gf/v2/net/ghttp#Response)):

```go
func (r *Response) Write(content ...any)
func (r *Response) WriteExit(content ...any)
func (r *Response) WriteJson(content any)
func (r *Response) WriteJsonExit(content any)
func (r *Response) WriteJsonP(content any)
func (r *Response) WriteJsonPExit(content any)
func (r *Response) WriteOver(content ...any)
func (r *Response) WriteOverExit(content ...any)
func (r *Response) WriteStatus(status int, content ...any)
func (r *Response) WriteStatusExit(status int, content ...any)
func (r *Response) WriteTpl(tpl string, params ...gview.Params) error
func (r *Response) WriteTplContent(content string, params ...gview.Params) error
func (r *Response) WriteTplDefault(params ...gview.Params) error
func (r *Response) WriteXml(content any, rootTag ...string)
func (r *Response) WriteXmlExit(content any, rootTag ...string)
func (r *Response) Writef(format string, params ...any)
func (r *Response) WritefExit(format string, params ...any)
func (r *Response) Writefln(format string, params ...any)
func (r *Response) WriteflnExit(format string, params ...any)
func (r *Response) Writeln(content ...any)
func (r *Response) WritelnExit(content ...any)
func (r *Response) Flush()
```

Brief explanation:

1. `Write*` methods append data of any type to the response buffer with automatic type conversion.
2. `Write*Exit` methods append data to the response buffer and immediately exit the currently executing `HTTP Handler`, commonly used as a convenient alternative to `return`.
3. `WriteOver*` methods clear the existing response buffer and overwrite it with the new content.
4. `WriteStatus*` methods set the HTTP status code and optional response body (defaulting to the standard status text when `content` is omitted).
5. `WriteJson*`, `WriteJsonP*`, and `WriteXml*` methods output formatted data. Note that they have **no return value** (if encoding fails, they panic internally and the framework recovers it as an HTTP `500` error).
6. `WriteTpl*` methods parse and output template files or raw template content, returning any `error` encountered during parsing.
7. `Flush()` immediately flushes buffered content to the client and clears the buffer, commonly used in `SSE` and streaming responses.

## `Header` Operations

Response headers can be read and modified using standard `http.Header` methods, for example:

```go
r.Response.Header().Set("Content-Type", "text/plain; charset=utf-8")
```

Since `v2.10.4`, the `ghttp` package exports canonical HTTP header name constants (formatted according to `net/textproto.CanonicalMIMEHeaderKey`, avoiding repeated re-canonicalization on `Header().Get/Set/Del` calls). Using these constants is recommended:

```go
r.Response.Header().Set(ghttp.HeaderContentType, "text/plain; charset=utf-8")
r.Response.Header().Set(ghttp.HeaderContentDisposition, `attachment; filename="report.csv"`)
```

Commonly used exported constants:

| Constant | Header Value | Typical Use |
| --- | --- | --- |
| `ghttp.HeaderContentType` | `Content-Type` | Media type of the content |
| `ghttp.HeaderContentLength` | `Content-Length` | Content length in bytes |
| `ghttp.HeaderContentEncoding` | `Content-Encoding` | Response encoding (e.g., `gzip`) |
| `ghttp.HeaderContentDisposition` | `Content-Disposition` | File download attachment filename |
| `ghttp.HeaderLocation` | `Location` | HTTP redirect target URL |
| `ghttp.HeaderServer` | `Server` | Server identifier header |
| `ghttp.HeaderTraceId` | `Trace-Id` | Distributed tracing ID header |
| `ghttp.HeaderAcceptRanges` | `Accept-Ranges` | Byte-range request support |
| `ghttp.HeaderWwwAuthenticate` | `Www-Authenticate` | HTTP authentication challenge |
| `ghttp.HeaderAccessControlAllowOrigin` | `Access-Control-Allow-Origin` | CORS allowed origin |
| `ghttp.HeaderAccessControlExposeHeaders` | `Access-Control-Expose-Headers` | CORS response headers exposed to browsers |

:::tip
In addition to the response headers above, `ghttp` also exports request header constants (`HeaderAuthorization`, `HeaderAcceptEncoding`, `HeaderOrigin`, `HeaderReferer`, `HeaderXForwardedFor`, `HeaderXRealIp`, `HeaderXRequestedWith`) and full CORS header constants. See `net/ghttp/ghttp_header.go` for the complete list.
:::

## Documentation

## Directory Index

- [Response - Buffering](https://goframe.org/en/docs/web/response-buffering.md): A detailed guide to response buffering control on ghttp.Response in GoFrame. Covers all key buffer and state-inspection…
- [Response - JSON/XML](https://goframe.org/en/docs/web/response-json-xml.md): A detailed guide to returning JSON, JSONP, and XML responses using ghttp.Response in GoFrame. Covers exact…
- [Response - Redirect](https://goframe.org/en/docs/web/response-redirect.md): A practical guide to HTTP redirection in GoFrame using ghttp.Response's RedirectTo and RedirectBack methods. Explains…
- [Response - Exit](https://goframe.org/en/docs/web/response-exit-exitall-exithook.md): A detailed guide to request flow exit control in GoFrame using Exit, ExitAll, ExitHook, and IsExited on ghttp.Request.…
- [Response - File Downloading](https://goframe.org/en/docs/web/response-file-downloading.md): A complete guide to serving static files, attachment downloads, and in-memory streaming downloads via ghttp.Response in…
- [Response - Template Parsing](https://goframe.org/en/docs/web/response-template.md): A complete guide to template parsing and rendering with ghttp.Response and ghttp.Request in GoFrame. Covers WriteTpl*/P…
- [Response - Streaming](https://goframe.org/en/docs/web/response-stream.md): A complete guide to implementing HTTP streaming and SSE (Server-Sent Events) responses in GoFrame using…
