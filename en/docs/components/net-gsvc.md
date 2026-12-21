---
title: "Service Registry and Discovery"
url: "https://goframe.org/en/docs/components/net-gsvc"
markdown_url: "https://goframe.org/en/docs/components/net-gsvc.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Components"
category: "Components / Networking"
published: "2026-12-18"
updated: "2026-12-21"
description: "Overview and navigation bridge for GoFrame net/gsvc service registry and discovery abstraction, summarizing Registry, Registrar, Discovery, and Watcher interfaces along with LocalService, Endpoint, Endpoints, and Metadata data structures, linking to detailed microservices guides."
keywords: ["GoFrame", "GoFrame Framework", "gsvc", "Service Registry", "Service Discovery", "Microservices", "Registry", "Registrar", "Discovery", "Watcher", "Service", "LocalService", "Endpoint", "Endpoints", "Metadata", "SearchInput", "Network Component"]
---

# Service Registry and Discovery

## Introduction

The `gsvc` component (`github.com/gogf/gf/v2/net/gsvc`) defines GoFrame's unified service registry and discovery abstraction layer. Decoupled from any concrete backend, `gsvc` provides standard interfaces and service metadata models implemented by adapters under `contrib/registry/*` (such as `Etcd`, `Consul`, `Nacos`, `Polaris`, `Kubernetes`, `ZooKeeper`, and `File`), integrating seamlessly with `ghttp.Server`, `gclient.Client`, and `grpcx`.

**API Reference**: [https://pkg.go.dev/github.com/gogf/gf/v2/net/gsvc](https://pkg.go.dev/github.com/gogf/gf/v2/net/gsvc)

For complete guides and registry adapter configuration details, please refer to [Service Registry and Discovery](https://goframe.org/en/docs/micro-service/registry-discovery) and [Service Registry and Discovery - Component Configuration](https://goframe.org/en/docs/micro-service/registry-discovery-components).

## Core Interfaces and Data Structures

### Registry and Discovery Interfaces

| Interface / Functions | Core Methods | Description |
| --- | --- | --- |
| `Registry` | Combines `Registrar` + `Discovery` | Unified registry abstraction. Manage the global default registry via `gsvc.SetRegistry(registry)` and `gsvc.GetRegistry()`. |
| `Registrar` | `Register(ctx, service)`, `Deregister(ctx, service)` | Service registration and deregistration. Package-level helpers `gsvc.Register` and `gsvc.Deregister` delegate to the default `Registry` with a 5-second default timeout. |
| `Discovery` | `Search(ctx, SearchInput)`, `Watch(ctx, key)` | Queries services by `Prefix`, `Name`, `Version`, and `Metadata`, or watches a service key prefix via a `Watcher`. |
| `Watcher` | `Proceed()`, `Close()` | Blocks until a service change event occurs and returns the updated list of services. |
| Discovery Helpers | `Get`, `GetWithDiscovery`, `GetAndWatch`, `GetAndWatchWithDiscovery`, `Search`, `Watch` | Provide local caching and background watch callbacks to simplify client-side service lookup by name. |

### `Service` and `LocalService`

`Service` models a service's identity, key/value representation, endpoints, and metadata, with `LocalService` serving as the default implementation:

- **Core Fields**: `Head`, `Deployment`, `Namespace`, `Name`, `Version`, `Endpoints`, and `Metadata`.
- **Key Format**:
  - Prefix (`GetPrefix()`): `/{Head}/{Deployment}/{Namespace}/{Name}/{Version}`
  - Full Key (`GetKey()`): `/{Head}/{Deployment}/{Namespace}/{Name}/{Version}/{Endpoints}`
- **Defaults and Environment Fallbacks**: Unset attributes fall back to CLI flags or environment variables (`GF_GSVC_PREFIX`, `GF_GSVC_DEPLOYMENT`, `GF_GSVC_NAMESPACE`, `GF_GSVC_Name`, `GF_GSVC_VERSION`), and finally to defaults `Head="service"`, `Deployment="default"`, `Namespace="default"`, and `Version="latest"`.
- **Constructors**: `gsvc.NewServiceWithName(name)` and `gsvc.NewServiceWithKV(key, value)`. Starting from `v2.10.7`, `NewServiceWithKV` validates that the service key contains exactly `6` `/`-delimited segments with a non-empty endpoint segment and valid endpoint addresses, returning a `gcode.CodeInvalidParameter` error instead of panicking on malformed input; service names (`Name`) must also not contain `/` (`gsvc.DefaultSeparator`).

### `Endpoint` and `Endpoints`

- `Endpoint` exposes `Host() string`, `Port() int`, and `String() string` (`host:port` format), implemented by `LocalEndpoint`.
- Construct a single endpoint with `gsvc.NewEndpoint("192.168.1.100:80")` or parse a comma-separated list with `gsvc.NewEndpoints("192.168.1.100:80,192.168.1.101:80")`.

### `Metadata`

- `Metadata` (`map[string]any`) carries extensible service attributes with `Set(key, value)`, `Sets(kvs)`, `Get(key) *gvar.Var`, and `IsEmpty()`, serialized as JSON in `GetValue()`.
- **Built-in Metadata Key Constants**:
  - `gsvc.MDProtocol` (`"protocol"`, default protocol `gsvc.DefaultProtocol = "http"`)
  - `gsvc.MDInsecure` (`"insecure"`)
  - `gsvc.MDWeight` (`"weight"`, used by `gsel`'s weighted load-balancing selector)

## Related Documentation

- [Service Registry and Discovery](https://goframe.org/en/docs/micro-service/registry-discovery)
- [Service Registry and Discovery - Component Configuration](https://goframe.org/en/docs/micro-service/registry-discovery-components)
- [HTTPClient - Service Discovery & Load Balancing](https://goframe.org/en/docs/web/http-client-discovery)
- [Load Balancing](https://goframe.org/en/docs/components/net-gsel)
