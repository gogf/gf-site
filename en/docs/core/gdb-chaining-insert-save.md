---
title: "ORM Model - Insert/Save"
url: "https://goframe.org/en/docs/core/gdb-chaining-insert-save"
markdown_url: "https://goframe.org/en/docs/core/gdb-chaining-insert-save.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Core Components"
category: "Core Components / Database ORM / ORM链式操作"
published: "2024-11-24"
updated: "2026-12-18"
description: "Comprehensive guide to ORM chaining insert and save operations in GoFrame. Covers Insert, InsertIgnore, InsertAndGetId, Replace, Save, OnConflict, OnDuplicate, OnDuplicateEx, Batch chunked inserts, gdb.Counter upsert increments, gdb.Raw SQL fragments, and Upsert/MERGE support across database drivers."
keywords: ["GoFrame", "GoFrame Framework", "ORM", "ORM Chained Operations", "Data Insertion", "Data Save", "Insert", "InsertIgnore", "InsertAndGetId", "Replace", "Save", "OnConflict", "OnDuplicate", "OnDuplicateEx", "Batch Insert", "Counter Increment", "RawSQL"]
---

# ORM Model - Insert/Save

## Common Methods

### `Insert/Replace/Save`

These chaining methods are used for inserting or upserting records, supporting both single-row and batch writes:

```go
func (m *Model) Insert(data ...any) (result sql.Result, err error)
func (m *Model) Replace(data ...any) (result sql.Result, err error)
func (m *Model) Save(data ...any) (result sql.Result, err error)
```

Their differences are:

1. `Insert`

   Executes `INSERT INTO`. If a primary key or unique index conflict occurs, it returns an error; otherwise, it inserts a new record.

2. `Replace`

   Executes `REPLACE INTO` (for databases without native `REPLACE INTO`, such as `PgSQL`, `Oracle`, `MSSQL`, `DM`, and `GaussDB`, the driver implements it via `Upsert` or `MERGE`). On a primary key or unique index conflict, the existing record is replaced/updated; otherwise, a new record is inserted.

3. `Save`

   Performs an `Upsert` (update on conflict, otherwise insert): `INSERT INTO ... ON DUPLICATE KEY UPDATE ...` on `MySQL`, `INSERT INTO ... ON CONFLICT (...) DO UPDATE SET ...` on `PgSQL`/`SQLite`, and `MERGE` statements on `Oracle`/`MSSQL`/`DM`/`GaussDB`.

These methods are typically combined with `Data`, or you can pass data directly to them.

> For driver-specific support details of `Replace/Save/InsertIgnore`, refer to [ORM - Model 🔥](https://goframe.org/en/docs/core/gdb-chaining) and the individual driver chapters.

### `InsertIgnore`

Inserts data while ignoring duplicate primary key or unique index conflicts instead of returning an error:

```go
func (m *Model) InsertIgnore(data ...any) (result sql.Result, err error)
```

### `InsertAndGetId`

Inserts data and directly returns the auto-generated primary key `ID`:

```go
func (m *Model) InsertAndGetId(data ...any) (lastInsertId int64, err error)
```

### `OnConflict`

Explicitly specifies the conflict key columns (primary key or unique index):

```go
func (m *Model) OnConflict(onConflict ...any) *Model
```

`OnConflict` accepts a comma-separated string, multiple column arguments, or `[]string`. On databases that implement conflict handling via `ON CONFLICT` or `MERGE` (such as `PgSQL`, `SQLite`, `Oracle`, `MSSQL`, `DM`, and `GaussDB`), `OnConflict` works not only with `Save`, but also with `Replace` and `InsertIgnore` when implemented as an upsert/`MERGE` statement (`MySQL` does not require `OnConflict`):

```go
// Save with an explicit conflict column
db.Model("user").Data(g.Map{
    "id":       1,
    "passport": "p1",
    "password": "pw1",
}).OnConflict("id").Save()

// Replace and InsertIgnore also support OnConflict on Oracle, PgSQL, GaussDB, MSSQL, DM, etc.
db.Model("user").Data(g.Map{
    "tenant_id": 100,
    "passport":  "p1",
    "password":  "pw1",
}).OnConflict("tenant_id", "passport").InsertIgnore()
```

:::tip
On drivers such as `PgSQL`, `Oracle`, `DM`, `MSSQL`, and `GaussDB`, if `OnConflict` is omitted and the input data contains the table's primary key, the driver automatically detects and uses the primary key as the conflict key. When matching on a unique index or composite unique index, always specify `OnConflict` explicitly.
:::

### `OnDuplicate/OnDuplicateEx`

`OnDuplicate` and `OnDuplicateEx` are used with `Save` to specify which columns to update or exclude from updates when a conflict occurs:

```go
func (m *Model) OnDuplicate(onDuplicate ...any) *Model
func (m *Model) OnDuplicateEx(onDuplicateEx ...any) *Model
```

`OnDuplicate` accepts a comma-separated string, multiple column names, a string slice, a `Map`, or a `gdb.Raw` fragment directly:

```go
// Update only specified columns
OnDuplicate("nickname, age")
OnDuplicate("nickname", "age")

// Customize update expressions or map source columns via Map
OnDuplicate(g.Map{
    "nickname": gdb.Raw("CONCAT('name_', VALUES(`nickname`))"),
})
OnDuplicate(g.Map{
    "nickname": "passport",
})

// Pass a raw SQL update clause directly via gdb.Raw
OnDuplicate(gdb.Raw("`nickname`=VALUES(`nickname`), `update_count`=`update_count`+1"))
```

`OnDuplicateEx` excludes specified columns from the update list so all other inserted columns are updated on conflict:

```go
// On conflict, update all inserted columns except passport and password
db.Model("user").Data(g.Map{
    "id":       1,
    "passport": "p1",
    "password": "pw1",
    "nickname": "john",
}).OnDuplicateEx("passport", "password").Save()
```

#### Atomic Field Increments with `gdb.Counter`

You can combine `OnDuplicate` with `gdb.Counter` to increment or decrement columns atomically on conflict. `gdb.Counter` defines `Field` (column name) and `Value` (delta, positive or negative):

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

When an `id` conflict occurs, `count` is incremented by `1` and `amount` by `9.99`, which is ideal for counters and running totals.

## Usage Examples

### Example 1: Basic Usage

Insert/save methods work with `Data`, accepting `Map`, `Struct`, or `Slice` values:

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

You can also pass the data directly without calling `Data`:

```go
g.Model("user").Insert(g.Map{"name": "john"})
g.Model("user").Replace(g.Map{"uid": 10000, "name": "john"})
g.Model("user").Save(g.Map{"uid": 10001, "name": "john"})
```

Using a `struct` (assuming table columns `uid`, `name`, `site`):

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

### Example 2: Batch Insertion & `Batch` Chunk Size

Pass a `Slice` of `Map` or `Struct` elements to `Data` for batch insertion:

```go
// INSERT INTO `user`(`name`) VALUES('john_1'),('john_2'),('john_3')
g.Model("user").Data(g.List{
    {"name": "john_1"},
    {"name": "john_2"},
    {"name": "john_3"},
}).Insert()
```

By default (`Batch` is `0`), all slice elements are written together in a single `SQL` statement. When inserting large datasets (for example, to stay within database placeholder limits or max packet size), call `Batch(batch int)` to split writes into chunks. The following example splits 3 rows into two statements:

```go
// INSERT INTO `user`(`name`) VALUES('john_1'),('john_2')
// INSERT INTO `user`(`name`) VALUES('john_3')
g.Model("user").Data(g.List{
    {"name": "john_1"},
    {"name": "john_2"},
    {"name": "john_3"},
}).Batch(2).Insert()
```

### Example 3: Batch Save

Batch `Save` works the same way as single-row `Save`: conflicting rows on primary/unique keys are updated, and non-conflicting rows are inserted. All mainstream drivers (`MySQL`, `PgSQL`, `SQLite`, as well as `Oracle`, `DM`, `MSSQL`, and `GaussDB` via `MERGE`) support batch `Save`:

```go
// MySQL example:
// INSERT INTO `user`(`uid`,`name`) VALUES(10000,'john_1'),(10001,'john_2'),(10002,'john_3')
// ON DUPLICATE KEY UPDATE `uid`=VALUES(`uid`),`name`=VALUES(`name`)
g.Model("user").Data(g.List{
    {"uid": 10000, "name": "john_1"},
    {"uid": 10001, "name": "john_2"},
    {"uid": 10002, "name": "john_3"},
}).Save()
```

For databases requiring explicit conflict columns (for example, when upserting on a unique key), combine `OnConflict` with `Batch`:

```go
g.Model("user").OnConflict("uid").Batch(100).Data(g.List{
    {"uid": 10000, "name": "john_1"},
    {"uid": 10001, "name": "john_2"},
    {"uid": 10002, "name": "john_3"},
}).Save()
```

## `RawSQL` Statement Embedding

`gdb.Raw` is a string type whose value is embedded directly into the generated `SQL` statement without being quoted as a string literal or bound as a prepared placeholder. See [ORM Senior - RawSQL](https://goframe.org/en/docs/core/gdb-senior-raw-sql) for details.

Without `gdb.Raw`, SQL expressions are treated as plain string values:

```go
// The generated SQL passes the expressions as string literals:
// INSERT INTO `user`(`id`,`passport`,`password`,`nickname`,`create_time`) VALUES('id+2','john','123456','JohnGuo','now()')
// When id is an integer or create_time is a datetime column, execution fails with a type conversion error.
g.Model("user").Data(g.Map{
    "id":          "id+2",
    "passport":    "john",
    "password":    "123456",
    "nickname":    "JohnGuo",
    "create_time": "now()",
}).Insert()
```

Revised using `gdb.Raw`:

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
