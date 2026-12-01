---
title: "拦截器组件"
url: "https://goframe.org/docs/micro-service/interceptor"
markdown_url: "https://goframe.org/docs/micro-service/interceptor.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "微服务开发"
category: "微服务开发"
published: "2024-10-21"
updated: "2026-02-11"
description: "详细介绍GoFrame框架中gRPC拦截器的使用方法和内置拦截器功能。讲解如何在服务端和客户端灵活配置和使用拦截器，包括使用grpcx.Server.ChainUnary添加服务端拦截器和grpcx.Client.ChainUnary添加客户端拦截器。系统介绍框架grpcx组件提供的一系列常用拦截器，涵盖链路跟踪支持、错误处理组件集成、服务端Panic自动捕获、nil响应对象支持、基于结构体标签的自动数据校验等功能，帮助开发者提高gRPC服务的可扩展性、稳定性和可维护性。"
keywords: ["GoFrame", "GoFrame框架", "gRPC拦截器", "服务端拦截器", "客户端拦截器", "grpcx组件", "链路跟踪", "错误处理", "数据校验", "Panic捕获", "UnaryInterceptor", "StreamInterceptor"]
---

# 拦截器组件

`gRPC` 支持拦截器（Interceptor）特性，允许开发者在 RPC 调用前后添加自定义逻辑，从而提高了 `gRPC` 的灵活性和可扩展性。拦截器类似于 `HTTP` 服务中的中间件，可用于实现日志记录、认证验证、性能监控、错误处理等通用功能。

## 拦截器使用

### 服务端

使用 `grpcx.Server.ChainUnary` 方法为服务端添加额外的一元拦截器（Unary Interceptor）。拦截器将按照添加顺序依次执行，形成拦截器链：

```go
c := grpcx.Server.NewConfig()
c.Options = append(c.Options, []grpc.ServerOption{
    grpcx.Server.ChainUnary(
        grpcx.Server.UnaryValidate,
    )}...,
)
s := grpcx.Server.New(c)
user.Register(s)
s.Run()
```

### 客户端

使用 `grpcx.Client.ChainUnary` 方法为客户端添加额外的一元拦截器。客户端拦截器可以在发送请求前后执行自定义逻辑：

```go
conn = grpcx.Client.MustNewGrpcClientConn("demo", grpcx.Client.ChainUnary(
    grpcx.Client.UnaryTracing,
))
```

## 拦截器列表

框架的 `grpcx` 组件提供了一系列常用的拦截器，部分为内置默认启用，部分可选择性引入使用。

| 拦截器 | 使用位置 | 是否内置 | 功能描述 |
| --- | --- | --- | --- |
| `UnaryError` | 客户端 | 是 | 集成框架错误处理组件，用于统一错误处理。 |
| `UnaryTracing` | 客户端 | 是 | 支持分布式链路跟踪，自动传播 TraceID。 |
| `StreamTracing` | 客户端 | 是 | 支持流式 RPC 的链路跟踪（长连接）。 |
| `UnaryError` | 服务端 | 是 | 集成框架错误处理组件，用于统一错误处理。 |
| `UnaryRecover` | 服务端 | 是 | 自动捕获服务端处理过程中的 `panic`，防止服务崩溃。 |
| `UnaryAllowNilRes` | 服务端 | 是 | 允许返回 `nil` 的响应对象，提高灵活性。 |
| `UnaryValidate` | 服务端 | 否 | 基于结构体标签的自动数据校验，需要手动引入。 |
| `UnaryTracing` | 服务端 | 是 | 支持分布式链路跟踪，自动接收和传播 TraceID。 |
| `StreamTracing` | 服务端 | 是 | 支持流式 RPC 的链路跟踪（长连接）。 |
