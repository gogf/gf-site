---
title: "ORM链式操作-写入保存"
url: "https://goframe.org/docs/core/gdb-chaining-insert-save"
markdown_url: "https://goframe.org/docs/core/gdb-chaining-insert-save.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "核心组件"
category: "核心组件 / 数据库ORM / ORM链式操作"
published: "2024-10-21"
updated: "2026-12-18"
description: "详细介绍 GoFrame 框架中 ORM 链式操作的数据写入与保存方法，涵盖 Insert、InsertIgnore、InsertAndGetId、Replace、Save、OnConflict、OnDuplicate、OnDuplicateEx 与 Batch 分批写入的完整用法，包含 gdb.Counter 冲突累加、gdb.Raw 原生更新片段与多数据库 Upsert/MERGE 机制说明。"
keywords: ["GoFrame", "GoFrame框架", "ORM", "ORM链式操作", "数据写入", "数据保存", "Insert", "InsertIgnore", "InsertAndGetId", "Replace", "Save", "OnConflict", "OnDuplicate", "OnDuplicateEx", "Batch批量写入", "Counter自增", "RawSQL"]
---

# ORM链式操作-写入保存

## 常用方法

### `Insert/Replace/Save`

这几个链式操作方法用于数据的写入，均支持单条或者批量写入，方法定义如下：

```go
func (m *Model) Insert(data ...any) (result sql.Result, err error)
func (m *Model) Replace(data ...any) (result sql.Result, err error)
func (m *Model) Save(data ...any) (result sql.Result, err error)
```

三者的区别如下：

1. `Insert`

   使用 `INSERT INTO` 语句进行数据库写入，如果写入的数据中存在主键或者唯一索引冲突时返回失败，否则写入一条新记录。

2. `Replace`

   使用 `REPLACE INTO` 语句进行数据库写入（对于不支持原生 `REPLACE INTO` 的数据库，如 `PgSQL`、`Oracle`、`MSSQL`、`DM`、`GaussDB`，驱动底层通过 `Upsert` 或 `MERGE` 实现），如果写入的数据中存在主键或唯一索引冲突，则替换/更新原有记录，否则写入新记录。

3. `Save`

   实现 `Upsert`（存在即更新、不存在即写入）操作：在 `MySQL` 中生成 `INSERT INTO ... ON DUPLICATE KEY UPDATE ...`，在 `PgSQL`/`SQLite` 中生成 `INSERT INTO ... ON CONFLICT (...) DO UPDATE SET ...`，在 `Oracle`/`MSSQL`/`DM`/`GaussDB` 中通过 `MERGE` 语句实现。

这几个方法通常结合 `Data` 方法使用，也可以直接向写入方法传入数据参数。

> 不同数据库驱动对 `Replace/Save/InsertIgnore` 的具体实现与支持情况，可参考 [ORM链式操作](https://goframe.org/docs/core/gdb-chaining) 及对应驱动章节。

### `InsertIgnore`

用于写入数据时，如果存在主键或者唯一索引冲突则忽略冲突记录、不报错并继续执行写入。方法定义如下：

```go
func (m *Model) InsertIgnore(data ...any) (result sql.Result, err error)
```

### `InsertAndGetId`

用于写入数据并直接返回数据库生成的自增主键 `ID`。方法定义如下：

```go
func (m *Model) InsertAndGetId(data ...any) (lastInsertId int64, err error)
```

### `OnConflict`

用于显式指定冲突检测列（主键或唯一索引列），方法定义如下：

```go
func (m *Model) OnConflict(onConflict ...any) *Model
```

`OnConflict` 支持传入逗号分隔的列名字符串、多个列名参数或 `[]string`。在 `PgSQL`、`SQLite`、`Oracle`、`MSSQL`、`DM`、`GaussDB` 等通过 `ON CONFLICT` 或 `MERGE` 实现冲突处理的数据库中，`OnConflict` 不仅配合 `Save` 使用，也同样适用于底层基于 `Upsert`/`MERGE` 实现的 `Replace` 和 `InsertIgnore` 操作（对于 `MySQL` 驱动则无需指定 `OnConflict`）：

```go
// Save：指定单列或联合冲突键
db.Model("user").Data(g.Map{
    "id":       1,
    "passport": "p1",
    "password": "pw1",
}).OnConflict("id").Save()

// Replace / InsertIgnore 在 Oracle、PgSQL、GaussDB、MSSQL、DM 等驱动中同样支持 OnConflict
db.Model("user").Data(g.Map{
    "tenant_id": 100,
    "passport":  "p1",
    "password":  "pw1",
}).OnConflict("tenant_id", "passport").InsertIgnore()
```

:::tip
对于 `PgSQL`、`Oracle`、`DM`、`MSSQL`、`GaussDB` 等驱动，当未调用 `OnConflict` 时，如果写入数据中包含表的主键字段，驱动通常会自动探测并使用主键作为冲突键；但当需要按唯一索引或联合唯一索引判定冲突时，务必显式调用 `OnConflict`。
:::

### `OnDuplicate/OnDuplicateEx`

`OnDuplicate` 与 `OnDuplicateEx` 需要配合 `Save` 方法使用，用于在发生键冲突时精确控制需要更新或排除更新的字段。方法定义如下：

```go
func (m *Model) OnDuplicate(onDuplicate ...any) *Model
func (m *Model) OnDuplicateEx(onDuplicateEx ...any) *Model
```

`OnDuplicate` 支持传入字符串（逗号分隔）、多个字段名、字符串切片、`Map`，以及直接传入 `gdb.Raw` 原生更新 `SQL` 片段：

```go
// 仅更新指定字段
OnDuplicate("nickname, age")
OnDuplicate("nickname", "age")

// 通过 Map 自定义字段更新表达式或映射源字段
OnDuplicate(g.Map{
    "nickname": gdb.Raw("CONCAT('name_', VALUES(`nickname`))"),
})
OnDuplicate(g.Map{
    "nickname": "passport",
})

// 直接传入 gdb.Raw 指定完整的冲突更新 SQL 片段
OnDuplicate(gdb.Raw("`nickname`=VALUES(`nickname`), `update_count`=`update_count`+1"))
```

`OnDuplicateEx` 用于从写入数据集合中排除指定字段，其余字段在冲突时自动更新：

```go
// 冲突时更新除 passport、password 以外的其余写入字段
db.Model("user").Data(g.Map{
    "id":       1,
    "passport": "p1",
    "password": "pw1",
    "nickname": "john",
}).OnDuplicateEx("passport", "password").Save()
```

#### 使用 `gdb.Counter` 实现冲突时字段累加

在使用 `OnDuplicate` 方法时，可以结合 `gdb.Counter` 类型实现冲突时的原子数值增减。`gdb.Counter` 包含 `Field`（目标字段名）与 `Value`（增量，支持正负数）两个属性：

```go
_, err := db.Model("user").OnConflict("id").OnDuplicate(g.Map{
    "count":  gdb.Counter{Field: "count", Value: 1},    // count = count + 1
    "amount": gdb.Counter{Field: "amount", Value: 9.99}, // amount = amount + 9.99
}).Data(g.Map{
    "id":     1,
    "name":   "john",
    "count":  0,
    "amount": 0,
}).Save()
```

当写入数据触发 `id` 冲突时，会将现有记录的 `count` 字段累加 `1`、`amount` 字段累加 `9.99`，非常适合统计计数和金额累加场景。

## 使用示例

### 示例1：基本使用

数据写入/保存方法通常结合 `Data` 方法使用，参数类型支持 `Map`、`Struct`、`Slice`：

```go
// INSERT INTO `user`(`name`) VALUES('john')
g.Model("user").Data(g.Map{"name": "john"}).Insert()

// INSERT IGNORE INTO `user`(`uid`,`name`) VALUES(10000,'john')
g.Model("user").Data(g.Map{"uid": 10000, "name": "john"}).InsertIgnore()

// REPLACE INTO `user`(`uid`,`name`) VALUES(10000,'john')
g.Model("user").Data(g.Map{"uid": 10000, "name": "john"}).Replace()

// INSERT INTO `user`(`uid`,`name`) VALUES(10001,'john') ON DUPLICATE KEY UPDATE `uid`=VALUES(`uid`),`name`=VALUES(`name`)
g.Model("user").Data(g.Map{"uid": 10001, "name": "john"}).Save()
```

也可以不调用 `Data`，直接给写入/保存方法传递数据参数：

```go
g.Model("user").Insert(g.Map{"name": "john"})
g.Model("user").Replace(g.Map{"uid": 10000, "name": "john"})
g.Model("user").Save(g.Map{"uid": 10001, "name": "john"})
```

数据参数也常使用 `struct` 类型，例如当表字段为 `uid`/`name`/`site` 时：

```go
type User struct {
    Uid  int    `orm:"uid"`
    Name string `orm:"name"`
    Site string `orm:"site"`
}
user := &User{
    Uid:  1,
    Name: "john",
    Site: "https://goframe.org",
}
// INSERT INTO `user`(`uid`,`name`,`site`) VALUES(1,'john','https://goframe.org')
g.Model("user").Data(user).Insert()
```

### 示例2：数据批量写入与 `Batch` 分批

通过给 `Data` 方法传入 `Slice` 切片类型的参数即可实现批量写入，切片元素可以是 `Map` 或 `Struct`：

```go
// INSERT INTO `user`(`name`) VALUES('john_1'),('john_2'),('john_3')
g.Model("user").Data(g.List{
    {"name": "john_1"},
    {"name": "john_2"},
    {"name": "john_3"},
}).Insert()
```

默认情况下（`Batch` 值为 `0`），未调用 `Batch` 时会将整个切片中的所有记录合并为单条 `SQL` 一次性写入。若单次写入数据量较大（例如避免超过数据库最大占位符或单条 `SQL` 包大小限制），可以通过 `Batch(batch int)` 方法指定每批写入的条数。以下示例将会被拆分为两条写入请求：

```go
// INSERT INTO `user`(`name`) VALUES('john_1'),('john_2')
// INSERT INTO `user`(`name`) VALUES('john_3')
g.Model("user").Data(g.List{
    {"name": "john_1"},
    {"name": "john_2"},
    {"name": "john_3"},
}).Batch(2).Insert()
```

### 示例3：数据批量保存

批量保存与单条保存原理一致：当写入的数据中存在主键或者唯一索引冲突时更新原有记录，否则写入新记录。当前主流驱动（包括 `MySQL`、`PgSQL`、`SQLite` 以及通过 `MERGE` 语句实现的 `Oracle`、`DM`、`MSSQL`、`GaussDB`）均已支持批量 `Save`：

```go
// MySQL 示例：
// INSERT INTO `user`(`uid`,`name`) VALUES(10000,'john_1'),(10001,'john_2'),(10002,'john_3')
// ON DUPLICATE KEY UPDATE `uid`=VALUES(`uid`),`name`=VALUES(`name`)
g.Model("user").Data(g.List{
    {"uid": 10000, "name": "john_1"},
    {"uid": 10001, "name": "john_2"},
    {"uid": 10002, "name": "john_3"},
}).Save()
```

对于需要显式指定冲突键的数据库（例如按唯一键而非主键冲突更新），可链式组合 `OnConflict` 与 `Batch`：

```go
g.Model("user").OnConflict("uid").Batch(100).Data(g.List{
    {"uid": 10000, "name": "john_1"},
    {"uid": 10001, "name": "john_2"},
    {"uid": 10002, "name": "john_3"},
}).Save()
```

## `RawSQL` 语句嵌入

`gdb.Raw` 是字符串类型，该类型的参数将会直接作为 `SQL` 片段嵌入到最终提交的 `SQL` 语句中，不会被自动转换为字符串字面量，也不会被当作预处理占位参数。更详细的介绍请参考章节： [ORM高级特性-RawSQL](https://goframe.org/docs/core/gdb-senior-raw-sql)。

如果不使用 `gdb.Raw`，表达式会被当作普通字符串值绑定：

```go
// 实际生成的 SQL 会把表达式当作普通字符串字面量写入：
// INSERT INTO `user`(`id`,`passport`,`password`,`nickname`,`create_time`) VALUES('id+2','john','123456','JohnGuo','now()')
// 当 id 为整型或 create_time 为日期时间类型时，执行将触发字段类型转换错误
g.Model("user").Data(g.Map{
    "id":          "id+2",
    "passport":    "john",
    "password":    "123456",
    "nickname":    "JohnGuo",
    "create_time": "now()",
}).Insert()
```

使用 `gdb.Raw` 改造后：

```go
// INSERT INTO `user`(`id`,`passport`,`password`,`nickname`,`create_time`) VALUES(id+2,'john','123456','JohnGuo',now())
g.Model("user").Data(g.Map{
    "id":          gdb.Raw("id+2"),
    "passport":    "john",
    "password":    "123456",
    "nickname":    "JohnGuo",
    "create_time": gdb.Raw("now()"),
}).Insert()
```
