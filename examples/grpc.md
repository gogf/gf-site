---
title: "gRPC"
url: "https://goframe.org/examples/grpc"
markdown_url: "https://goframe.org/examples/grpc.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "示例项目"
category: "示例项目 / grpc"
published: "2025-01-23"
updated: "2025-02-21"
description: "Github Source//github.com/gogf/examples/tree/main/grpc"
---

# `gRPC` 使用示例

Github Source: https://github.com/gogf/examples/tree/main/grpc

## 介绍

本分类包含了一些 `GoFrame` 框架中 `gRPC` 相关的示例代码。

## 注意事项

1. 示例代码主要用于演示目的
2. 生产环境使用时需要根据实际需求进行调整

## 示例列表

## 目录导航

- **[基础示例](https://goframe.org/examples/grpc/basic.md)** (1 篇)：演示GoFrame应用程序中gRPC的基础实现，涵盖协议缓冲区定义、服务创建和客户端-服务器通信。本示例展示了如何使用GoFrame创建gRPC服务器和客户端、定义和编译用于服务契约的协议缓冲区、实现带有业务逻辑的服务处理器、进行同步和异…
- **[服务发现](https://goframe.org/examples/grpc/resolver.md)** (1 篇)：演示在GoFrame中实现gRPC服务解析器并集成etcd以实现动态服务发现和解析。本示例展示了如何使用etcd作为服务注册中心配置服务解析器、通过自动心跳向etcd注册gRPC服务、使用解析器API动态发现和解析服务、自动处理服务实例的…
- **[负载均衡](https://goframe.org/examples/grpc/balancer.md)** (1 篇)：演示在GoFrame中实现全面的gRPC负载均衡以构建弹性分布式系统。本示例展示了如何使用多种策略配置gRPC负载均衡器、实现客户端负载均衡以获得最佳性能、与etcd等服务发现机制集成、处理自动故障转移和服务健康检查、在多个服务器实例间分…
- **[上下文示例](https://goframe.org/examples/grpc/ctx.md)** (1 篇)：演示在GoFrame的gRPC服务中进行高级上下文和元数据管理，用于请求跟踪和数据传播。本示例展示了如何通过gRPC上下文传递元数据以处理横切关注点、处理上下文值和截止时间以实现请求取消、跨服务边界管理请求上下文、处理和提取上下文元数据、…
- **[原生 gRPC 示例](https://goframe.org/examples/grpc/rawgrpc.md)** (1 篇)：演示在GoFrame中不使用框架抽象层直接实现原生gRPC，提供最大的控制力和灵活性。本示例展示了如何直接使用原生gRPC库创建gRPC服务器和客户端、不使用额外封装直接使用协议缓冲区、通过直接gRPC API访问实现服务处理器、进行具有…
