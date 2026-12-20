---
title: "ORM Result - Empty Check"
url: "https://goframe.org/en/docs/core/gdb-result-empty-check"
markdown_url: "https://goframe.org/en/docs/core/gdb-result-empty-check.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Core Components"
category: "Core Components / Database ORM / ORM结果处理"
published: "2024-11-24"
updated: "2026-12-18"
description: "A detailed guide to checking empty query results in GoFrame ORM, covering gdb.Result collections, gdb.Record single rows, gdb.Value single-column values, gdb.Array column value slices, and scanning into struct objects and struct slices with nil checks and errors.Is(err, sql.ErrNoRows)."
keywords: ["GoFrame", "GoFrame Framework", "ORM", "gdb", "Result Processing", "Empty Check", "IsEmpty", "IsNil", "sql.ErrNoRows", "errors.Is", "gdb.Result", "gdb.Record", "gdb.Value", "gdb.Array", "gvar.Vars", "Struct Object", "Struct Slice"]
---

# ORM Result - Empty Check

Checking whether a query result is empty in `GoFrame ORM` is straightforward. In most cases, you can check whether the returned value is `nil` or has length `0`, or call the `IsEmpty` / `IsNil` methods.

## I. Data Sets (Multiple Records)

`All` returns `gdb.Result` (underlying type `[]Record`), so you can check whether its length is `0`:

```go
r, err := g.Model("order").Where("status", 1).All()
if err != nil {
    return err
}
if len(r) == 0 {
    // Result is empty
}
```

You can also use the `Result.IsEmpty` method:

```go
r, err := g.Model("order").Where("status", 1).All()
if err != nil {
    return err
}
if r.IsEmpty() {
    // Result is empty
}
```

## II. Data Records (Single Record)

`One` returns `gdb.Record` (underlying type `map[string]Value`), so you can check whether its length is `0`:

```go
r, err := g.Model("order").Where("status", 1).One()
if err != nil {
    return err
}
if len(r) == 0 {
    // Result is empty
}
```

You can also use the `Record.IsEmpty` method:

```go
r, err := g.Model("order").Where("status", 1).One()
if err != nil {
    return err
}
if r.IsEmpty() {
    // Result is empty
}
```

## III. Data Field Value

`Value` returns a runtime generic variable `gdb.Value` (an alias of `*gvar.Var`) for a single column. Always specify a **single column** with `Fields` (or pass the column name directly, such as `.Value("amount")`) to avoid a multi-column invalid parameter error.

When no matching row is found, `Value` returns `nil`. Because both `IsNil` and `IsEmpty` on `*gvar.Var` safely handle a `nil` receiver, you can call them directly:

```go
r, err := g.Model("order").Fields("amount").Where("status", 1).Value()
if err != nil {
    return err
}
if r.IsEmpty() {
    // No record found, or field value is a zero value (e.g., 0, "", false, NULL)
}
```

:::tip Difference between `IsNil` and `IsEmpty`
- `r.IsNil()`: Returns `true` only when no row was found (`r == nil`) or the database column is `NULL`. Use this when you need to distinguish `NULL` from valid zero values like `0`, `""`, or `false`.
- `r.IsEmpty()`: Returns `true` whenever `IsNil()` is `true` and also for zero/empty values (`0`, `""`, `false`, etc.).
:::

## IV. Field Value Array

`Array` queries a single column's values across rows and returns `gdb.Array` (an alias of `gvar.Vars`, underlying type `[]*gvar.Var`). As with `Value`, specify a single column with `Fields` (or pass the column name directly, such as `.Array("id")`). To check for an empty result, simply check whether its length is `0`:

```go
r, err := g.Model("order").Fields("id").Where("status", 1).Array()
if err != nil {
    return err
}
if len(r) == 0 {
    // Result is empty
}
// gdb.Array (gvar.Vars) provides convenient typed slice conversions such as r.Int64s(), r.Ints(), r.Strings(), etc.
ids := r.Int64s()
```

## V. `Struct` Object (🔥Note🔥)

When scanning into a `Struct` object via `Scan` (or `Record.Struct`), **the empty-check behavior depends on whether the target pointer is already initialized**.

### 1. Passing an Uninitialized Nil Pointer (Recommended)

When the target variable is **a nil pointer** (passing a `**Struct` such as `&user` to `Scan`):
- If a record is found, the ORM **automatically allocates and populates** the struct;
- If no record is found, the pointer remains `nil` and **no** `sql.ErrNoRows` error is returned.

```go
var user *User
err := g.Model("user").Where("status", 1).Scan(&user)
if err != nil {
    return err
}
if user == nil {
    // Result is empty
}
```

### 2. Passing an Already Initialized Object

When the target object is **already initialized** (for example, `user := new(User)`, passing `*Struct` or a `**Struct` pointing to a non-nil struct to `Scan`):
- If a record is found, the ORM populates the object's fields;
- **If no record is found, the caller cannot use `user == nil` to detect an empty result**. Therefore, the ORM returns `sql.ErrNoRows` to notify the caller that no row was matched and the object still holds its initial values.

```go
var user = new(User)
err := g.Model("user").Where("status", 1).Scan(user)
if err != nil && !errors.Is(err, sql.ErrNoRows) {
    return err
}
if errors.Is(err, sql.ErrNoRows) {
    // Result is empty
}
```

:::tip
We recommend not pre-initializing the target object. Instead, declare a nil pointer `var user *User` and pass its address (`**Struct`, i.e. `&user`) to `Scan` so the ORM allocates it only when data is found, letting you uniformly check `user == nil`. See [Avoid Object Initialization and sql.ErrNoRows Judgment in Queries](https://goframe.org/en/docs/core/gdb-practice-avoid-object-initialization-and-sql-errnorows-error).
:::

## VI. `Struct` Slice

When scanning into a `Struct` slice via `Scan` (or `Result.Structs`), the behavior similarly depends on whether the passed slice is empty:

### 1. Passing an Empty Slice (Recommended)

When the passed slice is empty (length `0`, such as `var users []*User`):
- If records are found, the ORM automatically allocates and populates the slice;
- If no records are found, the slice remains empty and **no** `sql.ErrNoRows` error is returned.

```go
var users []*User
err := g.Model("user").Where("status", 1).Scan(&users)
if err != nil {
    return err
}
if len(users) == 0 {
    // Result is empty
}
```

### 2. Passing a Pre-Allocated Non-Empty Slice

When the passed slice already has a non-zero length (such as `make([]*User, 100)`):
- If records are found, the ORM overwrites elements starting from index `0`;
- **If no records are found, the caller cannot use `len(users) == 0` to detect an empty result**. Therefore, the ORM returns `sql.ErrNoRows` to indicate that no rows were matched and the slice was not modified. Make sure to exclude `sql.ErrNoRows` before returning other errors so the empty-result branch remains reachable:

```go
var users = make([]*User, 100)
err := g.Model("user").Where("status", 1).Scan(&users)
if err != nil && !errors.Is(err, sql.ErrNoRows) {
    return err
}
if errors.Is(err, sql.ErrNoRows) {
    // Result is empty
}
```

:::warning
Because `struct` conversion relies on `Go` reflection, it incurs some runtime overhead. If you convert large query result sets into `struct` slices and need higher throughput, consider implementing the custom `UnmarshalValue` method on your target `struct`:
[Type Conversion - Interface](https://goframe.org/en/docs/core/gconv-unmarshal-value)
:::
