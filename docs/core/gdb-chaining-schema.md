---
title: "ORM链式操作-数据库切换"
url: "https://goframe.org/docs/core/gdb-chaining-schema"
markdown_url: "https://goframe.org/docs/core/gdb-chaining-schema.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "核心组件"
category: "核心组件 / 数据库ORM / ORM链式操作"
published: "2024-10-21"
updated: "2026-12-18"
description: "详细介绍在 GoFrame 框架进行 ORM 链式操作时如何动态切换数据库（Schema），涵盖多配置分组切换、DB.Schema 创建并发安全 Schema 对象、Model.Schema 与 Model.DB 链式切换以及表名带库名的跨库联表查询方案，并说明 GoFrame v2 移除非并发安全 DB.SetSchema 的原因与替代用法。"
keywords: ["GoFrame", "GoFrame框架", "ORM", "ORM链式操作", "数据库切换", "Schema切换", "DB对象", "Model对象", "配置分组", "DB.Schema", "Model.Schema", "Model.DB", "GetSchema", "跨库查询", "跨库联表查询", "多数据库操作"]
---

# ORM链式操作-数据库切换

我们知道数据库的配置中支持对默认数据库（`Schema`）的配置，因此 `DB` 对象及 `Model` 对象在初始化的时候已经绑定到了特定的数据库上，可以通过 `g.DB().GetSchema()` 获取当前 `DB` 对象绑定的数据库名称。

在运行时需要切换数据库时（假设存在 `user-schema` 用户数据库和 `order-schema` 订单数据库），`GoFrame` 提供了以下几种并发安全的切换方案：

## 切换方案

### 1. 通过配置分组切换

在配置文件中定义不同的数据库配置分组，随后在程序中通过 `g.DB("分组名称")` 获取特定数据库的单例对象：

```go
// 使用默认分组数据库
g.DB().Model("user").All()
// 切换到 order 配置分组对应的数据库
g.DB("order").Model("order").All()
```

如果已经持有某个 `Model` 对象，也可以通过链式方法 `Model.DB` 动态切换底层操作的 `DB` 对象：

```go
g.Model("order").DB(g.DB("order")).All()
```

### 2. 通过 `DB.Schema` 创建 `Schema` 对象

通过 `DB.Schema` 方法可以基于当前配置分组创建一个绑定到指定数据库的 `*gdb.Schema` 对象，再通过该对象创建 `Model` 并执行后续链式操作。该方法底层会基于当前分组创建新的 `DB` 实例（复用 `logger` 与 `cache`），不会修改原始单例 `DB` 的默认数据库，因此是并发安全的：

```go
g.DB().Schema("user-schema").Model("user").All()
g.DB().Schema("order-schema").Model("order").All()
```

### 3. 通过 `Model.Schema` 设置当前模型数据库

也可以直接在链式操作中使用 `Model.Schema` 方法设置当前模型操作对应的数据库；未设置时，默认使用其所属 `DB` 或 `TX` 当前连接的数据库：

```go
g.Model("user").Schema("user-schema").All()
g.Model("order").Schema("order-schema").All()
```

:::tip
注意 `DB.Schema` 与 `Model.Schema` 两种方式的差别：
- `g.DB().Schema("...").Model("...")` 先创建绑定指定数据库的 `Schema` 对象，再由其派生 `Model` 对象执行操作，适合在同一数据库下连续执行多次操作；
- `g.Model("...").Schema("...")` 直接设置当前 `Model` 链式操作的目标数据库名称，适合单次模型操作临时切换数据库。
:::

:::note
`GoFrame v2` 已移除 `v1` 版本中会全局修改单例状态的 `DB.SetSchema` 方法，仅保留只读的 `DB.GetSchema() string` 方法。如需在运行时切换数据库，请统一使用并发安全的 `g.DB().Schema("...").Model("...")`、`Model.Schema("...")` 或多配置分组方式。
:::

### 4. 表名中直接指定数据库名称（跨库操作）

如果当前数据库配置的用户拥有跨库访问权限，可以直接在表名中携带数据库名称实现跨库查询，甚至跨库关联查询：

```go
// SELECT * FROM `order`.`order` o LEFT JOIN `user`.`user` u ON (o.uid=u.id) WHERE u.id=1 LIMIT 1
g.Model("order.order o").LeftJoin("user.user u", "o.uid=u.id").Where("u.id", 1).One()
```

## 相关方法说明

| 方法签名 | 说明 |
| --- | --- |
| `g.DB(name ...string) gdb.DB` | 根据配置分组名称获取对应的 `DB` 单例对象，不传参时使用 `default` 分组 |
| `DB.GetSchema() string` | 获取当前 `DB` 对象绑定的数据库（`Schema`）名称 |
| `DB.Schema(schema string) *gdb.Schema` | 创建并返回一个绑定到指定 `Schema` 的新对象，不影响原 `DB` 对象 |
| `Model.Schema(schema string) *gdb.Model` | 为当前 `Model` 链式操作指定目标 `Schema` |
| `Model.DB(db gdb.DB) *gdb.Model` | 为当前 `Model` 链式操作切换底层使用的 `DB` 对象 |
