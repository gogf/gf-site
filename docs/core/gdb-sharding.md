---
title: "ORM分库分表"
url: "https://goframe.org/docs/core/gdb-sharding"
markdown_url: "https://goframe.org/docs/core/gdb-sharding.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "核心组件"
category: "核心组件 / 数据库ORM / ORM分库分表"
published: "2025-03-17"
updated: "2025-05-08"
description: "GoFrame ORM分库分表功能提供了灵活高效的数据分片解决方案，支持自定义分库分表规则，轻松实现数据库水平扩展，解决大规模数据存储和高并发访问问题。"
keywords: ["分库分表", "水平分库", "水平分表", "分片", "sharding", "database sharding", "table sharding"]
---

# ORM分库分表

## 文档列表

## 目录导航

- [ORM分库分表-分表特性](https://goframe.org/docs/core/gdb-sharding-table.md)：GoFrame ORM 分表特性（Table Sharding）提供了简单高效的水平表分片能力，内置基于哈希取模的 DefaultShardingRule，支持通过 ShardingRule 接口实现按时间或业务维度自定义分表，并支持结合…
- [ORM分库分表-分库特性](https://goframe.org/docs/core/gdb-sharding-schema.md)：GoFrame ORM 分库特性（Schema Sharding）支持在同一数据库配置分组内按分片值动态路由到不同逻辑数据库（Schema），内置基于哈希取模的 DefaultShardingRule，并支持自定义…

## 延伸阅读

- [电商系统案例，Go语言数据库分库分表实战](https://goframe.org/articles/go-ecommerce-database-sharding-millions)
