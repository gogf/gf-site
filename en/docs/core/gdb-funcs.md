---
title: "ORM - Method Ops (Native)"
url: "https://goframe.org/en/docs/core/gdb-funcs"
markdown_url: "https://goframe.org/en/docs/core/gdb-funcs.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Core Components"
category: "Core Components / Database ORM"
published: "2024-11-24"
updated: "2026-12-18"
description: "A complete guide to native SQL and direct DB method operations in GoFrame gdb. Verified against GoFrame v2.10.6, covering accurate method signatures for Query, Exec, Prepare, GetAll/GetOne/GetArray/GetScan, Insert/InsertIgnore/InsertAndGetId/Replace/Save, Update/Delete, Close, batch defaults, and practical examples."
keywords: ["GoFrame", "GoFrame Framework", "ORM", "gdb", "Native SQL", "Method Operations", "Query", "Exec", "Prepare", "GetAll", "GetOne", "GetArray", "InsertIgnore", "InsertAndGetId", "Batch Insert", "Close"]
---

# ORM - Method Ops (Native)

## Method Operations

Method operations act directly on the `gdb.DB` interface for executing native `SQL` or direct `CRUD` calls without building a `Model` chain. Whenever complex native `SQL` is awkward to express with chain operations, method operations provide direct control.

**API Documentation:**

[https://pkg.go.dev/github.com/gogf/gf/v2/database/gdb#DB](https://pkg.go.dev/github.com/gogf/gf/v2/database/gdb#DB)

**Common Methods:**

The following lists the most frequently used native method signatures. For the full interface, see the `GoDoc` documentation or `database/gdb/gdb.go`:

```go
// SQL operation methods
Query(ctx context.Context, sql string, args ...any) (Result, error)
Exec(ctx context.Context, sql string, args ...any) (sql.Result, error)
Prepare(ctx context.Context, sql string, execOnMaster ...bool) (*Stmt, error)

// Convenience query methods
GetAll(ctx context.Context, sql string, args ...any) (Result, error)
GetOne(ctx context.Context, sql string, args ...any) (Record, error)
GetValue(ctx context.Context, sql string, args ...any) (Value, error)
GetArray(ctx context.Context, sql string, args ...any) (Array, error)
GetCount(ctx context.Context, sql string, args ...any) (int, error)
GetScan(ctx context.Context, objPointer any, sql string, args ...any) error

// Data write operations
Insert(ctx context.Context, table string, data any, batch ...int) (sql.Result, error)
InsertIgnore(ctx context.Context, table string, data any, batch ...int) (sql.Result, error)
InsertAndGetId(ctx context.Context, table string, data any, batch ...int) (int64, error)
Replace(ctx context.Context, table string, data any, batch ...int) (sql.Result, error)
Save(ctx context.Context, table string, data any, batch ...int) (sql.Result, error)

// Data update / delete
Update(ctx context.Context, table string, data any, condition any, args ...any) (sql.Result, error)
Delete(ctx context.Context, table string, condition any, args ...any) (sql.Result, error)

// Close database connection pools and associated cache (use only when needed)
Close(ctx context.Context) error
```

**Brief Description:**

1. `Query` is the core query method. Unlike standard `database/sql`, `gdb` automatically scans `*sql.Rows` into a parsed `gdb.Result` (`[]Record`) and closes the result set. For convenience, you can also use `GetAll`/`GetOne`/`GetValue`/`GetArray`/`GetCount`/`GetScan` depending on the expected result shape (`GetArray` returns `gdb.Array`, an alias for `gvar.Vars`).
2. `Exec` executes `SQL` statements that do not return rows (`INSERT`, `UPDATE`, `DELETE`, `DDL`, etc.) and returns `sql.Result`.
3. `Prepare` creates a prepared statement `*gdb.Stmt` (wrapping standard `*sql.Stmt` with tracing and debug logging support). The optional `execOnMaster` parameter specifies whether to prepare on a master node in master-slave mode (defaults to slave). Always call `stmt.Close()` when finished.
4. The `data` parameter in `Insert`/`InsertIgnore`/`InsertAndGetId`/`Replace`/`Save` accepts `map`, `struct`, `*struct`, or slices thereof (such as `gdb.List` or `[]User`):
   - `InsertIgnore`: ignores rows that violate a primary or unique key (e.g., `INSERT IGNORE INTO` in `MySQL`);
   - `InsertAndGetId`: inserts a record and directly returns the auto-generated `int64` ID;
   - When `data` is a slice, batch mode is enabled automatically and the optional `batch` parameter applies.

## Operation Examples

### 1. `ORM` Object and Closing Connections

```go
// Get the database object with the default configuration (group name "default")
db := g.DB()

// Get the database object for the "user-center" configuration group
db = g.DB("user-center")

// Retrieve the singleton database object directly via gdb.Instance
db, err := gdb.Instance()
db, err = gdb.Instance("user-center")

// Normally you should NOT close db after individual operations:
// gdb manages long-lived connection pools shared across goroutines.
// Only call db.Close(ctx) when gracefully shutting down or tearing down a dynamic pool:
// err = db.Close(ctx)
```

### 2. Data Insertion (`Insert` / `InsertIgnore` / `InsertAndGetId`)

```go
// Standard insert
r, err := db.Insert(ctx, "user", gdb.Map{
    "name": "john",
})

// Insert while ignoring duplicate key conflicts
r, err = db.InsertIgnore(ctx, "user", gdb.Map{
    "id":   1000,
    "name": "john",
})

// Insert and directly retrieve the auto-generated ID
lastInsertId, err := db.InsertAndGetId(ctx, "user", gdb.Map{
    "name": "john",
})
```

### 3. Data Query (List and Prepared Statements)

```go
// Query multiple rows (both Query and GetAll return gdb.Result)
list, err := db.GetAll(ctx, "SELECT * FROM user LIMIT 2")
list, err = db.GetAll(ctx, "SELECT * FROM user WHERE age > ? AND name LIKE ?", 18, "%john%")
list, err = db.GetAll(ctx, "SELECT * FROM user WHERE age > ? AND name LIKE ?", g.Slice{18, "%john%"})
list, err = db.Query(ctx, "SELECT * FROM user WHERE status=?", 1)

// Query a single column as an array (returns gdb.Array, i.e., gvar.Vars)
ids, err := db.GetArray(ctx, "SELECT id FROM user WHERE status=?", 1)

// Create a prepared statement (optional execOnMaster controls master vs. slave routing)
stmt, err := db.Prepare(ctx, "SELECT * FROM user WHERE id=?", false)
if err == nil {
    defer stmt.Close()
    rows, err := stmt.QueryContext(ctx, 1000)
    // ...
    _ = rows
    _ = err
}
```

### 4. Data Query (Single Record / Single Value / `Scan`)

```go
one, err := db.GetOne(ctx, "SELECT * FROM user LIMIT 1")
one, err = db.GetOne(ctx, "SELECT * FROM user WHERE uid=?", 1000)

// Query a single column value
name, err := db.GetValue(ctx, "SELECT name FROM user WHERE uid=?", 1000)

// Query row count
count, err := db.GetCount(ctx, "SELECT * FROM user WHERE status=?", 1)

// Scan directly into a struct pointer or pointer to slice of structs
var user User
err = db.GetScan(ctx, &user, "SELECT * FROM user WHERE uid=?", 1000)
```

### 5. Data Save (`Save` / `Replace`)

```go
// Update on primary/unique key conflict, otherwise insert
r, err := db.Save(ctx, "user", gdb.Map{
    "uid":  1,
    "name": "john",
})

// Delete and re-insert on primary/unique key conflict
r, err = db.Replace(ctx, "user", gdb.Map{
    "uid":  1,
    "name": "john",
})
```

### 6. Batch Operations

The optional `batch` parameter specifies how many records are written per batch. **When `batch` is omitted, its default value is `0`, meaning no chunk splitting is performed and all records are inserted in a single bulk `SQL` statement.** For large datasets, explicitly specify a reasonable `batch` size (such as `100` or `500`) to stay within database packet size and placeholder limits:

```go
// Write in chunks of 10 records (omitting the last argument defaults to 0: single bulk SQL)
_, err := db.Insert(ctx, "user", gdb.List{
    {"name": "john_1"},
    {"name": "john_2"},
    {"name": "john_3"},
    {"name": "john_4"},
}, 10)
```

### 7. Data Update / Delete

```go
// UPDATE `user` SET `name`='john' WHERE `uid`=10000
r, err := db.Update(ctx, "user", gdb.Map{"name": "john"}, "uid=?", 10000)
// UPDATE `user` SET `name`='john' WHERE `uid`=10000
r, err = db.Update(ctx, "user", "name='john'", "uid=10000")
// UPDATE `user` SET `name`='john' WHERE `uid`=10000
r, err = db.Update(ctx, "user", "name=?", "uid=?", "john", 10000)

// DELETE FROM `user` WHERE `uid`=10000
r, err = db.Delete(ctx, "user", "uid=?", 10000)
```

Note that prepared statement placeholders (`?`) are supported and strongly recommended for both data and condition arguments to prevent `SQL` injection risks.
