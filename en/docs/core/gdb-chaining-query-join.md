---
title: "Model Query - Join"
url: "https://goframe.org/en/docs/core/gdb-chaining-query-join"
markdown_url: "https://goframe.org/en/docs/core/gdb-chaining-query-join.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Core Components"
category: "Core Components / Database ORM / ORM链式操作 / ORM链式操作-数据查询"
published: "2024-11-24"
updated: "2026-12-18"
description: "A comprehensive guide to Join queries in GoFrame ORM, covering LeftJoin/RightJoin/InnerJoin, custom table aliases, subquery joins, same-column joins via *JoinOnField, custom-operator joins via *JoinOnFields, GoFrame v2.10.6 FieldsEx/FieldsExPrefix support in joins, and practical DAO examples with WherePrefix."
keywords: ["GoFrame", "GoFrame Framework", "ORM", "gdb", "Join Query", "LeftJoin", "RightJoin", "InnerJoin", "LeftJoinOnField", "LeftJoinOnFields", "FieldsPrefix", "FieldsEx", "FieldsExPrefix", "Subquery Join", "Table Alias", "Associated Query", "DAO"]
---

# Model Query - Join

## `*Join` Series Methods

`gdb` provides standard multi-table join methods:

1. `LeftJoin`: Left outer join (`LEFT JOIN`).
2. `RightJoin`: Right outer join (`RIGHT JOIN`).
3. `InnerJoin`: Inner join (`INNER JOIN`).

### Method Definitions

```go
func (m *Model) LeftJoin(tableOrSubQueryAndJoinConditions ...string) *Model
func (m *Model) RightJoin(tableOrSubQueryAndJoinConditions ...string) *Model
func (m *Model) InnerJoin(tableOrSubQueryAndJoinConditions ...string) *Model
```

:::note
In high-concurrency or large-dataset scenarios, we generally do not recommend overusing database-level `Join` queries, as they can introduce performance bottlenecks and higher maintenance complexity. Use joins when genuinely needed.
Alternatively, refer to [Model Association - ScanList](https://goframe.org/en/docs/core/gdb-chaining-relation-scan-list), where the database handles simple single-table storage/queries and the `ORM` aggregates associated data cleanly at the application layer.
:::

### Usage Examples

```go
// Query the first matching record
// SELECT u.*,ud.site FROM `user` u LEFT JOIN `user_detail` ud ON (u.uid=ud.uid) WHERE `u`.`uid`=1 LIMIT 1
one, err := g.Model("user u").LeftJoin("user_detail ud", "u.uid=ud.uid").Fields("u.*,ud.site").Where("u.uid", 1).One()

// Query a specific column value
// SELECT ud.site FROM `user` u RIGHT JOIN `user_detail` ud ON (u.uid=ud.uid) WHERE `u`.`uid`=1 LIMIT 1
val, err := g.Model("user u").RightJoin("user_detail ud", "u.uid=ud.uid").Fields("ud.site").Where("u.uid", 1).Value()

// Grouping and ordering
// SELECT u.*,ud.city FROM `user` u INNER JOIN `user_detail` ud ON (u.uid=ud.uid) GROUP BY city ORDER BY register_time asc
all, err := g.Model("user u").InnerJoin("user_detail ud", "u.uid=ud.uid").Fields("u.*,ud.city").Group("city").Order("register_time asc").All()

// Comma-separated multi-table query without JOIN keyword
// SELECT u.*,ud.city FROM `user` u,`user_detail` ud WHERE u.uid=ud.uid
all, err = g.Model("user u,user_detail ud").Where("u.uid=ud.uid").Fields("u.*,ud.city").All()
```

## Custom Table Aliases

You can specify table aliases via `Model(table, alias)`, `As(alias)`, and `*Join(table, alias, onCondition)`:

```go
// SELECT * FROM `user` AS `u` LEFT JOIN `user_detail` AS `ud` ON (ud.id=u.id) WHERE `u`.`id`=1 LIMIT 1
one, err := g.Model("user", "u").LeftJoin("user_detail", "ud", "ud.id=u.id").Where("u.id", 1).One()

// Using As() to alias the main table
// SELECT * FROM `user` AS u LEFT JOIN `user_detail` AS `ud` ON (ud.id=u.id) WHERE `u`.`id`=1 LIMIT 1
one, err = g.Model("user").As("u").LeftJoin("user_detail", "ud", "ud.id=u.id").Where("u.id", 1).One()
```

## Joining with a Subquery

The first argument of `LeftJoin`, `RightJoin`, and `InnerJoin` can be a `SELECT ...` subquery string (case-insensitive, with or without outer parentheses). `gdb` detects the subquery automatically, wraps it in parentheses if needed, and pairs it with the second argument (alias) and third argument (`ON` condition):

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
When passing a raw subquery string directly to `*Join`, **never concatenate untrusted user input** into the SQL string, to prevent SQL injection. If your subquery requires dynamic parameters, use parameterized subquery models such as `Model("? AS a, ? AS b", subModel1, subModel2)` — see [Model Query - SubQuery](https://goframe.org/en/docs/core/gdb-chaining-query-sub-query).
:::

## `*JoinOnField` Series Methods

When the main table and the joined table share the **same column name** (for example, `user_id` or `resource_id`), the `*JoinOnField` methods simplify the join without manually writing `tableA.field = tableB.field`.

### Method Definitions

```go
func (m *Model) LeftJoinOnField(table, field string) *Model
func (m *Model) RightJoinOnField(table, field string) *Model
func (m *Model) InnerJoinOnField(table, field string) *Model
```

### Usage Examples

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

## `*JoinOnFields` Series Methods

When the join columns have different names or require a comparison operator other than `=` (such as `>`, `<`, or `>=`), use `*JoinOnFields` to specify the main table field, operator, and joined table field explicitly.

### Method Definitions

```go
func (m *Model) LeftJoinOnFields(table, firstField, operator, secondField string) *Model
func (m *Model) RightJoinOnFields(table, firstField, operator, secondField string) *Model
func (m *Model) InnerJoinOnFields(table, firstField, operator, secondField string) *Model
```

### Usage Examples

```go
// Query the first matching record
// SELECT user.*,user_detail.address FROM `user` LEFT JOIN `user_detail` ON (`user`.`id` = `user_detail`.`uid`) WHERE `user`.`id`=1 LIMIT 1
one, err := g.Model("user").
	LeftJoinOnFields("user_detail", "id", "=", "uid").
	Fields("user.*,user_detail.address").
	WherePrefix("user", "id", 1).
	One()

// Query multiple records
// SELECT user.*,user_detail.address FROM `user` RIGHT JOIN `user_detail` ON (`user`.`id` = `user_detail`.`uid`)
all, err := g.Model("user").
	RightJoinOnFields("user_detail", "id", "=", "uid").
	Fields("user.*,user_detail.address").
	All()
```

## Selecting and Excluding Columns in `Join` (`FieldsPrefix` / `FieldsEx` / `FieldsExPrefix`)

### Method Definitions

```go
// Append prefixed columns by table name or alias
func (m *Model) FieldsPrefix(prefixOrAlias string, fieldNamesOrMapStruct ...any) *Model

// Exclude columns (applies to the main table in join statements)
func (m *Model) FieldsEx(fieldNamesOrMapStruct ...any) *Model

// Exclude columns from a specific table by table name or alias (works standalone in joins or with FieldsPrefix)
func (m *Model) FieldsExPrefix(prefixOrAlias string, fieldNamesOrMapStruct ...any) *Model
```

### Using `FieldsEx` and `FieldsExPrefix` in `Join` Queries

Starting from `GoFrame v2.10.6`, `Join` queries support calling `FieldsEx` and `FieldsExPrefix` directly **without** having to explicitly call `Fields` or `FieldsPrefix`:

- `gdb` inspects the metadata of every table in the join statement and expands the `SELECT` clause into prefixed columns for all tables in order (for example, `` `u`.`id`,`u`.`name`,`ud`.`site` ``), skipping the excluded columns.
- **`FieldsEx(...)`**: Unprefixed column names are excluded from the **main table**.
- **`FieldsExPrefix(prefixOrAlias, fields...)`**: Excludes columns from the table matching `prefixOrAlias`, supporting table aliases (e.g., `"u"`, `"ud"`), unaliased table names with or without the configured table prefix (e.g., `"user"` or `"gf_user"`), and schema-qualified names (e.g., `"test.user"`). Case-folding databases (such as `Oracle` and `DM`) are also handled automatically via `FoldIdentifier`.
- **Aliased subqueries**: When a subquery is joined with an alias, its columns cannot be inspected from table metadata, so `gdb` falls back to `alias.*` for that subquery.

#### Example 1: Aliased Join with `FieldsEx` and `FieldsExPrefix`

Assuming `user` has columns `id, name, password, salt` and `user_detail` has columns `id, uid, address, site`:

```go
// SELECT `u`.`id`,`u`.`name`,`ud`.`address`,`ud`.`site`
// FROM `user` AS `u`
// LEFT JOIN `user_detail` AS `ud` ON (ud.uid=u.id)
// WHERE `u`.`id`=1
all, err := g.Model("user", "u").
	LeftJoin("user_detail", "ud", "ud.uid=u.id").
	FieldsEx("password", "salt").        // Exclude password and salt from main table u
	FieldsExPrefix("ud", "id", "uid").   // Exclude id and uid from joined table ud
	Where("u.id", 1).
	All()
```

#### Example 2: Unaliased `LeftJoinOnField` with `FieldsExPrefix`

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

#### Example 3: Inline Aliases and `As()`

```go
// Inline aliases written in table strings ("user u", "user_detail AS ud")
all, err := g.Model("user u").
	LeftJoin("user_detail AS ud", "ud.uid=u.id").
	FieldsEx("password", "salt").
	FieldsExPrefix("ud", "id", "uid").
	Where("u.id", 1).
	All()

// Chaining As() for the main table or for a joined table with an ON clause
all, err = g.Model("user").As("u").
	LeftJoin("user_detail", "ud.uid=u.id").As("ud").
	FieldsExPrefix("u", "password", "salt").
	FieldsExPrefix("ud", "id", "uid").
	Where("u.id", 1).
	All()
```

:::warning
Keep the following caveats in mind when using `FieldsEx` / `FieldsExPrefix` with `Join`:
1. Automatic column expansion cannot resolve a column prefix for an **unaliased joined subquery** or a **comma-separated multi-table model** (such as `Model("user u, user_detail ud")`), which will still panic with `"function FieldsEx supports only single table operations"`.
2. Calling `As()` after a join **without** an `ON` clause (e.g., `InnerJoin("user_detail").As("ud")`) does not append an alias to the SQL statement, so `FieldsExPrefix` must still reference the original table name.
:::

## Usage Examples with `dao`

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
// Fuzzy like querying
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
If the main table is partitioned, you can combine `Partition()` with `As()` and `LeftJoin()`. The driver inserts the partition clause right after the main table name and before the alias or `JOIN`. See [Model Query - Partition](https://goframe.org/en/docs/core/gdb-chaining-query-partition) for details.
:::

## Related Documentation

- [Model Query - Where](https://goframe.org/en/docs/core/gdb-chaining-query-where) (including all `WherePrefix*` / `WhereOrPrefix*` methods)
- [Model Query - SubQuery](https://goframe.org/en/docs/core/gdb-chaining-query-sub-query)
- [Model Query - Partition](https://goframe.org/en/docs/core/gdb-chaining-query-partition)
- [Model Fields Filtering](https://goframe.org/en/docs/core/gdb-chaining-fields-filtering)
- [Model Association - ScanList](https://goframe.org/en/docs/core/gdb-chaining-relation-scan-list)
