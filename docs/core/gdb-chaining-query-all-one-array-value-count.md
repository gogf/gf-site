---
title: "ORM查询-常用查询方法"
url: "https://goframe.org/docs/core/gdb-chaining-query-all-one-array-value-count"
markdown_url: "https://goframe.org/docs/core/gdb-chaining-query-all-one-array-value-count.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "核心组件"
category: "核心组件 / 数据库ORM / ORM链式操作 / ORM链式操作-数据查询"
published: "2024-10-21"
updated: "2026-12-18"
description: "详细介绍GoFrame框架ORM组件中最常用的六个数据查询方法：All、One、Array、Value、Count与CountColumn，包含最新方法签名、gdb.Array(gvar.Vars)便捷类型转换、直接传参用法、可编译示例代码以及Array/Value/Count在多列结果下的CodeInvalidParameter校验规则。"
keywords: ["GoFrame", "GoFrame框架", "ORM", "gdb", "数据查询", "All", "One", "Array", "Value", "Count", "CountColumn", "gvar.Vars", "CodeInvalidParameter", "多列校验", "链式操作", "查询方法"]
---

# ORM查询-常用查询方法

## 基本介绍

数据查询最常用的六个链式终端方法如下：

```go
func (m *Model) All(where ...any) (Result, error)
func (m *Model) One(where ...any) (Record, error)
func (m *Model) Array(fieldsAndWhere ...any) (Array, error)
func (m *Model) Value(fieldsAndWhere ...any) (Value, error)
func (m *Model) Count(where ...any) (int, error)
func (m *Model) CountColumn(column string) (int, error)
```

方法与返回类型说明：

1. `All`：查询并返回多条记录的列表 `Result`（`type Result []Record`）；无匹配记录时返回 `nil, nil`。
2. `One`：查询并返回单条记录 `Record`（`type Record map[string]Value`），内部自动追加 `LIMIT 1`；无匹配记录时返回 `nil, nil`。
3. `Array`：查询指定单列的数据并返回 `Array`（`type Array = gvar.Vars`，即 `[]*gvar.Var`）。由于返回类型是 `gvar.Vars`，可直接调用 `.Strings()`、`.Ints()`、`.Int64s()`、`.Float64s()`、`.Interfaces()`、`.Scan(...)` 等方法完成批量类型转换。
4. `Value`：查询并返回单条记录的单个字段值 `Value`（`type Value = *gvar.Var`），内部自动追加 `LIMIT 1`，常结合 `Fields` 使用。
5. `Count`：查询并返回符合条件的记录总数（默认执行 `SELECT COUNT(1) FROM ...`）。
6. `CountColumn`：对指定字段列统计总数，等价于 `Fields(column).Count()`，生成 `SELECT COUNT(column) FROM ...`（若 `column` 为空字符串则直接返回 `0, nil`）。

:::tip
- `All`、`One`、`Count` 均支持直接传入可选的 `where` 条件参数（格式与 `Where` 一致）。
- `Array` 与 `Value` 也支持直接传入可选的 `fieldsAndWhere` 参数：第 1 个参数为查询字段名，后续参数作为 `Where` 条件。若前面已经通过 `Fields` 指定了字段，则可直接无参调用 `Array()` / `Value()`。
:::

## 使用示例

```go
// 查询多条记录
// SELECT * FROM `user` WHERE score>60
all, err := g.Model("user").Where("score>?", 60).All()

// 查询单条记录
// SELECT * FROM `user` WHERE score>60 LIMIT 1
one, err := g.Model("user").Where("score>?", 60).One()

// 查询指定字段列，并利用 gdb.Array(gvar.Vars) 转换为 []string
// SELECT `name` FROM `user` WHERE score>60
arr, err := g.Model("user").Fields("name").Where("score>?", 60).Array()
names := arr.Strings()

// Array 简写形式：直接传入字段名与 Where 条件
// SELECT `id` FROM `user` WHERE `status`=1
ids, err := g.Model("user").Array("id", "status", 1)
idList := ids.Int64s()

// 查询单个字段值
// SELECT `name` FROM `user` WHERE `uid`=1 LIMIT 1
val, err := g.Model("user").Fields("name").Where("uid", 1).Value()
name := val.String()

// Value 简写形式：直接传入字段名与 Where 条件
// SELECT `name` FROM `user` WHERE `uid`=1 LIMIT 1
val, err = g.Model("user").Value("name", "uid", 1)

// 查询记录总数
// SELECT COUNT(1) FROM `user` WHERE `status` IN(1,2,3)
count, err := g.Model("user").Where("status", g.Slice{1, 2, 3}).Count()

// 统计指定非空列数量
// SELECT COUNT(`uid`) FROM `user` WHERE `status`=1
colCount, err := g.Model("user").Where("status", 1).CountColumn("uid")
```

## 注意事项：`Array` / `Value` / `Count` 的多列校验规则

`Array()`、`Value()`、`Count()` 的语义均为提取结果集中的**单一列**数据。由于 Go 的 `map`（即 `Record`）遍历顺序是随机的，`gdb` 在执行这三个方法时会执行以下列定位与安全校验机制：

1. 直接执行数据库查询（或命中包含首列元数据的查询缓存）时，`gdb` 会通过内部上下文记录结果集的第一个列名（`FirstResultColumn`），优先返回该列的值。
2. 当无法确定唯一首列（例如命中缺少首列元数据的外部/历史缓存，或其他 `FirstResultColumn` 为空的场景）且结果记录中存在**多列**（`len(recordFields) != 1`）时，`gdb` **不会**随机返回其中某一列，而是直接返回错误码为 `gcode.CodeInvalidParameter` 的错误：
   - `invalid fields for "Array" operation, result fields number "...", but expect one`
   - `invalid fields for "Value" operation, result fields number "...", but expect one`
   - `invalid fields for "Count" operation, result fields number "...", but expect one`

:::warning
**最佳实践**：调用 `Array()` 或 `Value()` 时，务必通过 `Fields("col")` 或 `Array("col", ...)` / `Value("col", ...)` **显式指定单个字段**，避免在未指定字段（`SELECT *`）或指定多个字段的情况下调用，以确保在直连数据库与开启查询缓存时行为始终一致且可预测。
:::

## 相关阅读

- [ORM查询-Where条件](https://goframe.org/docs/core/gdb-chaining-query-where)
- [ORM查询-AllAndCount](https://goframe.org/docs/core/gdb-chaining-query-all-and-count)
- [ORM查询-ScanAndCount](https://goframe.org/docs/core/gdb-chaining-query-scan-and-count)
- [ORM查询-Exist](https://goframe.org/docs/core/gdb-chaining-query-exist)
- [ORM查询-分页与分块查询](https://goframe.org/docs/core/gdb-chaining-query-page-chunk)
- [ORM查询-分区查询](https://goframe.org/docs/core/gdb-chaining-query-partition)
