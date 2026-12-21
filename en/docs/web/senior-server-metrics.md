---
title: "HTTPServer - Metrics"
url: "https://goframe.org/en/docs/web/senior-server-metrics"
markdown_url: "https://goframe.org/en/docs/web/senior-server-metrics.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Web Server"
category: "Web Server / Advanced Features"
published: "2024-11-24"
updated: "2026-12-21"
description: "A complete reference to GoFrame HTTP Server built-in monitoring metrics, covering how gmetric enables collection, all 6 server metrics (including UpDownCounter and Histogram default millisecond buckets), all 8 attribute labels with accurate types (such as integer error.code and http.route fallback), and the exact per-metric attribute subsets (including http.route added to http.server.request.duration in v2.10.7)."
keywords: ["GoFrame", "GoFrame Framework", "HTTP Server", "ghttp", "gmetric", "Monitoring Metrics", "UpDownCounter", "Histogram", "Counter", "Metric Attributes", "Labels", "Performance Optimization", "Request Duration", "Active Requests", "Byte Size", "OpenTelemetry", "Prometheus"]
---

# HTTPServer - Metrics

The `HTTP Server` natively supports monitoring metrics. By default, metrics collection is disabled to avoid any runtime overhead; `ghttp.Server` automatically collects and reports the metrics below only when metrics are globally enabled via `gmetric` (i.e., `gmetric.IsEnabled()` returns `true`, such as after registering an `OpenTelemetry` / `Prometheus` provider).

For details on enabling and exporting metrics globally, refer to [Service Monitoring & Alerting](https://goframe.org/en/docs/obs/metrics) and [Metric Export & Reporting](https://goframe.org/en/docs/obs/metrics-export).

## Metric List

| **Metric Name** | **Metric Type** | **Metric Unit** | **Metric Description** |
| --- | --- | --- | --- |
| `http.server.request.duration` | `Histogram` | `ms` | Measures the duration of inbound `Server` requests across latency buckets. |
| `http.server.request.duration_total` | `Counter` | `ms` | Cumulative execution duration of all completed requests. |
| `http.server.request.total` | `Counter` | - | Total number of completed requests, excluding currently active requests. |
| `http.server.request.active` | `UpDownCounter` | - | Number of active requests currently being processed (incremented on entry, decremented on completion). |
| `http.server.request.body_size` | `Counter` | `bytes` | Cumulative byte size of incoming request bodies (`r.ContentLength`). |
| `http.server.response.body_size` | `Counter` | `bytes` | Cumulative byte size of outgoing response bodies (`r.Response.BytesWritten()`). |

:::note
The default millisecond buckets (`Buckets`) configured for `http.server.request.duration` (`Histogram`) are:

`[1, 5, 10, 25, 50, 75, 100, 250, 500, 750, 1000, 2500, 5000, 7500, 10000, 30000, 60000]`
:::

## Attribute List

| **Label Name** | **Value Type** | **Label Description** | **Label Example** |
| --- | --- | --- | --- |
| `server.address` | `string` | The host address receiving the request, extracted from `Request.Host` (split on `:`). May be a domain name or an IP address. | `goframe.org`<br />`10.0.1.132` |
| `server.port` | `string` | The server port receiving the request. Preferentially extracted from `http.LocalAddrContextKey` (the local listener address), falling back to `Request.Host`; when a server listens on multiple ports, the port serving the connection is recorded. | `8000` |
| `http.route` | `string` | The matched routing rule (`Router.Uri`). When a request does not match any dynamic route (e.g., static files or `404` paths), it automatically falls back to `r.URL.Path`. | `/api/v1/user/:id` |
| `url.schema` | `string` | The request URL scheme (from `r.GetSchema()`). | `http`, `https` |
| `network.protocol.version` | `string` | The request protocol version (extracted from `r.Proto` by splitting on `/`). | `1.0`, `1.1`, `2.0` |
| `http.request.method` | `string` | The HTTP request method (`r.Method`). | `GET`, `POST`, `DELETE` |
| `error.code` | `int` | The custom business error code returned by the request as an **integer** (obtained via `gerror.Code(err).Code()`); recorded as `0` when no error occurred. | `-1`, `0`, `51` |
| `http.response.status_code` | `int` | The returned `HTTP` response status code (`r.Response.Status`). | `200`, `404`, `500` |

## Attribute Scope per Metric

To control time-series cardinality and reflect the request lifecycle stage at which each metric is recorded, different metrics bind different subsets of attributes (labels):

| **Metrics** | **Recording Stage** | **Bound Attributes (Labels)** |
| --- | --- | --- |
| `http.server.request.duration` | Request completion | **3 attributes**: `server.address`, `server.port`, `http.route` (`http.route` added in `v2.10.7`) |
| `http.server.request.active`<br />`http.server.request.body_size` | Request entry (`active` is decremented on completion) | **First 6 request attributes**: `server.address`, `server.port`, `http.route`, `url.schema`, `http.request.method`, `network.protocol.version` (excludes `error.code` and `http.response.status_code`) |
| `http.server.request.total`<br />`http.server.request.duration_total`<br />`http.server.response.body_size` | Request completion | **All 8 attributes**: the 6 request attributes above + `error.code` + `http.response.status_code` |

:::tip
- Because `http.server.request.duration` is a multi-bucket `Histogram`, starting from `v2.10.7` it binds `http.route` in addition to `server.address` and `server.port` so latency quantiles (such as `P95`/`P99`) can be analyzed per route, while still omitting dimensions such as `http.response.status_code` and `error.code` to limit time-series cardinality. To compute average latency grouped by status code or error code, combine `http.server.request.duration_total` and `http.server.request.total`.
- When a request matches no dynamic route, `http.route` falls back to the raw `r.URL.Path`. For public-facing servers exposed to random `404` scans, monitor or normalize high-cardinality paths at your gateway, middleware, or metrics collector layer.
- To protect exposed metrics endpoints (such as `/metrics`), see [BasicAuth Authentication](https://goframe.org/en/docs/web/senior-basic-auth). To package reusable metrics routes and collectors across projects, see [Server Plugin Development](https://goframe.org/en/docs/web/senior-plugin).
:::
