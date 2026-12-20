---
title: "ORM查询-ScanAndCount"
url: "https://goframe.org/docs/core/gdb-chaining-query-scan-and-count"
markdown_url: "https://goframe.org/docs/core/gdb-chaining-query-scan-and-count.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "核心组件"
category: "核心组件 / 数据库ORM / ORM链式操作 / ORM链式操作-数据查询"
published: "2024-10-21"
updated: "2026-12-18"
description: "详细介绍GoFrame框架ORM组件中Model.ScanAndCount方法的定义、参数说明、分页查询示例与底层执行逻辑，包含先执行Count并在totalCount为0时自动跳过Scan的短路机制、useFieldForCount仅在单字段表达式生效的规则以及与Join和PageCache配合使用的最佳实践。"
keywords: ["GoFrame", "GoFrame框架", "ORM", "gdb", "ScanAndCount", "Model.ScanAndCount", "分页查询", "结构体映射", "总数量查询", "useFieldForCount", "短路返回", "PageCache", "Limit", "Page", "链式操作"]
---

# ORM查询-ScanAndCount

## 基本介绍

在分页查询场景中，传统写法通常需要先结合 `Limit`/`Page` 调用 `Scan` 查询当前页列表并映射到结构体切片，随后再去掉分页条件单独执行 `Count` 统计总数。从 `v2.5.0` 版本开始，`gdb` 提供了 `ScanAndCount` 方法，将总数统计与结果映射整合为一次链式调用，大幅简化分页查询逻辑。

### 方法定义

```go
// ScanAndCount scans a single record or record array that matches the given conditions and counts the total number
// of records that match those conditions.
func (m *Model) ScanAndCount(pointer any, totalCount *int, useFieldForCount bool) (err error)
```

**参数说明：**

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `pointer` | `any` | 目标接收对象的指针，支持 `*struct`、`**struct`、`*[]struct`、`*[]*struct`，规则与 `Scan` 一致。 |
| `totalCount` | `*int` | 用于接收总记录数的 `int` 指针（不能为 `nil`）。 |
| `useFieldForCount` | `bool` | 是否尝试在 `COUNT(...)` 中使用模型指定的查询字段；常规分页查询传 `false` 即可。 |

## 使用示例

### 传统写法与 `ScanAndCount` 对比

:::tip
以下业务方法示例来源于典型分层项目结构（`dao`/`do`/`entity`/`model`），用于演示 `ScanAndCount` 如何简化分页逻辑。
:::

使用传统的分页查询逻辑代码：

```go
// GetList 获取实例的用户列表。
func (s sUserInfo) GetList(ctx context.Context, in model.UserInfoGetListInput) (items []entity.UserInfo, total int, err error) {
	items = make([]entity.UserInfo, 0)
	orm := dao.UserInfo.Ctx(ctx).Where(do.UserInfo{
		ResourceId: in.ResourceId,
		Status:     in.Statuses,
	})
	err = orm.Order(in.OrderBy, in.OrderDirection).Limit(in.Offset, in.Limit).Scan(&items)
	if err != nil {
		return
	}
	total, err = orm.Count()
	return
}
```

使用 `ScanAndCount` 方法实现分页查询：

```go
// GetList 获取实例的用户列表。
func (s sUserInfo) GetList(ctx context.Context, in model.UserInfoGetListInput) (items []entity.UserInfo, total int, err error) {
	items = make([]entity.UserInfo, 0)
	err = dao.UserInfo.Ctx(ctx).Where(do.UserInfo{
		ResourceId: in.ResourceId,
		Status:     in.Statuses,
	}).
		Order(in.OrderBy, in.OrderDirection).
		Limit(in.Offset, in.Limit).
		ScanAndCount(&items, &total, false)
	return
}
```

### 结合 `Join` 多表分页查询

```go
type UserItem struct {
	Id       int
	Passport string
	Name     string
	Age      int
}

var (
	users []UserItem
	total int
)
// 1. SELECT COUNT(1) FROM `user` AS `u1` LEFT JOIN `user_detail` AS `u2` ON (u2.id=u1.id) WHERE u1.id < 100
// 2. SELECT u1.passport,u1.id,u2.name,u2.age FROM `user` AS `u1` LEFT JOIN `user_detail` AS `u2` ON (u2.id=u1.id) WHERE u1.id < 100 LIMIT 0,10
err := g.Model("user").As("u1").
	LeftJoin("user_detail", "u2", "u2.id=u1.id").
	Fields("u1.passport,u1.id,u2.name,u2.age").
	Where("u1.id < ?", 100).
	Page(1, 10).
	ScanAndCount(&users, &total, false)
```

## 执行机制与注意事项

- **适用场景**：仅用于需要同时查询数据列表和总记录数的场景（通常是分页列表查询）。
- **先统计总数，总数为 `0` 时自动短路**：`ScanAndCount` 内部会先克隆模型执行 `Count()`（自动忽略 `Limit`/`Offset`/`Page` 与 `Order`）。当 `*totalCount == 0` 时，会**直接短路返回**，跳过后续的 `Scan` 查询，避免无意义的数据库查询。
- **`useFieldForCount` 生效规则**：
  - 仅当 `useFieldForCount == true` **且**显式指定了**单个**字段表达式（`len(m.fields) == 1`，例如 `Fields("uid")`、`Fields("DISTINCT uid")` 或 `Fields("uid").Distinct()`）时，才会在 `COUNT(...)` 中使用该字段表达式。
  - 当 `useFieldForCount == false`、指定了多个字段（例如 `Fields("id, name")`、`Fields("u1.*, u2.name")`），或者未调用 `Fields`（由 `Scan` 自动根据结构体字段推导）时，均会自动清空计数模型的字段列表并回退执行 `SELECT COUNT(1)`，不会生成非法的 `COUNT(col1, col2)` 或错误的 `COUNT(DISTINCT 1)`。
- **独立分页缓存**：若需为总数查询与列表查询分别设置缓存过期时间或键名，可链式配合 `PageCache(countOption, dataOption)` 使用，详见 [ORM查询-分页与分块查询](https://goframe.org/docs/core/gdb-chaining-query-page-chunk)。

## 相关阅读

- [ORM查询-AllAndCount](https://goframe.org/docs/core/gdb-chaining-query-all-and-count)
- [ORM查询-Scan映射](https://goframe.org/docs/core/gdb-chaining-query-scan)
- [ORM查询-分页与分块查询](https://goframe.org/docs/core/gdb-chaining-query-page-chunk)
- [ORM查询-Join查询](https://goframe.org/docs/core/gdb-chaining-query-join)
