---
title: "注册发现"
url: "https://goframe.org/examples/registry"
markdown_url: "https://goframe.org/examples/registry.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "示例项目"
category: "示例项目 / registry"
published: "2025-01-23"
updated: "2026-02-11"
description: "GoFrame框架中的服务注册与发现功能全面示例集合，展示如何集成多种注册中心解决方案。包含Etcd分布式键值存储、Consul服务网格、Nacos服务注册与配置、北极星Polaris服务治理、以及基于文件的本地注册等多种方案。演示了服务自动注册、服务发现与订阅、健康检查机制、服务元数据管理、动态服务路由、服务版本管理、多数据中心支持等核心功能。适合微服务架构的服务治理、分布式系统的服务发现、服务实例动态管理、云原生应用部署、以及需要自动化服务管理的企业级应用。"
keywords: ["注册中心", "服务发现", "goframe"]
---

# 注册发现示例

Github Source: https://github.com/gogf/examples/tree/main/registry

## 介绍

本分类包含了一些 `GoFrame` 框架中注册发现相关的示例代码。这些示例展示了如何在不同场景下使用 `GoFrame` 的注册发现功能。

## 注意事项

1. 示例代码主要用于演示目的
2. 生产环境使用时需要根据实际需求进行调整

## 示例列表

## 目录导航

- **[Consul](https://goframe.org/examples/registry/consul.md)** (1 篇)：演示在GoFrame中全面集成HashiCorp Consul服务注册中心实现企业级服务发现和健康监控。本示例展示了向Consul代理注册服务包括健康检查配置、使用过滤器和基于标签的查询进行服务发现、内置健康监控和自动移除不健康服务、服务…
- **[Etcd](https://goframe.org/examples/registry/etcd.md)** (1 篇)：演示在GoFrame中全面集成Etcd服务注册中心实现分布式服务发现和注册。本示例展示了使用自动心跳机制向Etcd注册服务、服务发现和监听实时更新、基于TTL的服务健康管理、服务元数据和端点配置、关闭时自动服务注销、以及与GoFrame服…
- **[File](https://goframe.org/examples/registry/file.md)** (1 篇)：演示在GoFrame框架中实现基于文件系统的服务注册与发现机制。本示例展示了如何使用本地文件系统作为轻量级注册中心，支持服务自动注册、服务列表查询、服务实例管理、配置文件存储、以及无需外部依赖的简单部署。主要功能包括:本地文件存储服务信息…
- **[Nacos](https://goframe.org/examples/registry/nacos.md)** (1 篇)：演示在GoFrame中全面集成阿里巴巴Nacos服务注册中心实现动态服务管理和配置。本示例展示了使用命名空间和分组隔离向Nacos注册服务、使用实例过滤和选择策略进行服务发现、内置健康监控和心跳机制、服务元数据和基于权重的负载均衡、与Na…
- **[Polaris](https://goframe.org/examples/registry/polaris.md)** (1 篇)：演示在GoFrame中全面集成腾讯云Polaris服务注册中心实现服务网格和流量管理。本示例展示了使用高级配置选项向Polaris注册服务、与熔断器和限流集成的服务发现、健康检查配置和自动实例隔离、服务路由和流量管理、与Polaris网格…
