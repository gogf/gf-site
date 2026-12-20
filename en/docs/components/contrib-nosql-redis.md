---
title: "NoSQL Redis"
url: "https://goframe.org/en/docs/components/contrib-nosql-redis"
markdown_url: "https://goframe.org/en/docs/components/contrib-nosql-redis.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Components"
category: "Components / NoSQL Redis"
published: "2024-11-24"
updated: "2026-12-18"
description: "Comprehensive overview of the NoSQL Redis client component gredis in the GoFrame framework. Covers community adapter installation and blank import, unified connection pool configuration via gredis.Config, single-instance, Sentinel, and Cluster topologies, 8 operation groups with 111 type-safe methods, the generic Do command channel, pinned Conn connections, and raw go-redis access via Client()."
keywords: ["GoFrame", "GoFrame framework", "gredis", "gredis component", "NoSQL Redis", "Redis client", "go-redis", "connection pool", "command channel", "group operations", "single instance", "Sentinel mode", "Cluster mode", "interface design", "OpenTelemetry", "community component"]
---

# NoSQL Redis

## Introduction

The `Redis` client is implemented by the `gredis` component and manages underlying connections through a connection pool.

:::tip
To guarantee generality and extensibility, `gredis` provides both strongly typed group methods for common commands and a generic **command channel (`Do` method)** for executing any `Redis` command. Whenever you are unsure about argument order for `Do`, follow the exact same parameter syntax used in `redis-cli`.
:::

**Usage:**

Install the default community adapter (implemented on top of `github.com/redis/go-redis/v9`):

```bash
go get -u github.com/gogf/gf/contrib/nosql/redis/v2
```

Blank-import the adapter in your entry package (such as `main.go`) to register the default adapter:

```go
import (
    _ "github.com/gogf/gf/contrib/nosql/redis/v2"

    // other imported packages.
)
```

**Interface Documentation:**

- [https://pkg.go.dev/github.com/gogf/gf/v2/database/gredis](https://pkg.go.dev/github.com/gogf/gf/v2/database/gredis)
- [https://github.com/gogf/gf/tree/master/contrib/nosql/redis](https://github.com/gogf/gf/tree/master/contrib/nosql/redis)

**Brief Overview:**

`gredis` manages `Redis` connections via an underlying connection pool. Connection pool properties (such as `minIdle`, `maxIdle`, `maxActive`, `idleTimeout`, `maxConnLifetime`, and `waitTimeout`) are configured uniformly through `gredis.Config` or configuration files (see [Redis - Configuration](https://goframe.org/en/docs/components/contrib-nosql-redis-config)). If you need runtime pool statistics, call `g.Redis().Client()` to access the underlying `go-redis` client (`goredis.UniversalClient`) and invoke `PoolStats()` (see [Redis - Conn](https://goframe.org/en/docs/components/contrib-nosql-redis-conn)).

`gredis` uses an interface-based architecture to decouple itself from the underlying driver. The community adapter implements **111 common type-safe methods** organized into **8 operation groups** covering generic keys, strings, hashes, lists, sets, sorted sets, pub/sub, and `Lua` scripts (see [Redis - Group Operations](https://goframe.org/en/docs/components/contrib-nosql-redis-group)).

:::warning
The `gredis.Redis` client provides a `Close(ctx)` method that closes the entire `Redis` client and its underlying connection pool, not an individual pooled connection. Regular application code rarely needs to call `r.Close(ctx)`. To release a single connection acquired from `r.Conn(ctx)`, call `conn.Close(ctx)` instead.
:::

## Features

`gredis` offers the following key capabilities:

- Easy to use, supporting both singleton access (`g.Redis()`) and dynamic creation (`gredis.New()` / `gredis.NewWithAdapter()`)
- Unified configuration through the framework configuration component (`g.Cfg()`) or programmatic `gredis.Config`
- Provides **8 operation groups with 111 common type-safe methods** via the community adapter (see [Redis - Group Operations](https://goframe.org/en/docs/components/contrib-nosql-redis-group)), alongside the generic `Do` command channel for any `Redis` command
- Supports **single-instance**, **Master-Slave Sentinel**, and **Cluster** deployment topologies
- Supports `Client()` (`v2.9.4+`) to retrieve the underlying native `go-redis` client (`goredis.UniversalClient`) for `Pipeline`, transactions, `PoolStats()`, and other advanced features
- Supports dedicated pinned physical connections via `Conn` (`v2.10.3+` in single-instance and Sentinel modes) for Pub/Sub and stateful commands such as `MULTI`/`EXEC`, `SELECT`, and `WATCH`
- Built-in `OpenTelemetry` observability with automatic tracing spans for `Redis` command execution
- Interface-based design (`Adapter`) with high flexibility and extensibility (see [Redis - Interface](https://goframe.org/en/docs/components/contrib-nosql-redis-interface))

## Documentation

## Directory Index

- [Redis - Configuration](https://goframe.org/en/docs/components/contrib-nosql-redis-config.md): Detailed guide to Redis configuration management with GoFrame's gredis component, covering YAML examples for…
- [Redis - Examples](https://goframe.org/en/docs/components/contrib-nosql-redis-example.md): Practical examples of common Redis operations using GoFrame's gredis component, covering basic Set/Get, conditional Set…
- [Redis - Do](https://goframe.org/en/docs/components/contrib-nosql-redis-do-and-serialization.md): Guide to executing arbitrary Redis commands via GoFrame gredis Do and MustDo methods, including the mandatory community…
- [Redis - Conn](https://goframe.org/en/docs/components/contrib-nosql-redis-conn.md): Detailed guide to advanced features in GoFrame's gredis component, covering dedicated pinned physical connections via…
- [Redis - Interface](https://goframe.org/en/docs/components/contrib-nosql-redis-interface.md): Detailed guide to the interface-based architecture of GoFrame's gredis component, presenting the complete Adapter,…
- [Redis - Group Operations](https://goframe.org/en/docs/components/contrib-nosql-redis-group.md): Comprehensive guide to the 8 operation group interfaces in GoFrame's gredis component, covering all 111 type-safe…
