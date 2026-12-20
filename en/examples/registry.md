---
title: "Service Registry"
url: "https://goframe.org/en/examples/registry"
markdown_url: "https://goframe.org/en/examples/registry.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Examples"
category: "Examples / registry"
published: "2025-01-23"
updated: "2026-12-18"
description: "Comprehensive service registration and discovery examples in GoFrame using the gsvc abstraction interface. Covers all six official registry adapters: Etcd, Consul, Nacos, Polaris, ZooKeeper (contrib/registry/zookeeper), and local File registry, demonstrating HTTP and gRPC auto-registration, discovery, watching, and v2.10.x best practices."
keywords: ["service registry", "service discovery", "goframe", "gsvc", "etcd", "consul", "nacos", "polaris", "zookeeper", "file registry", "microservices", "service governance", "distributed systems", "rpc", "http", "example"]
---

# Service Registry Examples

Github Source: https://github.com/gogf/examples/tree/main/registry

## Overview

This section provides service registration and discovery examples built on `GoFrame`'s `gsvc` interface, covering all `6` official registry adapters (`contrib/registry/*`):

| Registry | Official Module | Entry Constructors | Typical Use Cases |
| --- | --- | --- | --- |
| `Etcd` | `github.com/gogf/gf/contrib/registry/etcd/v2` | `etcd.New` / `etcd.NewWithClient` | Cloud-native microservices, Kubernetes ecosystems, HA key-value store |
| `Consul` | `github.com/gogf/gf/contrib/registry/consul/v2` | `consul.New` | Multi-datacenter service mesh with built-in health checking |
| `Nacos` | `github.com/gogf/gf/contrib/registry/nacos/v2` | `nacos.New` / `nacos.NewWithConfig` / `nacos.NewWithClient` | Unified service registry and dynamic configuration management |
| `Polaris` | `github.com/gogf/gf/contrib/registry/polaris/v2` | `polaris.New` / `polaris.NewWithConfig` | Service governance, rate limiting, circuit breaking, and traffic routing |
| `ZooKeeper` | `github.com/gogf/gf/contrib/registry/zookeeper/v2` | `zookeeper.New` (with `zookeeper.WithRootPath`, `zookeeper.WithDigestACL`) | Distributed systems running on existing `ZooKeeper` clusters (includes the new `zookeeper` example) |
| `File` | `github.com/gogf/gf/contrib/registry/file/v2` | `file.New` | Local development and single-node testing |

## Notes

1. `Go 1.25.0` or higher and `GoFrame v2.10.6` or higher are recommended to run these examples.
2. These examples are intended for demonstration and quick onboarding; adjust authentication, timeouts, and HA settings for production workloads.

:::tip
When using `contrib/registry/nacos` in `GoFrame v2.10.x`, prefer passing functional options (`nacos.WithClusterName`, `nacos.WithGroupName`, `nacos.WithDefaultEndpoint`, `nacos.WithDefaultMetadata`) to `nacos.NewWithConfig` or `nacos.NewWithClient` instead of the deprecated, non-concurrent-safe setter methods (`SetClusterName`, `SetGroupName`, `SetDefaultEndpoint`, `SetDefaultMetadata`).
:::

## Examples

## Directory Index

- **[ZooKeeper](https://goframe.org/en/examples/registry/zookeeper.md)** (1 docs): Demonstrates integrating Apache ZooKeeper as a service registry in GoFrame v2.10.6 for distributed service registration…
- **[Consul](https://goframe.org/en/examples/registry/consul.md)** (1 docs): Demonstrates comprehensive HashiCorp Consul service registry integration with GoFrame for enterprise-grade service…
- **[Etcd](https://goframe.org/en/examples/registry/etcd.md)** (1 docs): Demonstrates comprehensive Etcd service registry integration with GoFrame for distributed service discovery and…
- **[File](https://goframe.org/en/examples/registry/file.md)** (1 docs): Demonstrates file-based service registry implementation in GoFrame for simple service discovery without external…
- **[Nacos](https://goframe.org/en/examples/registry/nacos.md)** (1 docs): Demonstrates comprehensive Alibaba Nacos service registry integration with GoFrame for dynamic service management and…
- **[Polaris](https://goframe.org/en/examples/registry/polaris.md)** (1 docs): Demonstrates comprehensive Tencent Cloud Polaris service registry integration with GoFrame for service mesh and traffic…
