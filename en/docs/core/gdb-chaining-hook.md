---
title: "ORM Model - Hook"
url: "https://goframe.org/en/docs/core/gdb-chaining-hook"
markdown_url: "https://goframe.org/en/docs/core/gdb-chaining-hook.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Core Components"
category: "Core Components / Database ORM / ORM链式操作"
published: "2024-11-24"
updated: "2026-12-18"
description: "Detailed guide on using the ORM Hook feature in GoFrame to attach Select, Insert, Update, and Delete hooks to a Model. Documents all four hook input structs, the IsTransaction method, SelectType inspection, dynamic Table and Schema routing, and automatic WHERE prefix stripping/restoration for Update and Delete hooks."
keywords: ["GoFrame", "GoFrame framework", "ORM", "ORM chaining operation", "Hook feature", "CRUD hooks", "HookHandler", "HookSelectInput", "HookInsertInput", "HookUpdateInput", "HookDeleteInput", "SelectType", "IsTransaction", "dynamic table routing", "SQL interception", "gdb"]
---

# ORM Model - Hook

The `Hook` feature allows you to attach `CRUD` (`Select`, `Insert`, `Update`, `Delete`) hook handlers to a specific `Model`, enabling you to intercept and customize SQL statements, input data, conditions, target tables/schemas, or query results before and after execution.

## Definitions

### Hook Functions & Registration

```go
type (
    HookFuncSelect func(ctx context.Context, in *HookSelectInput) (result Result, err error)
    HookFuncInsert func(ctx context.Context, in *HookInsertInput) (result sql.Result, err error)
    HookFuncUpdate func(ctx context.Context, in *HookUpdateInput) (result sql.Result, err error)
    HookFuncDelete func(ctx context.Context, in *HookDeleteInput) (result sql.Result, err error)
)

// HookHandler manages all supported hook functions for Model.
type HookHandler struct {
    Select HookFuncSelect
    Insert HookFuncInsert
    Update HookFuncUpdate
    Delete HookFuncDelete
}

// Hook sets the hook functions for current model.
func (m *Model) Hook(hook HookHandler) *Model
```

:::note
- Calling `Hook` multiple times on the same `Model` **overrides** the previous `HookHandler` rather than chaining multiple handlers together.
- When `Safe()` is not enabled on the `Model`, `Hook` mutates the original `Model` in place and returns it. If you plan to reuse a base `Model` independently, call `.Safe()` first.
:::

### Hook Input Structs

The input structs passed to the four hook functions are defined as follows (all embed `IsTransaction() bool` to check whether the operation is executing inside a transaction):

```go
// HookSelectInput holds the parameters for select hook operation.
type HookSelectInput struct {
    internalParamHookSelect
    Model      *Model     // Current operation Model.
    Table      string     // Target table name. Update this field to route to a different table.
    Schema     string     // Target schema name. Update this field to route to a different schema.
    Sql        string     // The SQL string to be committed.
    Args       []any      // Placeholder arguments for the SQL.
    SelectType SelectType // The type of this SELECT operation.
}

// HookInsertInput holds the parameters for insert hook operation.
type HookInsertInput struct {
    internalParamHookInsert
    Model  *Model         // Current operation Model.
    Table  string         // Target table name. Update this field to route to a different table.
    Schema string         // Target schema name. Update this field to route to a different schema.
    Data   List           // Data record list to be inserted or saved into the table.
    Option DoInsertOption // Extra options for inserting (InsertOption, BatchCount, OnConflict, etc.).
}

// HookUpdateInput holds the parameters for update hook operation.
type HookUpdateInput struct {
    internalParamHookUpdate
    Model     *Model // Current operation Model.
    Table     string // Target table name. Update this field to route to a different table.
    Schema    string // Target schema name. Update this field to route to a different schema.
    Data      any    // Update data, type is map[string]any or string (use type assertion as needed).
    Condition string // WHERE condition string for updating (leading " WHERE " prefix is stripped).
    Args      []any  // Placeholder arguments for the SQL.
}

// HookDeleteInput holds the parameters for delete hook operation.
type HookDeleteInput struct {
    internalParamHookDelete
    Model     *Model // Current operation Model.
    Table     string // Target table name. Update this field to route to a different table.
    Schema    string // Target schema name. Update this field to route to a different schema.
    Condition string // WHERE condition string for deleting (leading " WHERE " prefix is stripped).
    Args      []any  // Placeholder arguments for the SQL.
}
```

All four input structs provide the following core methods:

| Method Signature | Description |
| --- | --- |
| `in.Next(ctx context.Context)` | Proceeds to execute the underlying database operation. Returning an error without calling `in.Next(ctx)` aborts the operation. |
| `in.IsTransaction() bool` | Reports whether the current operation is running inside a database transaction. |

## Key Mechanisms

### 1. Checking `SelectType`

`HookSelectInput.SelectType` identifies what kind of `SELECT` operation triggered the hook:

```go
type SelectType int

const (
    SelectTypeDefault SelectType = iota // Standard record queries: All, One, Scan, Exist, etc.
    SelectTypeCount                     // Count queries: Count, CountColumn, etc.
    SelectTypeValue                     // Single-value queries: Value, Min, Max, Avg, Sum, etc.
    SelectTypeArray                     // Single-column array queries: Array
)
```

:::warning
`Count`, `Value`, `Array`, and `Exist` queries also invoke the `Select` hook. If your `Select` hook appends computed columns to each record in `result`, check `in.SelectType == gdb.SelectTypeDefault` (and verify the source columns exist) to avoid injecting extra columns into `Count`, `Value`, or `Array` results that expect a single column.
:::

### 2. Dynamic `Table` and `Schema` Routing

Modifying `in.Table` or `in.Schema` before calling `in.Next(ctx)` dynamically routes the statement to another table or schema:

- Changing `in.Table`: `Insert`, `Update`, and `Delete` execute directly against the updated table name; for `Select`, `in.Next(ctx)` automatically replaces the table name in the `FROM <table>` clause of the committed SQL.
- Changing `in.Schema`: `in.Next(ctx)` automatically acquires a link for the new schema (a slave link for `Select`, a master link for `Insert`/`Update`/`Delete`), executes the operation under that schema, and restores the original schema upon return.

### 3. Automatic `WHERE` Prefix Handling in `Update`/`Delete` Hooks

Before invoking a custom `Update` or `Delete` hook, `gdb` automatically strips the leading `" WHERE "` prefix from `in.Condition`. When `in.Next(ctx)` is subsequently called, `gdb` automatically restores `" WHERE "` before passing the condition to `DoUpdate`/`DoDelete`.

This allows you to directly append extra conditions to `in.Condition` (for example, adding a tenant filter and appending to `in.Args`), or pass `in.Condition` straight into `.Where(in.Condition, in.Args...)` on another `Model`, without manually stripping or re-adding the `WHERE` keyword.

## Usage Examples

### Example 1: Adding Computed Fields on Select

Calculate a user's age from `birth_day` on record queries while checking `in.SelectType` so `Count`/`Value`/`Array` queries are unaffected:

```go
// Hook handler definition.
var hook = gdb.HookHandler{
    Select: func(ctx context.Context, in *gdb.HookSelectInput) (result gdb.Result, err error) {
        result, err = in.Next(ctx)
        if err != nil {
            return
        }
        // Only append computed columns for regular record queries so Count/Value/Array are not affected.
        if in.SelectType != gdb.SelectTypeDefault {
            return
        }
        for i, record := range result {
            if !record["birth_day"].IsEmpty() {
                age := gtime.Now().Sub(record["birth_day"].GTime()).Hours() / 24 / 365
                record["age"] = gvar.New(age)
            }
            result[i] = record
        }
        return
    },
}

// Enable Safe() before registering the hook so the returned model can be safely reused.
model := g.Model("user").Ctx(ctx).Safe().Hook(hook)

// The Select hook takes effect on every query executed with `model`.
all, err := model.Where("status", "online").OrderAsc("id").All()
```

### Example 2: Transaction Check, Dynamic Routing & Condition Injection

```go
var hook = gdb.HookHandler{
    Insert: func(ctx context.Context, in *gdb.HookInsertInput) (result sql.Result, err error) {
        // Check whether the operation runs inside a transaction.
        if !in.IsTransaction() {
            g.Log().Debug(ctx, "inserting outside transaction")
        }
        // Dynamically route to a target schema and table.
        in.Schema = "archive_db"
        in.Table = "user_log_2026"
        return in.Next(ctx)
    },
    Update: func(ctx context.Context, in *gdb.HookUpdateInput) (result sql.Result, err error) {
        // The leading " WHERE " prefix has already been stripped from in.Condition.
        in.Condition = fmt.Sprintf("(%s) AND `tenant_id`=?", in.Condition)
        in.Args = append(in.Args, ctx.Value("tenant_id"))
        return in.Next(ctx)
    },
}

_, err := g.Model("user_log").Ctx(ctx).Hook(hook).Insert(g.Map{
    "uid":    10001,
    "action": "login",
})
```
