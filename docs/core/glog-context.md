---
title: "日志组件-Context"
url: "https://goframe.org/docs/core/glog-context"
markdown_url: "https://goframe.org/docs/core/glog-context.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "核心组件"
category: "核心组件 / 日志组件"
published: "2024-10-21"
updated: "2026-12-18"
description: "详细讲解 `GoFrame` 框架 `glog` 日志组件如何通过 `context.Context` 上下文变量实现日志打印（`v2` 及以上版本 `ctx` 为日志打印方法的必选首个参数）。全面介绍通过配置文件 `CtxKeys` 以及代码方法 `SetCtxKeys`、`AppendCtxKeys`、`GetCtxKeys` 管理需要自动读取并打印的上下文键名，说明 `string` 与 `gctx.StrKey` 键类型匹配规则、与 `Handler` 及 `HandlerJson` 的集成机制，以及内置的 `OpenTelemetry` 链路跟踪特性。"
keywords: ["GoFrame", "GoFrame框架", "glog", "日志组件", "Context", "CtxKeys", "SetCtxKeys", "AppendCtxKeys", "GetCtxKeys", "gctx.StrKey", "日志输出", "OpenTelemetry", "链路跟踪", "TraceId", "Handler", "HandlerJson"]
---

# 日志组件-Context

从 `v2` 版本开始，`glog` 组件将 `ctx` 上下文变量作为所有日志打印方法的必选首个参数（如 `g.Log().Info(ctx, ...)`、`g.Log().Error(ctx, ...)`）。

## 自定义 `CtxKeys`

日志组件支持自动从传入的 `ctx` 上下文变量中读取指定键名对应的值并输出到日志中，开发者既可以通过配置文件设置，也可以通过代码方法动态管理。

### 通过配置文件设置

```yaml
# 日志组件配置
logger:
  level:   "all"
  stdout:  true
  ctxKeys: ["RequestId", "UserId"]
```

其中 `ctxKeys` 用于配置需要从 `context.Context` 接口对象中读取并输出的键名列表。

### 通过代码方法管理

除了配置文件，还可以通过 `*glog.Logger` 及包级方法在代码中管理上下文键名：

| 方法签名 | 归属 | 说明 |
| --- | --- | --- |
| `SetCtxKeys(keys ...any)` | `glog` 包方法 / `*glog.Logger` | 设置需要从 `ctx` 中读取的键名列表；多次调用会覆盖之前设置的键名 |
| `AppendCtxKeys(keys ...any)` | `*glog.Logger` | 追加上下文键名；若键名已存在则自动忽略，不会重复添加 |
| `GetCtxKeys() []any` | `glog` 包方法 / `*glog.Logger` | 获取当前已配置的上下文键名列表 |

:::tip 注意事项
配置类方法（如 `SetCtxKeys`、`AppendCtxKeys`）应在应用初始化阶段、正式输出日志前调用，避免在并发打印日志时修改配置引发并发安全问题。
:::

### 日志输出

使用上述配置后，在输出日志时直接将包含业务键值的 `context.Context` 对象作为日志打印方法的首个参数传入即可。

在读取 `ctx` 键值时，`glog` 会先按配置的键名直接调用 `ctx.Value(ctxKey)`，若未命中则会再尝试使用 `ctx.Value(gctx.StrKey(gconv.String(ctxKey)))` 查找。因此，通过配置文件设置字符串 `ctxKeys` 时，**请使用 `string` 或 `gctx.StrKey` 作为上下文的 `Key`，不要使用自定义类型作为 `Key`**，否则无法匹配并输出到日志中。例如：

```go
package main

import (
	"context"

	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/os/gctx"
)

func main() {
	var ctx = context.Background()

	// 可以直接使用 string 作为 Key
	ctx = context.WithValue(ctx, "RequestId", "123456789")

	// 如需将 Key 提取为公共变量，可以使用 gctx.StrKey 类型，或直接使用 string 类型
	const userIdKey gctx.StrKey = "UserId" // 或 const userIdKey = "UserId"
	ctx = context.WithValue(ctx, userIdKey, "10000")

	// 配置字符串 CtxKeys 时，不能使用自定义类型作为 Key
	type notPrintKeyType string
	const notPrintKey notPrintKeyType = "NotPrintKey"
	ctx = context.WithValue(ctx, notPrintKey, "notPrintValue") // 不会打印 notPrintValue

	g.Log().Error(ctx, "runtime error")
}
```

执行后，终端输出（默认时间格式为 `2006-01-02T15:04:05.000Z07:00`）：

```text
2026-07-02T11:45:33.790+08:00 [ERRO] {123456789, 10000} runtime error
Stack:
1.  main.main
    /path/to/demo/main.go:25
```

### 通过代码动态管理 `CtxKeys` 示例

```go
package main

import (
	"context"
	"fmt"

	"github.com/gogf/gf/v2/os/gctx"
	"github.com/gogf/gf/v2/os/glog"
)

const (
	ctxKeyRequestId gctx.StrKey = "RequestId"
	ctxKeyUserId    gctx.StrKey = "UserId"
	ctxKeyTenant    gctx.StrKey = "Tenant"
)

func main() {
	logger := glog.New()
	// 设置初始上下文键名（覆盖原有设置）
	logger.SetCtxKeys(ctxKeyRequestId, ctxKeyUserId)
	// 追加上下文键名（已存在的 ctxKeyUserId 会自动去重）
	logger.AppendCtxKeys(ctxKeyUserId, ctxKeyTenant)

	fmt.Println("CtxKeys:", logger.GetCtxKeys())

	ctx := context.Background()
	ctx = context.WithValue(ctx, ctxKeyRequestId, "req-1001")
	ctx = context.WithValue(ctx, ctxKeyUserId, "u-2002")
	ctx = context.WithValue(ctx, ctxKeyTenant, "tenant-a")

	logger.Info(ctx, "request handled")
}
```

执行后，终端输出：

```text
CtxKeys: [RequestId UserId Tenant]
2026-07-02T11:45:33.790+08:00 [INFO] {req-1001, u-2002, tenant-a} request handled
```

### 日志示例

![](https://goframe.org/markdown/d9b17863576dca859b0b13b98041130e.png)

## 传递给 `Handler`

如果开发者为日志对象设置了自定义 `Handler` 或内置 `Handler`，每次日志打印传入的 `ctx` 上下文变量都会透传给 `Handler` 函数，同时从 `CtxKeys` 中提取的拼接字符串也会填充到 `HandlerInput.CtxStr` 中。

自 `GoFrame v2.10.3` 起，使用内置的 `glog.HandlerJson` 输出 `JSON` 日志时，配置的 `CtxKeys` 会自动提升为独立的顶层 `JSON` 字段输出，更便于日志检索与分析。关于日志 `Handler` 的详细介绍请参考章节：[日志组件-Handler](https://goframe.org/docs/core/glog-handler)

## 链路跟踪支持

`glog` 组件支持 `OpenTelemetry` 标准的链路跟踪特性，该支持是内置的，当 `ctx` 中存在有效的 `OpenTelemetry` `SpanContext` 时会自动提取并打印 `TraceId`，无需开发者做额外设置，具体请参考章节：[服务链路跟踪](https://goframe.org/docs/obs/tracing)

![](https://goframe.org/markdown/a6ade54c58ba067b6be203a6e17b15e5.png)
