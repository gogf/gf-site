---
title: "服务注册发现-gsvc"
url: "https://goframe.org/docs/components/net-gsvc"
markdown_url: "https://goframe.org/docs/components/net-gsvc.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "组件列表"
category: "组件列表 / 网络组件"
published: "2026-12-18"
updated: "2026-12-21"
description: "GoFrame框架中net/gsvc服务注册与发现抽象组件的详细介绍与导航桥接页，梳理Registry、Registrar、Discovery、Watcher接口定义以及LocalService、Endpoint、Endpoints与Metadata核心数据结构，并引导至微服务服务注册发现与多注册中心配置详细章节。"
keywords: ["GoFrame", "GoFrame框架", "gsvc", "服务注册", "服务发现", "微服务", "Registry", "Registrar", "Discovery", "Watcher", "Service", "LocalService", "Endpoint", "Endpoints", "Metadata", "SearchInput", "网络组件"]
---

# 服务注册发现-gsvc

## 基本介绍

`gsvc` 组件位于 `github.com/gogf/gf/v2/net/gsvc`，是 `GoFrame` 框架统一的服务注册与发现（`Service Registry & Discovery`）抽象层。`gsvc` 定义了与具体注册中心解耦的标准接口与服务元数据模型，官方社区仓库 `contrib/registry/*` 基于该接口提供了 `Etcd`、`Consul`、`Nacos`、`Polaris`、`Kubernetes`、`ZooKeeper`、`File` 等多种注册中心实现，并与 `ghttp.Server`、`gclient.Client` 及 `grpcx` 无缝集成。

**接口文档**：[https://pkg.go.dev/github.com/gogf/gf/v2/net/gsvc](https://pkg.go.dev/github.com/gogf/gf/v2/net/gsvc)

关于服务注册与发现的完整使用方式及各注册中心接入配置，请参考 [服务注册发现](https://goframe.org/docs/micro-service/registry-discovery) 与 [服务注册发现-组件配置](https://goframe.org/docs/micro-service/registry-discovery-components) 章节。

## 核心接口与数据结构

### 注册与发现接口

| 接口 / 函数 | 核心方法 | 说明 |
| --- | --- | --- |
| `Registry` | 组合 `Registrar` + `Discovery` | 完整的注册中心抽象接口。通过 `gsvc.SetRegistry(registry)` 与 `gsvc.GetRegistry()` 管理全局默认注册中心。 |
| `Registrar` | `Register(ctx, service)`、`Deregister(ctx, service)` | 服务注册与下线注销接口；包级便捷函数 `gsvc.Register` 与 `gsvc.Deregister` 自动调用全局默认 `Registry`（默认超时 `5` 秒）。 |
| `Discovery` | `Search(ctx, SearchInput)`、`Watch(ctx, key)` | 按条件（`Prefix`、`Name`、`Version`、`Metadata`）检索服务列表，或监听指定前缀变更返回 `Watcher`。 |
| `Watcher` | `Proceed()`、`Close()` | 阻塞式监听服务变更并返回最新完整服务列表。 |
| 便捷发现函数 | `Get`、`GetWithDiscovery`、`GetAndWatch`、`GetAndWatchWithDiscovery`、`Search`、`Watch` | 提供内存缓存与后台自动 `Watch` 更新能力，简化客户端按服务名获取实例的逻辑。 |

### `Service` 与 `LocalService`

`Service` 接口抽象了单个微服务的标识、键值编码、端点和元数据，`LocalService` 是框架内置的标准实现：

- **核心字段**：`Head`、`Deployment`、`Namespace`、`Name`、`Version`、`Endpoints`、`Metadata`。
- **标准键格式**：
  - 前缀（`GetPrefix()`）：`/{Head}/{Deployment}/{Namespace}/{Name}/{Version}`
  - 完整键（`GetKey()`）：`/{Head}/{Deployment}/{Namespace}/{Name}/{Version}/{Endpoints}`
- **默认值与环境变量回退**：未显式配置字段时，依次尝试从命令行参数/环境变量（`GF_GSVC_PREFIX`、`GF_GSVC_DEPLOYMENT`、`GF_GSVC_NAMESPACE`、`GF_GSVC_Name`、`GF_GSVC_VERSION`）读取，最终默认回退为 `Head="service"`、`Deployment="default"`、`Namespace="default"`、`Version="latest"`。
- **构造方法**：`gsvc.NewServiceWithName(name)` 与 `gsvc.NewServiceWithKV(key, value)`。自 `v2.10.7` 起，`NewServiceWithKV` 严格校验服务键按 `/` 切分后必须恰好为 `6` 段且第 `6` 段端点地址非空，遇到非法服务键或非法端点地址格式时会返回 `gcode.CodeInvalidParameter` 错误，而不再触发 `panic`；此外服务名称（`Name`）不应包含 `/`（`gsvc.DefaultSeparator`）。

### `Endpoint` 与 `Endpoints`

- `Endpoint` 接口提供 `Host() string`、`Port() int` 与 `String() string`（格式 `host:port`），由 `LocalEndpoint` 实现。
- 通过 `gsvc.NewEndpoint("192.168.1.100:80")` 创建单个端点；通过 `gsvc.NewEndpoints("192.168.1.100:80,192.168.1.101:80")` 解析逗号分隔的多端点列表。

### `Metadata`

- `Metadata`（底层为 `map[string]any`）用于承载服务扩展属性，提供 `Set(key, value)`、`Sets(kvs)`、`Get(key) *gvar.Var` 与 `IsEmpty()` 方法，并序列化为 `JSON` 作为服务 `Value` 存储。
- **预置常用元数据键常量**：
  - `gsvc.MDProtocol`（`"protocol"`，默认协议 `gsvc.DefaultProtocol = "http"`）
  - `gsvc.MDInsecure`（`"insecure"`）
  - `gsvc.MDWeight`（`"weight"`，供 `gsel` 加权负载均衡算法读取）

## 相关文档

- [服务注册发现](https://goframe.org/docs/micro-service/registry-discovery)
- [服务注册发现-组件配置](https://goframe.org/docs/micro-service/registry-discovery-components)
- [HTTPClient-服务发现与负载均衡](https://goframe.org/docs/web/http-client-discovery)
- [负载均衡-gsel](https://goframe.org/docs/components/net-gsel)
