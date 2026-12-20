---
title: "链路跟踪-准备工作"
url: "https://goframe.org/docs/obs/tracing-prepare"
markdown_url: "https://goframe.org/docs/obs/tracing-prepare.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "服务可观测性"
category: "服务可观测性 / 服务链路跟踪"
published: "2024-10-21"
updated: "2026-12-18"
description: "介绍在 GoFrame v2.10.6 中基于 OpenTelemetry 与 Jaeger 搭建分布式链路跟踪测试环境的准备工作。内容涵盖 Jaeger all-in-one 容器的快速启动命令（原生开放 4317 OTLP gRPC 与 4318 OTLP HTTP 接收端口）、官方示例仓库地址，以及使用 otlphttp 与 otlpgrpc 社区封装组件对接本地 Jaeger 的标准初始化代码示例。"
keywords: ["GoFrame", "GoFrame框架", "OpenTelemetry", "Jaeger", "分布式追踪", "链路跟踪", "Docker", "OTLP", "OTLP HTTP", "OTLP GRPC", "otlphttp", "otlpgrpc", "4317", "4318", "示例代码"]
---

# 链路跟踪-准备工作

对 `OpenTelemetry` 的概念有初步了解后，我们接着以 `Jaeger` 为例来演示如何在程序中使用 `GoFrame` 实现分布式链路追踪。

## Jaeger

[Jaeger](https://www.jaegertracing.io/)（`/ˈyā-gər/`）是 `Uber` 开源的分布式追踪系统，是原生支持 `OpenTelemetry` 与 `OTLP` 协议的主流系统之一，也是 `CNCF` 毕业项目。本系列文档将以 `Jaeger` 作为后端展示系统，演示如何在业务中引入分布式链路追踪。以下是 `OpenTracing + Jaeger` 的经典架构图，对接 `OpenTelemetry` 时整体架构同样适用：

![](https://goframe.org/markdown/cd8d6734e501e9ac4917920666cb0867.png)

## 启动本地 Jaeger 环境

`Jaeger` 官方提供了 `all-in-one` 容器镜像，且默认已原生开启 `OTLP gRPC`（`4317` 端口）和 `OTLP HTTP`（`4318` 端口）数据接收能力，方便我们在本地快速开展联调测试：

```bash
docker run --rm --name jaeger \
  -e COLLECTOR_ZIPKIN_HOST_PORT=:9411 \
  -p 16686:16686 \
  -p 4317:4317 \
  -p 4318:4318 \
  -p 14250:14250 \
  -p 14268:14268 \
  -p 14269:14269 \
  -p 9411:9411 \
  jaegertracing/all-in-one:1.64.0
```

常用端口说明：
- `16686`：`Jaeger UI` 查询界面端口
- `4317`：`OTLP gRPC` 链路数据接收端口（供 `otlpgrpc` 上报使用）
- `4318`：`OTLP HTTP` 链路数据接收端口（供 `otlphttp` 上报使用，默认路径为 `/v1/traces`）

参考文档：
- `Jaeger all-in-one` V1 文档：[https://www.jaegertracing.io/docs/1.64/getting-started/](https://www.jaegertracing.io/docs/1.64/getting-started/)
- `Jaeger all-in-one` V2 文档：[https://www.jaegertracing.io/docs/2.1/getting-started/](https://www.jaegertracing.io/docs/2.1/getting-started/)

如果 `Docker` 镜像拉取较慢，可以尝试配置国内镜像加速地址。

容器启动后，在浏览器访问 [http://localhost:16686](http://localhost:16686/) 即可打开 `Jaeger UI`：

![](https://goframe.org/markdown/870c4c69cfd848787f88b074f0879519.png)

## 示例代码地址

完整的链路跟踪示例代码已统一托管在 `GoFrame` 官方示例仓库中：[https://github.com/gogf/examples/tree/main/observability/trace](https://github.com/gogf/examples/tree/main/observability/trace)

:::tip
旧版独立 `Jaeger` 导出器模块已随 `OpenTelemetry` 官方废弃方案在 `GoFrame v2.8.0` 中移除。当前 `Jaeger` 容器已原生开启 `OTLP` 接收端口（`4317` gRPC / `4318` HTTP），直接使用下文介绍的 `otlphttp` 或 `otlpgrpc` 组件即可将链路数据上报至 `Jaeger`、`OpenTelemetry Collector` 或各大云厂商 APM 平台。
:::

## OTLP HTTP 注册封装

为方便开发者快速接入，`GoFrame` 社区提供了 `OTLP HTTP` 初始化封装模块，源码地址：[https://github.com/gogf/gf/tree/master/contrib/trace/otlphttp](https://github.com/gogf/gf/tree/master/contrib/trace/otlphttp)

安装模块：

```bash
go get -u github.com/gogf/gf/contrib/trace/otlphttp/v2
```

对接上文启动的本地 `Jaeger` 容器（`4318` 端口，路径 `/v1/traces`）的标准初始化代码：

```go
package main

import (
	"github.com/gogf/gf/contrib/trace/otlphttp/v2"
	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/os/gctx"
)

func main() {
	const (
		serviceName = "demo-http-service"
		endpoint    = "127.0.0.1:4318"
		path        = "/v1/traces"
	)

	ctx := gctx.New()
	shutdown, err := otlphttp.Init(serviceName, endpoint, path)
	if err != nil {
		g.Log().Fatal(ctx, err)
	}
	defer shutdown(ctx)

	// 启动业务逻辑...
}
```

## OTLP GRPC 注册封装

同样地，`GoFrame` 社区也提供了 `OTLP gRPC` 初始化封装模块，源码地址：[https://github.com/gogf/gf/tree/master/contrib/trace/otlpgrpc](https://github.com/gogf/gf/tree/master/contrib/trace/otlpgrpc)

安装模块：

```bash
go get -u github.com/gogf/gf/contrib/trace/otlpgrpc/v2
```

对接上文启动的本地 `Jaeger` 容器（`4317` 端口，本地无需鉴权令牌传 `""`）的标准初始化代码：

```go
package main

import (
	"github.com/gogf/gf/contrib/trace/otlpgrpc/v2"
	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/os/gctx"
)

func main() {
	const (
		serviceName = "demo-grpc-service"
		endpoint    = "127.0.0.1:4317"
		traceToken  = ""
	)

	ctx := gctx.New()
	shutdown, err := otlpgrpc.Init(serviceName, endpoint, traceToken)
	if err != nil {
		g.Log().Fatal(ctx, err)
	}
	defer shutdown(ctx)

	// 启动业务逻辑...
}
```

:::note
关于 `otlphttp.Init` 与 `otlpgrpc.Init` 的详细参数、默认行为（`gzip` 压缩、全量采样、`BatchSpanProcessor` 与 `1s` 优雅关闭超时），以及生产环境自定义 `TLS`、按比例采样、`OpenTelemetry Collector` 配置和 `gtrace` 启动控制项，请参阅 [链路跟踪-OTLP上报与自定义配置](https://goframe.org/docs/obs/tracing-otlp)。
:::
