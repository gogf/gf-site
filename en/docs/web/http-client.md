---
title: "HTTPClient"
url: "https://goframe.org/en/docs/web/http-client"
markdown_url: "https://goframe.org/en/docs/web/http-client.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Web Server"
category: "Web Server / HTTPClient"
published: "2024-11-24"
updated: "2026-12-21"
description: "A comprehensive overview of GoFrame's high-performance HTTP client component gclient. Covers constructors including g.Client, gclient.New, NewWithTimeout, and NewWithHttpClient, default 30-second timeout and Transport connection pool settings, Set* configuration and chainable methods, structured DoRequestObj requests, Response handling and closing rules, and key behavioral notes such as opt-in service discovery since v2.9.0."
keywords: ["GoFrame", "GoFrame Framework", "HTTP Client", "gclient", "HTTP Request", "Chain Operations", "HTTP Methods", "Custom Requests", "Connection Pool", "Return Objects", "NewWithTimeout", "NewWithHttpClient", "DoRequestObj", "SetTransportTimeout", "SetDiscovery", "SetBodyContent"]
---

# HTTPClient

## Introduction

The `GoFrame` framework provides a powerful and easy-to-use `HTTP` client implemented by the `gclient` component. You can create a client instance via `gclient.New()` or the shortcut `g.Client()`, specify a custom overall timeout with `gclient.NewWithTimeout()`, or wrap an existing `*http.Client` using `gclient.NewWithHttpClient()`. Because `gclient.Client` embeds and extends the standard library's `http.Client`, all standard `http.Client` capabilities are also supported.

**API Documentation**: [https://pkg.go.dev/github.com/gogf/gf/v2/net/gclient](https://pkg.go.dev/github.com/gogf/gf/v2/net/gclient)

### Constructors & Default Settings

```go
// Create an HTTP client with a default overall timeout of 30 seconds (called by g.Client())
func New() *Client

// Create an HTTP client with a specified overall timeout (added in v2.10.3)
func NewWithTimeout(timeout time.Duration) *Client

// Create a client wrapping a custom *http.Client (panics if client is nil)
func NewWithHttpClient(client *http.Client) *Client
```

**Brief Explanation**:

1. You can create a `gclient.Client` via `g.Client()`, `gclient.New()`, or `gclient.NewWithTimeout(timeout)` and reuse it across requests. Because connection lifecycle management is handled by the underlying `http.Transport`, `Client` itself does not have a `Close` method. Both `g.Client()` and `gclient.New()` default to an overall request timeout of **30 seconds**.
2. The client provides methods named after standard `HTTP` methods (`Get`, `Post`, `Put`, `Delete`, `Head`, `Patch`, `Connect`, `Options`, `Trace`, and `PostForm`), as well as the core `DoRequest` method for sending requests with any custom `HTTP Method`.
3. Request methods return a `*gclient.Response` object, from which you can read the response body using `ReadAll` or `ReadAllString`. You **must** call `Close` on every non-nil response after use (typically via `defer r.Close()`) to avoid file descriptor and memory leaks.
4. `*Bytes` methods (such as `GetBytes`, `PostBytes`, `RequestBytes`) return the raw response body as `[]byte` and automatically close the response (returning `nil` on failure); `*Content` methods (`GetContent`, `PostContent`, `RequestContent`) return the body as a `string` (returning `""` on failure); `*Var` methods (`GetVar`, `PostVar`, `RequestVar`) wrap the result into a generic `*gvar.Var` for convenient struct scanning (returning an empty `*gvar.Var` on failure or empty response).
5. The client also provides `DoRequestObj(ctx, req, res)` for struct-driven requests that read `path` and `method` tags from `g.Meta`, substitute path placeholders, and scan the response into `res`. For full strongly-typed client SDK generation, see [HTTPClient - Client SDK](https://goframe.org/en/docs/web/http-client-sdk).
6. The `data ...any` parameter accepts arbitrary types (commonly `string`, `[]byte`, `map`, or `struct`). When `Content-Type` has a media type of `application/json` or `application/xml` (even with parameters like `charset=utf-8`), non-string values are automatically serialized to `JSON` or `XML`; for other media types, `map`/`struct` values are URL-encoded by default (unless disabled via `NoUrlEncode()`). See [HTTPClient - ContentType](https://goframe.org/en/docs/web/http-client-content-type) for details.

:::warning
Always create `Client` instances with `g.Client()`, `gclient.New()`, `gclient.NewWithTimeout()`, or `gclient.NewWithHttpClient()`. Do **not** construct one directly via `new(gclient.Client)` or `&gclient.Client{}`, as its internal `Transport`, default headers, and built-in middlewares will remain uninitialized.
:::

## Configuration Methods

The `Set*` methods modify the current `Client` instance in place (most return `*Client` for convenient chaining), covering timeouts, `Transport` customization, service discovery, TLS certificates, and request options:

```go
// Timeout configuration (transport-phase timeouts added in v2.10.3)
func (c *Client) SetTimeout(t time.Duration) *Client
func (c *Client) SetTransportTimeout(responseHeaderTimeout, tlsHandshakeTimeout, expectContinueTimeout time.Duration) *Client
func (c *Client) SetResponseHeaderTimeout(t time.Duration) *Client
func (c *Client) SetTLSHandshakeTimeout(t time.Duration) *Client
func (c *Client) SetExpectContinueTimeout(t time.Duration) *Client

// Transport & TLS configuration
func (c *Client) SetTransport(transport http.RoundTripper) *Client
func (c *Client) SetTLSKeyCrt(crtFile, keyFile string) error
func (c *Client) SetTLSConfig(tlsConfig *tls.Config) error

// Service discovery & load balancing configuration
func (c *Client) SetDiscovery(discovery gsvc.Discovery)
func (c *Client) SetBuilder(builder gsel.Builder)

// Headers, cookies, proxy, retry, and encoding configuration
func (c *Client) SetPrefix(prefix string) *Client
func (c *Client) SetHeader(key, value string) *Client
func (c *Client) SetHeaderMap(m map[string]string) *Client
func (c *Client) SetHeaderRaw(headers string) *Client
func (c *Client) SetAgent(agent string) *Client
func (c *Client) SetContentType(contentType string) *Client
func (c *Client) SetCookie(key, value string) *Client
func (c *Client) SetCookieMap(m map[string]string) *Client
func (c *Client) SetBrowserMode(enabled bool) *Client
func (c *Client) SetBasicAuth(user, pass string) *Client
func (c *Client) SetProxy(proxyURL string)
func (c *Client) SetRetry(retryCount int, retryInterval time.Duration) *Client
func (c *Client) SetRedirectLimit(redirectLimit int) *Client
func (c *Client) SetNoUrlEncode(noUrlEncode bool) *Client
```

For detailed guides, see [HTTPClient - Timeout & Retry](https://goframe.org/en/docs/web/http-client-timeout-retry), [HTTPClient - Transport](https://goframe.org/en/docs/web/http-client-transport), [HTTPClient - Proxy](https://goframe.org/en/docs/web/http-client-proxy), and [HTTPClient - Service Discovery & Load Balancing](https://goframe.org/en/docs/web/http-client-discovery).

## Chain Operations

`GoFrame`'s HTTP client supports convenient chainable operations. Commonly used methods are listed below (the documentation may lag behind the source code; refer to the API docs at [https://pkg.go.dev/github.com/gogf/gf/v2/net/gclient](https://pkg.go.dev/github.com/gogf/gf/v2/net/gclient) for the complete list):

```go
func (c *Client) Prefix(prefix string) *Client
func (c *Client) Header(m map[string]string) *Client
func (c *Client) HeaderRaw(headers string) *Client
func (c *Client) Discovery(discovery gsvc.Discovery) *Client
func (c *Client) Cookie(m map[string]string) *Client
func (c *Client) ContentType(contentType string) *Client
func (c *Client) ContentJson() *Client
func (c *Client) ContentXml() *Client
func (c *Client) Timeout(t time.Duration) *Client
func (c *Client) BasicAuth(user, pass string) *Client
func (c *Client) Retry(retryCount int, retryInterval time.Duration) *Client
func (c *Client) Proxy(proxyURL string) *Client
func (c *Client) RedirectLimit(redirectLimit int) *Client
func (c *Client) NoUrlEncode() *Client
func (c *Client) Use(handlers ...HandlerFunc) *Client
```

Brief Explanation:

1. `Prefix` sets the URL prefix for the chained request (e.g., `http://127.0.0.1:8199/api/v1`).
2. `Header` / `HeaderRaw` sets custom HTTP headers for the chained request.
3. `Discovery` configures service discovery for the chained request; pass `nil` to disable discovery for a specific call. See [HTTPClient - Service Discovery & Load Balancing](https://goframe.org/en/docs/web/http-client-discovery).
4. `Cookie` sets custom cookies for the chained request.
5. `ContentType` / `ContentJson` / `ContentXml` sets the `Content-Type` header and automatically encodes structured payloads to `JSON` or `XML` based on the resolved media type.
6. `Timeout` sets the overall timeout for the chained request.
7. `BasicAuth` sets `HTTP Basic Auth` credentials.
8. `Retry` sets the retry count and retry interval on request failure. See [HTTPClient - Timeout & Retry](https://goframe.org/en/docs/web/http-client-timeout-retry).
9. `Proxy` sets an `http` or `socks5` proxy for the chained request. See [HTTPClient - Proxy](https://goframe.org/en/docs/web/http-client-proxy).
10. `RedirectLimit` limits the maximum number of HTTP redirects.
11. `NoUrlEncode` disables automatic URL encoding of form/query parameters.
12. `Use` registers client interceptor/middleware handlers. See [HTTPClient - Middleware](https://goframe.org/en/docs/web/http-client-middleware).

:::tip
Except for `Use`—which appends middleware directly onto the current client instance—all chainable methods above call `c.Clone()` first before applying the option. This keeps the original client instance unmodified and safe to reuse as a shared base configuration.
:::

## Structured Requests

`gclient.Client` includes the `DoRequestObj` method for sending requests directly from structured request/response objects decorated with `g.Meta` tags:

```go
func (c *Client) DoRequestObj(ctx context.Context, req, res any) error
```

- Automatically reads the `path` and `method` tags from `req`'s `g.Meta` and substitutes `{param}` path placeholders from matching fields in `req`;
- Sends the request via `RequestVar` and scans non-empty responses into the target response pointer `res`.

If you need unified response envelope unwrapping, business error-code mapping, and automated strongly-typed SDK generation via `gf gen ctrl`, see [HTTPClient - Client SDK](https://goframe.org/en/docs/web/http-client-sdk).

## Return Objects

`gclient.Response` represents the response of an HTTP request. It embeds `*http.Response`, so all standard `http.Response` fields and methods are directly accessible, plus the following helper methods:

```go
func (r *Response) GetCookie(key string) string
func (r *Response) GetCookieMap() map[string]string
func (r *Response) Raw() string
func (r *Response) RawDump()
func (r *Response) RawRequest() string
func (r *Response) RawResponse() string
func (r *Response) ReadAll() []byte
func (r *Response) ReadAllString() string
func (r *Response) SetBodyContent(content []byte)
func (r *Response) Close() error
```

Brief Explanation:

- `Raw` / `RawDump` / `RawRequest` / `RawResponse` inspect and print raw HTTP request/response wire content for debugging (see [HTTPClient - Request Dumping](https://goframe.org/en/docs/web/http-client-raw-request-response));
- `SetBodyContent` replaces the response body bytes and updates `ContentLength`, which is especially useful when reading or rewriting response bodies in post-middleware (see [HTTPClient - Middleware](https://goframe.org/en/docs/web/http-client-middleware));
- **Closing Responses**: `Response` must always be closed manually via `Close()`. Even if you do not read the body, assign the returned response to a variable and invoke `defer r.Close()` after checking the error to prevent connection and file descriptor leaks.

## Important Notes

:::warning
**Breaking Default Change for Service Discovery (Since `v2.9.0`)**: Starting in `GoFrame v2.9.0` (`#4174`), `gclient` initializes `discovery` to `nil` by default. Even if you have registered a global registry via `gsvc.SetRegistry(...)`, clients created with `g.Client()`, `gclient.New()`, `gclient.NewWithTimeout()`, or `gclient.NewWithHttpClient()` will **not** enable service discovery automatically. To resolve requests by service name, explicitly call `client.SetDiscovery(gsvc.GetRegistry())` or chain `client.Discovery(gsvc.GetRegistry())`. See [HTTPClient - Service Discovery & Load Balancing](https://goframe.org/en/docs/web/http-client-discovery).
:::

1. **Default `Transport` & Connection Pool Settings**: `gclient.New()` and `gclient.NewWithTimeout()` clone `http.DefaultTransport` (inheriting standard defaults such as `Proxy`, `IdleConnTimeout`, `TLSHandshakeTimeout`, `ExpectContinueTimeout`, and `ForceAttemptHTTP2`), then configure `TLSClientConfig: &tls.Config{InsecureSkipVerify: true}` (`HTTPS` server certificate verification disabled by default for compatibility with self-signed certificates; in production, explicitly enable verification via `SetTLSConfig`), `DisableKeepAlives: true` (HTTP keep-alive connection reuse disabled by default), `MaxIdleConnsPerHost: 50`, and `MaxConnsPerHost: 100`. To enable persistent connection pooling or strict `TLS` certificate verification, set `DisableKeepAlives = false` on the `*http.Transport` or customize TLS via `SetTLSConfig` / `SetTransport`. See [HTTPClient - Transport](https://goframe.org/en/docs/web/http-client-transport).
2. **Default & Fine-Grained Timeouts**: `g.Client()` and `gclient.New()` use a default overall timeout of **30 seconds**. Since `v2.10.3`, `NewWithTimeout` and transport-phase timeout methods (`SetTransportTimeout`, `SetResponseHeaderTimeout`, `SetTLSHandshakeTimeout`, `SetExpectContinueTimeout`) are available. See [HTTPClient - Timeout & Retry](https://goframe.org/en/docs/web/http-client-timeout-retry).
3. **Built-in Observability Middleware**: Clients created via `NewWithHttpClient` (including `g.Client()`, `gclient.New()`, and `gclient.NewWithTimeout()`) automatically register `internalMiddlewareObservability`, collecting OpenTelemetry traces and metrics whenever global tracing or metrics providers are enabled. See [HTTPClient - Metrics](https://goframe.org/en/docs/web/http-client-metrics).
4. **Advanced Features**: For connection pool tuning, mutual TLS (mTLS) and certificate verification, Unix Socket transport, HTTP/SOCKS5 proxies, and strongly-typed client SDKs, see [HTTPClient - Transport](https://goframe.org/en/docs/web/http-client-transport), [HTTPClient - Proxy](https://goframe.org/en/docs/web/http-client-proxy), and [HTTPClient - Client SDK](https://goframe.org/en/docs/web/http-client-sdk).

## Documentation

## Directory Index

- [HTTPClient - Examples](https://goframe.org/en/docs/web/http-client-example.md): A practical guide to basic HTTP client operations using gclient in the GoFrame framework, covering GET, POST, DELETE…
- [HTTPClient - File Uploading](https://goframe.org/en/docs/web/http-client-file-uploading.md): A comprehensive guide to HTTP client and server file uploading in the GoFrame framework, covering single and multiple…
- [HTTPClient - Cookie](https://goframe.org/en/docs/web/http-client-cookie.md): A complete guide to customizing and managing Cookies with GoFrame's gclient HTTP client, including in-place SetCookie…
- [HTTPClient - Header](https://goframe.org/en/docs/web/http-client-header.md): A complete guide to customizing HTTP request headers with GoFrame's gclient HTTP client, covering in-place methods…
- [HTTPClient - ContentType](https://goframe.org/en/docs/web/http-client-content-type.md): A complete guide to customizing request Content-Type in GoFrame's HTTPClient (gclient) using SetContentType,…
- [HTTPClient - Transport](https://goframe.org/en/docs/web/http-client-transport.md): A comprehensive guide to customizing the underlying Transport of GoFrame's HTTPClient (gclient). Explains default…
- [HTTPClient - Raw](https://goframe.org/en/docs/web/http-client-raw-request-response.md): A guide to inspecting and dumping raw HTTP request and response payloads using GoFrame's gclient HTTP client, covering…
- [HTTPClient - Proxy](https://goframe.org/en/docs/web/http-client-proxy.md): A practical guide to configuring HTTP and SOCKS5 proxy servers in GoFrame's HTTPClient (gclient). Covers SetProxy and…
- [HTTPClient - Middleware](https://goframe.org/en/docs/web/http-client-middleware.md): A detailed guide to GoFrame HTTPClient (gclient) interceptors and middleware. Covers the HandlerFunc signature, Use…
- [HTTPClient - FAQ](https://goframe.org/en/docs/web/http-client-faq.md): Explain how to effectively use the gclient.Client object in the GoFrame framework to improve efficiency and reduce…
- [HTTPClient - Metrics](https://goframe.org/en/docs/web/http-client-metrics.md): A complete reference to the built-in monitoring metrics of GoFrame's HTTPClient (gclient). Covers the default opt-in…
- [HTTPClient - Timeout & Retry](https://goframe.org/en/docs/web/http-client-timeout-retry.md): A comprehensive guide to timeout controls and failure retries in GoFrame's HTTPClient (gclient). Covers overall client…
- [HTTPClient - Service Discovery & Load Balancing](https://goframe.org/en/docs/web/http-client-discovery.md): A detailed guide to configuring service discovery and client-side load balancing for HTTPClient (gclient) in GoFrame.…
- [HTTPClient - Client SDK](https://goframe.org/en/docs/web/http-client-sdk.md): A comprehensive guide to the contrib/sdk/httpclient/v2 client SDK component in the GoFrame framework. Covers the…
