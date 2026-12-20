---
title: "ORM结果处理-结果类型"
url: "https://goframe.org/docs/core/gdb-result-types"
markdown_url: "https://goframe.org/docs/core/gdb-result-types.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "核心组件"
category: "核心组件 / 数据库ORM / ORM结果处理"
published: "2024-10-21"
updated: "2026-12-18"
description: "全面介绍GoFrame框架ORM结果处理的核心数据类型，涵盖Value、Array(gvar.Vars)、Record、Result、Map、List以及写操作结果SqlResult的定义与常用方法，详细说明Record/Result转Struct与Map切片映射规则、gdb.GetConverter转换器机制及JSON/XML序列化特性。"
keywords: ["GoFrame", "GoFrame框架", "ORM", "gdb", "结果类型", "数据结构", "Value", "Array", "gvar.Vars", "Record", "Result", "Map", "List", "SqlResult", "Structs", "GetConverter", "JSON序列化", "数据库查询"]
---

# ORM结果处理-结果类型

## 一、数据结构

`gdb` 定义的查询与写操作核心结果类型如下：

```go
// 查询结果核心类型（database/gdb/gdb.go）
type Value  = *gvar.Var        // 返回数据表单个字段值（运行时泛型变量）
type Array  = gvar.Vars        // 返回数据表单列字段值切片（[]*gvar.Var）
type Record   map[string]Value // 返回单条数据表记录键值对
type Result   []Record         // 返回多条数据表记录列表
type Map    = map[string]any   // 通用 Map 别名，对应单条原生 Go 值记录
type List   = []Map            // 通用 Map 切片别名，对应多条原生 Go 值记录
```

写操作（`Insert`、`Update`、`Delete`、`Save`、`Replace`、`Exec` 等）底层封装了 `SqlResult`（实现了标准库 `sql.Result` 接口，并支持批量写入场景下的影响行数累计）：

```go
// 写操作执行结果（database/gdb/gdb_result.go）
type SqlResult struct {
    Result   sql.Result
    Affected int64
}

func (r *SqlResult) RowsAffected() (int64, error) // 返回受影响的行数
func (r *SqlResult) LastInsertId() (int64, error) // 返回最后插入的自增 ID
func (r *SqlResult) MustGetAffected() int64       // 返回受影响的行数，出错时直接 panic
func (r *SqlResult) MustGetInsertId() int64       // 返回最后插入的自增 ID，出错时直接 panic
```

核心类型说明：

1. `Value` / `Array` / `Record` / `Result` 用于 `ORM` 查询操作的结果返回；`Map` / `List` 表示去除了 `*gvar.Var` 包装后的原生 `Go` 值结构。
2. `Result` 表示**多条数据表记录列表**，`Record` 表示**单条数据表记录**，`Value` 表示记录中的**单个字段值**，`Array` 表示**单列字段值切片**。
3. `Value` 是 `*gvar.Var` 的类型别名，提供了丰富的类型转换与判断方法（详见 [泛型类型-gvar](https://goframe.org/docs/components/container-gvar)）。
4. `Array` 是 `gvar.Vars`（`[]*gvar.Var`）的类型别名，由 `Model.Array`、`DB.GetArray` 以及 `Result.Array` 统一返回，内置了丰富的批量切片转换方法：
   - 数值与基础类型切片：`Strings()`、`Bools()`、`Ints()`、`Int8s()`、`Int16s()`、`Int32s()`、`Int64s()`、`Uints()`、`Uint8s()`、`Uint16s()`、`Uint32s()`、`Uint64s()`、`Float32s()`、`Float64s()`、`Interfaces()`
   - 结构体切片扫描：`Scan(pointer any, mapping ...map[string]string) error`

```go
// 直接将单列查询结果批量转换为 []int64 或 []string，无需手动循环遍历
res, err := g.Model("user").Fields("uid").Array()
if err != nil {
    return err
}
uids := res.Int64s()
```

举个🌰：

![](https://goframe.org/markdown/c4af671f6f43d161fc776afdffaaa047.png)

![](https://goframe.org/markdown/73f857180655a5dc19eb8deb79d3a774.png)

![](https://goframe.org/markdown/d8aedba99def08d9ad5e244dd0bde66a.png)

## 二、`Record` 数据记录

接口文档：[https://pkg.go.dev/github.com/gogf/gf/v2/database/gdb#Record](https://pkg.go.dev/github.com/gogf/gf/v2/database/gdb#Record)

### 常用方法概览

| 方法签名 | 说明 |
| --- | --- |
| `Map() Map` | 将 `Record` 转换为原生 `map[string]any`（每个字段值调用 `v.Val()` 解包）。 |
| `GMap() *gmap.StrAnyMap` | 将 `Record` 转换为并发安全的 `*gmap.StrAnyMap` 对象。 |
| `Json() string` | 将 `Record` 序列化为 `JSON` 字符串。 |
| `Xml(rootTag ...string) string` | 将 `Record` 序列化为 `XML` 字符串，可指定根节点标签名。 |
| `Struct(pointer any) error` | 将单条记录转换为目标 `struct`（支持 `*struct` / `**struct`）；若记录为空且 `pointer` 指向已初始化对象，则返回 `sql.ErrNoRows`。 |
| `IsEmpty() bool` | 判断当前记录是否为空（`len(r) == 0`）。 |

### 转换为 `Struct` 示例

`gdb` 为数据表记录操作提供了极高的灵活性和简便性，除了支持以 `map` 的形式访问/操作数据表记录以外，也支持将数据表记录转换为 `struct` 进行处理。以下使用一个简单的示例演示该特性。

首先，用户表结构如下：

```sql
CREATE TABLE `user` (
  `uid` int(10) unsigned NOT NULL AUTO_INCREMENT,
  `name` varchar(30) NOT NULL DEFAULT '' COMMENT '昵称',
  `site` varchar(255) NOT NULL DEFAULT '' COMMENT '主页',
  PRIMARY KEY (`uid`)
) ENGINE=InnoDB AUTO_INCREMENT=1 DEFAULT CHARSET=utf8;
```

其次，表数据如下：

```text
uid  name   site
1    john   https://goframe.org
```

最后，示例程序如下：

```go
package main

import (
    "github.com/gogf/gf/v2/frame/g"
    "github.com/gogf/gf/v2/os/gctx"
)

type User struct {
    Uid  int
    Name string
}

func main() {
    var (
        user *User
        ctx  = gctx.New()
    )
    err := g.DB().Model("user").Ctx(ctx).Where("uid", 1).Scan(&user)
    if err != nil {
        g.Log().Header(false).Fatal(ctx, err)
    }
    if user != nil {
        g.Log().Header(false).Print(ctx, user)
    }
}
```

执行后，输出结果为：

```json
{"Uid":1,"Name":"john"}
```

这里我们自定义了一个 `struct`，里面只包含了 `Uid` 和 `Name` 属性，并不需要与数据表全部字段一一对应，这也是 `ORM` 灵活的特性之一：支持按目标结构体的属性自动筛选查询字段。

通过 `gdb.Model.Scan` 方法可以将查询到的数据记录转换为 `struct` 对象或切片。当传递的参数为 `&user`（`**User` 类型）时，将会转换为单个**结构体对象**；当传递 `[]*User` 或 `[]User` 的指针时，将会转换为**结构体切片**结果。具体用法请参考后续示例及链式操作章节。

**属性字段映射规则：**

`map` 中的键名为 `uid`、`name`、`site`，而 `struct` 中的属性为 `Uid`、`Name`，它们之间遵循以下映射规则：

1. `struct` 中需要匹配的属性必须为公开属性（首字母大写）；
2. 优先匹配 `struct` 属性上的 `orm` 标签（如 `` `orm:"user_name"` ``）；
3. 若未指定标签，记录中的键名会自动按照**不区分大小写**且**忽略 `-` / `_` / 空格**的方式与 `struct` 属性名匹配；
4. 如果匹配成功，则将键值转换并赋值给属性；如果无法匹配，则忽略该键值。

以下是几个常见的匹配示例：

```text
记录键名     struct属性     是否匹配
name        Name           match
Email       Email          match
nickname    NickName       match
NICKNAME    NickName       match
Nick-Name   NickName       match
nick_name   NickName       match
nick_name   Nick_Name      match
NickName    Nick_Name      match
Nick-Name   Nick_Name      match
```

:::tip
数据库结果集转 `struct` 的底层由 `gdb` 内置的独立类型转换器 `gdb.GetConverter()`（`gconv.Converter` 实例，优先识别 `orm` 标签并内置切片 `JSON` 字段解码支持）实现。如果您需要**自定义属性类型转换**或了解更多映射规则，可以通过 `gdb.GetConverter()` 注册自定义转换函数，或参考 [类型转换-Struct转换](https://goframe.org/docs/core/gconv-struct) 与 [类型转换-UnmarshalValue](https://goframe.org/docs/core/gconv-unmarshal-value) 章节。
:::

## 三、`Result` 数据集合

接口文档：[https://pkg.go.dev/github.com/gogf/gf/v2/database/gdb#Result](https://pkg.go.dev/github.com/gogf/gf/v2/database/gdb#Result)

### 常用方法概览

`Result` 提供了丰富的集合检索、分组索引、分块切片、序列化及结构体/Map 切片转换方法：

| 方法签名 | 说明 |
| --- | --- |
| `IsEmpty() bool` | 判断结果集是否为空（`r == nil \|\| len(r) == 0`）。 |
| `Len() int` / `Size() int` | 返回结果集中的记录条数（`Size` 为 `Len` 的别名）。 |
| `List() List` | 将 `Result` 转换为 `[]map[string]any`（对每条记录调用 `Record.Map()`）。 |
| `Array(field ...string) Array` | 提取指定列的字段值列表返回 `gdb.Array`（`gvar.Vars`）；不传 `field` 时默认取首条记录的第一个字段。 |
| `Chunk(size int) []Result` | 将内存中的结果集按每批 `size` 条切分为多个 `Result` 子切片（`size < 1` 返回 `nil`）。 |
| `Json() string` | 将结果集序列化为 `JSON` 数组字符串。 |
| `Xml(rootTag ...string) string` | 将结果集序列化为 `XML` 字符串。 |
| `MapKeyStr(key string) map[string]Map` | 以指定字段的字符串值作为键，返回 `map[string]Map`。 |
| `MapKeyInt(key string) map[int]Map` | 以指定字段的 `int` 值作为键，返回 `map[int]Map`。 |
| `MapKeyUint(key string) map[uint]Map` | 以指定字段的 `uint` 值作为键，返回 `map[uint]Map`。 |
| `MapKeyValue(key string) map[string]Value` | 以指定字段的字符串值作为键，返回 `map[string]Value`；当存在重复键时，对应值会自动组织为切片。 |
| `RecordKeyStr(key string) map[string]Record` | 以指定字段的字符串值作为键，返回 `map[string]Record`。 |
| `RecordKeyInt(key string) map[int]Record` | 以指定字段的 `int` 值作为键，返回 `map[int]Record`。 |
| `RecordKeyUint(key string) map[uint]Record` | 以指定字段的 `uint` 值作为键，返回 `map[uint]Record`。 |
| `Structs(pointer any) error` | 将结果集转换为结构体切片（`*[]struct` / `*[]*struct`）或 Map 切片（`*[]map` / `*[]*map`）。 |
| `ScanList(structSlicePointer any, bindToAttrName string, relationAttrNameAndFields ...string) error` | 将结果集按关联字段绑定到目标结构体切片的嵌套属性上，用于动态关联聚合。 |

### 原生类型与 `JSON` / `XML` 序列化说明

在 `GoFrame v2` 中，数据库查询行在扫描阶段（`RowsToResult`）已通过驱动的 `ConvertColumnValueForLocal` 自动将底层字段值转换为对应的原生 `Go` 类型（如 `int64`、`float64`、`string`、`bool`、`*gtime.Time` 等），并封装为 `Value`（`*gvar.Var`）。由于 `*gvar.Var` 原生实现了 `json.Marshaler` 接口，因此 `Record` 和 `Result` 可以直接用于 `JSON` 序列化。

在以下常见场景中，推荐使用辅助转换方法：
- 需要去除 `*gvar.Var` 包装、直接获取原生 `map[string]any` / `[]map[string]any` 时，调用 `Record.Map()` 或 `Result.List()`；
- 需要直接输出序列化字符串时，调用 `Record.Json()` / `Record.Xml()` 或 `Result.Json()` / `Result.Xml()`；
- 需要按业务主键快速检索记录时，调用 `Result.MapKeyInt("uid")`、`Result.RecordKeyStr("name")` 等索引方法。

### 转换为 `Struct` 切片示例

```go
package main

import (
    "github.com/gogf/gf/v2/frame/g"
    "github.com/gogf/gf/v2/os/gctx"
)

type User struct {
    Uid  int
    Name string
    Site string
}

func main() {
    var (
        users []*User
        ctx   = gctx.New()
    )
    err := g.DB().Model("user").Ctx(ctx).Where("uid", 1).Scan(&users)
    if err != nil {
        g.Log().Header(false).Fatal(ctx, err)
    }
    if len(users) > 0 {
        g.Log().Header(false).Print(ctx, users)
    }
}
```

执行后，输出结果为：

```json
[{"Uid":1,"Name":"john","Site":"https://goframe.org"}]
```

### 扫描到 `Map` 切片（`*[]map` / `*[]*map`）

除结构体切片外，`Result.Structs`（以及 `Model.Scan`、`Raw(...).Scan`）还支持直接扫描到 `*[]map` 与 `*[]*map`（例如 `[]map[string]any`、`[]*map[string]any`、`[]map[string]string`），填充的字段值与 `Result.List()` 一致（为解包后的原生 `Go` 值，而非 `*gvar.Var`）：

```go
// 扫描到 []map[string]any
var rows []map[string]any
err := g.DB().Model("user").Ctx(ctx).Where("uid", 1).Scan(&rows)
if err != nil {
    g.Log().Header(false).Fatal(ctx, err)
}

// 也可以直接通过 Result.Structs 转换，支持自定义 map 值类型（如 map[string]string）
var strRows []map[string]string
res, err := g.DB().Model("user").Ctx(ctx).Where("uid", 1).All()
if err != nil {
    g.Log().Header(false).Fatal(ctx, err)
}
err = res.Structs(&strRows)
```
