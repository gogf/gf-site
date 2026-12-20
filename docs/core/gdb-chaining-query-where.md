---
title: "ORM查询-Where条件"
url: "https://goframe.org/docs/core/gdb-chaining-query-where"
markdown_url: "https://goframe.org/docs/core/gdb-chaining-query-where.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "核心组件"
category: "核心组件 / 数据库ORM / ORM链式操作 / ORM链式操作-数据查询"
published: "2024-10-21"
updated: "2026-12-18"
description: "全面介绍GoFrame框架ORM组件的Where条件查询体系，涵盖Where、WhereOr、Wheref、WhereOrf、WhereNot、WherePri、全套WherePrefix与WhereOrPrefix前缀条件方法、WhereBuilder复杂条件构建与Build方法、WhereExists/WhereNotExists子查询、gdb.Raw原始SQL引用以及空切片OmitEmpty过滤注意事项。"
keywords: ["GoFrame", "GoFrame框架", "ORM", "gdb", "Where条件", "WhereOr", "Wheref", "WhereOrf", "WherePri", "WhereNot", "WherePrefix", "WhereOrPrefix", "WhereBuilder", "WhereExists", "WhereNotExists", "gdb.Raw", "OmitEmpty", "条件查询", "数据库查询"]
---

# ORM查询-Where条件

## 方法总览

`ORM` 组件提供了丰富的条件查询方法，支持 `string`、`map`、`slice`、`struct`/`*struct` 以及 `*WhereBuilder` 等多种数据类型输入。完整接口列表也可参考 GoDoc 文档：[https://pkg.go.dev/github.com/gogf/gf/v2/database/gdb#Model](https://pkg.go.dev/github.com/gogf/gf/v2/database/gdb#Model)。

### `Where` 系列方法（`AND` 条件）

```go
func (m *Model) Where(where any, args ...any) *Model
func (m *Model) Wheref(format string, args ...any) *Model
func (m *Model) WherePri(where any, args ...any) *Model
func (m *Model) WhereLT(column string, value any) *Model
func (m *Model) WhereLTE(column string, value any) *Model
func (m *Model) WhereGT(column string, value any) *Model
func (m *Model) WhereGTE(column string, value any) *Model
func (m *Model) WhereBetween(column string, min, max any) *Model
func (m *Model) WhereLike(column string, like string) *Model
func (m *Model) WhereIn(column string, in any) *Model
func (m *Model) WhereNull(columns ...string) *Model

func (m *Model) WhereNot(column string, value any) *Model
func (m *Model) WhereNotBetween(column string, min, max any) *Model
func (m *Model) WhereNotLike(column string, like any) *Model
func (m *Model) WhereNotIn(column string, in any) *Model
func (m *Model) WhereNotNull(columns ...string) *Model

func (m *Model) WhereExists(subQuery *Model) *Model
func (m *Model) WhereNotExists(subQuery *Model) *Model
```

### `WhereOr` 系列方法（`OR` 条件）

```go
func (m *Model) WhereOr(where any, args ...any) *Model
func (m *Model) WhereOrf(format string, args ...any) *Model
func (m *Model) WhereOrLT(column string, value any) *Model
func (m *Model) WhereOrLTE(column string, value any) *Model
func (m *Model) WhereOrGT(column string, value any) *Model
func (m *Model) WhereOrGTE(column string, value any) *Model
func (m *Model) WhereOrBetween(column string, min, max any) *Model
func (m *Model) WhereOrLike(column string, like any) *Model
func (m *Model) WhereOrIn(column string, in any) *Model
func (m *Model) WhereOrNull(columns ...string) *Model

func (m *Model) WhereOrNot(column string, value any) *Model
func (m *Model) WhereOrNotBetween(column string, min, max any) *Model
func (m *Model) WhereOrNotLike(column string, like any) *Model
func (m *Model) WhereOrNotIn(column string, in any) *Model
func (m *Model) WhereOrNotNull(columns ...string) *Model
```

### `WherePrefix` 与 `WhereOrPrefix` 系列方法（带表/别名前缀条件）

在多表 `Join` 查询中，可通过 `WherePrefix*` 与 `WhereOrPrefix*` 为条件字段统一添加表名或别名前缀：

```go
// AND 前缀条件
func (m *Model) WherePrefix(prefix string, where any, args ...any) *Model
func (m *Model) WherePrefixLT(prefix string, column string, value any) *Model
func (m *Model) WherePrefixLTE(prefix string, column string, value any) *Model
func (m *Model) WherePrefixGT(prefix string, column string, value any) *Model
func (m *Model) WherePrefixGTE(prefix string, column string, value any) *Model
func (m *Model) WherePrefixBetween(prefix string, column string, min, max any) *Model
func (m *Model) WherePrefixLike(prefix string, column string, like any) *Model
func (m *Model) WherePrefixIn(prefix string, column string, in any) *Model
func (m *Model) WherePrefixNull(prefix string, columns ...string) *Model
func (m *Model) WherePrefixNot(prefix string, column string, value any) *Model
func (m *Model) WherePrefixNotBetween(prefix string, column string, min, max any) *Model
func (m *Model) WherePrefixNotLike(prefix string, column string, like any) *Model
func (m *Model) WherePrefixNotIn(prefix string, column string, in any) *Model
func (m *Model) WherePrefixNotNull(prefix string, columns ...string) *Model

// OR 前缀条件
func (m *Model) WhereOrPrefix(prefix string, where any, args ...any) *Model
func (m *Model) WhereOrPrefixLT(prefix string, column string, value any) *Model
func (m *Model) WhereOrPrefixLTE(prefix string, column string, value any) *Model
func (m *Model) WhereOrPrefixGT(prefix string, column string, value any) *Model
func (m *Model) WhereOrPrefixGTE(prefix string, column string, value any) *Model
func (m *Model) WhereOrPrefixBetween(prefix string, column string, min, max any) *Model
func (m *Model) WhereOrPrefixLike(prefix string, column string, like any) *Model
func (m *Model) WhereOrPrefixIn(prefix string, column string, in any) *Model
func (m *Model) WhereOrPrefixNull(prefix string, columns ...string) *Model
func (m *Model) WhereOrPrefixNot(prefix string, column string, value any) *Model
func (m *Model) WhereOrPrefixNotBetween(prefix string, column string, min, max any) *Model
func (m *Model) WhereOrPrefixNotLike(prefix string, column string, like any) *Model
func (m *Model) WhereOrPrefixNotIn(prefix string, column string, in any) *Model
func (m *Model) WhereOrPrefixNotNull(prefix string, columns ...string) *Model
```

:::tip
`WhereBuilder` 上同样提供上述全部 `Where*`、`WhereOr*`、`WherePrefix*`、`WhereOrPrefix*` 以及 `WhereExists`/`WhereNotExists` 方法（返回 `*WhereBuilder`），便于在复杂条件分组中自由组合。
:::

下面我们对常用条件方法做详细介绍，其余变体方法用法类似。

## `Where/WhereOr` 查询条件

### 基本介绍

这两个方法用于传递查询条件参数，支持的参数为任意的 `string`/`map`/`slice`/`struct`/`*struct` 以及 `*WhereBuilder` 类型。

`Where` 条件参数推荐使用字符串参数传递方式（并使用 `?` 占位符预处理），因为 `map` 作为查询参数无法保证键的遍历顺序，而在组合索引等场景下，条件顺序可能影响数据库执行计划与调试可读性。

当使用多个 `Where` 方法连接查询条件时，多个条件之间使用 `AND` 进行连接；使用 `WhereOr` 时则通过 `OR` 连接。此外，当存在多个查询条件时，`gdb` 会默认将多个条件分别使用 `()` 符号进行包含，以安全支持条件分组。

使用示例：

```go
// WHERE `uid`=1
g.Model("user").Where("uid=1")
g.Model("user").Where("uid", 1)
g.Model("user").Where("uid=?", 1)
g.Model("user").Where(g.Map{"uid": 1})

// WHERE `uid` <= 1000 AND `age` >= 18
g.Model("user").Where(g.Map{
	"uid <=": 1000,
	"age >=": 18,
})

// WHERE (`uid` <= 1000) AND (`age` >= 18)
g.Model("user").Where("uid <=?", 1000).Where("age >=?", 18)

// WHERE `level`=1 OR `money`>=1000000
g.Model("user").Where("level=? OR money >=?", 1, 1000000)

// WHERE (`level`=1) OR (`money`>=1000000)
g.Model("user").Where("level", 1).WhereOr("money >=", 1000000)

// WHERE `uid` IN(1,2,3)
g.Model("user").Where("uid IN(?)", g.Slice{1, 2, 3})

// WHERE `status` != 'deleted'
g.Model("user").WhereNot("status", "deleted")
```

使用 `struct` 参数的示例，其中 `orm` 标签用于指定 `struct` 属性与表字段的映射关系：

```go
type Condition struct {
	Sex int `orm:"sex"`
	Age int `orm:"age"`
}
// WHERE `sex`=1 AND `age`=18
g.Model("user").Where(Condition{Sex: 1, Age: 18}).All()
```

### 使用示例

`Where + string`，条件参数使用字符串和预处理：

```go
// 查询多条记录并使用 Limit 分页
// SELECT * FROM `user` WHERE uid > 1 LIMIT 0,10
g.Model("user").Where("uid > ?", 1).Limit(0, 10).All()

// 使用 Fields 方法查询指定字段；未指定时默认查询 *
// SELECT `uid`,`name` FROM `user` WHERE uid > 1 LIMIT 0,10
g.Model("user").Fields("uid,name").Where("uid > ?", 1).Limit(0, 10).All()

// 支持多种 Where 条件参数类型
// SELECT * FROM `user` WHERE `uid`=1 LIMIT 1
g.Model("user").Where("uid=1").One()
g.Model("user").Where("uid", 1).One()
g.Model("user").Where("uid=?", 1).One()

// SELECT * FROM `user` WHERE (`uid`=1) AND (`name`='john') LIMIT 1
g.Model("user").Where("uid", 1).Where("name", "john").One()
g.Model("user").Where("uid=?", 1).Where("name=?", "john").One()

// SELECT * FROM `user` WHERE (`uid`=1) OR (`name`='john') LIMIT 1
g.Model("user").Where("uid=?", 1).WhereOr("name=?", "john").One()
```

`Where + slice`，预处理参数可直接通过 `slice` 参数给定：

```go
// SELECT * FROM `user` WHERE age>18 AND name like '%john%'
g.Model("user").Where("age>? AND name like ?", g.Slice{18, "%john%"}).All()

// SELECT * FROM `user` WHERE status=1
g.Model("user").Where("status=?", g.Slice{1}).All()
```

`Where + map`，条件参数使用任意 `map` 类型传递：

```go
// SELECT * FROM `user` WHERE `uid`=1 AND `name`='john' LIMIT 1
g.Model("user").Where(g.Map{"uid": 1, "name": "john"}).One()

// SELECT * FROM `user` WHERE `uid`=1 AND `age`>18 LIMIT 1
g.Model("user").Where(g.Map{"uid": 1, "age>": 18}).One()
```

`Where + struct/*struct`，`struct` 标签支持 `orm`/`json`，映射属性到字段名称关系：

```go
type User struct {
	Id       int    `json:"uid"`
	UserName string `orm:"name"`
}
// SELECT * FROM `user` WHERE `uid`=1 AND `name`='john' LIMIT 1
g.Model("user").Where(User{Id: 1, UserName: "john"}).One()

// SELECT * FROM `user` WHERE `uid`=1 LIMIT 1
g.Model("user").Where(&User{Id: 1}).One()
```

较为复杂的 `map` 组合查询示例：

```go
condition := g.Map{
	"title like ?":         "%九寨%",
	"online":               1,
	"hits between ? and ?": g.Slice{1, 10},
	"exp > 0":              nil,
	"category":             g.Slice{100, 200},
}
// SELECT * FROM `article` WHERE title like '%九寨%' AND `online`=1 AND hits between 1 and 10 AND exp > 0 AND `category` IN(100,200)
g.Model("article").Where(condition).All()
```

## `Wheref` 与 `WhereOrf` 格式化条件字符串

在某些场景下，需要结合 `fmt.Sprintf` 拼接动态列名等条件模板，同时使用 `?` 占位符绑定外部变量（切勿直接把用户输入通过 `%s` 拼接进 SQL，以避免 SQL 注入）。`Wheref` 与 `WhereOrf` 将 `fmt.Sprintf` 与参数预处理合二为一：

- `args` 中前 `len(args) - count("?")` 个参数用于 `fmt.Sprintf` 格式化 `format` 字符串；
- 剩余尾部参数依次绑定到条件字符串中的 `?` 预处理占位符。

使用示例：

```go
// 仅含 ? 占位符：WHERE score > 100 and status in('succeeded','completed')
g.Model("order").Wheref(`score > ? and status in (?)`, 100, g.Slice{"succeeded", "completed"}).All()

// 同时包含 fmt 格式化占位符（用于列名）和 ? 预处理占位符（用于值）：
// WHERE (`score` > 100) OR (`status` = 'vip')
g.Model("order").
	Wheref("`%s` > ?", "score", 100).
	WhereOrf("`%s` = ?", "status", "vip").
	All()
```

## `WherePri` 支持主键的查询条件

`WherePri` 方法的功能同 `Where`，但提供了对表主键的智能识别，常用于根据主键的便捷数据查询。假如 `user` 表的主键为 `uid`，`Where` 与 `WherePri` 的区别如下：

```go
// WHERE `uid`=1
g.Model("user").Where("uid", 1).One()
g.Model("user").WherePri(1).One()

// WHERE `uid` IN(1,2,3)
g.Model("user").Where("uid", g.Slice{1, 2, 3}).All()
g.Model("user").WherePri(g.Slice{1, 2, 3}).All()
```

当使用 `WherePri` 方法且仅给定单一的基本类型参数或者 `slice` 类型参数时，将会自动识别为主键的查询条件值。

## `WherePrefix/WhereOrPrefix` 带前缀条件查询

在多表 `Join` 联表查询中，不同表可能存在同名字段（如 `id`、`status`、`created_at`）。`WherePrefix*` 与 `WhereOrPrefix*` 系列方法会自动为条件中的字段加上指定的表名或别名前缀，既支持单字段快捷方法（如 `WherePrefixLTE`、`WherePrefixIn`），也支持直接传入 `map` 或 `struct`/`do` 对象。

```go
// SELECT `u`.*,`ud`.`site` FROM `user` AS `u`
// LEFT JOIN `user_detail` AS `ud` ON (ud.uid=u.id)
// WHERE (`u`.`status`=1) AND (`ud`.`city`='Beijing') OR (`ud`.`level` >= 3)
all, err := g.Model("user", "u").
	LeftJoin("user_detail", "ud", "ud.uid=u.id").
	Fields("u.*,ud.site").
	WherePrefix("u", "status", 1).
	WherePrefix("ud", g.Map{"city": "Beijing"}).
	WhereOrPrefixGTE("ud", "level", 3).
	All()
```

更多结合 `dao` 与 `Join` 的前缀条件示例，请参考 [ORM查询-Join查询](https://goframe.org/docs/core/gdb-chaining-query-join)。

## `WhereBuilder` 复杂条件组合

`WhereBuilder` 用于组合生成带括号分组的复杂 `Where` 条件，并且本身是链式安全的（每次链式调用都会自动克隆内部条件列表，不会相互污染）。

### 方法定义

```go
// Builder creates and returns a WhereBuilder. Please note that the builder is chain-safe.
func (m *Model) Builder() *WhereBuilder

// Clone clones and returns a WhereBuilder that is a copy of current one.
func (b *WhereBuilder) Clone() *WhereBuilder

// Build builds current WhereBuilder and returns the condition string and parameters.
func (b *WhereBuilder) Build() (conditionWhere string, conditionArgs []any)
```

### 使用示例

将 `WhereBuilder` 直接传入 `Model.Where` / `Model.WhereOr` 实现嵌套分组条件：

```go
// SELECT * FROM `user` WHERE (`id`=1) AND (`address`='USA') AND (`status`='active' OR `status`='pending')
m := g.Model("user")
all, err := m.Where("id", 1).Where("address", "USA").Where(
	m.Builder().Where("status", "active").WhereOr("status", "pending"),
).All()
```

也可以调用 `Build()` 方法直接获取构建出的条件 SQL 字符串与预处理参数切片（常用于调试、日志记录或手动拼接复杂 SQL）：

```go
m := g.Model("user")
builder := m.Builder().
	Where("status", "active").
	WhereOr("status", "pending")

conditionWhere, conditionArgs := builder.Build()
// conditionWhere: (`status`=?) OR (`status`=?)
// conditionArgs:  []any{"active", "pending"}
```

## `WhereExists/WhereNotExists` 子查询条件

### 基本介绍

`WhereExists` 和 `WhereNotExists` 方法用于创建 `EXISTS` 和 `NOT EXISTS` 子查询条件，接收一个 `*Model` 作为子查询。`Model` 与 `WhereBuilder` 均提供这两个方法：

```go
func (m *Model) WhereExists(subQuery *Model) *Model
func (m *Model) WhereNotExists(subQuery *Model) *Model

func (b *WhereBuilder) WhereExists(subQuery *Model) *WhereBuilder
func (b *WhereBuilder) WhereNotExists(subQuery *Model) *WhereBuilder
```

`EXISTS` 子查询用于检查子查询是否返回至少一行记录，若返回至少一行则条件为真，否则为假；`NOT EXISTS` 则相反，当子查询不返回任何行时条件为真。

这两个方法特别适合于以下场景：

1. 检查主表记录是否在关联表中存在对应记录。
2. 查找满足或不满足复杂子条件的记录。
3. 在只需要判断存在性、无需返回关联表字段时替代复杂的 `JOIN` 查询，避免产生重复行并提升查询性能。

### 使用示例

#### 基本用法

```go
// 查询存在关联订单的用户
// SELECT * FROM `user` WHERE EXISTS (SELECT 1 FROM `order` WHERE order.user_id = user.id)
subQuery := g.Model("order").Fields("1").Where("order.user_id = user.id")
users, err := g.Model("user").WhereExists(subQuery).All()
```

#### 使用表别名

```go
// 查询没有任何订单的用户
// SELECT * FROM `user` u WHERE NOT EXISTS (SELECT `id` FROM `order` WHERE user_id = u.id)
subQuery := g.Model("order").Fields("id").Where("user_id = u.id")
users, err := g.Model("user u").WhereNotExists(subQuery).All()
```

#### 与其他条件组合

```go
// 查询活跃状态且有订单的用户
// SELECT * FROM `user` WHERE (`status`='active') AND (EXISTS (SELECT `id` FROM `order` WHERE user_id = user.id))
subQuery := g.Model("order").Fields("id").Where("user_id = user.id")
users, err := g.Model("user").Where("status", "active").WhereExists(subQuery).All()
```

#### 复杂子查询

```go
// 查询有未完成订单的 VIP 用户
// SELECT * FROM `user` u WHERE (`vip`=1) AND (EXISTS (SELECT `id` FROM `order` WHERE (user_id = u.id) AND (`status`='pending')))
subQuery := g.Model("order").Fields("id").Where("user_id = u.id").Where("status", "pending")
users, err := g.Model("user u").Where("vip", 1).WhereExists(subQuery).All()
```

#### 使用 `gdb.Raw` 引用外部查询字段

在子查询的 `?` 占位符中引用外部查询字段或原始 SQL 表达式时，应使用 `gdb.Raw(...)` 进行类型转换（`type Raw string`），`gdb` 会将其直接嵌入 SQL 语句而不作为绑定字符串参数：

```go
import (
	"github.com/gogf/gf/v2/database/gdb"
	"github.com/gogf/gf/v2/frame/g"
)

// 查询存在同名商品的分类
// SELECT * FROM `category` WHERE EXISTS (SELECT `id` FROM `product` WHERE name = category.name)
subQuery := g.Model("product").Fields("id").Where("name = ?", gdb.Raw("category.name"))
categories, err := g.Model("category").WhereExists(subQuery).All()
```

:::warning
请区分 `gdb.Raw(...)` 与 `db.Raw(...)`：
- `gdb.Raw("category.name")` 是原始 SQL 字符串类型转换（`gdb.Raw`），用于将字段名或表达式原样插入 SQL（生成 `WHERE name = category.name`）。
- `db.Raw(rawSql, args...)` 返回的是基于原始 SQL 的 `*gdb.Model`，若将其作为 `?` 参数传入 `Where`，会被当作子查询并自动包裹括号（生成 `WHERE name = (category.name)`），因此引用外部列时应使用 `gdb.Raw(...)`。
:::

## 注意事项：空数组条件引发的 `0=1` 条件

我们来看以下示例：

`SQL1`：

```go
m := g.Model("auth")
m.Where("status", g.Slice{"permitted", "inherited"}).Where("uid", 1).All()
// SELECT * FROM `auth` WHERE (`status` IN('permitted','inherited')) AND (`uid`=1)
```

`SQL2`：

```go
m := g.Model("auth")
m.Where("status", g.Slice{}).Where("uid", 1).All()
// SELECT * FROM `auth` WHERE (0=1) AND (`uid`=1)
```

可以看到，当给定的切片条件为空切片时，生成的 `SQL` 出现了 `0=1` 的恒假条件，这是出于安全考虑的设计：

在开发者没有显式声明允许过滤空数组条件时，`ORM` 不会自动忽略空切片条件，以避免程序逻辑在空集合下意外绕过 `SQL` 限制条件，从而查出全表数据或误更新/删除数据。如果开发者确认空条件应当被忽略，可以显式调用 `OmitEmpty()` 或 `OmitEmptyWhere()` 方法执行空条件过滤：

```go
m := g.Model("auth")
m.Where("status", g.Slice{}).Where("uid", 1).OmitEmpty().All()
// SELECT * FROM `auth` WHERE `uid`=1
```

## 相关阅读

- [ORM查询-子查询特性](https://goframe.org/docs/core/gdb-chaining-query-sub-query)
- [ORM查询-Join查询](https://goframe.org/docs/core/gdb-chaining-query-join)
- [ORM查询-常用查询方法](https://goframe.org/docs/core/gdb-chaining-query-all-one-array-value-count)
