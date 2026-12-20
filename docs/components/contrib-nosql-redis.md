---
title: "NoSQL Redis"
url: "https://goframe.org/docs/components/contrib-nosql-redis"
markdown_url: "https://goframe.org/docs/components/contrib-nosql-redis.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "组件列表"
category: "组件列表 / NoSQL Redis"
published: "2024-10-21"
updated: "2026-12-18"
description: "详细介绍GoFrame框架中NoSQL Redis客户端组件gredis的架构设计与核心特性。涵盖社区驱动安装与匿名导入、通过gredis.Config统一管理连接池与单实例/主从哨兵/集群三种拓扑模式、8大操作分组111个类型安全方法、通用Do命令通道、独占Conn连接以及Client()获取底层go-redis原生客户端等完整能力。"
keywords: ["GoFrame", "GoFrame框架", "gredis", "gredis组件", "NoSQL Redis", "Redis客户端", "go-redis", "连接池", "命令通道", "分组操作", "单实例", "哨兵模式", "集群模式", "接口化设计", "OpenTelemetry", "社区组件"]
---

# NoSQL Redis

## 基本介绍

`Redis` 客户端由 `gredis` 组件实现，底层基于连接池进行连接复用与管理。

:::tip
为了保证通用性和扩展性，`gredis` 组件在提供高频强类型分组方法的同时，保留了 **命令通道（`Do` 方法）** 来执行任意 `Redis` 操作。当您不确定某个命令的参数传递顺序时，可以直接参考 `redis-cli` 终端命令行的参数形式，两者保持一致。
:::

**使用方式**：

安装社区默认适配器（基于 `github.com/redis/go-redis/v9` 实现）：

```bash
go get -u github.com/gogf/gf/contrib/nosql/redis/v2
```

在项目入口（如 `main.go`）匿名导入以注册默认适配器：

```go
import (
    _ "github.com/gogf/gf/contrib/nosql/redis/v2"

    // other imported packages.
)
```

**接口文档**：

- [https://pkg.go.dev/github.com/gogf/gf/v2/database/gredis](https://pkg.go.dev/github.com/gogf/gf/v2/database/gredis)
- [https://github.com/gogf/gf/tree/master/contrib/nosql/redis](https://github.com/gogf/gf/tree/master/contrib/nosql/redis)

**简要介绍**：

`gredis` 底层通过连接池管理 `Redis` 连接，连接池属性（如 `minIdle`、`maxIdle`、`maxActive`、`idleTimeout`、`maxConnLifetime`、`waitTimeout` 等）统一通过 `gredis.Config` 配置对象或配置文件进行管理（详见 [Redis-配置管理](https://goframe.org/docs/components/contrib-nosql-redis-config)）。如需获取运行时连接池统计指标，可通过 `g.Redis().Client()` 获取底层的 `go-redis` 原生客户端实例并调用其 `PoolStats()` 方法（详见 [Redis-高级特性](https://goframe.org/docs/components/contrib-nosql-redis-conn)）。

`gredis` 采用接口化设计来解耦底层驱动依赖，社区默认适配器通过 **8 大操作分组** 实现了 **111 个常用类型安全方法**，涵盖通用键管理、字符串、哈希、列表、无序集合、有序集合、发布订阅与 `Lua` 脚本（详见 [Redis-分组操作](https://goframe.org/docs/components/contrib-nosql-redis-group)）。

:::warning
`gredis.Redis` 客户端对象提供了一个 `Close(ctx)` 方法，该方法用于关闭整个 `Redis` 客户端及其底层连接池，而非归还单条连接对象。常规业务代码无需手动调用；如需释放由 `r.Conn(ctx)` 获取的单条连接，请调用 `conn.Close(ctx)`。
:::

## 组件特性

`gredis` 具有以下显著特性：

- 使用简便，同时提供 `g.Redis()` 单例对象与 `gredis.New()` / `gredis.NewWithAdapter()` 动态创建方式
- 集成框架统一配置组件管理配置，支持通过配置文件或 `gredis.Config` 结构体灵活配置
- 社区适配器提供 **8 大操作分组、111 个常用类型安全方法**（详见 [Redis-分组操作](https://goframe.org/docs/components/contrib-nosql-redis-group)），并支持 `Do` 通用命令通道以覆盖 `Redis` 服务的全部命令
- 支持 **单实例**、**主从哨兵（`Sentinel`）** 及 **集群（`Cluster`）** 三种部署拓扑
- 支持 `Client()`（`v2.9.4+`）获取底层原生 `go-redis` 客户端（`goredis.UniversalClient`），便捷使用 `Pipeline`、事务、连接池统计 `PoolStats()` 等原生高级能力
- 支持通过 `Conn` 获取独占物理连接（`v2.10.3+` 单实例与哨兵模式），安全执行发布订阅及 `MULTI`/`EXEC`、`SELECT`、`WATCH` 等连接有状态命令
- 内置 `OpenTelemetry` 可观测性支持，自动记录 `Redis` 命令执行链路追踪信息
- 接口化设计（`Adapter`），具备极高的灵活性和可扩展性（详见 [Redis-接口化设计](https://goframe.org/docs/components/contrib-nosql-redis-interface)）

## 相关文档

## 目录导航

- [Redis-配置管理](https://goframe.org/docs/components/contrib-nosql-redis-config.md)：详细介绍GoFrame框架gredis组件的Redis配置管理方式，涵盖单实例、主从哨兵（Sentinel）与集群（Cluster）三种部署拓扑的YAML配置文件示例，全面说明gredis.Config各配置项名称、真实默认值与时间单位规…
- [Redis-使用示例](https://goframe.org/docs/components/contrib-nosql-redis-example.md)：提供GoFrame框架gredis组件的常用操作示例，涵盖基础Set/Get、带SetOption（NX/XX/TTLOption）的条件写入、SetEX过期设置、HSet/HGetAll结构体扫描、HMSet/HMGet，以及ZAdd与…
- [Redis-命令交互](https://goframe.org/docs/components/contrib-nosql-redis-do-and-serialization.md)：介绍在GoFrame框架中使用gredis组件的Do与MustDo通用命令通道执行任意Redis命令，详细说明引入社区适配器驱动的必要性，以及传入struct、map、slice、array时的自动JSON序列化机制、[]byte原样字节…
- [Redis-高级特性](https://goframe.org/docs/components/contrib-nosql-redis-conn.md)：详细介绍GoFrame框架gredis组件的高级特性，包括Conn与MustConn获取独占底层物理连接（v2.10.3+在单实例与哨兵模式下支持MULTI/EXEC、SELECT、WATCH等连接有状态命令及集群模式回退说明）、完整Co…
- [Redis-接口化设计](https://goframe.org/docs/components/contrib-nosql-redis-interface.md)：详细介绍GoFrame框架gredis组件的接口化架构设计，完整展示Adapter、AdapterGroup、AdapterOperation与RedisRawClient接口定义，梳理RegisterAdapterFunc、NewWit…
- [Redis-分组操作](https://goframe.org/docs/components/contrib-nosql-redis-group.md)：全面介绍GoFrame框架gredis组件的8大操作分组接口体系，涵盖IGroupGeneric、IGroupString、IGroupHash、IGroupList、IGroupSet、IGroupSortedSet、IGroupPub…
