---
title: "Metrics - Component Metrics"
url: "https://goframe.org/en/docs/obs/metrics-components"
markdown_url: "https://goframe.org/en/docs/obs/metrics-components.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Observability"
category: "Observability / 服务监控告警"
published: "2024-11-24"
updated: "2026-12-18"
description: "Overview of GoFrame v2.10.6 framework components with built-in monitoring metrics, including HTTP Client (github.com/gogf/gf/v2/net/gclient.Client) and HTTP Server (github.com/gogf/gf/v2/net/ghttp.Server) along with their Instrument names, InstrumentVersion, and documentation links, plus examples of injecting global attributes with gmetric.SetGlobalAttributes and InstrumentPattern."
keywords: ["GoFrame", "GoFrame Framework", "Monitoring Alerts", "Component Metrics", "HTTP Client", "HTTP Server", "gclient", "ghttp", "Instrument", "SetGlobalAttributes", "InstrumentPattern", "Monitoring Metrics", "Web Service Development", "Performance Monitoring", "OpenTelemetry", "Prometheus"]
---

# Metrics - Component Metrics

## Supported Framework Component Metrics

The following GoFrame components currently provide built-in monitoring metrics, with additional component metrics planned in future releases:

| **Component** | **`Instrument` Name** | **`InstrumentVersion`** | **Documentation** |
| --- | --- | --- | --- |
| `HTTP Client` | `github.com/gogf/gf/v2/net/gclient.Client` | `gf.VERSION` | [HTTPClient - Metrics](https://goframe.org/en/docs/web/http-client-metrics) |
| `HTTP Server` | `github.com/gogf/gf/v2/net/ghttp.Server` | `gf.VERSION` | [HTTPServer - Metrics](https://goframe.org/en/docs/web/senior-server-metrics) |

## Injecting Global Attributes for Built-in Component Metrics

Using the exact `Instrument` names and `gf.VERSION` listed above, you can attach application-level labels (such as `app` and `env`) to built-in `HTTP Client` and `HTTP Server` metrics via `gmetric.SetGlobalAttributes` before initializing `otelmetric.Provider`:

```go
package main

import (
	"github.com/gogf/gf/v2"
	"github.com/gogf/gf/v2/os/gmetric"
)

func registerComponentMetricAttributes() {
	// 1. Attach global attributes to a specific component (e.g., HTTP Server).
	gmetric.SetGlobalAttributes(gmetric.Attributes{
		gmetric.NewAttribute("component", "api-gateway"),
	}, gmetric.SetGlobalAttributesOption{
		Instrument:        "github.com/gogf/gf/v2/net/ghttp.Server",
		InstrumentVersion: gf.VERSION,
	})

	// 2. Batch-attach global attributes to all GoFrame built-in component metrics via InstrumentPattern.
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
For full matching rules covering constant, variable, and global attributes, see [Metrics - Attributes](https://goframe.org/en/docs/obs/metrics-attributes). For production `Prometheus` serving and `OTLP` push reporting setups, see [Metrics - Export and Reporting](https://goframe.org/en/docs/obs/metrics-export).
:::
