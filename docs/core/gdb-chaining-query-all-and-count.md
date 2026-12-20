---
title: "ORM查询-AllAndCount"
url: "https://goframe.org/docs/core/gdb-chaining-query-all-and-count"
markdown_url: "https://goframe.org/docs/core/gdb-chaining-query-all-and-count.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "核心组件"
category: "核心组件 / 数据库ORM / ORM链式操作 / ORM链式操作-数据查询"
published: "2024-10-21"
updated: "2026-12-18"
description: "详细介绍GoFrame框架ORM组件中Model.AllAndCount方法的签名、执行流程与使用示例，涵盖useFieldForCount参数在单字段与多字段以及Distinct场景下的COUNT表达式生成规则、总数为0时的短路返回优化、自动忽略Limit/Page/Order以及结合PageCache实现独立分页缓存的最佳实践。"
keywords: ["GoFrame", "GoFrame框架", "ORM", "gdb", "AllAndCount", "Model.AllAndCount", "分页查询", "总数量查询", "useFieldForCount", "COUNT", "PageCache", "短路返回", "Limit", "Page", "数据查询"]
---

# ORM查询-AllAndCount

## 基本介绍

`AllAndCount` 方法从 `v2.5.0` 版本开始提供，用于在一次链式调用中同时获取数据记录列表（`Result`）及符合条件的总记录数（`totalCount`），常用于分页查询场景以简化代码逻辑。

### 方法定义

```go
// AllAndCount retrieves all records and the total count of records from the model.
// If useFieldForCount is true, it will use the fields specified in the model for counting;
// otherwise, it will use a constant value of 1 for counting.
// It returns the result as a slice of records, the total count of records, and an error if any.
func (m *Model) AllAndCount(useFieldForCount bool) (result Result, totalCount int, err error)
```

### 执行机制与 `useFieldForCount` 规则

1. **先执行 `Count()`，支持总数为 `0` 短路返回**：
   - 方法内部会克隆模型并优先执行 `Count()` 查询总数量；在执行 `Count()` 时会自动忽略 `Limit`、`Offset`、`Page` 以及 `Order` 子句。
   - 当 `totalCount == 0` 时，方法会**直接短路返回**（`nil, 0, nil`），不再发起第二次列表数据查询，从而节省一次数据库往返开销。
2. **`useFieldForCount` 计数表达式规则**：
   - 仅当 `useFieldForCount == true` **且**当前模型仅显式指定了**单个**字段表达式（`len(m.fields) == 1`，例如 `Fields("uid")`、`Fields("DISTINCT uid")` 或 `Fields("uid").Distinct()`）时，才会在 `COUNT(...)` 中使用该字段表达式。
   - 在其他所有情况（`useFieldForCount == false`、未调用 `Fields`、或通过 `Fields` 指定了多个字段如 `Fields("uid", "name")` / `Fields("uid, name")`）下，都会自动清空计数模型的字段列表并回退为 `SELECT COUNT(1)`，避免生成非法的 `COUNT(uid, name)` 或错误的 `COUNT(DISTINCT 1)`。

| 场景示例 | `useFieldForCount` | 实际生成的总数查询 SQL |
| --- | --- | --- |
| `Fields("uid", "name")` | `false` | `SELECT COUNT(1) FROM ...` |
| `Fields("uid", "name")` | `true` | `SELECT COUNT(1) FROM ...`（多字段自动回退） |
| `Fields("uid")` | `true` | ``SELECT COUNT(`uid`) FROM ...`` |
| `Fields("DISTINCT uid")` | `true` | `SELECT COUNT(DISTINCT uid) FROM ...` |
| `Fields("uid").Distinct()` | `true` | ``SELECT COUNT(DISTINCT `uid`) FROM ...`` |
| `Fields("uid").Distinct()` | `false` | `SELECT COUNT(1) FROM ...` |
| 未调用 `Fields` | `true` / `false` | `SELECT COUNT(1) FROM ...` |

3. **支持独立分页缓存 `PageCache`**：
   - 若链式调用了 `PageCache(countOption, dataOption)`，`AllAndCount` 会分别为总数查询与列表查询应用不同的缓存配置；详细用法请参考 [ORM查询-分页与分块查询](https://goframe.org/docs/core/gdb-chaining-query-page-chunk)。

## 使用示例

### 多字段分页查询

多字段场景下，推荐将 `useFieldForCount` 设为 `false`；即使设为 `true`，在多字段时也会自动安全回退为 `COUNT(1)`：

```go
// 1. 先执行总数查询：SELECT COUNT(1) FROM `user` WHERE `status`='deleted'
// 2. 若 count > 0 再执行数据查询：SELECT `uid`,`name` FROM `user` WHERE `status`='deleted' LIMIT 0,10
all, count, err := g.Model("user").
	Fields("uid", "name").
	Where("status", "deleted").
	Limit(0, 10).
	AllAndCount(false)

// 多字段下传入 true 同样自动回退为 COUNT(1)，避免生成非法的 COUNT(`uid`,`name`)
// 1. SELECT COUNT(1) FROM `user` WHERE `status`='deleted'
// 2. SELECT `uid`,`name` FROM `user` WHERE `status`='deleted' LIMIT 0,10
all, count, err = g.Model("user").
	Fields("uid", "name").
	Where("status", "deleted").
	Page(1, 10).
	AllAndCount(true)
```

### 单字段去重计数

当需要对单个去重字段统计总数并获取对应列表时，结合单个字段表达式与 `useFieldForCount = true`：

```go
// 1. SELECT COUNT(DISTINCT `uid`) FROM `user_order` WHERE `status`=1
// 2. SELECT DISTINCT `uid` FROM `user_order` WHERE `status`=1 LIMIT 0,10
all, count, err := g.Model("user_order").
	Fields("uid").
	Distinct().
	Where("status", 1).
	Page(1, 10).
	AllAndCount(true)

// 也可以直接在 Fields 中传入单字段去重表达式：
// 1. SELECT COUNT(DISTINCT uid) FROM `user_order` WHERE `status`=1
// 2. SELECT DISTINCT uid FROM `user_order` WHERE `status`=1 LIMIT 0,10
all, count, err = g.Model("user_order").
	Fields("DISTINCT uid").
	Where("status", 1).
	Page(1, 10).
	AllAndCount(true)
```

## 相关阅读

- [ORM查询-ScanAndCount](https://goframe.org/docs/core/gdb-chaining-query-scan-and-count)
- [ORM查询-分页与分块查询](https://goframe.org/docs/core/gdb-chaining-query-page-chunk)
- [ORM查询-常用查询方法](https://goframe.org/docs/core/gdb-chaining-query-all-one-array-value-count)
