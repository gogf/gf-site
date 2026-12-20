---
title: "日志组件-JSON格式"
url: "https://goframe.org/docs/core/glog-json"
markdown_url: "https://goframe.org/docs/core/glog-json.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "核心组件"
category: "核心组件 / 日志组件"
published: "2024-10-21"
updated: "2026-12-18"
description: "详细介绍如何在 `GoFrame` 框架中使用 `glog` 日志组件以 `JSON` 格式输出结构化日志，方便各类日志收集与检索分析平台直接解析。重点推荐使用内置 `glog.HandlerJson` 处理器实现每条日志整行纯 `JSON`（`JSONL`）格式输出，全面介绍其自 `v2.10.3` 起自动将 `map`/`struct` 日志内容与 `CtxKeys` 上下文字段展平为顶层 `JSON` 字段并保护核心元数据保留键以直接接入 `ELK`/`Elasticsearch` 的强大特性；同时也演示默认文本模式下直接传入 `map`/`struct` 参数及结合 `gjson.MustEncode` 格式化输出的实用示例。"
keywords: ["GoFrame", "GoFrame框架", "日志组件", "JSON格式", "glog", "HandlerJson", "SetDefaultHandler", "SetHandlers", "JSONL", "ELK", "Elasticsearch", "扁平JSON", "结构化日志", "map参数", "struct参数", "gjson", "CtxKeys"]
---

# 日志组件-JSON格式

`glog` 对日志收集与分析工具非常友好，既支持通过内置的 `glog.HandlerJson` 将整条日志输出为标准单行 `JSON`（`JSONL`），也支持在默认文本日志正文中直接打印 `map`/`struct` 的 `JSON` 序列化内容。

## 使用 `glog.HandlerJson` 输出整行纯 `JSON`（推荐）

如果希望将日志直接接入 `ELK`（`Elasticsearch` + `Logstash` + `Kibana`）、`Loki`、`Fluent Bit` 或云厂商日志服务（如 `LTS`/`SLS`），推荐使用内置的 `glog.HandlerJson`，将每条日志完整输出为合法的单行 `JSON` 字符串：

- 通过 `glog.SetDefaultHandler(glog.HandlerJson)` 可全局生效（对所有未单独设置 `Handler` 的日志实例与包方法生效）；
- 通过 `logger.SetHandlers(glog.HandlerJson)` 可仅对单个日志实例生效。

自 `GoFrame v2.10.3`（PR `#4791`）起，`glog.HandlerJson` 具备以下增强特性：

1. **自动展平 `map`/`struct` 内容**：当传入 `g.Map`、Go 结构体或 `JSON` 对象字符串时，其字段会自动展平至顶层 `JSON` 字段（而非以转义字符串嵌套在 `"Content"` 内），可直接被 `Elasticsearch` 建立字段索引；
2. **`CtxKeys` 提升为顶层字段**：通过 `CtxKeys` 配置的上下文键值（详见 [日志组件-Context](https://goframe.org/docs/core/glog-context)）会自动提升为独立的顶层 `JSON` 字段输出；
3. **保留键与上下文键防覆盖**：`Time`、`TraceId`、`CtxStr`、`Level`、`CallerFunc`、`CallerPath`、`Prefix`、`Content`、`Stack` 等元数据保留键以及已有上下文键不会被业务日志内容覆盖。

使用示例：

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

	// 传入 map，字段自动展平至顶层 JSON
	logger.Info(ctx, g.Map{"uid": 100, "name": "john"})

	// 传入 struct，字段同样自动展平至顶层 JSON
	type User struct {
		Uid  int    `json:"uid"`
		Name string `json:"name"`
	}
	logger.Info(ctx, User{Uid: 100, Name: "john"})

	// 普通文本日志输出到 Content 字段
	logger.Warning(ctx, "slow query detected")
}
```

执行后，终端输出结果（每行均为合法的独立 `JSON` 对象）：

```json
{"ClientIP":"1.2.3.4","CtxStr":"prod, 1.2.3.4","Env":"prod","Level":"INFO","Time":"2026-07-02T15:28:52.653+08:00","name":"john","uid":100}
{"ClientIP":"1.2.3.4","CtxStr":"prod, 1.2.3.4","Env":"prod","Level":"INFO","Time":"2026-07-02T15:28:52.653+08:00","name":"john","uid":100}
{"ClientIP":"1.2.3.4","Content":"slow query detected","CtxStr":"prod, 1.2.3.4","Env":"prod","Level":"WARN","Time":"2026-07-02T15:28:52.653+08:00"}
```

:::tip 更多自定义格式
关于 `HandlerJson` 的完整字段规则（含 `CtxStr` 废弃说明）、`HandlerStructure` 以及自定义 `JSON` `Handler` 实现，请参考章节：[日志组件-Handler](https://goframe.org/docs/core/glog-handler)。
:::

## 默认文本模式下使用 `map`/`struct` 参数

在未启用 `glog.HandlerJson` 时，直接向日志打印方法传入 `map` 或 `struct` 参数，`glog` 也会自动将其序列化为 `JSON` 字符串输出在日志正文中（注意行首的时间戳与日志级别仍为纯文本格式，整行并非纯 `JSON`）。

使用示例：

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

执行后，终端输出结果：

```text
2026-07-02T15:28:52.653+08:00 [DEBU] {"name":"john","uid":100}
2026-07-02T15:28:52.653+08:00 [DEBU] {"uid":100,"name":"john"}
```

## 结合 `gjson.MustEncode`

在需要在格式化模板字符串中嵌入 `JSON` 片段的场景下，也可以结合 `gjson.MustEncode` 输出，例如：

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

执行后，终端输出结果：

```text
2026-07-02T18:09:45.029+08:00 [DEBU] user json: {"uid":100,"name":"john"}
```
