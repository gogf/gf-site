---
title: "HTTPClient - Metrics"
url: "https://goframe.org/en/docs/web/http-client-metrics"
markdown_url: "https://goframe.org/en/docs/web/http-client-metrics.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Web Server"
category: "Web Server / HTTPClient"
published: "2024-11-24"
updated: "2026-12-18"
description: "A complete reference to the built-in monitoring metrics of GoFrame's HTTPClient (gclient). Covers the default opt-in behavior controlled by gmetric.SetGlobalProvider, exact metric names and types across all 7 client metrics (including http.client.connection_duration with an underscore and UpDownCounter), default Histogram buckets, and per-metric Label bindings including the string format of http.response.status_code."
keywords: ["GoFrame", "GoFrame Framework", "HTTPClient", "gclient", "HTTP Client", "Monitoring Metrics", "gmetric", "OpenTelemetry", "http.client.connection_duration", "UpDownCounter", "Histogram", "Counter", "Request Duration", "Connection Duration", "Performance Monitoring"]
---

# HTTPClient - Metrics

The `HTTP` client (`gclient`) provides built-in `gmetric` / `OpenTelemetry` metrics instrumentation. It is disabled by default so there is no performance overhead; once a global metric provider is configured via `gmetric.SetGlobalProvider(...)` (i.e., `gmetric.IsEnabled()` returns `true`), the client automatically collects and reports the metrics listed below. For setup and metric exposition guides, see [Monitoring & Alerting](https://goframe.org/en/docs/obs/metrics) and [Metric Exposition & Reporting](https://goframe.org/en/docs/obs/metrics-export).

## Metrics List

| **Metric Name** | **Metric Type** | **Metric Unit** | **Bound Label Set** | **Metric Description** |
| --- | --- | --- | --- | --- |
| `http.client.request.duration` | `Histogram` | `ms` | Histogram set (2 labels) | Distribution of individual client request execution durations. |
| `http.client.request.duration_total` | `Counter` | `ms` | Response set (6 labels) | Cumulative total execution duration across requests. |
| `http.client.connection_duration` | `Histogram` | `ms` | Histogram set (2 labels) | Distribution of network connection establishment (`Dial`) durations. |
| `http.client.request.total` | `Counter` | None | Response set (6 labels) | Total number of completed client requests. |
| `http.client.request.active` | `UpDownCounter` | None | Request set (5 labels) | Number of in-flight requests currently being processed (incremented on start, decremented on finish). |
| `http.client.request.body_size` | `Counter` | `bytes` | Request set (5 labels) | Cumulative outgoing request body size (recorded only when `r.ContentLength > 0`). |
| `http.client.response.body_size` | `Counter` | `bytes` | Response set (6 labels) | Cumulative response body size (recorded only when `r.Response != nil && r.Response.ContentLength > 0`). |

:::warning
1. Notice that the connection duration metric name is **`http.client.connection_duration`** (using an **underscore** in `connection_duration`, NOT a dot `.`). Match this exact name when building dashboards or alerting queries.
2. `http.client.request.active` is implemented as an `UpDownCounter` (`meter.MustUpDownCounter`), supporting atomic increment and decrement as requests enter and exit.
3. Both `Histogram` metrics (`http.client.request.duration` and `http.client.connection_duration`) use the following default millisecond bucket boundaries (`Buckets`): `[1, 5, 10, 25, 50, 75, 100, 250, 500, 750, 1000, 2500, 5000, 7500, 10000, 30000, 60000]`.
:::

## Attributes List

| **Label Name** | **Label Description** | **Label Example** |
| --- | --- | --- |
| `server.address` | Target service host parsed from `r.Host` (domain name or IP address). | `goframe.org`<br />`10.0.1.132` |
| `server.port` | Target service port (resolved from `r.Host`, then `r.RemoteAddr`, defaulting to `80` for `http` or `443` for `https`). | `8000`<br />`443` |
| `http.request.method` | `HTTP` request method name. | `GET`, `POST`, `DELETE` |
| `http.response.status_code` | `HTTP` response status string populated directly from `r.Response.Status` (a string containing both status code and reason phrase, **not** a bare integer). Omitted when no response is received (`r.Response == nil`). | `200 OK`<br />`404 Not Found` |
| `url.schema` | Request URL scheme (`r.URL.Scheme`). | `http`<br />`https` |
| `network.protocol.version` | Request protocol version extracted from `r.Proto` after `/`. | `1.0`<br />`1.1`<br />`2.0` |

## Per-Metric Label Bindings

To avoid high-cardinality explosions and match the attributes available at each lifecycle stage, metrics carry different label subsets:

| **Attribute Group** | **Metrics** | **Attached Labels** |
| --- | --- | --- |
| **Histogram Set** | `http.client.request.duration`<br />`http.client.connection_duration` | `server.address`, `server.port` |
| **Request Set** | `http.client.request.active`<br />`http.client.request.body_size` | `server.address`, `server.port`, `http.request.method`, `url.schema`, `network.protocol.version` |
| **Response Set** | `http.client.request.total`<br />`http.client.request.duration_total`<br />`http.client.response.body_size` | `server.address`, `server.port`, `http.request.method`, `http.response.status_code` (only when `r.Response != nil`), `url.schema`, `network.protocol.version` |

:::note
`http.client.connection_duration` is measured via standard library `httptrace.ClientTrace` `ConnectStart` / `ConnectDone` hooks. When keep-alive connection pooling is enabled (`DisableKeepAlives = false`) and a request reuses an idle connection, no new dial occurs and `http.client.connection_duration` is not recorded for that request. See [HTTPClient - Transport](https://goframe.org/en/docs/web/http-client-transport) for connection pool settings.
:::
