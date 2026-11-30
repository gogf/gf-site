---
title: "链路跟踪-准备工作"
url: "https://goframe.org/docs/obs/tracing-prepare"
markdown_url: "https://goframe.org/docs/obs/tracing-prepare.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "服务可观测性"
category: "服务可观测性 / 服务链路跟踪"
published: "2024-10-21"
updated: "2026-02-11"
description: "介绍在 GoFrame 框架中使用 Jaeger 实现链路追踪的准备工作。包括 Jaeger 的基本介绍和快速部署方法（使用 Docker all-in-one 镜像）、GoFrame 框架中示例代码的位置、以及已封装好的 Jaeger、OTLP HTTP、OTLP GRPC 注册模块的使用方法，帮助开发者快速搭建 OpenTelemetry 分布式链路追踪环境。"
keywords: ["GoFrame", "GoFrame框架", "OpenTelemetry", "Jaeger", "分布式追踪", "链路跟踪", "docker", "OTLP HTTP", "OTLP GRPC", "示例代码"]
---

# 链路跟踪-准备工作

对 `OpenTelemetry` 的概念有初步了解后，我们接着以 `Jaeger` 为例来演示如何在程序中使用实现链路追踪。

## Jaeger

[Jaeger](https://www.jaegertracing.io/) \\u02c8yā-gər\\ 是 Uber 开源的分布式追踪系统，是支持 `OpenTelemetry` 的系统之一，也是 `CNCF` 项目。本篇将使用 `Jaeger` 来演示如何在系统中引入分布式追踪。以下是 `OpenTracing + Jaeger` 的架构图，针对于使用 `OpenTelemetry` 也是如此。

![](https://goframe.org/markdown/cd8d6734e501e9ac4917920666cb0867.png)

## 准备工作

`Jaeger` 提供了 `all-in-one` 镜像，方便我们快速开始测试：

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

`all-in-one` V1 相关文档地址：[https://www.jaegertracing.io/docs/1.64/getting-started/](https://www.jaegertracing.io/docs/1.64/getting-started/)

`all-in-one` V2 相关文档地址：[https://www.jaegertracing.io/docs/2.1/getting-started/](https://www.jaegertracing.io/docs/2.1/getting-started/)

如果 `Docker` 镜像拉取太慢，您可以尝试修改 `Docker` 拉取站点的镜像地址，例如：[http://mirrors.ustc.edu.cn/help/dockerhub.html?highlight=docker](http://mirrors.ustc.edu.cn/help/dockerhub.html?highlight=docker)

镜像启动后，通过 [http://localhost:16686](http://localhost:16686/) 可以打开 `Jaeger UI`。

![](https://goframe.org/markdown/870c4c69cfd848787f88b074f0879519.png)

## 示例代码地址

我们的示例代码在 `gf` 主库中，地址： [https://github.com/gogf/gf/tree/master/example/trace](https://github.com/gogf/gf/tree/master/example/trace)

## Jaeger 注册封装（即将在 v2.6.0 版本移除）

为方便开发者使用，我们通过社区模块的形式封装好了对 `Jaeger` 的初始化逻辑，代码地址：[https://github.com/gogf/gf/tree/master/contrib/trace/jaeger](https://github.com/gogf/gf/tree/master/contrib/trace/jaeger)

## OTLP HTTP 注册封装

## OTLP HTTP 注册封装

为方便开发者使用，我们通过社区模块的形式封装好了对 `OTLP HTTP` 的初始化逻辑，代码地址：[https://github.com/gogf/gf/tree/master/contrib/trace/otlphttp](https://github.com/gogf/gf/tree/master/contrib/trace/otlphttp)

## OTLP GRPC 注册封装

为方便开发者使用，我们通过社区模块的形式封装好了对 `OTLP GRPC` 的初始化逻辑，代码地址：[https://github.com/gogf/gf/tree/master/contrib/trace/otlpgrpc](https://github.com/gogf/gf/tree/master/contrib/trace/otlpgrpc)
