---
title: "ORM查询-Join查询"
url: "https://goframe.org/docs/core/gdb-chaining-query-join"
markdown_url: "https://goframe.org/docs/core/gdb-chaining-query-join.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "核心组件"
category: "核心组件 / 数据库ORM / ORM链式操作 / ORM链式操作-数据查询"
published: "2024-10-21"
updated: "2026-12-18"
description: "全面介绍GoFrame框架ORM组件中的Join联表查询能力，涵盖LeftJoin/RightJoin/InnerJoin、自定义表别名、子查询联表、同名字段关联JoinOnField、自定义操作符关联JoinOnFields、v2.10.6新增的Join场景FieldsEx与FieldsExPrefix字段排除特性以及结合dao和WherePrefix的实战示例。"
keywords: ["GoFrame", "GoFrame框架", "ORM", "gdb", "Join查询", "LeftJoin", "RightJoin", "InnerJoin", "LeftJoinOnField", "LeftJoinOnFields", "FieldsPrefix", "FieldsEx", "FieldsExPrefix", "子查询联表", "表别名", "关联查询", "DAO"]
---

# ORM查询-Join查询

## `*Join` 系列方法

`gdb` 提供了常用的多表联查方法：

1. `LeftJoin`：左关联查询（`LEFT JOIN`）。
2. `RightJoin`：右关联查询（`RIGHT JOIN`）。
3. `InnerJoin`：内关联查询（`INNER JOIN`）。

### 方法定义

```go
func (m *Model) LeftJoin(tableOrSubQueryAndJoinConditions ...string) *Model
func (m *Model) RightJoin(tableOrSubQueryAndJoinConditions ...string) *Model
func (m *Model) InnerJoin(tableOrSubQueryAndJoinConditions ...string) *Model
```

:::note
在数据量较大、并发请求量较高的业务场景中，不建议过度依赖数据库层面的 `Join` 联表查询，否则容易产生性能瓶颈并增加维护复杂度，建议仅在确有必要时使用。
此外，您也可以参考 [模型关联-动态关联-ScanList](https://goframe.org/docs/core/gdb-chaining-relation-scan-list) 章节，让数据库专注于单表存储与简单查询，通过 `ORM` 在代码层面完成数据聚合。
:::

### 使用示例

```go
// 查询符合条件的单条记录（第一条）
// SELECT u.*,ud.site FROM `user` u LEFT JOIN `user_detail` ud ON (u.uid=ud.uid) WHERE `u`.`uid`=1 LIMIT 1
one, err := g.Model("user u").LeftJoin("user_detail ud", "u.uid=ud.uid").Fields("u.*,ud.site").Where("u.uid", 1).One()

// 查询指定字段值
// SELECT ud.site FROM `user` u RIGHT JOIN `user_detail` ud ON (u.uid=ud.uid) WHERE `u`.`uid`=1 LIMIT 1
val, err := g.Model("user u").RightJoin("user_detail ud", "u.uid=ud.uid").Fields("ud.site").Where("u.uid", 1).Value()

// 分组及排序
// SELECT u.*,ud.city FROM `user` u INNER JOIN `user_detail` ud ON (u.uid=ud.uid) GROUP BY city ORDER BY register_time asc
all, err := g.Model("user u").InnerJoin("user_detail ud", "u.uid=ud.uid").Fields("u.*,ud.city").Group("city").Order("register_time asc").All()

// 不使用 JOIN 关键字的逗号联表查询
// SELECT u.*,ud.city FROM `user` u,`user_detail` ud WHERE u.uid=ud.uid
all, err = g.Model("user u,user_detail ud").Where("u.uid=ud.uid").Fields("u.*,ud.city").All()
```

## 自定义数据表别名

支持通过 `Model(table, alias)`、`As(alias)` 以及 `*Join(table, alias, onCondition)` 指定数据表别名：

```go
// SELECT * FROM `user` AS `u` LEFT JOIN `user_detail` AS `ud` ON (ud.id=u.id) WHERE `u`.`id`=1 LIMIT 1
one, err := g.Model("user", "u").LeftJoin("user_detail", "ud", "ud.id=u.id").Where("u.id", 1).One()

// 使用 As() 指定主表别名
// SELECT * FROM `user` AS u LEFT JOIN `user_detail` AS `ud` ON (ud.id=u.id) WHERE `u`.`id`=1 LIMIT 1
one, err = g.Model("user").As("u").LeftJoin("user_detail", "ud", "ud.id=u.id").Where("u.id", 1).One()
```

## 子查询联表

`LeftJoin`、`RightJoin`、`InnerJoin` 的第一个参数支持直接传入 `SELECT ...`（不区分大小写，可带或不带外层括号）作为联表子查询。`gdb` 会自动识别子查询并补全外层括号，配合第二个参数（子查询别名）和第三个参数（`ON` 关联条件）使用：

```go
// SELECT u.*,o.order_cnt
// FROM `user` AS `u`
// LEFT JOIN (SELECT uid, COUNT(1) AS order_cnt FROM `order` GROUP BY uid) AS `o` ON (o.uid=u.id)
// WHERE `u`.`status`=1
all, err := g.Model("user", "u").
	LeftJoin("SELECT uid, COUNT(1) AS order_cnt FROM `order` GROUP BY uid", "o", "o.uid=u.id").
	Fields("u.*,o.order_cnt").
	Where("u.status", 1).
	All()
```

:::warning
将子查询字符串直接传入 `*Join` 时，**切勿直接拼接不可信的用户输入**，以避免 SQL 注入风险。如果子查询包含动态参数，请使用 `Model("? AS a, ? AS b", subModel1, subModel2)` 等参数化子查询写法，详见 [ORM查询-子查询特性](https://goframe.org/docs/core/gdb-chaining-query-sub-query)。
:::

## `*JoinOnField` 系列方法

当主表与关联表通过**同名字段**进行等值关联（如两张表均使用 `user_id` 或 `resource_id`）时，可使用 `*JoinOnField` 系列方法简化关联条件，无需手动拼接 `tableA.field = tableB.field`。

### 方法定义

```go
func (m *Model) LeftJoinOnField(table, field string) *Model
func (m *Model) RightJoinOnField(table, field string) *Model
func (m *Model) InnerJoinOnField(table, field string) *Model
```

### 使用示例

```go
// SELECT `order`.*,`user`.`name` FROM `order` LEFT JOIN `user` ON (`order`.`user_id`=`user`.`user_id`) WHERE `order`.`id`=1 LIMIT 1
one, err := g.Model("order").
	LeftJoinOnField("user", "user_id").
	Fields("order.*,user.name").
	WherePrefix("order", "id", 1).
	One()

// SELECT `order`.*,`product`.`title` FROM `order` INNER JOIN `product` ON (`order`.`product_id`=`product`.`product_id`)
all, err := g.Model("order").
	InnerJoinOnField("product", "product_id").
	Fields("order.*,product.title").
	All()
```

## `*JoinOnFields` 系列方法

当主表与关联表的关联字段名不同，或需要使用非等值比较操作符（如 `>`、`<`、`>=`）时，可使用 `*JoinOnFields` 系列方法显式指定主表字段、操作符与关联表字段。

### 方法定义

```go
func (m *Model) LeftJoinOnFields(table, firstField, operator, secondField string) *Model
func (m *Model) RightJoinOnFields(table, firstField, operator, secondField string) *Model
func (m *Model) InnerJoinOnFields(table, firstField, operator, secondField string) *Model
```

### 使用示例

```go
// 查询符合条件的单条记录（第一条）
// SELECT user.*,user_detail.address FROM `user` LEFT JOIN `user_detail` ON (`user`.`id` = `user_detail`.`uid`) WHERE `user`.`id`=1 LIMIT 1
one, err := g.Model("user").
	LeftJoinOnFields("user_detail", "id", "=", "uid").
	Fields("user.*,user_detail.address").
	WherePrefix("user", "id", 1).
	One()

// 查询多条记录
// SELECT user.*,user_detail.address FROM `user` RIGHT JOIN `user_detail` ON (`user`.`id` = `user_detail`.`uid`)
all, err := g.Model("user").
	RightJoinOnFields("user_detail", "id", "=", "uid").
	Fields("user.*,user_detail.address").
	All()
```

## `Join` 查询的字段选择与排除（`FieldsPrefix` / `FieldsEx` / `FieldsExPrefix`）

### 方法定义

```go
// 按表名或别名添加带前缀的查询字段
func (m *Model) FieldsPrefix(prefixOrAlias string, fieldNamesOrMapStruct ...any) *Model

// 排除字段（在 Join 查询中作用于主表）
func (m *Model) FieldsEx(fieldNamesOrMapStruct ...any) *Model

// 按表名或别名排除指定表的字段（可独立用于 Join 查询，也可与 FieldsPrefix 组合使用）
func (m *Model) FieldsExPrefix(prefixOrAlias string, fieldNamesOrMapStruct ...any) *Model
```

### 在 `Join` 中使用 `FieldsEx` 与 `FieldsExPrefix`

从 `GoFrame v2.10.6` 开始，`Join` 查询支持在**未显式调用 `Fields`/`FieldsPrefix`** 的情况下直接使用 `FieldsEx` 和 `FieldsExPrefix` 排除指定字段：

- 框架会自动获取主表及各个关联表的元数据字段列表，并按顺序展开为带表名或别名前缀的完整列清单（如 `` `u`.`id`,`u`.`name`,`ud`.`site` ``），同时跳过被排除的字段。
- **`FieldsEx(...)`**：不带前缀的排除字段默认作用于**主表**。
- **`FieldsExPrefix(prefixOrAlias, fields...)`**：按表别名（如 `"u"`、`"ud"`）、表名（支持带或不带数据库配置表前缀，如 `"user"` 或 `"gf_user"`）或带库名的限定表名（如 `"test.user"`）排除对应表的字段；在 `Oracle` / 达梦（`DM`）等会自动折叠标识符大小写的数据库中同样自动兼容。
- **子查询联表**：对于带别名的关联子查询，由于无法通过表元数据获取其列定义，框架会自动为其生成 `alias.*`。

#### 示例 1：带表别名的 `FieldsEx` 与 `FieldsExPrefix`

假设 `user` 表有 `id, name, password, salt` 列，`user_detail` 表有 `id, uid, address, site` 列：

```go
// SELECT `u`.`id`,`u`.`name`,`ud`.`address`,`ud`.`site`
// FROM `user` AS `u`
// LEFT JOIN `user_detail` AS `ud` ON (ud.uid=u.id)
// WHERE `u`.`id`=1
all, err := g.Model("user", "u").
	LeftJoin("user_detail", "ud", "ud.uid=u.id").
	FieldsEx("password", "salt").        // 排除主表 u 的 password、salt 字段
	FieldsExPrefix("ud", "id", "uid").   // 排除关联表 ud 的 id、uid 字段
	Where("u.id", 1).
	All()
```

#### 示例 2：无别名 `LeftJoinOnField` 与 `FieldsExPrefix`

```go
// SELECT `user`.`id`,`user`.`name`,`user_detail`.`address`,`user_detail`.`site`
// FROM `user`
// LEFT JOIN `user_detail` ON (`user`.`uid`=`user_detail`.`uid`)
// WHERE `user`.`id`=1
all, err := g.Model("user").
	LeftJoinOnField("user_detail", "uid").
	FieldsExPrefix("user", "password", "salt").
	FieldsExPrefix("user_detail", "id", "uid").
	WherePrefix("user", "id", 1).
	All()
```

#### 示例 3：内联别名与 `As()` 别名

```go
// 支持表名字符串中的内联别名（如 "user u"、"user_detail AS ud"）
all, err := g.Model("user u").
	LeftJoin("user_detail AS ud", "ud.uid=u.id").
	FieldsEx("password", "salt").
	FieldsExPrefix("ud", "id", "uid").
	Where("u.id", 1).
	All()

// 也支持使用 As() 指定主表或带 ON 条件的关联表别名
all, err = g.Model("user").As("u").
	LeftJoin("user_detail", "ud.uid=u.id").As("ud").
	FieldsExPrefix("u", "password", "salt").
	FieldsExPrefix("ud", "id", "uid").
	Where("u.id", 1).
	All()
```

:::warning
使用 `Join` + `FieldsEx`/`FieldsExPrefix` 时请注意以下边界条件：
1. 不支持对**无别名的关联子查询**或**逗号分隔多表模型**（如 `Model("user u, user_detail ud")`）自动展开字段，这类写法无法确定列前缀，仍会触发 `panic("function FieldsEx supports only single table operations")`。
2. 在无 `ON` 子句的 `Join` 后调用 `As()`（如 `InnerJoin("user_detail").As("ud")`）不会将别名添加到 SQL 中，此时仍需使用原表名作为 `FieldsExPrefix` 的前缀。
:::

## 结合 `dao` 使用示例

```go
// SELECT `resource_task_schedule`.`id`,...,`time_window`.`time_window`
// FROM `resource_task_schedule`
// LEFT JOIN `time_window` ON (`resource_task_schedule`.`resource_id`=`time_window`.`resource_id`)
// WHERE (`time_window`.`status`='valid') AND (`time_window`.`start_time` <= 3600)
var (
	orm           = dao.ResourceTaskSchedule.Ctx(ctx)
	tsTable       = dao.ResourceTaskSchedule.Table()
	tsCls         = dao.ResourceTaskSchedule.Columns()
	twTable       = dao.TimeWindow.Table()
	twCls         = dao.TimeWindow.Columns()
	scheduleItems []scheduleItem
)
orm = orm.FieldsPrefix(tsTable, tsCls)
orm = orm.FieldsPrefix(twTable, twCls.TimeWindow)
orm = orm.LeftJoinOnField(twTable, twCls.ResourceId)
orm = orm.WherePrefix(twTable, twCls.Status, "valid")
orm = orm.WherePrefixLTE(twTable, twCls.StartTime, 3600)
err = orm.Scan(&scheduleItems)
```

```go
// SELECT DISTINCT `resource_info`.* FROM `resource_info`
// LEFT JOIN `resource_network` ON (`resource_info`.`resource_id`=`resource_network`.`resource_id`)
// WHERE (`resource_info`.`resource_id` like '%10.0.1.3%')
// OR (`resource_info`.`resource_name` like '%10.0.1.3%')
// OR (`resource_network`.`vip` like '%10.0.1.3%')
// ORDER BY `id` DESC LIMIT 0,2
var (
	orm    = dao.ResourceInfo.Ctx(ctx).OmitEmpty()
	rTable = dao.ResourceInfo.Table()
	rCls   = dao.ResourceInfo.Columns()
	nTable = dao.ResourceNetwork.Table()
	nCls   = dao.ResourceNetwork.Columns()
)
orm = orm.LeftJoinOnField(nTable, rCls.ResourceId)
orm = orm.WherePrefix(rTable, do.ResourceInfo{
	AppId:        req.AppIds,
	ResourceId:   req.ResourceIds,
	Region:       req.Regions,
	Zone:         req.Zones,
	ResourceName: req.ResourceNames,
	Status:       req.Statuses,
	BusinessType: req.Products,
	Engine:       req.Engines,
	Version:      req.Versions,
})
orm = orm.WherePrefix(nTable, do.ResourceNetwork{
	Vip:      req.Vips,
	VpcId:    req.VpcIds,
	SubnetId: req.SubnetIds,
})
// 模糊匹配查询
if req.Key != "" {
	keyLike := "%" + req.Key + "%"
	whereFormat := fmt.Sprintf(
		"(`%s`.`%s` like ?) or (`%s`.`%s` like ?) or (`%s`.`%s` like ?)",
		rTable, rCls.ResourceId,
		rTable, rCls.ResourceName,
		nTable, nCls.Vip,
	)
	orm = orm.Where(whereFormat, keyLike, keyLike, keyLike)
}
err = orm.Distinct().
	FieldsPrefix(rTable, "*").
	Order(req.Order, req.OrderDirection).
	Limit(req.Offset, req.Limit).
	Scan(&res.Items)
```

:::tip
如果主表是分区表，还可以将 `Partition()` 与 `As()`、`LeftJoin()` 组合使用，驱动会自动将分区子句插入到主表名之后、别名与 `JOIN` 之前；详情请参考 [ORM查询-分区查询](https://goframe.org/docs/core/gdb-chaining-query-partition)。
:::

## 相关阅读

- [ORM查询-Where条件](https://goframe.org/docs/core/gdb-chaining-query-where)（含全套 `WherePrefix*` / `WhereOrPrefix*` 方法）
- [ORM查询-子查询特性](https://goframe.org/docs/core/gdb-chaining-query-sub-query)
- [ORM查询-分区查询](https://goframe.org/docs/core/gdb-chaining-query-partition)
- [ORM链式操作-字段过滤](https://goframe.org/docs/core/gdb-chaining-fields-filtering)
- [模型关联-动态关联-ScanList](https://goframe.org/docs/core/gdb-chaining-relation-scan-list)
