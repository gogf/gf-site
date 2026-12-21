---
title: "HTTPServer-监控指标"
url: "https://goframe.org/docs/web/senior-server-metrics"
markdown_url: "https://goframe.org/docs/web/senior-server-metrics.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "WEB 服务开发"
category: "WEB 服务开发 / 高级特性"
published: "2024-10-21"
updated: "2026-12-21"
description: "详细介绍GoFrame框架HTTP Server内置监控指标功能的全局启用条件、六项核心请求指标（包含UpDownCounter类型活跃请求数与Histogram默认毫秒分桶配置）、八项指标属性Label及其真实数据类型（例如整型error.code与未匹配动态路由时http.route回退规则），并完整说明不同指标绑定的属性子集差异（包括v2.10.7起http.server.request.duration新增http.route属性）与高基数防护设计，帮助开发者快速搭建服务可观测性与性能监控体系。"
keywords: ["GoFrame", "GoFrame框架", "HTTP Server", "ghttp", "gmetric", "监控指标", "UpDownCounter", "Histogram", "Counter", "指标属性", "Label", "性能优化", "请求耗时", "活跃请求", "字节大小", "OpenTelemetry", "Prometheus"]
---

# HTTPServer-监控指标

`HTTP Server` 原生支持监控指标能力，默认处于关闭状态以保证零额外性能开销；只有在通过 `gmetric` 全局开启监控指标（即 `gmetric.IsEnabled()` 返回 `true`，例如注册了 `OpenTelemetry` / `Prometheus` 等指标 Provider）时，`ghttp.Server` 才会自动采集并上报以下请求指标。

关于如何全局启用和暴露监控指标，请参考 [服务监控告警](https://goframe.org/docs/obs/metrics) 与 [指标暴露与上报](https://goframe.org/docs/obs/metrics-export) 章节。

## 指标列表

| **指标名称** | **指标类型** | **指标单位** | **指标描述** |
| --- | --- | --- | --- |
| `http.server.request.duration` | `Histogram` | `ms` | 对 `Server` 端入站请求执行耗时进行分桶统计。 |
| `http.server.request.duration_total` | `Counter` | `ms` | 所有已完成请求的执行耗时累计总开销。 |
| `http.server.request.total` | `Counter` | - | 已经执行完毕的请求总数，不包含正在执行中的请求。 |
| `http.server.request.active` | `UpDownCounter` | - | 当前正在处理的活跃请求数量（请求进入时加 `1`，处理完成后减 `1`）。 |
| `http.server.request.body_size` | `Counter` | `bytes` | 入站请求体（`r.ContentLength`）的字节总大小。 |
| `http.server.response.body_size` | `Counter` | `bytes` | 服务端响应体（`r.Response.BytesWritten()`）的字节总大小。 |

:::note
`http.server.request.duration`（`Histogram`）默认配置的毫秒分桶（`Buckets`）为：

`[1, 5, 10, 25, 50, 75, 100, 250, 500, 750, 1000, 2500, 5000, 7500, 10000, 30000, 60000]`
:::

## 属性列表

| **Label 名称** | **值类型** | **Label 描述** | **Label 示例** |
| --- | --- | --- | --- |
| `server.address` | `string` | 接受请求的请求地址。从 `Request.Host` 按 `:` 拆分得到主机部分，可能是域名也可能是 IP 地址。 | `goframe.org`<br />`10.0.1.132` |
| `server.port` | `string` | 接受请求的服务端口。优先从 `http.LocalAddrContextKey` 对应的本地监听地址提取端口，否则从 `Request.Host` 提取；同一服务监听多端口时记录当前连接命中的端口。 | `8000` |
| `http.route` | `string` | 请求匹配的路由规则（`Router.Uri`）；当请求未命中动态路由（例如静态文件请求或 `404` 未匹配路径）时，自动回退为 `r.URL.Path`。 | `/api/v1/user/:id` |
| `url.schema` | `string` | 请求协议名称（来自 `r.GetSchema()`）。 | `http`、`https` |
| `network.protocol.version` | `string` | 请求的协议版本（从 `r.Proto` 按 `/` 拆分提取）。 | `1.0`、`1.1`、`2.0` |
| `http.request.method` | `string` | 请求的 HTTP 方法名称（`r.Method`）。 | `GET`、`POST`、`DELETE` |
| `error.code` | `int` | 请求返回的业务自定义错误码，**整型**（通过 `gerror.Code(err).Code()` 获取）；请求无错误时记录为 `0`。 | `-1`、`0`、`51` |
| `http.response.status_code` | `int` | 处理返回的 `HTTP` 状态码（`r.Response.Status`）。 | `200`、`404`、`500` |

## 各指标绑定的属性范围

出于时间序列基数控制与请求生命周期阶段的考量，不同指标实际绑定的属性（Label）子集有所区别：

| **指标集合** | **采集阶段** | **绑定的属性（Label）** |
| --- | --- | --- |
| `http.server.request.duration` | 请求完成 | **3 个属性**：`server.address`、`server.port`、`http.route`（`http.route` 自 `v2.10.7` 起新增） |
| `http.server.request.active`<br />`http.server.request.body_size` | 请求进入（`active` 在完成时同步递减） | **请求前 6 个属性**：`server.address`、`server.port`、`http.route`、`url.schema`、`http.request.method`、`network.protocol.version`（不含 `error.code` 与 `http.response.status_code`） |
| `http.server.request.total`<br />`http.server.request.duration_total`<br />`http.server.response.body_size` | 请求完成 | **全部 8 个属性**：上述 6 个请求属性 + `error.code` + `http.response.status_code` |

:::tip
- `http.server.request.duration` 属于多桶 `Histogram` 指标，自 `v2.10.7` 起除 `server.address` 与 `server.port` 外新增绑定 `http.route` 属性，便于直接按路由维度统计请求耗时分位数（如 `P95`/`P99`），同时仍不包含 `http.response.status_code`、`error.code` 等维度以控制时间序列基数；如需按状态码或错误码维度统计平均耗时，可结合 `http.server.request.duration_total` 与 `http.server.request.total` 进行聚合计算。
- 当未匹配到任何动态路由时，`http.route` 会回退为原始的 `r.URL.Path`。若服务直接暴露在公网且存在大量随机扫描 `404` 路径，建议在采集或指标告警侧关注高基数路径，或在网关/中间件层进行归类治理。
- 如需为对外暴露的指标采集端点（如 `/metrics`）增加访问保护，可结合 [BasicAuth基础认证](https://goframe.org/docs/web/senior-basic-auth) 使用；如需将自定义监控采集与暴露路由封装为跨项目复用的独立模块，可参考 [Server插件开发](https://goframe.org/docs/web/senior-plugin)。
:::
