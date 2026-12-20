---
title: "HTTPClient-客户端SDK"
url: "https://goframe.org/docs/web/http-client-sdk"
markdown_url: "https://goframe.org/docs/web/http-client-sdk.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "WEB 服务开发"
category: "WEB 服务开发 / HTTPClient"
published: "2026-12-18"
updated: "2026-12-18"
description: "详细介绍GoFrame框架中contrib/sdk/httpclient/v2客户端SDK组件的完整用法。涵盖配合gf gen ctrl自动生成强类型HTTP客户端SDK的完整流程与配置项，详解httpclient.Config各项配置、Handler接口与内置DefaultHandler响应解析及错误码转换机制、自定义响应解析器编写、注入自定义gclient.Client开启服务发现与中间件拦截器，以及与内置轻量方法gclient.Client.DoRequestObj的对比与选型建议。"
keywords: ["GoFrame", "GoFrame框架", "HTTPClient", "客户端SDK", "httpclient", "contrib/sdk/httpclient", "gf gen ctrl", "sdkPath", "sdkStdVersion", "sdkNoV1", "DefaultHandler", "Handler", "DoRequestObj", "强类型SDK", "微服务调用", "响应解析"]
---

# HTTPClient-客户端SDK

## 基本介绍

在服务间通信或对外提供 `Golang` 客户端调用库时，直接拼接 URL、手工序列化参数以及手动解析响应结构往往繁琐且容易出错。`GoFrame` 提供了独立的客户端 SDK 基础组件 `github.com/gogf/gf/contrib/sdk/httpclient/v2`，它基于内置的 `gclient.Client` 封装了结构化请求发送、路径参数替换、统一响应解包与业务错误码转换能力，并可配合 `gf gen ctrl` 一键根据 `api` 规范定义生成强类型客户端 SDK。

组件安装：

```bash
go get -u github.com/gogf/gf/contrib/sdk/httpclient/v2
```

**接口文档**：[https://pkg.go.dev/github.com/gogf/gf/contrib/sdk/httpclient/v2](https://pkg.go.dev/github.com/gogf/gf/contrib/sdk/httpclient/v2)

## 配合 `gf gen ctrl` 生成强类型 SDK

`GoFrame CLI` 的 `gf gen ctrl` 命令支持在生成服务端控制器代码的同时，根据 `api` 层接口定义自动生成强类型的 HTTP 客户端 SDK。关于 `api` 目录组织规范，请参考 [接口规范-gen ctrl](https://goframe.org/docs/cli/gen-ctrl)。

### 1. 定义 `api` 接口

按照 `api/<模块>/<版本>/<定义文件>.go` 规范定义请求与响应结构体，例如 `api/user/v1/user.go`：

```go
package v1

import (
	"github.com/gogf/gf/v2/frame/g"
)

type GetOneReq struct {
	g.Meta `path:"/user/{id}" method:"get" tags:"User" summary:"获取用户详情"`
	Id     int64 `json:"id" in:"path" v:"required|min:1"`
}

type GetOneRes struct {
	Id   int64  `json:"id"`
	Name string `json:"name"`
}

type CreateReq struct {
	g.Meta `path:"/user" method:"post" tags:"User" summary:"创建用户"`
	Name   string `json:"name" v:"required"`
}

type CreateRes struct {
	Id int64 `json:"id"`
}
```

### 2. 配置并执行 `gf gen ctrl`

可通过命令行参数直接生成，也可以在 `hack/config.yaml` 中统一配置 SDK 生成选项。

**SDK 相关参数说明**：

| 参数 | 简写 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `sdkPath` | `-k` | 空 | 指定生成的 HTTP SDK 代码存放目录（不配置则不生成 SDK） |
| `sdkStdVersion` | `-v` | `false` | 是否为生成的 SDK 自动添加标准版本路由前缀（例如 `v1` 版本自动追加 `/api/v1`） |
| `sdkNoV1` | `-n` | `false` | 当 API 版本为 `v1` 时，SDK 接口方法名是否省略 `V1` 后缀（例如 `User()` 而非 `UserV1()`） |

**方式一：命令行执行**

```bash
gf gen ctrl -k api/sdk -v -n
```

**方式二：在 `hack/config.yaml` 中配置**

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

配置完成后在项目根目录执行：

```bash
gf gen ctrl
```

### 3. 生成的 SDK 文件结构

以上述 `api/user/v1/user.go` 与 `sdkPath: "api/sdk"` 为例，`gf gen ctrl` 会在 `api/sdk` 目录下生成以下文件：

- `sdk.go`：SDK 入口构造文件（仅首次生成，可按需自定义扩展），提供 `New(config httpclient.Config) IClient`。
- `sdk.iclient.go`：由 CLI 自动维护的顶层 `IClient` 接口定义，聚合各模块各版本的客户端方法（例如 `UserV1() user.IUserV1`；当开启 `sdkNoV1: true` 且版本为 `v1` 时为 `User() user.IUserV1`）。
- `sdk_user_v1.go`：由 CLI 自动维护的模块客户端实现，内嵌 `*httpclient.Client`，每个 API 方法内部直接调用 `i.Request(ctx, req, &res)`，并在开启 `sdkStdVersion: true` 时自动为底层客户端拼接 `/api/v1` 前缀。

### 4. 调用生成的强类型 SDK

调用方只需引入生成的 `sdk` 包和对应的 `api` 版本包，即可像调用本地接口一样发起强类型 HTTP 请求：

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

	// 创建用户
	createRes, err := client.UserV1().Create(ctx, &v1.CreateReq{
		Name: "john",
	})
	if err != nil {
		panic(err)
	}
	fmt.Printf("created user id: %d\n", createRes.Id)

	// 查询用户（自动将 Id 替换到路径 /user/{id} 中）
	getRes, err := client.UserV1().GetOne(ctx, &v1.GetOneReq{
		Id: createRes.Id,
	})
	if err != nil {
		panic(err)
	}
	fmt.Printf("user info: %+v\n", getRes)
}
```

## 独立使用 `httpclient.Client`

即使不通过 `gf gen ctrl` 生成代码，也可以直接使用 `httpclient.New` 创建客户端，并调用 `Request` 或 `Get` 方法发起请求。

### 核心方法签名

```go
// 创建 SDK 客户端实例
func New(config Config) *Client

// 根据 req 结构体的 g.Meta 标签（method、path）自动发起请求，并将响应数据解析到 res 中
func (c *Client) Request(ctx context.Context, req, res any) error

// 以 GET 方式发起请求，将 in 序列化为查询参数并替换路径占位符，响应解析到 out 中
func (c *Client) Get(ctx context.Context, path string, in, out any) error
```

行为说明：

1. `New(config Config)` 会自动为 `config.URL` 补全协议前缀：若 `config.URL` 不以 `http` 开头（例如传入 `127.0.0.1:8000` 或 `user.svc.local`），会自动补全为 `http://127.0.0.1:8000` 或 `http://user.svc.local`，并通过 `client.Prefix(config.URL)` 设置为请求前缀。
2. `Request(ctx, req, res)` 会从 `req` 的 `g.Meta` 中读取 `method` 与 `path` 标签：
   - 当 `method` 为 `GET`（不区分大小写）时，内部调用 `c.Get(ctx, path, req, res)`。
   - 其他 HTTP Method（`POST`/`PUT`/`DELETE`/`PATCH` 等）会使用 `ContentJson()` 将 `req` 以 JSON 格式发送，并调用 `c.HandleResponse(ctx, result, res)` 解析响应。
3. 路径占位符替换：若 `path` 中包含 `{field}` 占位符（例如 `/user/{id}`），`Client` 会将 `req` 转换为字符串键值映射并自动进行 URL 编码替换。

### 独立调用示例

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

	// 使用 httpclient.Client 发起强类型请求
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

## `httpclient.Config` 配置详解

`httpclient.Config` 结构体定义如下：

```go
type Config struct {
	URL     string          `v:"required"` // 服务端地址，例如：user.svc.local、http://user.svc.local
	Client  *gclient.Client // 自定义底层 *gclient.Client 实例
	Handler Handler         // 自定义响应处理器
	Logger  *glog.Logger    // 自定义日志对象（配合 RawDump 输出调试日志）
	RawDump bool            // 是否打印原始 HTTP 请求与响应内容
}
```

各配置项说明：

| 字段 | 类型 | 必填 | 默认值 / 说明 |
| --- | --- | --- | --- |
| `URL` | `string` | 是 | 目标服务根地址，支持 `host:port`、`http://...`、`https://...` 或服务名（如 `user.svc`）。未带 `http` 前缀时自动补充 `http://`。 |
| `Client` | `*gclient.Client` | 否 | 底层 HTTP 客户端；为 `nil` 时默认调用 `gclient.New()` 创建。可通过该字段注入服务发现、超时、重试、代理及拦截器配置。 |
| `Handler` | `httpclient.Handler` | 否 | HTTP 响应解析处理器；为 `nil` 时默认使用 `NewDefaultHandler(config.Logger, config.RawDump)`。 |
| `Logger` | `*glog.Logger` | 否 | 供内置 `DefaultHandler` 输出原始报文日志使用；当 `RawDump` 为 `true` 且 `Logger` 为 `nil` 时，自动使用 `g.Log()`。 |
| `RawDump` | `bool` | 否 | 默认 `false`。设为 `true` 时，`DefaultHandler` 会以 `Debugf` 级别打印完整的原始 HTTP 请求与响应报文（`res.Raw()`），便于联调排查。 |

## `Handler` 响应处理机制与自定义扩展

### `Handler` 接口定义

`httpclient.Client` 通过内嵌 `Handler` 接口将 HTTP 响应解析逻辑与传输层完全解耦：

```go
type Handler interface {
	// HandleResponse 处理 HTTP 响应并将响应体反序列化到 out 指定对象中
	HandleResponse(ctx context.Context, res *gclient.Response, out any) error
}
```

### 内置 `DefaultHandler` 工作机制

当未配置自定义 `Handler` 时，`httpclient.New` 默认使用 `NewDefaultHandler(config.Logger, config.RawDump)`，其核心处理流程如下：

1. 自动通过 `defer res.Close()` 关闭响应体，防止连接泄漏。
2. 若开启 `RawDump`，通过 `h.Logger.Debugf(ctx, "raw request&response:\n%s", res.Raw())` 输出完整报文。
3. 读取完整响应体并校验是否为合法 JSON；若非合法 JSON，直接返回包含原始内容的错误。
4. 将响应体按 `GoFrame` 标准响应结构 `ghttp.DefaultHandlerResponse`（`{"code":0,"message":"","data":...}`）反序列化，并直接把 `Data` 字段绑定到传入的 `out` 对象。
5. 检查业务状态码 `result.Code`：
   - 当 `result.Code == gcode.CodeOK.Code()`（即 `0`）时返回 `nil`。
   - 当 `result.Code != gcode.CodeOK.Code()` 时，自动构造带业务错误码的错误 `gerror.NewCode(gcode.New(result.Code, result.Message, nil), result.Message)` 返回。调用方可通过 `gerror.Code(err).Code()` 精确获取服务端返回的业务错误码。

:::tip
内置 `DefaultHandler` 与服务端内置中间件 `ghttp.MiddlewareHandlerResponse` 天然契合。若服务端使用了自定义响应字段格式（例如 `err_code`/`err_msg`/`result`）或返回非 JSON 内容，只需实现 `httpclient.Handler` 接口即可无缝适配。
:::

### 编写自定义响应解析器

下面示例演示如何适配自定义响应包结构（`err_code`/`err_msg`/`result`）：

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

## 注入自定义 `*gclient.Client`

`httpclient.Config.Client` 允许注入预配置好的 `*gclient.Client`，从而让 SDK 完整获得 `gclient` 的全部高级能力，包括：

- **服务发现与负载均衡**：配合注册中心通过服务名（如 `http://user.svc`）自动寻址并负载均衡，详见 [HTTPClient-服务发现与负载均衡](https://goframe.org/docs/web/http-client-discovery)。
- **超时与重试控制**：设置整体超时、Transport 阶段细粒度超时及失败重试，详见 [HTTPClient-超时与重试](https://goframe.org/docs/web/http-client-timeout-retry)。
- **客户端中间件拦截器**：统一注入鉴权 Token、签名头、调用耗时统计等，详见 [HTTPClient-拦截器/中间件](https://goframe.org/docs/web/http-client-middleware)。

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
	// 1. 初始化全局服务注册发现（通常在应用启动阶段执行一次）
	gsvc.SetRegistry(etcd.New("127.0.0.1:2379"))

	// 2. 构建并配置自定义底层 gclient.Client
	baseClient := g.Client().
		SetTimeout(10*time.Second).
		SetTransportTimeout(5*time.Second, 3*time.Second, 1*time.Second).
		SetHeader("Authorization", "Bearer "+token)

	// 显式开启服务发现并指定负载均衡策略（v2.9+ 必须显式调用 SetDiscovery）
	baseClient.SetDiscovery(gsvc.GetRegistry())
	baseClient.SetBuilder(gsel.NewBuilderRoundRobin())

	// 注册自定义客户端中间件（例如请求日志或签名注入）
	baseClient.Use(func(c *gclient.Client, r *http.Request) (resp *gclient.Response, err error) {
		r.Header.Set("X-Client-Source", "order-service")
		return c.Next(r)
	})

	// 3. 注入到 httpclient.Config 中创建 SDK 客户端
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
`httpclient.New` 内部会调用 `client.Prefix(config.URL)`，而 `Prefix` 是链式方法（内部执行 `Clone()`），因此不会污染外部传入的 `baseClient` 的 `prefix` 配置。
:::

## 与 `gclient.Client.DoRequestObj` 对比与选型

除了独立的 `contrib/sdk/httpclient/v2` 组件外，`GoFrame` 核心包 `net/gclient` 也内置了一个轻量级结构化请求方法 `Client.DoRequestObj`：

```go
func (c *Client) DoRequestObj(ctx context.Context, req, res any) error
```

### `DoRequestObj` 使用示例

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

### 两者核心差异对比

| 对比维度 | `contrib/sdk/httpclient/v2` | `gclient.Client.DoRequestObj` |
| --- | --- | --- |
| **所属模块** | 独立 contrib 模块，需单独 `go get` 引入 | 内置在 `github.com/gogf/gf/v2/net/gclient`，零额外依赖 |
| **统一响应解包** | 内置 `DefaultHandler` 自动解包 `ghttp.DefaultHandlerResponse`（`code`/`message`/`data`） | 直接调用 `RequestVar` 并将整个响应体 `Scan` 到 `res`，不自动拆解 `data` 外层包装 |
| **业务错误码转换** | 非 `CodeOK` 自动转为带 `gcode` 的 `gerror`，上层可直接判断错误码 | 不解析业务错误码（若服务端返回 HTTP 200 + 业务错误码 JSON，需调用方自行在 `res` 中定义并判断） |
| **响应处理器扩展** | 支持通过 `Handler` 接口完全自定义响应解析与错误处理逻辑 | 无独立响应解析器接口，需通过 `gclient` 中间件或包装结构体实现 |
| **CLI 代码生成支持** | 与 `gf gen ctrl` 深度集成，可自动生成完整强类型 SDK 包 | 需手动编写调用代码 |
| **路径占位符支持** | 支持 `{field}` 替换并进行 URL 编码 | 支持 `{field}` 替换（不区分大小写模糊匹配字段名） |
| **调试输出** | 内置 `RawDump` + `Logger` 配置项一键输出原始请求与响应报文 | 需手动处理 `*gclient.Response` 或使用中间件打印 |

### 选型建议

- **推荐使用 `contrib/sdk/httpclient/v2`**：
  - 使用 `GoFrame` 规范路由 + `ghttp.MiddlewareHandlerResponse` 构建微服务或中大型项目；
  - 需要通过 `gf gen ctrl` 自动生成并持续维护跨服务强类型 SDK；
  - 需要统一的响应外层解包、业务错误码自动转 `gerror` 或自定义响应协议解析。
- **推荐使用 `gclient.Client.DoRequestObj`**：
  - 调用第三方 HTTP 接口（无统一 `code/message/data` 外层包装，响应 JSON 直接对应目标结构体）；
  - 临时脚本、单元测试或轻量级调用场景，不希望引入额外的 `contrib` 依赖。
