---
title: "ORM链式操作(🔥重点🔥)"
url: "https://goframe.org/docs/core/gdb-chaining"
markdown_url: "https://goframe.org/docs/core/gdb-chaining.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "核心组件"
category: "核心组件 / 数据库ORM / ORM链式操作"
published: "2024-10-21"
updated: "2026-12-18"
description: "全面介绍 GoFrame 框架 gdb 的 ORM 链式操作方式与官方推荐用法，涵盖 db.Model 与 tx.Model 创建链式对象及全部 12 个官方数据库驱动（MySQL、MariaDB、TiDB、OceanBase、PostgreSQL、GaussDB、SQL Server、SQLite/SQLiteCGO、Oracle、达梦 DM、ClickHouse）对 Replace、Save、InsertIgnore、InsertAndGetId、LastInsertId、Transaction 与 RowsAffected 的最新支持情况。"
keywords: ["GoFrame", "GoFrame框架", "ORM链式操作", "gdb", "Model", "Replace", "Save", "InsertIgnore", "InsertAndGetId", "LastInsertId", "Transaction", "RowsAffected", "gaussdb", "oceanbase", "分区查询", "分页查询", "查询缓存"]
---

# ORM链式操作(🔥重点🔥)

## 基本介绍

`gdb` 链式操作使用方式简单灵活，是 `GoFrame` 框架官方推荐的数据库操作方式。链式操作可以通过数据库对象的 `db.Model` 方法或者事务对象的 `tx.Model` 方法，基于指定的数据表返回一个链式操作对象 `*Model`，支持数据查询、写入保存、更新删除、[分页与分块查询](https://goframe.org/docs/core/gdb-chaining-query-page-chunk)、[分区查询](https://goframe.org/docs/core/gdb-chaining-query-partition)、[查询缓存](https://goframe.org/docs/core/gdb-chaining-query-cache)与[事务处理](https://goframe.org/docs/core/gdb-chaining-transaction)等丰富能力。

完整的方法签名列表请参考接口文档：[https://pkg.go.dev/github.com/gogf/gf/v2/database/gdb#Model](https://pkg.go.dev/github.com/gogf/gf/v2/database/gdb#Model)

## 数据库操作支持情况

以下是 `GoFrame v2.10` 官方数据库驱动对常用写入与事务能力的支持情况：

| 数据库驱动 | `Replace` | `Save` | `InsertIgnore` | `InsertAndGetId` | `LastInsertId` | `Transaction` | `RowsAffected` |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `mysql` | 支持 | 支持 | 支持 | 支持 | 支持 | 支持 | 支持 |
| `mariadb` | 支持 | 支持 | 支持 | 支持 | 支持 | 支持 | 支持 |
| `tidb` | 支持 | 支持 | 支持 | 支持 | 支持 | 支持 | 支持 |
| `oceanbase` | 支持 | 支持 | 支持 | 支持 | 支持 | 支持 | 支持 |
| `pgsql` | 支持 | 支持 | 支持 | 支持 | 支持 | 支持 | 支持 |
| `gaussdb` | 支持 | 支持 | 支持 | 支持 | 支持 | 支持 | 支持 |
| `mssql` | 支持 | 支持 | 支持 | 支持 | 支持 | 支持 | 支持 |
| `sqlite` / `sqlitecgo` | 支持 | 支持 | 支持 | 支持 | 支持 | 支持 | 支持 |
| `oracle` | 支持 | 支持 | 支持 | 支持 | 支持 | 支持 | 支持 |
| `dm` | 支持 | 支持 | 支持 | 支持 | 支持 | 支持 | 支持 |
| `clickhouse` | 不支持 | 不支持 | 不支持 | 不支持 | 不支持 | 不支持 | 仅 `Insert` 支持 |

:::note 各驱动实现细节说明
- **`oceanbase` / `mariadb` / `tidb`**：均基于 `mysql` 协议驱动扩展实现，写入与事务操作支持情况与 `mysql` 一致。
- **`pgsql`**：`InsertIgnore` 内部改写为 `INSERT ... ON CONFLICT DO NOTHING`；`Replace` 与 `Save` 内部通过 `ON CONFLICT ... DO UPDATE` 实现（需要表包含主键或显式指定 `OnConflict` 冲突列）；`LastInsertId` / `InsertAndGetId` 适用于整型主键（非整型主键返回 `gcode.CodeNotSupported`）。
- **`gaussdb`**：`Save`、`Replace` 与 `InsertIgnore` 内部通过 `MERGE` 语句实现；`LastInsertId` / `InsertAndGetId` 适用于整型主键（非整型主键返回 `gcode.CodeNotSupported`）。
- **`mssql`**：`Save`、`Replace` 与 `InsertIgnore` 内部通过 `MERGE` 语句实现；`LastInsertId` / `InsertAndGetId` 依赖表的 `IDENTITY` 自增列并通过 `OUTPUT` 子句返回生成的主键值。
- **`sqlite` / `sqlitecgo`**：`Replace` 内部改写为 `INSERT OR REPLACE`，`InsertIgnore` 内部改写为 `INSERT OR IGNORE`，`Save` 内部通过 `ON CONFLICT ... DO UPDATE` 实现（自动推断主键或使用 `OnConflict` 指定冲突列）。
- **`oracle`**：`Save`、`Replace` 与 `InsertIgnore` 内部通过 `MERGE` 语句实现；`LastInsertId` / `InsertAndGetId` 在写入数据未显式传入主键时通过 `RETURNING` 子句返回主键值。
- **`dm`（达梦）**：`Save`、`Replace` 与 `InsertIgnore` 内部通过 `MERGE` 语句实现；`LastInsertId` / `InsertAndGetId` 支持自增列或整型单主键（非整型主键返回 `gcode.CodeNotSupported`）。
- **`clickhouse`**：作为列式分析型数据库，不支持事务（`Begin` / `Transaction` 返回不支持错误），不支持 `InsertIgnore`、`InsertAndGetId` 与 `LastInsertId`（`LastInsertId` 固定返回 `gcode.CodeNotSupported`）；`DB.Replace` 返回不支持错误，链式 `Model.Save` / `Model.Replace` 仅按普通 `INSERT` 写入（依赖 `ReplacingMergeTree` 引擎异步合并去重，并非标准行级 Upsert/Replace）；`RowsAffected` 仅在 `Insert` 操作时返回写入行数，其余变更语句返回 `gcode.CodeNotSupported`。
:::

## 相关文档

## 目录导航

- [ORM链式操作-模型创建](https://goframe.org/docs/core/gdb-chaining-model.md)：使用GoFrame框架中的ORM工具进行链式操作，重点讲解了模型创建、Model对象的使用以及实现链式安全的几种方式。通过使用Model、Raw方法，在默认和切换的数据库配置上创建模型对象，并探讨链式安全的实现，包括默认非链式安全、Clo…
- [ORM链式操作-写入保存](https://goframe.org/docs/core/gdb-chaining-insert-save.md)：详细介绍 GoFrame 框架中 ORM 链式操作的数据写入与保存方法，涵盖 Insert、InsertIgnore、InsertAndGetId、Replace、Save、OnConflict、OnDuplicate、OnDuplica…
- [ORM链式操作-更新删除](https://goframe.org/docs/core/gdb-chaining-update-delete.md)：详细介绍在 GoFrame 框架中进行 ORM 链式操作的数据更新与删除，涵盖 Update、UpdateAndGetAffected 与 Delete 方法的 Where 安全校验、Counter 字段数值更新、Increment 与…
- **[ORM链式操作-数据查询](https://goframe.org/docs/core/gdb-chaining-query.md)** (13 篇)：使用GoFrame框架进行数据库操作时的ORM链式数据查询方法。通过链式操作，开发者可以更加方便地构建查询语句，提高查询效率和代码可读性。这些功能为开发者提供了更丰富的查询能力。
- **[ORM链式操作-模型关联](https://goframe.org/docs/core/gdb-chaining-relation.md)** (2 篇)：在GoFrame框架中使用ORM链式操作来实现模型关联。通过详细的示例和解析，帮助开发者理解和应用GoFrame中的数据库处理能力，从而提高开发效率，实现复杂数据关系的轻松管理。
- [ORM链式操作-对象输入](https://goframe.org/docs/core/gdb-chaining-object-parameter.md)：详细介绍在 GoFrame 框架中使用 ORM 链式操作的对象输入能力，说明 Data、Where、WherePri、WhereOr 等方法对 string/map/slice/struct 及有序容器的支持规则，解析 struct 字段…
- [ORM链式操作-字段过滤](https://goframe.org/docs/core/gdb-chaining-fields-filtering.md)：详细介绍在 GoFrame 框架中进行 ORM 数据库操作时的字段过滤机制，包括 Fields、FieldsPrefix、FieldsEx、FieldsExPrefix 在单表与 Join 联表查询中的字段筛选与排除用法，OmitEmpt…
- [ORM链式操作-字段获取](https://goframe.org/docs/core/gdb-chaining-fields-retrieving.md)：详细介绍 GoFrame 框架 ORM 链式操作中的字段获取与表元数据查询方法，包括 GetFieldsStr 与 GetFieldsExStr 的完整方法签名、返回值差异、标识符安全引号与表别名前缀（如 u.）拼接规则，以及…
- [ORM链式操作-事务处理](https://goframe.org/docs/core/gdb-chaining-transaction.md)：详细介绍在 GoFrame 框架 ORM 链式操作中进行事务处理的方法，包括 Model.Transaction 与 Model.TransactionWithOptions 方法签名及行为、通过 tx.Model 与 Model.TX…
- [ORM链式操作-主从切换](https://goframe.org/docs/core/gdb-chaining-master-slave.md)：在 GoFrame 框架中使用 gdb 实现应用层主从配置、读写分离与手动节点切换。详细讲解链式操作 Model.Master()/Model.Slave() 解决主从同步延迟问题的实战用法，并补充原生连接层 DB.Master()/DB…
- [ORM链式操作-查询缓存](https://goframe.org/docs/core/gdb-chaining-query-cache.md)：详细介绍 GoFrame 框架 ORM 链式操作中的查询缓存特性，涵盖 Cache 与分页独立缓存 PageCache 方法签名与 CacheOption 配置项、Force 强制缓存空结果防缓存穿透机制、显式事务与上下文传播事务自动禁用…
- **[ORM链式操作-时间维护](https://goframe.org/docs/core/gdb-chaining-soft-time.md)** (5 篇)：介绍GoFrame框架中gdb模块ORM链式操作的时间维护特性，包括默认时间字段命名约定、支持的时间/整型/布尔字段类型、配置文件自定义与关闭、自动填充跳过规则（显式传值与FieldsEx排除）以及软删除自动启用机制，帮助开发者高效管理数…
- [ORM链式操作-数据库切换](https://goframe.org/docs/core/gdb-chaining-schema.md)：详细介绍在 GoFrame 框架进行 ORM 链式操作时如何动态切换数据库（Schema），涵盖多配置分组切换、DB.Schema 创建并发安全 Schema 对象、Model.Schema 与 Model.DB 链式切换以及表名带库名的…
- [ORM链式操作-Hook特性](https://goframe.org/docs/core/gdb-chaining-hook.md)：详细介绍在 GoFrame 框架中使用 ORM Hook 特性为指定 Model 绑定 Select/Insert/Update/Delete 钩子函数，完整列出四个钩子输入结构体字段及 IsTransaction 方法，深入解析…
- [ORM链式操作-Handler特性](https://goframe.org/docs/core/gdb-chaining-handler.md)：详细介绍在 GoFrame 框架中使用 ORM 链式操作的 Handler 特性来复用常见查询与分页逻辑，提供 ModelHandler 函数定义、多条件组合查询与通用分页封装示例，并重点说明复用模型变量时必须启用 Safe() 链式安全…
- [ORM链式操作-悲观锁 & 乐观锁](https://goframe.org/docs/core/gdb-chaining-locks.md)：详细介绍在 GoFrame 框架中通过 ORM 链式操作实现悲观锁与乐观锁，涵盖 LockShared 跨数据库方言自适应共享锁、LockUpdate 排他锁、LockUpdateSkipLocked 高并发跳锁以及通用自定义锁方法…
