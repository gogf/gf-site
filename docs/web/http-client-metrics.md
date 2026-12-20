---
title: "HTTPClient-监控指标"
url: "https://goframe.org/docs/web/http-client-metrics"
markdown_url: "https://goframe.org/docs/web/http-client-metrics.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "WEB 服务开发"
category: "WEB 服务开发 / HTTPClient"
published: "2024-10-21"
updated: "2026-12-18"
description: "详细介绍GoFrame框架HTTPClient（gclient）内置监控指标体系，包括默认关闭策略与全局gmetric启用条件、7项核心指标的准确名称与指标类型（含http.client.connection_duration下划线命名及UpDownCounter类型）、Histogram默认分桶配置，以及各指标绑定的Label属性集合与http.response.status_code实际取值格式说明。"
keywords: ["GoFrame", "GoFrame框架", "HTTPClient", "gclient", "HTTP客户端", "监控指标", "gmetric", "OpenTelemetry", "http.client.connection_duration", "UpDownCounter", "Histogram", "Counter", "请求耗时", "连接耗时", "性能监控"]
---

# HTTPClient-监控指标

`HTTP` 客户端（`gclient`）内置了基于 `gmetric` / `OpenTelemetry` 的监控指标能力。该能力在默认情况下处于关闭状态，不会带来额外性能开销；只有当应用通过 `gmetric.SetGlobalProvider(...)` 全局启用了监控指标 Provider（即 `gmetric.IsEnabled()` 返回 `true`）时，客户端才会自动采集并上报以下指标。关于如何开启与暴露监控指标，请参考 [服务监控告警](https://goframe.org/docs/obs/metrics) 与 [监控告警-指标暴露与上报](https://goframe.org/docs/obs/metrics-export)。

## 指标列表

| **指标名称** | **指标类型** | **指标单位** | **绑定 Label 集合** | **指标描述** |
| --- | --- | --- | --- | --- |
| `http.client.request.duration` | `Histogram` | `ms` | Histogram 属性集（2 项） | 单次客户端请求执行的耗时分布。 |
| `http.client.request.duration_total` | `Counter` | `ms` | 响应属性集（6 项） | 客户端请求累计总执行耗时。 |
| `http.client.connection_duration` | `Histogram` | `ms` | Histogram 属性集（2 项） | 建立网络连接（`Dial` 阶段）的耗时分布。 |
| `http.client.request.total` | `Counter` | 无 | 响应属性集（6 项） | 已经执行完毕的请求总数。 |
| `http.client.request.active` | `UpDownCounter` | 无 | 请求属性集（5 项） | 当前正在处理的活跃请求数量（请求开始时递增、结束后递减）。 |
| `http.client.request.body_size` | `Counter` | `bytes` | 请求属性集（5 项） | 发送请求体的字节总大小（仅当 `r.ContentLength > 0` 时累加）。 |
| `http.client.response.body_size` | `Counter` | `bytes` | 响应属性集（6 项） | 接收响应体的字节总大小（仅当收到响应且 `r.Response.ContentLength > 0` 时累加）。 |

:::warning
1. 请注意连接建立耗时指标的名称为 **`http.client.connection_duration`**（`connection_duration` 之间为**下划线**而非点号 `.`），在配置监控看板查询或告警规则时请严格匹配该名称。
2. `http.client.request.active` 在底层使用 `UpDownCounter`（`meter.MustUpDownCounter`）实现，支持在请求进入与结束时原子增减计数。
3. 两个 `Histogram` 指标（`http.client.request.duration` 与 `http.client.connection_duration`）默认使用以下毫秒级分桶边界（`Buckets`）：`[1, 5, 10, 25, 50, 75, 100, 250, 500, 750, 1000, 2500, 5000, 7500, 10000, 30000, 60000]`。
:::

## 属性列表

| **Label 名称** | **Label 描述** | **Label 示例** |
| --- | --- | --- |
| `server.address` | 请求的目标服务地址（取自 `r.Host` 主机部分，可能是域名或 IP 地址）。 | `goframe.org`<br />`10.0.1.132` |
| `server.port` | 请求的目标服务端口（依次从 `r.Host`、`r.RemoteAddr` 解析，缺省时按协议默认为 `80` 或 `443`）。 | `8000`<br />`443` |
| `http.request.method` | 请求的 `HTTP` 方法名称。 | `GET`、`POST`、`DELETE` |
| `http.response.status_code` | 响应的 `HTTP` 状态字符串，实际取值为标准库 `r.Response.Status`（包含状态码与原因短语的字符串，**并非**纯整型数字）。当请求未获得响应（`r.Response == nil`）时不会携带该属性。 | `200 OK`<br />`404 Not Found` |
| `url.schema` | 使用的请求协议（取自 `r.URL.Scheme`）。 | `http`<br />`https` |
| `network.protocol.version` | 请求协议版本号（从 `r.Proto` 按 `/` 拆分提取）。 | `1.0`<br />`1.1`<br />`2.0` |

## 各指标绑定的 Label 集合

为控制高基数（High Cardinality）开销并匹配各阶段可用上下文，不同指标绑定的 Label 集合有所区分：

| **属性集分组** | **对应指标** | **实际携带的 Label 列表** |
| --- | --- | --- |
| **Histogram 属性集** | `http.client.request.duration`<br />`http.client.connection_duration` | `server.address`、`server.port` |
| **请求属性集** | `http.client.request.active`<br />`http.client.request.body_size` | `server.address`、`server.port`、`http.request.method`、`url.schema`、`network.protocol.version` |
| **响应属性集** | `http.client.request.total`<br />`http.client.request.duration_total`<br />`http.client.response.body_size` | `server.address`、`server.port`、`http.request.method`、`http.response.status_code`（仅 `r.Response != nil` 时）、`url.schema`、`network.protocol.version` |

:::note
`http.client.connection_duration` 通过标准库 `httptrace.ClientTrace` 的 `ConnectStart` / `ConnectDone` 钩子统计单次 TCP 连接建立耗时；若客户端已启用长连接复用（`DisableKeepAlives = false`）并命中了空闲连接池，则该次请求不会触发新建连接，也就不会记录 `http.client.connection_duration`。关于连接池与复用配置，请参考 [HTTPClient-自定义Transport](https://goframe.org/docs/web/http-client-transport)。
:::
