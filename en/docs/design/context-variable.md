---
title: "Context Shared Variables"
url: "https://goframe.org/en/docs/design/context-variable"
markdown_url: "https://goframe.org/en/docs/design/context-variable.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Framework Design"
category: "Framework Design"
published: "2024-11-24"
updated: "2026-12-18"
description: "Learn how to propagate and manage request-scoped shared variables using Go standard context.Context in GoFrame v2 projects. Covers using gctx.StrKey to avoid staticcheck SA1029 warnings, structuring keys and models in internal/consts and internal/model, encapsulating logic with internal/logic/bizctx and gf gen service, middleware injection, nil-pointer protection, and concurrency safety when spawning goroutines with g.Go."
keywords: ["GoFrame", "GoFrame Framework", "Context", "Context Variables", "Shared Variables", "gctx.StrKey", "SA1029", "internal/logic/bizctx", "gf gen service", "HTTP Request", "gRPC Interceptor", "Middleware", "Nil Safety", "Concurrency Safety", "KVMap", "g.Go"]
---

# Context Shared Variables

`Context` refers to the Go standard library `context.Context`, an interface commonly used for **asynchronous IO cancellation/deadlines**, **distributed tracing propagation**, and **request-scoped shared variable passing**. This guide demonstrates how to safely and cleanly pass shared variables across execution layers following `GoFrame v2` engineering conventions.

In Go request lifecycles—especially `HTTP` and `gRPC` services—there is no thread-local storage (`ThreadLocal`) or global request accessor. Instead, `context.Context` is explicitly passed as the first parameter throughout the call chain. Request-scoped shared state is typically consolidated into an agreed-upon struct pointer attached to `context.Context` for downstream layers to read and update.

## 1. Key and Structure Definition

Under the standard `GoFrame v2` project layout, context keys are placed in `internal/consts`, and shared context data structures are defined in `internal/model`.

### 1. Define Context Keys with `gctx.StrKey`

Avoid passing raw built-in `string` constants to `context.WithValue`: doing so risks key collisions across packages and triggers the `staticcheck` `SA1029` warning (`should not use basic type string as key in context.WithValue`).

The `os/gctx` package provides the dedicated `gctx.StrKey` type (or you can define a custom named key type). Define the key in `internal/consts/consts.go`:

```go title="internal/consts/consts.go"
package consts

import "github.com/gogf/gf/v2/os/gctx"

const (
	// ContextKey is the context storage key for shared request variables.
	// Using gctx.StrKey avoids built-in string key collisions and staticcheck SA1029 warnings.
	ContextKey gctx.StrKey = "ContextKey"
)
```

### 2. Define the Shared Context Struct

Define a structured context model in `internal/model/context.go` for clarity and maintainability:

```go title="internal/model/context.go"
package model

import (
	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/net/ghttp"
)

// Context holds request-scoped shared variables.
type Context struct {
	Session *ghttp.Session // Current request Session manager
	User    *ContextUser   // Authenticated user info (nil if not logged in)
	Data    g.Map          // Custom KV map for business extensions (see concurrency notes below)
}

// ContextUser holds basic authenticated user details in the request context.
type ContextUser struct {
	Id       uint   // User ID
	Passport string // User account
	Nickname string // User nickname
	Avatar   string // User avatar URL
}
```

Field notes:

1. `consts.ContextKey`: Named key (`gctx.StrKey`) used to store and retrieve the shared context struct from `context.Context` without colliding with other packages.
2. `model.Context.Session`: The `Session` object for the current `HTTP` request. In `GoFrame`, each request has a lazily initialized `Session` that only touches its backing storage on actual read/write operations.
3. `model.Context.User`: Basic identity information for the authenticated user (`nil` when unauthenticated).
4. `model.Context.Data`: Extension map for ad-hoc request key-value pairs, avoiding repeated `context.WithValue` nesting.

## 2. Business Logic Encapsulation (`internal/logic/bizctx` + `gf gen service`)

In `GoFrame v2`, business logic lives under `internal/logic`, while `gf gen service` automatically generates decoupled interface definitions under `internal/service`.

### 1. Implement `bizctx` under `internal/logic/bizctx`

Implement context initialization, retrieval, and mutation in `internal/logic/bizctx/bizctx.go`. **Every helper method must guard against `nil`** so callers running outside the `HTTP` middleware chain (such as unit tests, cron jobs, or CLI commands) never panic with a nil pointer dereference:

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

// Init injects the custom context struct pointer into the HTTP request context.
func (s *sBizCtx) Init(r *ghttp.Request, customCtx *model.Context) {
	r.SetCtxVar(consts.ContextKey, customCtx)
}

// Get retrieves the custom context struct from ctx, returning nil if absent.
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

// SetUser updates the authenticated user in context (nil-safe).
func (s *sBizCtx) SetUser(ctx context.Context, ctxUser *model.ContextUser) {
	customCtx := s.Get(ctx)
	if customCtx == nil {
		return
	}
	customCtx.User = ctxUser
}

// SetData merges custom key-value pairs into context Data (nil-safe).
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

// GetData retrieves a custom key from context Data (nil-safe).
func (s *sBizCtx) GetData(ctx context.Context, key string) any {
	customCtx := s.Get(ctx)
	if customCtx == nil || customCtx.Data == nil {
		return nil
	}
	return customCtx.Data[key]
}
```

### 2. Generate the `service` Interface via `gf gen service`

Running `gf gen service` (or `make service`) generates `internal/service/bizctx.go` and updates `internal/logic/logic.go` (simply anonymously import `_ "myproject/internal/logic"` in `main.go` to activate registration):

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

For full details on interface generation between `logic` and `service`, see [Module Specification - gen service](https://goframe.org/en/docs/cli/gen-service).

## 3. Context Variable Injection

The shared context struct must be injected at the very beginning of the request pipeline. In `HTTP` services this is done via a leading middleware; in `gRPC` services this is done inside a server interceptor using `context.WithValue(ctx, consts.ContextKey, customCtx)`.

Below is an `HTTP` middleware example (`internal/logic/middleware/middleware.go`):

```go title="internal/logic/middleware/middleware.go"
package middleware

import (
	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/net/ghttp"

	"myproject/internal/model"
	"myproject/internal/service"
)

type sMiddleware struct{}

// Ctx initializes the custom context struct and must run first in the middleware chain.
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
	// Expose custom context to server-side templates if template rendering is used
	r.Assigns(g.Map{
		"Context": customCtx,
	})
	// Continue to subsequent middleware and handlers
	r.Middleware.Next()
}
```

Because the value stored in `r.Context()` is a pointer (`*model.Context`), any downstream component that retrieves it can read and mutate its fields consistently throughout the request. If user info already exists in `Session`, it is populated into `customCtx.User` upfront.

## 4. Context Variable Usage

### 1. Business Method Signature Conventions

Following `GoFrame v2` engineering conventions, every business method in `internal/logic` and `internal/service` accepts `ctx context.Context` as its first argument and returns `error` as its final return value (omittable only if guaranteed infallible). Internal business input/output structs live in `internal/model` using the `XxxInput` / `XxxOutput` naming convention:

```go
// Perform user login
func (s *sUser) Login(ctx context.Context, in model.UserLoginInput) (err error) {
	// ...
	return nil
}

// Query content list
func (s *sContent) GetList(ctx context.Context, in model.ContentGetListInput) (out *model.ContentGetListOutput, err error) {
	// ...
	return out, nil
}

// Create a reply
func (s *sReply) Create(ctx context.Context, in model.ReplyCreateInput) (err error) {
	// ...
	return nil
}
```

For more on model layering and naming conventions, see [Data Model and Business Model](https://goframe.org/en/docs/design/project-models).

### 2. Safe Retrieval and Custom Key-Value Operations

Retrieve `ctx` via `r.Context()` in `HTTP` handlers or directly from the first parameter in `gRPC` handlers. Always check for `nil` or go through `service.BizCtx()` helper methods:

```go
// Safely read authenticated user info from context
if customCtx := service.BizCtx().Get(ctx); customCtx != nil && customCtx.User != nil {
	userId := customCtx.User.Id
	// Process business logic with userId...
	_ = userId
}

// Safely set and get custom key-value pairs (nil-safe internally)
service.BizCtx().SetData(ctx, g.Map{
	"tenantId": "t-1001",
})
tenantId := service.BizCtx().GetData(ctx, "tenantId")
```

## 5. Nil-Pointer Protection and Concurrency Safety

:::warning
In production services, neglecting **nil checks** and **concurrent map access** are the two most common causes of runtime crashes when using shared `Context` variables.
:::

### 1. Nil-Pointer Risk Outside HTTP Middleware

In unit tests, scheduled tasks (`gcron`), CLI commands (`gcmd`), or message queue consumers, requests never pass through the HTTP `Ctx` middleware, so `service.BizCtx().Get(ctx)` returns `nil`.

Never chain unguarded accesses such as `service.BizCtx().Get(ctx).User` or `service.BizCtx().Get(ctx).Data["k"] = v`, which immediately panic with `nil pointer dereference`. Always guard against `nil` inside `bizctx` helpers or at call sites, or explicitly inject a `*model.Context` at non-HTTP entry points when needed.

### 2. Concurrency Safety with `g.Go` Sub-Goroutines

`g.Map` is an alias for Go's built-in `map[string]any`, which is **not concurrent-safe**. If a single request spawns goroutines via `g.Go(ctx, ...)` or `go func()` that concurrently read and write `customCtx.Data` (or mutate `customCtx.User`), Go's runtime aborts the entire process with `fatal error: concurrent map read and map write`—a fatal runtime error that cannot be caught by `recover`.

Whenever concurrent goroutines within a request need to share mutable context data, use one of the following safe patterns:

- **Option 1 (Recommended)**: Replace `Data g.Map` with the concurrent-safe generic container `*gmap.KVMap[string, any]` and initialize it with `safe = true` in the middleware:

```go title="internal/model/context.go"
package model

import (
	"github.com/gogf/gf/v2/container/gmap"
	"github.com/gogf/gf/v2/net/ghttp"
)

type Context struct {
	Session *ghttp.Session
	User    *ContextUser
	Data    *gmap.KVMap[string, any] // Concurrent-safe generic map
}
```

```go
// Initialize with safe=true inside middleware
customCtx := &model.Context{
	Session: r.Session,
	Data:    gmap.NewKVMap[string, any](true),
}
```

- **Option 2**: Embed a `sync.RWMutex` inside `model.Context` and funnel all reads and writes to `User` and `Data` through locked `bizctx` methods rather than exposing raw map mutations.

:::tip
If you spawn background work via `g.Go` inside an HTTP handler that must continue running after the HTTP response finishes, derive the context with `r.GetNeverDoneCtx()` (backed by `gctx.NeverDone`) so request completion does not cancel the background goroutine prematurely.
:::

## 6. Additional Precautions

1. **Pass only request-scoped cross-cutting metadata**: Never stuff regular business method arguments into `Context`. Explicit function parameters keep signatures clear, self-documenting, and easy to test.
2. **Runtime-only, never persist**: `Context` variables exist strictly for the lifetime of a single request or task execution. Never serialize a `Context` into a database or cache to deserialize and reuse in a future request.
