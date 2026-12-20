---
title: "Context共享变量"
url: "https://goframe.org/docs/design/context-variable"
markdown_url: "https://goframe.org/docs/design/context-variable.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "框架设计"
category: "框架设计"
published: "2024-10-21"
updated: "2026-12-18"
description: "详细介绍在 GoFrame v2 项目中如何基于标准库 context.Context 规范传递和管理请求级共享变量，涵盖使用 gctx.StrKey 避免 staticcheck SA1029 告警、在 internal/consts 与 internal/model 中定义键名与上下文结构、通过 internal/logic/bizctx 与 gf gen service 接口化封装读写逻辑、中间件注入、空指针判空防护以及在 g.Go 异步子协程场景下的并发安全实践。"
keywords: ["GoFrame", "GoFrame框架", "Context", "上下文变量", "共享变量", "gctx.StrKey", "SA1029", "internal/logic/bizctx", "gf gen service", "HTTP请求", "gRPC拦截器", "中间件", "空指针防护", "并发安全", "KVMap", "g.Go"]
---

# Context共享变量

`Context` 指的是 `Go` 标准库的 `context.Context`，是一个接口对象，常用于 **异步 `IO` 取消/超时控制**、**链路跟踪上下文透传** 以及 **请求级流程变量的传递**。本文介绍在 `GoFrame v2` 工程规范下，如何安全、优雅地使用 `Context` 传递流程间共享变量。

在 `Go` 的请求执行流程（尤其是 `HTTP` / `gRPC` 服务）中，不存在线程本地变量（`ThreadLocal`）或“全局变量”来获取当前请求的上下文数据，只能通过将 `context.Context` 作为首参一路向下透传。通常我们会将请求内需要共享的信息收敛为一个约定好的结构体指针，挂载到 `context.Context` 中供下游各层按需读写。

## 一、键名与结构定义

在 `GoFrame v2` 标准项目工程结构中，上下文键名建议定义在 `internal/consts` 包中，上下文共享结构体定义在 `internal/model` 包中。

### 1. 使用 `gctx.StrKey` 定义上下文键名

不要直接将内置 `string` 类型常量传入 `context.WithValue`，这不仅容易在不同包之间发生键名冲突，还会触发 `staticcheck` 静态检查的 `SA1029` 告警（`should not use basic type string as key in context.WithValue`）。

`GoFrame` 的 `os/gctx` 包专门提供了 `gctx.StrKey` 类型（或自行定义包内具名键类型），推荐在 `internal/consts/consts.go` 中定义：

```go title="internal/consts/consts.go"
package consts

import "github.com/gogf/gf/v2/os/gctx"

const (
	// ContextKey 为业务上下文共享变量的存储键名，使用 gctx.StrKey 避免内置 string 键冲突与 SA1029 告警
	ContextKey gctx.StrKey = "ContextKey"
)
```

### 2. 定义上下文共享结构体

在 `internal/model/context.go` 中定义结构化的共享变量对象，便于统一维护与类型检查：

```go title="internal/model/context.go"
package model

import (
	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/net/ghttp"
)

// Context 请求上下文结构
type Context struct {
	Session *ghttp.Session // 当前 Session 管理对象
	User    *ContextUser   // 上下文登录用户信息（未登录时为 nil）
	Data    g.Map          // 自定义 KV 变量，业务模块按需读写（注意并发安全，见后文说明）
}

// ContextUser 请求上下文中的用户信息
type ContextUser struct {
	Id       uint   // 用户 ID
	Passport string // 用户账号
	Nickname string // 用户名称
	Avatar   string // 用户头像
}
```

字段说明：

1. `consts.ContextKey`：存储在 `context.Context` 中的键名，采用 `gctx.StrKey` 具名类型，避免与其他组件或三方库键名碰撞。
2. `model.Context.Session`：当前请求的 `Session` 对象。在 `GoFrame` 中每个 `HTTP` 请求默认带有懒初始化的 `Session` 对象，仅在真正执行读写操作时才会初始化底层存储。
3. `model.Context.User`：当前登录用户的基本信息，未登录时为 `nil`。
4. `model.Context.Data`：用于存储自定义扩展键值，开发者无需反复向 `context.Context` 嵌套新的 `WithValue`，只需通过封装方法读写 `Data` 即可。

## 二、业务逻辑封装（`internal/logic/bizctx` + `gf gen service`）

在 `GoFrame v2` 工程规范中，业务逻辑统一封装在 `internal/logic` 下，并通过 `gf gen service` 自动生成 `internal/service` 接口定义，实现模块间解耦。

### 1. 在 `internal/logic/bizctx` 中实现封装

在 `internal/logic/bizctx/bizctx.go` 中实现上下文初始化、读取与修改方法。**注意：所有读取与写入方法内部都必须做好判空保护**，避免在未经过 `HTTP` 中间件的场景（如单元测试、定时任务、`CLI` 命令）下发生空指针 `panic`：

```go title="internal/logic/bizctx/bizctx.go"
package bizctx

import (
	"context"

	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/net/ghttp"

	"myproject/internal/consts"
	"myproject/internal/model"
	"myproject/internal/service"
)

type sBizCtx struct{}

func init() {
	service.RegisterBizCtx(New())
}

func New() *sBizCtx {
	return &sBizCtx{}
}

// Init 将自定义上下文对象指针注入当前 HTTP 请求的 context 中，以便后续流程读写。
func (s *sBizCtx) Init(r *ghttp.Request, customCtx *model.Context) {
	r.SetCtxVar(consts.ContextKey, customCtx)
}

// Get 从 ctx 中获取自定义上下文对象；若未初始化则返回 nil。
func (s *sBizCtx) Get(ctx context.Context) *model.Context {
	if ctx == nil {
		return nil
	}
	value := ctx.Value(consts.ContextKey)
	if value == nil {
		return nil
	}
	if localCtx, ok := value.(*model.Context); ok {
		return localCtx
	}
	return nil
}

// SetUser 将当前登录用户信息写入上下文（已做空指针防护）。
func (s *sBizCtx) SetUser(ctx context.Context, ctxUser *model.ContextUser) {
	customCtx := s.Get(ctx)
	if customCtx == nil {
		return
	}
	customCtx.User = ctxUser
}

// SetData 向上下文自定义扩展字段写入键值对（已做空指针防护）。
func (s *sBizCtx) SetData(ctx context.Context, data g.Map) {
	customCtx := s.Get(ctx)
	if customCtx == nil {
		return
	}
	if customCtx.Data == nil {
		customCtx.Data = make(g.Map)
	}
	for k, v := range data {
		customCtx.Data[k] = v
	}
}

// GetData 从上下文自定义扩展字段读取指定键的值（已做空指针防护）。
func (s *sBizCtx) GetData(ctx context.Context, key string) any {
	customCtx := s.Get(ctx)
	if customCtx == nil || customCtx.Data == nil {
		return nil
	}
	return customCtx.Data[key]
}
```

### 2. 通过 `gf gen service` 生成 `service` 接口

执行 `gf gen service`（或 `make service`）后，工具会自动在 `internal/service/bizctx.go` 中生成接口与访问入口，并在 `internal/logic/logic.go` 中汇总包导入（只需在 `main.go` 中匿名导入 `_ "myproject/internal/logic"` 即可完成注册）：

```go title="internal/service/bizctx.go"
package service

import (
	"context"

	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/net/ghttp"

	"myproject/internal/model"
)

type IBizCtx interface {
	Init(r *ghttp.Request, customCtx *model.Context)
	Get(ctx context.Context) *model.Context
	SetUser(ctx context.Context, ctxUser *model.ContextUser)
	SetData(ctx context.Context, data g.Map)
	GetData(ctx context.Context, key string) any
}

var localBizCtx IBizCtx

func BizCtx() IBizCtx {
	if localBizCtx == nil {
		panic("implement not found for interface IBizCtx, forgot register?")
	}
	return localBizCtx
}

func RegisterBizCtx(i IBizCtx) {
	localBizCtx = i
}
```

关于 `logic` 与 `service` 的接口化生成规范，详见：[模块规范-gen service](https://goframe.org/docs/cli/gen-service)。

## 三、上下文变量注入

共享上下文对象必须在请求进入业务处理之前完成初始化注入。在 `HTTP` 服务中通常通过前置中间件完成；在 `gRPC` 服务中则通过一元/流式拦截器（`UnaryServerInterceptor`）使用 `context.WithValue(ctx, consts.ContextKey, customCtx)` 完成。

以下为 `HTTP` 中间件示例（`internal/logic/middleware/middleware.go`）：

```go title="internal/logic/middleware/middleware.go"
package middleware

import (
	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/net/ghttp"

	"myproject/internal/model"
	"myproject/internal/service"
)

type sMiddleware struct{}

// Ctx 初始化自定义上下文对象，务必注册在业务路由中间件链的最前方执行。
func (s *sMiddleware) Ctx(r *ghttp.Request) {
	customCtx := &model.Context{
		Session: r.Session,
		Data:    make(g.Map),
	}
	service.BizCtx().Init(r, customCtx)
	if userEntity := service.Session().GetUser(r.Context()); userEntity != nil {
		customCtx.User = &model.ContextUser{
			Id:       userEntity.Id,
			Passport: userEntity.Passport,
			Nickname: userEntity.Nickname,
			Avatar:   userEntity.Avatar,
		}
	}
	// 如使用服务端模板渲染，可将自定义上下文注入模板变量
	r.Assigns(g.Map{
		"Context": customCtx,
	})
	// 执行后续中间件与路由处理器
	r.Middleware.Next()
}
```

中间件将 `*model.Context` 指针存入 `r.Context()` 后，后续任何层级获取到该指针都可以读取或更新其中的字段。若当前请求的 `Session` 中已存有用户登录信息，也会在请求入口一并填充至 `customCtx.User`。

## 四、上下文变量使用

### 1. 业务方法定义规范

按照 `GoFrame v2` 工程规范，业务逻辑层（`internal/logic`）与服务接口层（`internal/service`）的方法第一个参数固定为 `ctx context.Context`，最后一个返回参数为 `error`（确定不会出错时可省略）；内部业务入参与出参统一定义在 `internal/model` 包下并采用 `XxxInput` / `XxxOutput` 命名：

```go
// 执行用户登录
func (s *sUser) Login(ctx context.Context, in model.UserLoginInput) (err error) {
	// ...
	return nil
}

// 查询内容列表
func (s *sContent) GetList(ctx context.Context, in model.ContentGetListInput) (out *model.ContentGetListOutput, err error) {
	// ...
	return out, nil
}

// 创建回复内容
func (s *sReply) Create(ctx context.Context, in model.ReplyCreateInput) (err error) {
	// ...
	return nil
}
```

更多关于模型分层命名的约定，请参考：[数据模型与业务模型](https://goframe.org/docs/design/project-models)。

### 2. 安全获取与读写共享变量

在 `HTTP` 处理器中可通过 `r.Context()` 获取上下文，在 `gRPC` 接口中第一个参数即为 `ctx`。业务层使用共享变量时应始终先判空或通过 `service.BizCtx()` 封装方法操作：

```go
// 安全读取上下文用户信息
if customCtx := service.BizCtx().Get(ctx); customCtx != nil && customCtx.User != nil {
	userId := customCtx.User.Id
	// 使用 userId 处理业务逻辑...
	_ = userId
}

// 安全读写自定义键值对（内部已做空指针防护）
service.BizCtx().SetData(ctx, g.Map{
	"tenantId": "t-1001",
})
tenantId := service.BizCtx().GetData(ctx, "tenantId")
```

## 五、空指针防护与并发安全

:::warning
在真实生产环境中，忽略 **空指针判空** 与 **并发 map 读写** 是使用 `Context` 共享变量时最容易引发进程崩溃的两个隐患，务必重点关注。
:::

### 1. 非 HTTP 入口的空指针风险

在单元测试、定时任务（`gcron`）、命令行工具（`gcmd`）或消息队列消费者等场景下，代码并未经过 `HTTP` 的 `Ctx` 中间件，此时 `service.BizCtx().Get(ctx)` 会返回 `nil`。

切忌写出 `service.BizCtx().Get(ctx).User` 或 `service.BizCtx().Get(ctx).Data["k"] = v` 这类未判空的链式调用，否则会直接触发 `nil pointer dereference` 导致 `panic`。应始终在封装层或调用处判空，或在测试/异步任务入口按需显式构造包含 `model.Context` 的 `ctx`。

### 2. `g.Go` 派生子协程时的并发读写安全

`g.Map` 的底层类型是 `Go` 原生 `map[string]any`，**不是并发安全的**。当单个请求内通过 `g.Go(ctx, ...)` 或原生 `go func()` 派生多个子协程并同时读写 `customCtx.Data`（或并发修改 `customCtx.User`）时，会触发 `Go` 运行时 `fatal error: concurrent map read and map write`——此类运行时致命错误无法被 `recover` 捕获，会直接导致整个服务进程退出！

如果业务存在单请求内多协程并发读写 `Context` 扩展数据的需求，请采用以下任一并发安全方案：

- **方案一（推荐）**：将 `model.Context` 中的 `Data` 字段替换为并发安全泛型容器 `*gmap.KVMap[string, any]`，并在中间件初始化时开启并发安全锁：

```go title="internal/model/context.go"
package model

import (
	"github.com/gogf/gf/v2/container/gmap"
	"github.com/gogf/gf/v2/net/ghttp"
)

type Context struct {
	Session *ghttp.Session
	User    *ContextUser
	Data    *gmap.KVMap[string, any] // 并发安全的泛型 Map
}
```

```go
// 中间件初始化时传入 safe=true
customCtx := &model.Context{
	Session: r.Session,
	Data:    gmap.NewKVMap[string, any](true),
}
```

- **方案二**：在 `model.Context` 中嵌入 `sync.RWMutex`，并将所有针对 `User` 与 `Data` 的读写收口到 `bizctx` 提供的加锁方法中，禁止外部直接操作底层字段。

:::tip
如果在 `HTTP` 请求内使用 `g.Go` 启动需要在请求返回后继续执行的后台异步任务，请使用 `r.GetNeverDoneCtx()`（底层调用 `gctx.NeverDone`）派生子协程上下文，避免 `HTTP` 响应结束触发原 `ctx` 取消导致异步操作中断。
:::

## 六、其他注意事项

1. **只传递链路级必需数据**：不要把常规业务方法的入参一股脑塞进 `Context`，凡是属于明确业务入参的数据都应当通过方法参数显式传递，以保持接口签名清晰可测。
2. **仅作运行时临时数据，不可持久化**：`Context` 仅在单次请求或任务生命周期内有效，切勿尝试将 `ctx` 序列化存储到数据库或缓存并在后续请求中反序列化复用。
