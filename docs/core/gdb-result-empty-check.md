---
title: "ORM结果处理-为空判断"
url: "https://goframe.org/docs/core/gdb-result-empty-check"
markdown_url: "https://goframe.org/docs/core/gdb-result-empty-check.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "核心组件"
category: "核心组件 / 数据库ORM / ORM结果处理"
published: "2024-10-21"
updated: "2026-12-18"
description: "详细讲解在GoFrame框架中进行ORM查询结果的为空判断方法，覆盖Result多条记录集合、Record单条数据记录、Value单列字段值、Array字段值切片以及Struct对象和Struct数组扫描时的nil判断与errors.Is(err, sql.ErrNoRows)错误处理注意事项。"
keywords: ["GoFrame", "GoFrame框架", "ORM", "gdb", "结果处理", "为空判断", "IsEmpty", "IsNil", "sql.ErrNoRows", "errors.Is", "gdb.Result", "gdb.Record", "gdb.Value", "gdb.Array", "gvar.Vars", "Struct对象", "Struct数组"]
---

# ORM结果处理-为空判断

使用 `GoFrame ORM` 对查询返回结果进行为空判断非常简便，大部分场景下可以直接判断返回数据是否为 `nil` 或长度为 `0`，或者调用 `IsEmpty` / `IsNil` 方法。

## 一、数据集合（多条）

`All` 方法返回 `gdb.Result`（底层为 `[]Record`），可以直接判断长度是否为 `0`：

```go
r, err := g.Model("order").Where("status", 1).All()
if err != nil {
    return err
}
if len(r) == 0 {
    // 结果为空
}
```

也可以使用 `Result.IsEmpty` 方法：

```go
r, err := g.Model("order").Where("status", 1).All()
if err != nil {
    return err
}
if r.IsEmpty() {
    // 结果为空
}
```

## 二、数据记录（单条）

`One` 方法返回 `gdb.Record`（底层为 `map[string]Value`），可以直接判断长度是否为 `0`：

```go
r, err := g.Model("order").Where("status", 1).One()
if err != nil {
    return err
}
if len(r) == 0 {
    // 结果为空
}
```

也可以使用 `Record.IsEmpty` 方法：

```go
r, err := g.Model("order").Where("status", 1).One()
if err != nil {
    return err
}
if r.IsEmpty() {
    // 结果为空
}
```

## 三、数据字段值

`Value` 方法返回单个字段的运行时泛型变量 `gdb.Value`（即 `*gvar.Var`）。调用 `Value` 时应配合 `Fields` 指定**单个查询字段**（或直接传入字段名，如 `.Value("amount")`），避免查询多列导致参数错误。

当未查询到任何记录时，`Value` 返回 `nil`；由于 `*gvar.Var` 的 `IsNil` 与 `IsEmpty` 方法均对 `nil` 接收者安全，因此可以直接调用：

```go
r, err := g.Model("order").Fields("amount").Where("status", 1).Value()
if err != nil {
    return err
}
if r.IsEmpty() {
    // 未查询到记录，或字段值为零值（如 0、""、false、NULL）
}
```

:::tip `IsNil` 与 `IsEmpty` 的区别
- `r.IsNil()`：仅在未查询到记录（`r == nil`）或数据库字段值为 `NULL` 时返回 `true`，适合需要区分 `NULL` 与业务零值（如 `0`、`""`、`false`）的场景。
- `r.IsEmpty()`：在 `IsNil()` 为 `true` 以及字段值为空值/零值（`0`、`""`、`false` 等）时均返回 `true`。
:::

## 四、字段值数组

`Array` 方法用于查询单列字段值列表，返回类型为 `gdb.Array`（即 `gvar.Vars`，底层为 `[]*gvar.Var`）。调用时同样应通过 `Fields` 指定单个字段（或直接传入字段名，如 `.Array("id")`），判断为空只需检查长度是否为 `0`：

```go
r, err := g.Model("order").Fields("id").Where("status", 1).Array()
if err != nil {
    return err
}
if len(r) == 0 {
    // 结果为空
}
// gdb.Array（gvar.Vars）支持便捷的批量切片转换方法，如 r.Int64s()、r.Ints()、r.Strings() 等
ids := r.Int64s()
```

## 五、`Struct` 对象（🔥注意🔥）

对于通过 `Scan` 映射到 `Struct` 对象（或调用 `Record.Struct`）的场景，**判空行为取决于传入指针是否已初始化**。

### 1. 传入未初始化的空指针（推荐）

当传递的对象**本身是一个空指针**（即向 `Scan` 传入 `**Struct` 类型，如 `&user`）时：
- 如果查询到数据，ORM 会在内部**自动创建并初始化**该对象并赋值；
- 如果没有查询到数据，该指针仍保持为 `nil`，且**不会**返回 `sql.ErrNoRows` 错误。

```go
var user *User
err := g.Model("user").Where("status", 1).Scan(&user)
if err != nil {
    return err
}
if user == nil {
    // 结果为空
}
```

### 2. 传入已初始化的对象

当传递的对象**本身已经初始化**（例如 `user := new(User)`，向 `Scan` 传入 `*Struct` 或指向非空指针的 `**Struct`）时：
- 如果查询到数据，ORM 会在内部将数据赋值到该对象；
- **如果没有查询到数据，调用方无法通过 `user == nil` 判断结果为空**。因此 ORM 会返回 `sql.ErrNoRows` 错误，提示开发者未查询到任何数据且对象属性仍保持原有初始化值，以便进一步判断。

```go
var user = new(User)
err := g.Model("user").Where("status", 1).Scan(user)
if err != nil && !errors.Is(err, sql.ErrNoRows) {
    return err
}
if errors.Is(err, sql.ErrNoRows) {
    // 结果为空
}
```

:::tip
推荐开发者不要提前初始化结果对象，而是直接声明空指针 `var user *User` 并向 `Scan` 传入指针的地址（`**Struct` 类型，即 `&user`），由 ORM 根据查询结果自动完成初始化，再通过 `user == nil` 统一判空。详见 [查询时避免返回对象初始化及sql.ErrNoRows判断](https://goframe.org/docs/core/gdb-practice-avoid-object-initialization-and-sql-errnorows-error)。
:::

## 六、`Struct` 数组

`Scan` 映射到 `Struct` 切片（或调用 `Result.Structs`）时，同样取决于传入的切片是否为空：

### 1. 传入空切片（推荐）

当传递的对象切片本身为空（长度为 `0`，如 `var users []*User`）时：
- 如果查询到数据，ORM 会在内部自动创建并填充切片元素；
- 如果没有查询到数据，切片仍保持为空，且**不会**返回 `sql.ErrNoRows` 错误。

```go
var users []*User
err := g.Model("user").Where("status", 1).Scan(&users)
if err != nil {
    return err
}
if len(users) == 0 {
    // 结果为空
}
```

### 2. 传入已预分配非空长度的切片

当传递的对象切片本身不是空切片（例如 `make([]*User, 100)`，初始长度大于 `0`）时：
- 如果查询到数据，ORM 会在内部从索引 `0` 开始覆盖赋值；
- **如果没有查询到数据，调用方无法通过 `len(users) == 0` 判断结果为空**。因此 ORM 会返回 `sql.ErrNoRows` 错误，提醒开发者未查询到任何数据且切片未被赋值。此时需先排除 `sql.ErrNoRows` 再返回其他错误，避免判空分支不可达：

```go
var users = make([]*User, 100)
err := g.Model("user").Where("status", 1).Scan(&users)
if err != nil && !errors.Is(err, sql.ErrNoRows) {
    return err
}
if errors.Is(err, sql.ErrNoRows) {
    // 结果为空
}
```

:::warning
由于 `struct` 转换利用了 `Go` 反射特性，执行性能会有一定损耗。如果您涉及大量查询结果数据的 `struct` 切片转换，并且希望进一步提升性能，请参考自定义实现对应 `struct` 的 `UnmarshalValue` 方法：
[类型转换-UnmarshalValue](https://goframe.org/docs/core/gconv-unmarshal-value)
:::
