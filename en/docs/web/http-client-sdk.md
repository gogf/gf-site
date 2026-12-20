---
title: "HTTPClient - Client SDK"
url: "https://goframe.org/en/docs/web/http-client-sdk"
markdown_url: "https://goframe.org/en/docs/web/http-client-sdk.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Web Server"
category: "Web Server / HTTPClient"
published: "2026-12-18"
updated: "2026-12-18"
description: "A comprehensive guide to the contrib/sdk/httpclient/v2 client SDK component in the GoFrame framework. Covers the complete workflow for generating strongly-typed HTTP client SDKs with gf gen ctrl, detailed explanations of httpclient.Config options, the Handler interface and built-in DefaultHandler response unwrapping and error-code conversion, custom response handler implementation, injecting a custom gclient.Client with service discovery and middleware, and comparison with the built-in gclient.Client.DoRequestObj method."
keywords: ["GoFrame", "GoFrame Framework", "HTTPClient", "Client SDK", "httpclient", "contrib/sdk/httpclient", "gf gen ctrl", "sdkPath", "sdkStdVersion", "sdkNoV1", "DefaultHandler", "Handler", "DoRequestObj", "Strongly-Typed SDK", "Microservice Call", "Response Parsing"]
---

# HTTPClient - Client SDK

## Introduction

When communicating between services or providing a `Golang` client library for external consumers, manually concatenating URLs, serializing request payloads, and unwrapping response envelopes is repetitive and error-prone. `GoFrame` provides a dedicated client SDK foundation package, `github.com/gogf/gf/contrib/sdk/httpclient/v2`, built on top of `gclient.Client`. It encapsulates struct-driven HTTP requests, path parameter substitution, standardized response unwrapping, and business error code conversion, and integrates directly with `gf gen ctrl` to generate strongly-typed client SDKs from `api` definitions.

Installation:

```bash
go get -u github.com/gogf/gf/contrib/sdk/httpclient/v2
```

**API Documentation**: [https://pkg.go.dev/github.com/gogf/gf/contrib/sdk/httpclient/v2](https://pkg.go.dev/github.com/gogf/gf/contrib/sdk/httpclient/v2)

## Generating Strongly-Typed SDKs with `gf gen ctrl`

The `GoFrame CLI` command `gf gen ctrl` can generate strongly-typed HTTP client SDKs alongside server controllers directly from your `api` layer definitions. For the `api` directory conventions, see [API Specification - gen ctrl](https://goframe.org/en/docs/cli/gen-ctrl).

### 1. Define `api` Interfaces

Follow the `api/<module>/<version>/<file>.go` layout to define request and response structs, for example `api/user/v1/user.go`:

```go
package v1

import (
	"github.com/gogf/gf/v2/frame/g"
)

type GetOneReq struct {
	g.Meta `path:"/user/{id}" method:"get" tags:"User" summary:"Get user details"`
	Id     int64 `json:"id" in:"path" v:"required|min:1"`
}

type GetOneRes struct {
	Id   int64  `json:"id"`
	Name string `json:"name"`
}

type CreateReq struct {
	g.Meta `path:"/user" method:"post" tags:"User" summary:"Create user"`
	Name   string `json:"name" v:"required"`
}

type CreateRes struct {
	Id int64 `json:"id"`
}
```

### 2. Configure and Run `gf gen ctrl`

You can pass flags directly on the command line or configure SDK generation in `hack/config.yaml`.

**SDK-Related Options**:

| Option | Short | Default | Description |
| --- | --- | --- | --- |
| `sdkPath` | `-k` | empty | Output directory for generated HTTP SDK files (SDK generation is disabled when empty) |
| `sdkStdVersion` | `-v` | `false` | Whether to prepend the standard version prefix to SDK request paths (e.g., `/api/v1` for `v1`) |
| `sdkNoV1` | `-n` | `false` | Whether to omit the `V1` suffix from interface method names when the API version is `v1` (e.g., `User()` instead of `UserV1()`) |

**Option 1: Command Line**

```bash
gf gen ctrl -k api/sdk -v -n
```

**Option 2: Configure in `hack/config.yaml`**

```yaml
gfcli:
  gen:
    ctrl:
      - srcFolder: "api"
        dstFolder: "internal/controller"
        sdkPath: "api/sdk"
        sdkStdVersion: true
        sdkNoV1: false
```

Then run the command in the project root:

```bash
gf gen ctrl
```

### 3. Generated SDK File Structure

Given `api/user/v1/user.go` and `sdkPath: "api/sdk"`, `gf gen ctrl` generates the following files under `api/sdk`:

- `sdk.go`: SDK entry constructor (generated only once, safe to customize), providing `New(config httpclient.Config) IClient`.
- `sdk.iclient.go`: Automatically maintained top-level `IClient` interface aggregating module/version clients (e.g., `UserV1() user.IUserV1`; or `User() user.IUserV1` when `sdkNoV1: true` and version is `v1`).
- `sdk_user_v1.go`: Automatically maintained module client implementation embedding `*httpclient.Client`. Each method delegates to `i.Request(ctx, req, &res)`, and automatically appends the `/api/v1` prefix when `sdkStdVersion: true`.

### 4. Calling the Generated Strongly-Typed SDK

Consumers simply import the generated `sdk` package and the versioned `api` package to invoke remote HTTP APIs with full compile-time type safety:

```go
package main

import (
	"fmt"

	"github.com/gogf/gf/contrib/sdk/httpclient/v2"
	"github.com/gogf/gf/v2/os/gctx"

	v1 "your-project/api/user/v1"
	"your-project/api/sdk"
)

func main() {
	var (
		ctx    = gctx.New()
		client = sdk.New(httpclient.Config{
			URL:     "http://127.0.0.1:8000",
			RawDump: true,
		})
	)

	// Create a user
	createRes, err := client.UserV1().Create(ctx, &v1.CreateReq{
		Name: "john",
	})
	if err != nil {
		panic(err)
	}
	fmt.Printf("created user id: %d\n", createRes.Id)

	// Query user (automatically replaces {id} in /user/{id} with Id)
	getRes, err := client.UserV1().GetOne(ctx, &v1.GetOneReq{
		Id: createRes.Id,
	})
	if err != nil {
		panic(err)
	}
	fmt.Printf("user info: %+v\n", getRes)
}
```

## Standalone Usage of `httpclient.Client`

Even without generating code via `gf gen ctrl`, you can directly instantiate `httpclient.New` and send requests using `Request` or `Get`.

### Core Method Signatures

```go
// Create an SDK client instance
func New(config Config) *Client

// Send a request using g.Meta tags (method, path) on req, and unmarshal response data into res
func (c *Client) Request(ctx context.Context, req, res any) error

// Send a GET request, encoding in as query parameters and replacing path placeholders, then unmarshaling into out
func (c *Client) Get(ctx context.Context, path string, in, out any) error
```

Key behaviors:

1. `New(config Config)` automatically ensures a scheme prefix on `config.URL`: if `config.URL` does not start with `http` (for example `127.0.0.1:8000` or `user.svc.local`), it prepends `http://` and configures the underlying client via `client.Prefix(config.URL)`.
2. `Request(ctx, req, res)` reads `method` and `path` from `req`'s `g.Meta` tag:
   - When `method` is `GET` (case-insensitive), it delegates to `c.Get(ctx, path, req, res)`.
   - For all other HTTP methods (`POST`, `PUT`, `DELETE`, `PATCH`, etc.), it sends `req` as JSON via `ContentJson()` and passes the response to `c.HandleResponse(ctx, result, res)`.
3. Path parameter substitution: if `path` contains `{field}` placeholders (e.g., `/user/{id}`), `Client` converts `req` to a string map and URL-encodes matching values into the path.

### Standalone Example

```go
package main

import (
	"context"
	"fmt"
	"time"

	"github.com/gogf/gf/contrib/sdk/httpclient/v2"
	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/net/ghttp"
	"github.com/gogf/gf/v2/os/gctx"
)

type UserGetReq struct {
	g.Meta `path:"/user/{id}" method:"get"`
	Id     int `json:"id"`
}

type UserGetRes struct {
	Id   int    `json:"id"`
	Name string `json:"name"`
}

type UserCtrl struct{}

func (UserCtrl) Get(ctx context.Context, req *UserGetReq) (res *UserGetRes, err error) {
	return &UserGetRes{
		Id:   req.Id,
		Name: "john",
	}, nil
}

func main() {
	s := g.Server()
	s.Group("/", func(group *ghttp.RouterGroup) {
		group.Middleware(ghttp.MiddlewareHandlerResponse)
		group.Bind(new(UserCtrl))
	})
	s.SetPort(8199)
	if err := s.Start(); err != nil {
		panic(err)
	}
	defer s.Shutdown()
	time.Sleep(100 * time.Millisecond)

	// Send a strongly-typed request using httpclient.Client
	client := httpclient.New(httpclient.Config{
		URL: "http://127.0.0.1:8199",
	})
	var res *UserGetRes
	err := client.Request(gctx.New(), &UserGetReq{Id: 100}, &res)
	if err != nil {
		panic(err)
	}
	fmt.Printf("result: %+v\n", res)
}
```

## `httpclient.Config` Reference

The `httpclient.Config` struct is defined as follows:

```go
type Config struct {
	URL     string          `v:"required"` // Service address, e.g., user.svc.local, http://user.svc.local
	Client  *gclient.Client // Custom underlying *gclient.Client instance
	Handler Handler         // Custom response handler
	Logger  *glog.Logger    // Custom logger (used when RawDump is enabled)
	RawDump bool            // Whether to automatically dump raw request & response logs
}
```

Field details:

| Field | Type | Required | Default / Description |
| --- | --- | --- | --- |
| `URL` | `string` | Yes | Base address of the target service, supporting `host:port`, `http://...`, `https://...`, or a service name such as `user.svc`. Automatically prepends `http://` if the `http` prefix is omitted. |
| `Client` | `*gclient.Client` | No | Underlying HTTP client; defaults to `gclient.New()` when `nil`. Use this to configure service discovery, timeouts, retries, proxies, and middlewares. |
| `Handler` | `httpclient.Handler` | No | Response parser and error handler; defaults to `NewDefaultHandler(config.Logger, config.RawDump)` when `nil`. |
| `Logger` | `*glog.Logger` | No | Logger used by `DefaultHandler` for raw dump output; automatically falls back to `g.Log()` when `RawDump` is `true` and `Logger` is `nil`. |
| `RawDump` | `bool` | No | Default `false`. When `true`, `DefaultHandler` logs the full raw HTTP request and response (`res.Raw()`) at `Debugf` level for troubleshooting. |

## `Handler` Interface & Custom Response Handlers

### `Handler` Interface Definition

`httpclient.Client` embeds the `Handler` interface to cleanly decouple response decoding from HTTP transport:

```go
type Handler interface {
	// HandleResponse processes the HTTP response and transforms its body into out.
	HandleResponse(ctx context.Context, res *gclient.Response, out any) error
}
```

### How Built-in `DefaultHandler` Works

When no custom `Handler` is provided, `httpclient.New` uses `NewDefaultHandler(config.Logger, config.RawDump)`, which executes the following steps:

1. Automatically closes the response body with `defer res.Close()` to prevent connection leaks.
2. When `RawDump` is enabled, logs the complete raw HTTP exchange via `h.Logger.Debugf(ctx, "raw request&response:\n%s", res.Raw())`.
3. Reads the full response body and validates that it is well-formed JSON; otherwise returns an error containing the raw response body.
4. Unmarshals the JSON into `GoFrame`'s standard envelope `ghttp.DefaultHandlerResponse` (`{"code":0,"message":"","data":...}`), binding the `Data` field directly into `out`.
5. Evaluates `result.Code`:
   - Returns `nil` if `result.Code == gcode.CodeOK.Code()` (`0`).
   - Returns a coded error via `gerror.NewCode(gcode.New(result.Code, result.Message, nil), result.Message)` for any non-OK code. Callers can inspect the remote business error code using `gerror.Code(err).Code()`.

:::tip
`DefaultHandler` pairs seamlessly with the server's built-in `ghttp.MiddlewareHandlerResponse`. If your server uses a different JSON envelope (e.g., `err_code`/`err_msg`/`result`) or non-JSON responses, implement `httpclient.Handler` to adapt it cleanly.
:::

### Implementing a Custom Response Handler

The following example adapts a custom response envelope (`err_code`/`err_msg`/`result`):

```go
package main

import (
	"context"
	"encoding/json"
	"fmt"

	"github.com/gogf/gf/contrib/sdk/httpclient/v2"
	"github.com/gogf/gf/v2/errors/gcode"
	"github.com/gogf/gf/v2/errors/gerror"
	"github.com/gogf/gf/v2/net/gclient"
)

type CustomEnvelope struct {
	ErrCode int    `json:"err_code"`
	ErrMsg  string `json:"err_msg"`
	Result  any    `json:"result"`
}

type CustomHandler struct{}

func (CustomHandler) HandleResponse(ctx context.Context, res *gclient.Response, out any) error {
	defer res.Close()
	body := res.ReadAll()
	if res.StatusCode >= 400 {
		return gerror.NewCodef(gcode.CodeInternalError, "http status %d: %s", res.StatusCode, string(body))
	}
	envelope := CustomEnvelope{
		Result: out,
	}
	if err := json.Unmarshal(body, &envelope); err != nil {
		return gerror.Wrapf(err, "unmarshal response failed: %s", string(body))
	}
	if envelope.ErrCode != 0 {
		return gerror.NewCode(gcode.New(envelope.ErrCode, envelope.ErrMsg, nil), envelope.ErrMsg)
	}
	return nil
}

func newCustomSDKClient(baseURL string) *httpclient.Client {
	return httpclient.New(httpclient.Config{
		URL:     baseURL,
		Handler: CustomHandler{},
	})
}

func main() {
	c := newCustomSDKClient("http://127.0.0.1:8199")
	fmt.Println("custom sdk client initialized:", c != nil)
}
```

## Injecting a Custom `*gclient.Client`

`httpclient.Config.Client` lets you pass a pre-configured `*gclient.Client` so your SDK inherits all advanced `gclient` features:

- **Service discovery & load balancing**: Resolve service names (e.g., `http://user.svc`) dynamically via a registry. See [HTTPClient - Service Discovery & Load Balancing](https://goframe.org/en/docs/web/http-client-discovery).
- **Timeouts & retries**: Configure overall client timeout, fine-grained transport-phase timeouts, and retries. See [HTTPClient - Timeout & Retry](https://goframe.org/en/docs/web/http-client-timeout-retry).
- **Client middleware / interceptors**: Inject authentication tokens, request signatures, or call metrics globally. See [HTTPClient - Middleware](https://goframe.org/en/docs/web/http-client-middleware).

```go
package main

import (
	"fmt"
	"net/http"
	"time"

	"github.com/gogf/gf/contrib/registry/etcd/v2"
	"github.com/gogf/gf/contrib/sdk/httpclient/v2"
	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/net/gclient"
	"github.com/gogf/gf/v2/net/gsel"
	"github.com/gogf/gf/v2/net/gsvc"
)

func NewUserSDKClient(token string) *httpclient.Client {
	// 1. Initialize global service registry (typically done once at startup)
	gsvc.SetRegistry(etcd.New("127.0.0.1:2379"))

	// 2. Build and configure a custom underlying gclient.Client
	baseClient := g.Client().
		SetTimeout(10*time.Second).
		SetTransportTimeout(5*time.Second, 3*time.Second, 1*time.Second).
		SetHeader("Authorization", "Bearer "+token)

	// Explicitly enable service discovery and load balancing (required in v2.9+)
	baseClient.SetDiscovery(gsvc.GetRegistry())
	baseClient.SetBuilder(gsel.NewBuilderRoundRobin())

	// Register custom client middleware (e.g., tracing header or request signing)
	baseClient.Use(func(c *gclient.Client, r *http.Request) (resp *gclient.Response, err error) {
		r.Header.Set("X-Client-Source", "order-service")
		return c.Next(r)
	})

	// 3. Inject into httpclient.Config to create the SDK client
	return httpclient.New(httpclient.Config{
		URL:     "http://user.svc",
		Client:  baseClient,
		RawDump: false,
	})
}

func main() {
	sdkClient := NewUserSDKClient("demo-token")
	fmt.Println("sdk client ready:", sdkClient != nil)
}
```

:::note
Internally, `httpclient.New` calls the chainable `client.Prefix(config.URL)` method (which invokes `Clone()`), so it does not mutate the `prefix` of the caller's original `baseClient`.
:::

## Comparison with `gclient.Client.DoRequestObj`

In addition to `contrib/sdk/httpclient/v2`, the core `net/gclient` package provides a lightweight struct-based request method `Client.DoRequestObj`:

```go
func (c *Client) DoRequestObj(ctx context.Context, req, res any) error
```

### `DoRequestObj` Example

```go
package main

import (
	"fmt"

	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/os/gctx"
)

type UserQueryReq struct {
	g.Meta `path:"/user/{id}" method:"get"`
	Id     int
}

type UserQueryRes struct {
	Id   int    `json:"id"`
	Name string `json:"name"`
}

func main() {
	client := g.Client().SetPrefix("http://127.0.0.1:8199").ContentJson()
	var (
		req = UserQueryReq{Id: 1}
		res *UserQueryRes
	)
	if err := client.DoRequestObj(gctx.New(), req, &res); err != nil {
		panic(err)
	}
	fmt.Printf("user: %+v\n", res)
}
```

### Key Differences

| Aspect | `contrib/sdk/httpclient/v2` | `gclient.Client.DoRequestObj` |
| --- | --- | --- |
| **Module** | Standalone contrib module (`go get` required) | Built into `github.com/gogf/gf/v2/net/gclient`, zero extra dependencies |
| **Response Envelope Unwrapping** | Built-in `DefaultHandler` automatically unwraps `ghttp.DefaultHandlerResponse` (`code`/`message`/`data`) | Calls `RequestVar` and scans the entire response body directly into `res` without unwrapping `data` |
| **Business Error Code Handling** | Non-`CodeOK` codes are automatically converted into a coded `gerror` | Does not inspect business error codes (if the server returns HTTP 200 with an error JSON envelope, callers must parse and check it manually) |
| **Custom Response Parsing** | Pluggable `Handler` interface for any response format or error convention | No dedicated handler interface; requires client middleware or wrapper structs |
| **CLI Code Generation** | First-class integration with `gf gen ctrl` to auto-generate full SDK packages | Requires writing request calls manually |
| **Path Placeholders** | Replaces `{field}` placeholders with URL encoding | Replaces `{field}` placeholders with case-insensitive key matching |
| **Debug Dumping** | Built-in `RawDump` + `Logger` options to log raw HTTP requests & responses | Requires manually inspecting `*gclient.Response` or adding custom middleware |

### When to Choose Which

- **Choose `contrib/sdk/httpclient/v2`** when:
  - Building microservices or medium-to-large GoFrame projects using strict routing and `ghttp.MiddlewareHandlerResponse`;
  - Generating and maintaining cross-service strongly-typed SDKs automatically via `gf gen ctrl`;
  - You need automatic envelope unwrapping, business error-code conversion to `gerror`, or custom response protocol parsing.
- **Choose `gclient.Client.DoRequestObj`** when:
  - Calling external/third-party HTTP APIs whose JSON body maps directly to your target struct without a `code/message/data` wrapper;
  - Writing quick scripts, integration tests, or lightweight integrations where extra `contrib` dependencies are unnecessary.
