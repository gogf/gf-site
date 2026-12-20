---
title: "监控告警-组件指标"
url: "https://goframe.org/docs/obs/metrics-components"
markdown_url: "https://goframe.org/docs/obs/metrics-components.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "服务可观测性"
category: "服务可观测性 / 服务监控告警"
published: "2024-10-21"
updated: "2026-12-18"
description: "列举 GoFrame v2.10.6 框架中已内置支持可观测性监控指标的核心组件清单，明确列出 HTTP Client（github.com/gogf/gf/v2/net/gclient.Client）与 HTTP Server（github.com/gogf/gf/v2/net/ghttp.Server）对应的组件标识名称、版本号及详细指标文档入口，并提供结合 gmetric.SetGlobalAttributes 与正则模式为框架内置组件指标统一注入应用名、部署环境等全局属性的完整代码示例，帮助开发者快速落地全链路服务性能监测。"
keywords: ["GoFrame", "GoFrame框架", "监控告警", "组件指标", "HTTP Client", "HTTP Server", "gclient", "ghttp", "Instrument", "SetGlobalAttributes", "InstrumentPattern", "监控指标", "WEB服务开发", "性能监测", "OpenTelemetry", "Prometheus"]
---

# 监控告警-组件指标

## 框架组件指标列表

目前已内置支持监控指标的框架组件如下，其他组件的监控指标将在后续版本中陆续提供。

| **组件** | **`Instrument` 名称** | **`InstrumentVersion`** | **文档地址** |
| --- | --- | --- | --- |
| `HTTP Client` | `github.com/gogf/gf/v2/net/gclient.Client` | `gf.VERSION` | [HTTPClient-监控指标](https://goframe.org/docs/web/http-client-metrics) |
| `HTTP Server` | `github.com/gogf/gf/v2/net/ghttp.Server` | `gf.VERSION` | [HTTPServer-监控指标](https://goframe.org/docs/web/senior-server-metrics) |

## 为内置组件指标注入全局属性

借助上表中的 `Instrument` 名称与 `gf.VERSION`，开发者可以在初始化 `otelmetric.Provider` 前通过 `gmetric.SetGlobalAttributes` 为框架内置的 `HTTP Client` 与 `HTTP Server` 指标统一注入应用名、环境等全局标签：

```go
package main

import (
	"github.com/gogf/gf/v2"
	"github.com/gogf/gf/v2/os/gmetric"
)

func registerComponentMetricAttributes() {
	// 1. 为指定组件（例如 HTTP Server）单独注入全局属性
	gmetric.SetGlobalAttributes(gmetric.Attributes{
		gmetric.NewAttribute("component", "api-gateway"),
	}, gmetric.SetGlobalAttributesOption{
		Instrument:        "github.com/gogf/gf/v2/net/ghttp.Server",
		InstrumentVersion: gf.VERSION,
	})

	// 2. 使用 InstrumentPattern 正则一次性为所有 GoFrame 内置组件指标注入全局属性
	gmetric.SetGlobalAttributes(gmetric.Attributes{
		gmetric.NewAttribute("app", "order-service"),
		gmetric.NewAttribute("env", "prod"),
	}, gmetric.SetGlobalAttributesOption{
		InstrumentPattern: `github.com/gogf/gf.+`,
		InstrumentVersion: gf.VERSION,
	})
}
```

:::tip
关于全局属性、常量属性与变量属性的详细匹配规则，请参考 [监控告警-指标属性](https://goframe.org/docs/obs/metrics-attributes)；关于生产环境中将组件指标通过 `Prometheus` 暴露或通过 `OTLP` 上报的完整配置，请参考 [监控告警-指标暴露与上报](https://goframe.org/docs/obs/metrics-export)。
:::
