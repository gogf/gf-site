---
title: "Redis客户端-gredis"
url: "https://goframe.org/docs/components/database-gredis"
markdown_url: "https://goframe.org/docs/components/database-gredis.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "组件列表"
category: "组件列表 / 数据管理"
published: "2024-10-21"
updated: "2026-12-18"
description: "介绍GoFrame框架中通用Redis客户端模块gredis的定位与导航，涵盖键值与多种数据结构操作、8大操作分组111个类型安全方法、通用Do命令通道、发布订阅、Lua脚本、事务与连接池管理及单实例/哨兵/集群模式，并明确区分其与gcache分布式Redis缓存适配器的适用边界。"
keywords: ["GoFrame", "GoFrame框架", "Redis客户端", "gredis", "NoSQL Redis", "go-redis", "分组操作", "发布订阅", "Lua脚本", "事务", "连接池", "哨兵模式", "集群模式", "数据结构", "gcache", "Redis缓存"]
---

# Redis客户端-gredis

`GoFrame` 的通用 `Redis` 客户端功能由 `gredis` 模块实现，提供完整的键值与多种数据结构（字符串、哈希、列表、集合、有序集合等）操作、8 大强类型分组接口、通用 `Do` 命令通道、发布订阅、`Lua` 脚本、事务、连接池管理以及单实例/主从哨兵/集群部署模式支持。

- 完整使用文档请参阅：[NoSQL Redis](https://goframe.org/docs/components/contrib-nosql-redis)
- 全部 8 大操作分组与 111 个类型安全方法请参阅：[Redis-分组操作](https://goframe.org/docs/components/contrib-nosql-redis-group)

:::tip
**与 `gcache` 的区别**：`gredis` 定位为**通用 `Redis` 客户端**，面向直接执行各类 `Redis` 命令与数据结构操作；若业务需要统一的键值缓存抽象（如 `GetOrSetFunc`、多节点 `Session` 共享或 `ORM` 查询缓存），请使用 `gcache` 的 `Redis` 缓存适配器，详见 [缓存管理-Redis缓存](https://goframe.org/docs/core/gcache-redis)。
:::
