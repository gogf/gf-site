---
title: "Logging - Context"
url: "https://goframe.org/en/docs/core/glog-context"
markdown_url: "https://goframe.org/en/docs/core/glog-context.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Core Components"
category: "Core Components / Logging"
published: "2024-11-24"
updated: "2026-12-18"
description: "A detailed guide to context-aware logging with the GoFrame glog component, where ctx is a mandatory first parameter starting from v2. Covers configuring custom CtxKeys via config files and programmatic methods (SetCtxKeys, AppendCtxKeys, GetCtxKeys), key type matching rules for string and gctx.StrKey, integration with Handler and HandlerJson, and built-in OpenTelemetry tracing support."
keywords: ["GoFrame", "GoFrame framework", "glog", "logging component", "Context", "CtxKeys", "SetCtxKeys", "AppendCtxKeys", "GetCtxKeys", "gctx.StrKey", "log output", "OpenTelemetry", "tracing", "TraceId", "Handler", "HandlerJson"]
---

# Logging - Context

Starting from version `v2`, the `glog` component takes a `ctx` (`context.Context`) variable as the mandatory first parameter of every logging method (such as `g.Log().Info(ctx, ...)` and `g.Log().Error(ctx, ...)`).

## Custom `CtxKeys`

The logging component supports automatically reading values for specified keys from the passed `ctx` context variable and printing them in log entries. Developers can configure these keys either via configuration files or programmatically via Go methods.

### Configuration File Usage

```yaml
# Logging component configuration
logger:
  level:   "all"
  stdout:  true
  ctxKeys: ["RequestId", "UserId"]
```

Here, `ctxKeys` specifies the list of key names to be retrieved from the `context.Context` object and included in the log output.

### Programmatic Management

In addition to configuration files, you can manage context keys in code using package-level functions and `*glog.Logger` methods:

| Method Signature | Scope | Description |
| --- | --- | --- |
| `SetCtxKeys(keys ...any)` | `glog` package / `*glog.Logger` | Sets the context keys to retrieve from `ctx`; subsequent calls overwrite previously configured keys |
| `AppendCtxKeys(keys ...any)` | `*glog.Logger` | Appends extra context keys; keys that already exist are automatically ignored without duplication |
| `GetCtxKeys() []any` | `glog` package / `*glog.Logger` | Returns the currently configured slice of context keys |

:::tip Note
Configuration methods such as `SetCtxKeys` and `AppendCtxKeys` should be called during application initialization before concurrent logging begins, to avoid concurrency safety issues.
:::

### Log Output

With the configuration above, simply pass the `context.Context` object carrying your business key-value pairs as the first argument to any logging method.

When looking up values in `ctx`, `glog` first calls `ctx.Value(ctxKey)` directly; if the result is `nil`, it falls back to `ctx.Value(gctx.StrKey(gconv.String(ctxKey)))`. Therefore, when configuring string `ctxKeys` via a configuration file, **use `string` or `gctx.StrKey` as the context key and do not use a custom key type**, otherwise the value will not match and will not be printed to the log. For example:

```go
package main

import (
	"context"

	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/os/gctx"
)

func main() {
	var ctx = context.Background()

	// You can directly use string as the Key
	ctx = context.WithValue(ctx, "RequestId", "123456789")

	// To export the Key as a shared constant, use gctx.StrKey or plain string
	const userIdKey gctx.StrKey = "UserId" // or const userIdKey = "UserId"
	ctx = context.WithValue(ctx, userIdKey, "10000")

	// Custom key types will not match string CtxKeys from configuration files
	type notPrintKeyType string
	const notPrintKey notPrintKeyType = "NotPrintKey"
	ctx = context.WithValue(ctx, notPrintKey, "notPrintValue") // will not print notPrintValue

	g.Log().Error(ctx, "runtime error")
}
```

After execution, the terminal output is (the default time format is `2006-01-02T15:04:05.000Z07:00`):

```text
2026-07-02T11:45:33.790+08:00 [ERRO] {123456789, 10000} runtime error
Stack:
1.  main.main
    /path/to/demo/main.go:25
```

### Managing `CtxKeys` Programmatically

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
	// Set initial context keys (overwrites previous settings)
	logger.SetCtxKeys(ctxKeyRequestId, ctxKeyUserId)
	// Append additional context keys (duplicate ctxKeyUserId is automatically ignored)
	logger.AppendCtxKeys(ctxKeyUserId, ctxKeyTenant)

	fmt.Println("CtxKeys:", logger.GetCtxKeys())

	ctx := context.Background()
	ctx = context.WithValue(ctx, ctxKeyRequestId, "req-1001")
	ctx = context.WithValue(ctx, ctxKeyUserId, "u-2002")
	ctx = context.WithValue(ctx, ctxKeyTenant, "tenant-a")

	logger.Info(ctx, "request handled")
}
```

After execution, the terminal output is:

```text
CtxKeys: [RequestId UserId Tenant]
2026-07-02T11:45:33.790+08:00 [INFO] {req-1001, u-2002, tenant-a} request handled
```

### Log Example

![](https://goframe.org/markdown/d9b17863576dca859b0b13b98041130e.png)

## Delivery to `Handler`

If you configure a custom `Handler` or a built-in `Handler` on a logger, the `ctx` argument passed to every log call is forwarded to the `Handler`, and the concatenated context values retrieved via `CtxKeys` are populated into `HandlerInput.CtxStr`.

Starting from `GoFrame v2.10.3`, when using the built-in `glog.HandlerJson`, configured `CtxKeys` are also automatically exported as individual top-level JSON fields for easier indexing and querying. For more details on logging handlers, refer to [Logging - Handler](https://goframe.org/en/docs/core/glog-handler).

## Trace Support

The `glog` component has built-in support for `OpenTelemetry` distributed tracing. Whenever `ctx` carries a valid `OpenTelemetry` `SpanContext`, `glog` automatically extracts and prints the `TraceId` with zero extra configuration. For details, refer to [Service Tracing](https://goframe.org/en/docs/obs/tracing).

![](https://goframe.org/markdown/a6ade54c58ba067b6be203a6e17b15e5.png)
