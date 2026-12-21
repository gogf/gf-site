---
title: "HTTPClient"
url: "https://goframe.org/docs/web/http-client"
markdown_url: "https://goframe.org/docs/web/http-client.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "WEB 服务开发"
category: "WEB 服务开发 / HTTPClient"
published: "2024-10-21"
updated: "2026-12-21"
description: "详细介绍GoFrame框架内置的高性能HTTP客户端gclient组件，涵盖g.Client、gclient.New、NewWithTimeout与NewWithHttpClient构造方法、默认30秒超时与Transport连接池配置、常用Set*配置与链式调用方法、结构化请求DoRequestObj、Response返回对象操作与资源关闭规范，以及v2.9服务发现默认关闭等重要行为说明。"
keywords: ["GoFrame", "GoFrame框架", "HTTP客户端", "gclient", "HTTP请求", "链式操作", "HTTP方法", "自定义请求", "连接池", "返回对象", "NewWithTimeout", "NewWithHttpClient", "DoRequestObj", "SetTransportTimeout", "SetDiscovery", "SetBodyContent"]
---

# HTTPClient

## 基本介绍

`GoFrame` 框架提供了强大便捷易用的 `HTTP` 客户端，由 `gclient` 组件实现，对象创建可以通过 `gclient.New()` 包方法，也可以通过 `g.Client()` 快捷方法调用，同时支持通过 `gclient.NewWithTimeout()` 指定整体超时或通过 `gclient.NewWithHttpClient()` 复用自定义 `*http.Client`。由于 `gclient.Client` 内部封装扩展于标准库的 `http.Client` 对象，因此标准库 `http.Client` 支持的特性，`gclient.Client` 也同样支持。

**方法列表**：[https://pkg.go.dev/github.com/gogf/gf/v2/net/gclient](https://pkg.go.dev/github.com/gogf/gf/v2/net/gclient)

### 构造方法与默认配置

```go
// 创建默认整体超时为 30 秒的 HTTP 客户端（g.Client() 内部直接调用此方法）
func New() *Client

// 创建指定整体超时时间的 HTTP 客户端（v2.10.3 新增）
func NewWithTimeout(timeout time.Duration) *Client

// 基于自定义 *http.Client 创建客户端（若 client 为 nil 会触发 panic）
func NewWithHttpClient(client *http.Client) *Client
```

**简要说明**：

1. 我们可以使用 `g.Client()`、`gclient.New()` 或 `gclient.NewWithTimeout(timeout)` 创建 `gclient.Client` 对象，随后使用该对象执行请求。客户端对象底层依托 `http.Transport` 管理连接，本身没有 `Close` 方法，可以安全复用。`g.Client()` 与 `gclient.New()` 默认整体请求超时为 **30 秒**。
2. 客户端提供了一系列以 `HTTP Method` 命名的方法（`Get`、`Post`、`Put`、`Delete`、`Head`、`Patch`、`Connect`、`Options`、`Trace` 及 `PostForm`），调用这些方法将会发起对应的 `HTTP` 请求；同时 `DoRequest` 是核心的通用请求方法，用户可以调用该方法发起自定义 `HTTP Method` 的请求。
3. 请求返回结果为 `*gclient.Response` 对象，可通过 `ReadAll` / `ReadAllString` 方法获取响应内容。该对象在使用完毕后**必须**通过 `Close` 方法关闭（通常使用 `defer r.Close()`），防止文件句柄与内存泄漏。
4. `*Bytes` 方法（如 `GetBytes`、`PostBytes`、`RequestBytes`）用于直接获取服务端返回的二进制数据并自动关闭响应，请求失败返回 `nil`；`*Content` 方法（如 `GetContent`、`PostContent`、`RequestContent`）用于获取字符串结果数据，请求失败返回空字符串；`*Var` 方法（如 `GetVar`、`PostVar`、`RequestVar`）将结果封装为泛型对象 `*gvar.Var` 便于结构体转换（失败或为空时返回空泛型对象，不影响链式转换）。
5. 客户端还提供了面向结构化请求/响应对象的 `DoRequestObj(ctx, req, res)` 方法，可直接基于结构体 `g.Meta` 标签中的 `path` 和 `method` 发起请求并自动填充路径参数与扫描响应结果；若需要生成完整的强类型客户端调用库，可参考 [HTTPClient-客户端SDK](https://goframe.org/docs/web/http-client-sdk)。
6. 请求方法中的参数 `data ...any` 可传递任意数据类型（常见如 `string`、`[]byte`、`map`、`struct`）。当 `Content-Type` 为 `application/json` 或 `application/xml`（包含带 `charset` 等参数的形式）时，非字符串参数会自动编码为 `JSON` 或 `XML`；其他媒体类型下，`map`/`struct` 默认会自动执行 `url encode` 编码（可通过 `NoUrlEncode()` 关闭），详见 [HTTPClient-自定义ContentType](https://goframe.org/docs/web/http-client-content-type)。

:::warning
请始终使用 `g.Client()`、`gclient.New()`、`gclient.NewWithTimeout()` 或 `gclient.NewWithHttpClient()` 创建 `Client` 对象，切勿直接使用 `new(gclient.Client)` 或 `&gclient.Client{}` 初始化客户端，否则内部 `Transport`、默认 `Header` 及内置中间件均未初始化，会导致请求异常或空指针问题。
:::

## 常用配置方法

`Set*` 系列方法用于直接修改当前 `Client` 实例的配置（多数返回 `*Client` 便于连续配置），涵盖超时控制、`Transport` 定制、服务发现、TLS 证书与请求参数等：

```go
// 超时配置（Transport 阶段细粒度超时为 v2.10.3 新增）
func (c *Client) SetTimeout(t time.Duration) *Client
func (c *Client) SetTransportTimeout(responseHeaderTimeout, tlsHandshakeTimeout, expectContinueTimeout time.Duration) *Client
func (c *Client) SetResponseHeaderTimeout(t time.Duration) *Client
func (c *Client) SetTLSHandshakeTimeout(t time.Duration) *Client
func (c *Client) SetExpectContinueTimeout(t time.Duration) *Client

// Transport 与 TLS 配置
func (c *Client) SetTransport(transport http.RoundTripper) *Client
func (c *Client) SetTLSKeyCrt(crtFile, keyFile string) error
func (c *Client) SetTLSConfig(tlsConfig *tls.Config) error

// 服务发现与负载均衡配置
func (c *Client) SetDiscovery(discovery gsvc.Discovery)
func (c *Client) SetBuilder(builder gsel.Builder)

// 请求头、Cookie、代理、重试及编码等常用配置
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

详细用法请参考 [HTTPClient-超时与重试](https://goframe.org/docs/web/http-client-timeout-retry)、[HTTPClient-自定义Transport](https://goframe.org/docs/web/http-client-transport)、[HTTPClient-代理Proxy设置](https://goframe.org/docs/web/http-client-proxy) 以及 [HTTPClient-服务发现与负载均衡](https://goframe.org/docs/web/http-client-discovery)。

## 链式操作

`GoFrame` 框架的客户端支持便捷的链式操作，常用方法如下（文档方法列表可能滞后于源码，建议查阅接口文档或源码 [https://pkg.go.dev/github.com/gogf/gf/v2/net/gclient](https://pkg.go.dev/github.com/gogf/gf/v2/net/gclient)）：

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

简要说明：

1. `Prefix` 方法用于设置当前请求的 URL 前缀（如 `http://127.0.0.1:8199/api/v1`）。
2. `Header` / `HeaderRaw` 方法用于设置当前请求的自定义 `Header` 信息。
3. `Discovery` 方法用于为当前请求链设置服务发现对象；传入 `nil` 可针对本次请求临时关闭服务发现，详见 [HTTPClient-服务发现与负载均衡](https://goframe.org/docs/web/http-client-discovery)。
4. `Cookie` 方法用于设置当前请求的自定义 `Cookie` 信息。
5. `ContentType` / `ContentJson` / `ContentXml` 方法用于设置当前请求的 `Content-Type` 信息，并支持根据媒体类型自动对参数进行 `JSON` / `XML` 编码。
6. `Timeout` 方法用于设置当前请求的整体超时时间。
7. `BasicAuth` 方法用于设置 `HTTP Basic Auth` 校验信息。
8. `Retry` 方法用于设置请求失败时的重试次数与重试间隔，详见 [HTTPClient-超时与重试](https://goframe.org/docs/web/http-client-timeout-retry)。
9. `Proxy` 方法用于设置 `http` 或 `socks5` 访问代理，详见 [HTTPClient-代理Proxy设置](https://goframe.org/docs/web/http-client-proxy)。
10. `RedirectLimit` 方法用于限制重定向跳转次数。
11. `NoUrlEncode` 方法用于禁用表单/查询参数的自动 `URL` 编码。
12. `Use` 方法用于向当前客户端注册拦截器/中间件，详见 [HTTPClient-拦截器中间件](https://goframe.org/docs/web/http-client-middleware)。

:::tip
除 `Use` 是在当前客户端实例上直接追加中间件外，其余链式方法内部均会先调用 `c.Clone()` 克隆一个新客户端再修改配置，因此不会影响原客户端实例的设置，便于在复用基础客户端时针对单次请求做差异化定制。
:::

## 结构化请求

`gclient.Client` 内置了 `DoRequestObj` 方法，可直接配合包含 `g.Meta` 标签的规范结构体发送请求，无需手动拼接路径与解析响应：

```go
func (c *Client) DoRequestObj(ctx context.Context, req, res any) error
```

- 自动读取 `req` 结构体中 `g.Meta` 的 `path` 与 `method` 标签，并将路径中的 `{param}` 占位符替换为 `req` 中的对应字段值；
- 通过 `RequestVar` 发起请求，并在响应非空时自动调用 `Scan(res)` 扫描到目标响应结构体指针 `res` 中。

若业务需要统一的响应信封解包、业务错误码转换以及通过 `gf gen ctrl` 一键自动生成强类型客户端 SDK，请进一步参考 [HTTPClient-客户端SDK](https://goframe.org/docs/web/http-client-sdk)。

## 返回对象

`gclient.Response` 为 `HTTP` 对应请求的返回结果对象，该对象嵌入继承了标准库的 `*http.Response`，可以直接使用 `http.Response` 的所有字段与方法。在此基础之上增加了以下几个常用方法：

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

简要说明：

- `Raw` / `RawDump` / `RawRequest` / `RawResponse` 用于调试阶段输出完整的原始请求与响应报文（详见 [HTTPClient-请求信息打印](https://goframe.org/docs/web/http-client-raw-request-response)）；
- `SetBodyContent` 用于覆写响应体内容并同步更新 `ContentLength`，常用于在后置中间件中读取或改写响应体（详见 [HTTPClient-拦截器中间件](https://goframe.org/docs/web/http-client-middleware)）；
- **资源关闭提醒**：`Response` 必须手动调用 `Close` 方法关闭。无论是否读取响应内容，都应将返回对象赋值给变量并在错误检查后调用 `defer r.Close()`，否则会造成连接与文件句柄泄漏。

## 重要说明

:::warning
**服务发现默认行为变更（`v2.9.0` 起）**：自 `GoFrame v2.9.0`（`#4174`）起，`gclient` 在初始化时默认将 `discovery` 设为 `nil`。即使应用中已通过 `gsvc.SetRegistry(...)` 注册了全局服务发现，通过 `g.Client()`、`gclient.New()`、`gclient.NewWithTimeout()` 或 `gclient.NewWithHttpClient()` 创建的客户端也**不再默认启用服务发现**。如需通过服务名发起调用，必须显式调用 `client.SetDiscovery(gsvc.GetRegistry())` 或链式调用 `client.Discovery(gsvc.GetRegistry())`，详见 [HTTPClient-服务发现与负载均衡](https://goframe.org/docs/web/http-client-discovery)。
:::

1. **默认 `Transport` 与连接池配置**：`gclient.New()` 与 `gclient.NewWithTimeout()` 会从标准库 `http.DefaultTransport` 克隆基础配置（继承 `Proxy`、`IdleConnTimeout`、`TLSHandshakeTimeout`、`ExpectContinueTimeout`、`ForceAttemptHTTP2` 等标准默认值），并默认设置 `TLSClientConfig: &tls.Config{InsecureSkipVerify: true}`（默认跳过服务端 `HTTPS` 证书校验以兼容自签名证书，生产环境建议通过 `SetTLSConfig` 显式开启校验）、`DisableKeepAlives: true`（默认关闭 `KeepAlive` 长连接复用）、`MaxIdleConnsPerHost: 50` 及 `MaxConnsPerHost: 100`。若需要启用长连接池复用或开启严格的 `HTTPS` 证书校验，请务必将 `DisableKeepAlives` 设为 `false` 或通过 `SetTLSConfig` / `SetTransport` 自定义配置，详见 [HTTPClient-自定义Transport](https://goframe.org/docs/web/http-client-transport)。
2. **默认超时与细粒度超时控制**：`g.Client()` 与 `gclient.New()` 默认整体超时为 **30 秒**；`v2.10.3` 起新增 `NewWithTimeout` 以及 `SetTransportTimeout`、`SetResponseHeaderTimeout`、`SetTLSHandshakeTimeout`、`SetExpectContinueTimeout` 等阶段级超时配置方法，详见 [HTTPClient-超时与重试](https://goframe.org/docs/web/http-client-timeout-retry)。
3. **内置可观测性中间件**：通过 `NewWithHttpClient`（包含 `g.Client()`、`gclient.New()`、`gclient.NewWithTimeout()`）创建的客户端默认注册了内置可观测性中间件 `internalMiddlewareObservability`，在全局开启链路追踪或指标监控后会自动采集 Trace 与 Metric 数据，详见 [HTTPClient-监控指标](https://goframe.org/docs/web/http-client-metrics)。
4. **高级能力**：**连接池参数设定**、**双向 TLS（mTLS）与证书校验**、**Unix Socket 通信**、**连接代理设置**及**强类型客户端 SDK** 等高级功能，可分别参考 [HTTPClient-自定义Transport](https://goframe.org/docs/web/http-client-transport)、[HTTPClient-代理Proxy设置](https://goframe.org/docs/web/http-client-proxy) 与 [HTTPClient-客户端SDK](https://goframe.org/docs/web/http-client-sdk)。

## 相关文档

## 目录导航

- [HTTPClient-基本使用](https://goframe.org/docs/web/http-client-example.md)：详细介绍GoFrame框架中gclient HTTP客户端的基本使用方法，涵盖GET、POST、DELETE请求及文件下载，支持表单参数、map/struct与JSON数据自动识别提交。同时补充说明PostForm与规范路由DoReque…
- [HTTPClient-文件上传](https://goframe.org/docs/web/http-client-file-uploading.md)：详细介绍GoFrame框架中HTTP客户端与服务端的文件上传实现方案，涵盖单文件上传、多文件批量上传以及@file:参数语法。同时讲解了通过UploadFile.Filename自定义保存文件名、ClientMaxBodySize大小限制…
- [HTTPClient-自定义Cookie](https://goframe.org/docs/web/http-client-cookie.md)：详细介绍GoFrame框架中gclient HTTP客户端自定义和管理Cookie的方法，包括原地设置SetCookie/SetCookieMap、链式克隆设置Cookie，以及自动保存与回传服务端Cookie的浏览器模式SetBrows…
- [HTTPClient-自定义Header](https://goframe.org/docs/web/http-client-header.md)：详细介绍GoFrame框架中gclient HTTP客户端自定义HTTP请求Header的方法，涵盖原地设置的SetHeader、SetHeaderMap、SetHeaderRaw和快捷设置User-Agent的SetAgent，以及链式…
- [HTTPClient-自定义ContentType](https://goframe.org/docs/web/http-client-content-type.md)：详细介绍在GoFrame框架HTTPClient（gclient）中使用SetContentType、ContentType、ContentJson与ContentXml配置请求Content-Type的方法，以及基于mime.Parse…
- [HTTPClient-自定义Transport](https://goframe.org/docs/web/http-client-transport.md)：详细介绍在GoFrame框架中自定义HTTPClient（gclient）底层Transport的完整用法。解析默认Transport配置与长连接池复用必须将DisableKeepAlives设为false的关键要点，涵盖SetTrans…
- [HTTPClient-请求信息打印](https://goframe.org/docs/web/http-client-raw-request-response.md)：详细介绍GoFrame框架中gclient HTTP客户端获取和打印原始HTTP请求与响应信息的方法，包括Raw、RawDump、RawRequest和RawResponse，便于开发与接口调试。示例展示如何发送POST请求、及时关闭Re…
- [HTTPClient-代理Proxy设置](https://goframe.org/docs/web/http-client-proxy.md)：详细介绍在GoFrame框架HTTPClient（gclient）中配置HTTP与SOCKS5代理服务器地址的方法。涵盖SetProxy配置方法与Proxy链式调用、支持鉴权的代理URL格式、默认环境变量代理继承机制，重点提示SOCKS5…
- [HTTPClient-拦截器/中间件](https://goframe.org/docs/web/http-client-middleware.md)：详细介绍GoFrame框架中HTTPClient（gclient）拦截器与中间件机制，包括HandlerFunc签名、Use注册与Next链式执行模型、前置中间件修改请求体与后置中间件配合SetBodyContent改写响应体的标准写法，…
- [HTTPClient-常见问题](https://goframe.org/docs/web/http-client-faq.md)：解释如何有效使用GoFrame框架中的gclient.Client对象，以提高效率和降低资源使用。包含gclient.Client对象复用的建议以及如何处理非法字符问题，通过示例演示设置正确的ContentType。
- [HTTPClient-监控指标](https://goframe.org/docs/web/http-client-metrics.md)：详细介绍GoFrame框架HTTPClient（gclient）内置监控指标体系，包括默认关闭策略与全局gmetric启用条件、7项核心指标的准确名称与指标类型（含http.client.connection_duration下划线命名及…
- [HTTPClient-超时与重试](https://goframe.org/docs/web/http-client-timeout-retry.md)：全面介绍GoFrame框架中HTTPClient（gclient）客户端的超时控制与请求失败重试配置机制。详细说明客户端整体超时默认值（30秒）、NewWithTimeout构造方法、SetTimeout与链式Timeout调用以及con…
- [HTTPClient-服务发现与负载均衡](https://goframe.org/docs/web/http-client-discovery.md)：详细介绍GoFrame框架中HTTPClient（gclient）的服务发现与客户端负载均衡配置方法。重点说明自v2.9.0起的重要行为变更：即使全局调用了gsvc.SetRegistry，gclient默认也不再自动启用服务发现，必须显…
- [HTTPClient-客户端SDK](https://goframe.org/docs/web/http-client-sdk.md)：详细介绍GoFrame框架中contrib/sdk/httpclient/v2客户端SDK组件的完整用法。涵盖配合gf gen ctrl自动生成强类型HTTP客户端SDK的完整流程与配置项，详解httpclient.Config各项配置、…
