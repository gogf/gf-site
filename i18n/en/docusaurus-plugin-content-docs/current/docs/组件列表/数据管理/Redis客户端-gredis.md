---
slug: '/docs/components/database-gredis'
title: 'Redis Client'
sidebar_position: 1
hide_title: true
description: "Overview and navigation guide for GoFrame's general-purpose Redis client module gredis, covering key-value and rich data structure operations, 8 operation groups with 111 type-safe methods, the generic Do command channel, Pub/Sub, Lua scripting, transactions, connection pooling, single-instance/Sentinel/Cluster modes, and how it differs from gcache's Redis cache adapter."
keywords: [GoFrame, GoFrame framework, Redis client, gredis, NoSQL Redis, go-redis, group operations, Pub/Sub, Lua script, transactions, connection pool, Sentinel mode, Cluster mode, data structures, gcache, Redis cache]
---

`GoFrame`'s general-purpose `Redis` client is implemented by the `gredis` module, supporting key-value and rich data structure operations (strings, hashes, lists, sets, sorted sets, etc.), 8 strongly typed operation groups, the universal `Do` command channel, Publish/Subscribe, `Lua` scripting, transactions, connection pool management, and single-instance, Sentinel, and Cluster deployment topologies.

- For full documentation, see [NoSQL Redis](../NoSQL%20Redis/NoSQL%20Redis.md).
- For all 8 operation groups and 111 type-safe methods, see [Redis - Group Operations](../NoSQL%20Redis/Redis-分组操作.md).

:::tip
**Difference from `gcache`**: `gredis` is a **general-purpose `Redis` client** designed for direct `Redis` commands and data structures. If you need a high-level key-value cache abstraction (such as `GetOrSetFunc`, multi-node `Session` storage, or `ORM` query caching), use `gcache`'s `Redis` cache adapter instead—see [Caching - Redis](../../核心组件/缓存管理/缓存管理-Redis缓存.md).
:::
