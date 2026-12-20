---
title: "Logging - JSON Format"
url: "https://goframe.org/en/docs/core/glog-json"
markdown_url: "https://goframe.org/en/docs/core/glog-json.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Core Components"
category: "Core Components / Logging"
published: "2024-11-24"
updated: "2026-12-18"
description: "A detailed guide to outputting JSON-formatted logs with the GoFrame glog component. Highlights the built-in glog.HandlerJson for pure single-line JSON (JSONL) output—including v2.10.3 automatic flattening of map/struct payloads and top-level CtxKeys fields for direct ELK/Elasticsearch ingestion—and covers passing map/struct arguments or gjson.MustEncode in default text mode."
keywords: ["GoFrame", "GoFrame framework", "logging component", "JSON format", "glog", "HandlerJson", "SetDefaultHandler", "SetHandlers", "JSONL", "ELK", "Elasticsearch", "flat JSON", "structured logging", "map parameter", "struct parameter", "gjson", "CtxKeys"]
---

# Logging - JSON Format

`glog` is designed to work smoothly with log collection and analysis pipelines. It supports both pure single-line `JSON` (`JSONL`) log entries via the built-in `glog.HandlerJson` and inline `JSON` serialization of `map`/`struct` values in the default text output mode.

## Pure Single-Line `JSON` with `glog.HandlerJson` (Recommended)

When shipping logs directly to `ELK` (`Elasticsearch` + `Logstash` + `Kibana`), `Loki`, `Fluent Bit`, or cloud logging services (such as `LTS`/`SLS`), use the built-in `glog.HandlerJson` so that every log line is a complete, valid `JSON` object:

- Call `glog.SetDefaultHandler(glog.HandlerJson)` to enable it globally for all loggers without custom handlers (including package-level `glog.*` calls);
- Call `logger.SetHandlers(glog.HandlerJson)` to enable it on a specific logger instance.

Starting from `GoFrame v2.10.3` (PR `#4791`), `glog.HandlerJson` provides enhanced flat JSON support:

1. **Automatic flattening of `map`/`struct` content**: passing a `g.Map`, Go `struct`, or JSON object string flattens its fields directly into top-level JSON properties (instead of nesting an escaped JSON string under `"Content"`), making fields immediately indexable in `Elasticsearch`;
2. **Top-level `CtxKeys` fields**: context values configured via `CtxKeys` (see [Logging - Context](https://goframe.org/en/docs/core/glog-context)) are exported as individual top-level JSON fields;
3. **Reserved-key and context-key protection**: metadata keys (`Time`, `TraceId`, `CtxStr`, `Level`, `CallerFunc`, `CallerPath`, `Prefix`, `Content`, `Stack`) and existing context keys cannot be overwritten by flattened log payloads.

Example usage:

```go
package main

import (
	"context"

	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/os/glog"
)

func main() {
	logger := glog.New()
	logger.SetHandlers(glog.HandlerJson)
	logger.SetCtxKeys("Env", "ClientIP")

	ctx := context.Background()
	ctx = context.WithValue(ctx, "Env", "prod")
	ctx = context.WithValue(ctx, "ClientIP", "1.2.3.4")

	// Passing a map flattens its fields to the top-level JSON object
	logger.Info(ctx, g.Map{"uid": 100, "name": "john"})

	// Passing a struct likewise flattens its fields to the top-level JSON object
	type User struct {
		Uid  int    `json:"uid"`
		Name string `json:"name"`
	}
	logger.Info(ctx, User{Uid: 100, Name: "john"})

	// Plain-text messages are emitted under the "Content" field
	logger.Warning(ctx, "slow query detected")
}
```

After execution, the terminal outputs (each line is a standalone valid JSON object):

```json
{"ClientIP":"1.2.3.4","CtxStr":"prod, 1.2.3.4","Env":"prod","Level":"INFO","Time":"2026-07-02T15:28:52.653+08:00","name":"john","uid":100}
{"ClientIP":"1.2.3.4","CtxStr":"prod, 1.2.3.4","Env":"prod","Level":"INFO","Time":"2026-07-02T15:28:52.653+08:00","name":"john","uid":100}
{"ClientIP":"1.2.3.4","Content":"slow query detected","CtxStr":"prod, 1.2.3.4","Env":"prod","Level":"WARN","Time":"2026-07-02T15:28:52.653+08:00"}
```

:::tip More Custom Formats
For full `HandlerJson` field rules (including `CtxStr` deprecation), `HandlerStructure`, and custom JSON `Handler` implementations, refer to [Logging - Handler](https://goframe.org/en/docs/core/glog-handler).
:::

## Using `map`/`struct` Parameters in Default Text Mode

Without `glog.HandlerJson`, passing a `map` or `struct` directly to a logging method serializes that argument as JSON in the message body (note that the leading timestamp and level prefix remain plain text, so the full line is not pure JSON).

Example usage:

```go
package main

import (
	"context"

	"github.com/gogf/gf/v2/frame/g"
)

func main() {
	ctx := context.TODO()
	g.Log().Debug(ctx, g.Map{"uid": 100, "name": "john"})
	type User struct {
		Uid  int    `json:"uid"`
		Name string `json:"name"`
	}
	g.Log().Debug(ctx, User{100, "john"})
}
```

After execution, the terminal outputs:

```text
2026-07-02T15:28:52.653+08:00 [DEBU] {"name":"john","uid":100}
2026-07-02T15:28:52.653+08:00 [DEBU] {"uid":100,"name":"john"}
```

## Combining with `gjson.MustEncode`

When embedding a JSON snippet inside a formatted message string, you can also combine `glog` with `gjson.MustEncode`:

```go
package main

import (
	"context"

	"github.com/gogf/gf/v2/encoding/gjson"
	"github.com/gogf/gf/v2/frame/g"
)

func main() {
	ctx := context.TODO()
	type User struct {
		Uid  int    `json:"uid"`
		Name string `json:"name"`
	}
	g.Log().Debugf(ctx, `user json: %s`, gjson.MustEncode(User{100, "john"}))
}
```

After execution, the terminal outputs:

```text
2026-07-02T18:09:45.029+08:00 [DEBU] user json: {"uid":100,"name":"john"}
```
