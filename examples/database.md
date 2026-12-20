---
title: "数据库"
url: "https://goframe.org/examples/database"
markdown_url: "https://goframe.org/examples/database.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "示例项目"
category: "示例项目 / database"
published: "2025-06-05"
updated: "2026-02-11"
description: "GoFrame框架中的数据库操作全面示例集合，展示如何使用GoFrame的ORM组件进行各种数据库操作。包含ORM基础CRUD操作、复杂条件查询、联表查询、聚合查询、事务处理与回滚、数据库连接池配置与管理、加密密码安全连接、预编译语句防SQL注入、批量插入与更新优化、分页查询实现、数据库迁移管理、多数据库类型支持(MySQL/PostgreSQL/SQLite/SQL Server)、读写分离配置、主从切换、数据模型定义与验证、关联关系处理等高级特性。演示了链式操作、Model关联、钩子函数、软删除、乐观锁、数据缓存、性能优化等最佳实践。适合关系型数据库应用开发、企业级数据持久化、高性能数据访问、复杂业务逻辑实现、以及需要强大ORM功能的各类GoFrame应用场景。"
keywords: ["数据库", "goframe", "ORM", "MySQL", "PostgreSQL", "SQLite", "事务", "连接池", "加密密码", "数据查询"]
---

# 数据库

## 目录导航

- **[加密密码数据库连接](https://goframe.org/examples/database/encoded-pass.md)** (1 篇)：演示如何在GoFrame中实现自定义数据库驱动以处理加密的数据库密码，提升应用程序安全性。本示例展示了如何创建带有AES加密和Base64编码的自定义MySQL驱动、连接建立时的自动密码解密机制、配置文件中的安全凭据存储、透明的数据库连接…
- **[数据库分片与高级事务示例](https://goframe.org/examples/database/sharding-and-tx.md)** (1 篇)：演示如何在 GoFrame v2.10.6 中使用数据库 ORM 高级特性，涵盖基于 Model.Sharding、ShardingConfig、DefaultShardingRule 与自定义 ShardingRule 的分库分表方案及…
