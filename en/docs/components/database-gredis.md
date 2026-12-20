---
title: "Redis Client"
url: "https://goframe.org/en/docs/components/database-gredis"
markdown_url: "https://goframe.org/en/docs/components/database-gredis.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Components"
category: "Components / Data Management"
published: "2024-11-24"
updated: "2026-12-18"
description: "Overview and navigation guide for GoFrame's general-purpose Redis client module gredis, covering key-value and rich data structure operations, 8 operation groups with 111 type-safe methods, the generic Do command channel, Pub/Sub, Lua scripting, transactions, connection pooling, single-instance/Sentinel/Cluster modes, and how it differs from gcache's Redis cache adapter."
keywords: ["GoFrame", "GoFrame framework", "Redis client", "gredis", "NoSQL Redis", "go-redis", "group operations", "Pub/Sub", "Lua script", "transactions", "connection pool", "Sentinel mode", "Cluster mode", "data structures", "gcache", "Redis cache"]
---

# Redis Client

`GoFrame`'s general-purpose `Redis` client is implemented by the `gredis` module, supporting key-value and rich data structure operations (strings, hashes, lists, sets, sorted sets, etc.), 8 strongly typed operation groups, the universal `Do` command channel, Publish/Subscribe, `Lua` scripting, transactions, connection pool management, and single-instance, Sentinel, and Cluster deployment topologies.

- For full documentation, see [NoSQL Redis](https://goframe.org/en/docs/components/contrib-nosql-redis).
- For all 8 operation groups and 111 type-safe methods, see [Redis - Group Operations](https://goframe.org/en/docs/components/contrib-nosql-redis-group).

:::tip
**Difference from `gcache`**: `gredis` is a **general-purpose `Redis` client** designed for direct `Redis` commands and data structures. If you need a high-level key-value cache abstraction (such as `GetOrSetFunc`, multi-node `Session` storage, or `ORM` query caching), use `gcache`'s `Redis` cache adapter instead—see [Caching - Redis](https://goframe.org/en/docs/core/gcache-redis).
:::
