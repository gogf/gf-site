---
title: "注册发现"
url: "https://goframe.org/examples/registry"
markdown_url: "https://goframe.org/examples/registry.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "示例项目"
category: "示例项目 / registry"
published: "2025-01-23"
updated: "2026-12-18"
description: "GoFrame 框架中的服务注册与发现示例集合，全面展示基于 gsvc 抽象接口集成多种主流注册中心方案的用法，涵盖 Etcd、Consul、Nacos、北极星 Polaris、ZooKeeper（contrib/registry/zookeeper）以及基于本地文件的 File 注册中心。包含 HTTP 与 gRPC 服务的自动注册、服务发现与变更监听、负载均衡集成及 v2.10.x 推荐配置实践。"
keywords: ["注册中心", "服务发现", "服务注册", "goframe", "gsvc", "etcd", "consul", "nacos", "polaris", "北极星", "zookeeper", "file", "微服务", "服务治理", "分布式系统", "示例"]
---

# 注册发现示例

Github Source: https://github.com/gogf/examples/tree/main/registry

## 介绍

本分类包含 `GoFrame` 框架中基于 `gsvc` 抽象接口实现的服务注册与发现示例代码，覆盖以下 `6` 种官方注册中心适配组件（`contrib/registry/*`）：

| 注册中心 | 官方适配模块 | 常用初始化入口 | 适用场景 |
| --- | --- | --- | --- |
| `Etcd` | `github.com/gogf/gf/contrib/registry/etcd/v2` | `etcd.New` / `etcd.NewWithClient` | 云原生微服务、Kubernetes 生态、高可用分布式键值存储 |
| `Consul` | `github.com/gogf/gf/contrib/registry/consul/v2` | `consul.New` | 多数据中心服务网格、内置健康检查 |
| `Nacos` | `github.com/gogf/gf/contrib/registry/nacos/v2` | `nacos.New` / `nacos.NewWithConfig` / `nacos.NewWithClient` | 阿里云及企业级微服务注册与配置一体化管理 |
| `Polaris` | `github.com/gogf/gf/contrib/registry/polaris/v2` | `polaris.New` / `polaris.NewWithConfig` | 腾讯北极星服务治理、限流熔断与动态路由 |
| `ZooKeeper` | `github.com/gogf/gf/contrib/registry/zookeeper/v2` | `zookeeper.New`（支持 `zookeeper.WithRootPath`、`zookeeper.WithDigestACL`） | 已有 `ZooKeeper` 集群基础设施的分布式系统（新增 `zookeeper` 示例） |
| `File` | `github.com/gogf/gf/contrib/registry/file/v2` | `file.New` | 本地开发调试、单机测试环境 |

## 注意事项

1. 运行示例建议使用 `Go 1.25.0` 或更高版本，以及 `GoFrame v2.10.6` 或更高版本。
2. 示例代码主要用于演示与快速上手，生产环境使用时请根据实际集群拓扑、鉴权配置与高可用需求进行调整。

:::tip
在 `GoFrame v2.10.x` 中使用 `contrib/registry/nacos` 时，推荐通过 `nacos.NewWithConfig` 或 `nacos.NewWithClient` 传入选项函数 `nacos.WithClusterName`、`nacos.WithGroupName`、`nacos.WithDefaultEndpoint`、`nacos.WithDefaultMetadata` 进行配置，以替代已标记为 `Deprecated` 的并发不安全 Setter 方法（`SetClusterName`、`SetGroupName`、`SetDefaultEndpoint`、`SetDefaultMetadata`）。
:::

## 示例列表

## 目录导航

- **[Consul](https://goframe.org/examples/registry/consul.md)** (1 篇)：演示在GoFrame中全面集成HashiCorp Consul服务注册中心实现企业级服务发现和健康监控。本示例展示了向Consul代理注册服务包括健康检查配置、使用过滤器和基于标签的查询进行服务发现、内置健康监控和自动移除不健康服务、服务…
- **[Etcd](https://goframe.org/examples/registry/etcd.md)** (1 篇)：演示在GoFrame中全面集成Etcd服务注册中心实现分布式服务发现和注册。本示例展示了使用自动心跳机制向Etcd注册服务、服务发现和监听实时更新、基于TTL的服务健康管理、服务元数据和端点配置、关闭时自动服务注销、以及与GoFrame服…
- **[File](https://goframe.org/examples/registry/file.md)** (1 篇)：演示在GoFrame框架中实现基于文件系统的服务注册与发现机制。本示例展示了如何使用本地文件系统作为轻量级注册中心，支持服务自动注册、服务列表查询、服务实例管理、配置文件存储、以及无需外部依赖的简单部署。主要功能包括:本地文件存储服务信息…
- **[Nacos](https://goframe.org/examples/registry/nacos.md)** (1 篇)：演示在GoFrame中全面集成阿里巴巴Nacos服务注册中心实现动态服务管理和配置。本示例展示了使用命名空间和分组隔离向Nacos注册服务、使用实例过滤和选择策略进行服务发现、内置健康监控和心跳机制、服务元数据和基于权重的负载均衡、与Na…
- **[Polaris](https://goframe.org/examples/registry/polaris.md)** (1 篇)：演示在GoFrame中全面集成腾讯云Polaris服务注册中心实现服务网格和流量管理。本示例展示了使用高级配置选项向Polaris注册服务、与熔断器和限流集成的服务发现、健康检查配置和自动实例隔离、服务路由和流量管理、与Polaris网格…
- **[ZooKeeper](https://goframe.org/examples/registry/zookeeper.md)** (1 篇)：演示在 GoFrame v2.10.6 中集成 Apache ZooKeeper 服务注册中心实现分布式服务注册与发现。涵盖 HTTP（ghttp/gclient）与 gRPC（grpcx）完整服务端与客户端示例，演示 zookeeper…
