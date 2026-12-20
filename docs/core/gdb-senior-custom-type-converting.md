---
title: "ORM高级特性-自定义类型转换"
url: "https://goframe.org/docs/core/gdb-senior-custom-type-converting"
markdown_url: "https://goframe.org/docs/core/gdb-senior-custom-type-converting.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "核心组件"
category: "核心组件 / 数据库ORM / ORM高级特性"
published: "2024-10-21"
updated: "2026-12-18"
description: "全面介绍 GoFrame 框架 ORM（gdb）的双向自定义类型转换机制：查询扫描侧深入解析独立转换器 gdb.GetConverter()、RegisterAnyConverterFunc/RegisterTypeConverterFunc 注册方式、内置 JSON 到基础类型切片自动转换以及 UnmarshalValue 接口；写入参数侧详解 ConvertValueForField 对 driver.Valuer、IsNil() bool 与 String() string 接口的支持。"
keywords: ["GoFrame", "GoFrame框架", "ORM", "gdb", "自定义类型转换", "GetConverter", "gconv.Converter", "RegisterTypeConverterFunc", "RegisterAnyConverterFunc", "UnmarshalValue", "IUnmarshalValue", "driver.Valuer", "ConvertValueForField", "IsNil", "String", "JSON切片转换"]
---

# ORM高级特性-自定义类型转换

## 基本介绍

在 `GoFrame ORM`（`gdb`）中，自定义类型转换分为两个方向：

1. **查询扫描侧（Database -> Go）**：在调用 `Model.Scan`、`Record.Struct`、`Result.Structs` 将数据库查询结果映射到结构体或自定义类型时生效，支持通过 **`gdb.GetConverter()` 注册转换函数** 或 **实现 `gconv.IUnmarshalValue` 等反序列化接口** 两种方式定制。
2. **写入参数侧（Go -> Database）**：在调用 `Insert`、`Save`、`Replace`、`Update` 等写入操作时，由 `Core.ConvertValueForField` 将 Go 参数转换为数据库可接受的值，支持 **`driver.Valuer`**、**`IsNil() bool`** 与 **`String() string`** 接口及默认 JSON 序列化。

## 查询扫描侧：独立转换器 `gdb.GetConverter()`

### 获取 ORM 内部转换器

`gdb` 内部维护了一个独立的 `gconv.Converter` 实例（源码位于 `database/gdb/gdb_converter.go`），对外通过 `gdb.GetConverter()` 暴露：

```go
// GetConverter returns the internal type converter for gdb.
func GetConverter() gconv.Converter
```

:::warning 重要：全局 `gconv` 注册对 ORM `Scan` 不生效
`gdb` 在包初始化时通过 `gconv.NewConverter()` 创建了**独立**的转换器实例，并专门用于 `Record.Struct`、`Result.Structs` 与 `Model.Scan`。

因此，直接调用包级函数 `gconv.RegisterTypeConverterFunc(...)` 或 `gconv.RegisterAnyConverterFunc(...)` **不会**作用于 ORM 的 `Scan` 映射！若希望自定义转换函数在 ORM 查询扫描中生效，**必须通过 `gdb.GetConverter()` 获取 ORM 转换器进行注册**（建议在程序 `init()` 或启动初始化阶段完成注册）。
:::

### 内置 JSON 字段到基础类型切片的自动转换

`gdb` 在包初始化时已自动向内部 `converter` 注册了 `sliceTypeConverterFunc`（位于 `database/gdb/gdb_converter.go`），原生支持将数据库中的 JSON 字符串或 `[]byte` 字段（例如 `'["go","goframe"]'`、`'[1,2,3]'`）在 `Scan` 映射到结构体时自动反序列化为以下 **9 种基础类型切片**：

- `[]string`
- `[]int`、`[]int32`、`[]int64`
- `[]uint`、`[]uint32`、`[]uint64`
- `[]float32`、`[]float64`

如果结构体属性就是上述基础切片类型，无需编写任何额外代码即可直接配合 `Scan` 使用。

### 注册自定义转换函数

`gdb.GetConverter()` 返回的 `gconv.Converter` 提供两种注册方式：

```go
// 1. 注册任意来源类型到指定目标类型的通用转换函数（ORM 场景推荐）
// type AnyConvertFunc func(from any, to reflect.Value) error
gdb.GetConverter().RegisterAnyConverterFunc(f gconv.AnyConvertFunc, types ...reflect.Type)

// 2. 注册精确类型对的转换函数，函数签名必须符合 func(T1) (T2, error)
// 注意：T1 必须为非指针类型，T2 必须为指针类型
gdb.GetConverter().RegisterTypeConverterFunc(f any) error
```

:::tip 何时选 `RegisterAnyConverterFunc` vs `RegisterTypeConverterFunc`？
- **`RegisterAnyConverterFunc`（ORM 场景推荐）**：执行 `Model.Scan` 时，单列数据来源于 `gdb.Record`（`map[string]*gvar.Var`），传入 `from` 的值通常是 `*gvar.Var`（实现了 `Val() any` 接口）或原始值。使用 `RegisterAnyConverterFunc` 只需关注目标类型（如 `reflect.TypeOf(MyType{})` / `reflect.TypeOf((*MyType)(nil))`），即可统一处理来自数据库的各种列值。
- **`RegisterTypeConverterFunc`**：适用于已知精确输入/输出类型对的转换（`func(T1) (*T2, error)`）。当转换来源为 `gdb.Record` 列值时，`T1` 为非指针类型 `gvar.Var`；若用于自定义结构体之间的映射，则 `T1` 为来源结构体类型。
:::

#### 示例 1：使用 `RegisterAnyConverterFunc` 转换自定义类型

下面演示将数据库中以逗号分隔的字符串（如 `"go,orm,cache"`）自动扫描为自定义的 `CommaTags` 类型（同时兼容值字段和指针字段）：

```go
package main

import (
	"fmt"
	"reflect"
	"strings"

	"github.com/gogf/gf/v2/database/gdb"
	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/os/gctx"
	"github.com/gogf/gf/v2/util/gconv"
)

type CommaTags []string

type Article struct {
	Id    uint64    `orm:"id"`
	Title string    `orm:"title"`
	Tags  CommaTags `orm:"tags"`
}

func init() {
	gdb.GetConverter().RegisterAnyConverterFunc(
		func(from any, to reflect.Value) error {
			raw := strings.TrimSpace(gconv.String(from))
			var tags CommaTags
			if raw != "" {
				for _, part := range strings.Split(raw, ",") {
					if item := strings.TrimSpace(part); item != "" {
						tags = append(tags, item)
					}
				}
			}
			if to.Kind() == reflect.Pointer {
				to.Set(reflect.ValueOf(&tags))
			} else {
				to.Set(reflect.ValueOf(tags))
			}
			return nil
		},
		reflect.TypeOf(CommaTags{}),
		reflect.TypeOf((*CommaTags)(nil)),
	)
}

func main() {
	var (
		ctx     = gctx.New()
		article *Article
	)
	err := g.Model("article").Ctx(ctx).WherePri(1).Scan(&article)
	if err != nil {
		g.Log().Fatal(ctx, err)
	}
	fmt.Printf("article: %+v\n", article)
}
```

#### 示例 2：使用 `RegisterTypeConverterFunc` 注册精确类型对

```go
package main

import (
	"strings"

	"github.com/gogf/gf/v2/container/gvar"
	"github.com/gogf/gf/v2/database/gdb"
)

type UpperText struct {
	Value string
}

func init() {
	// 注意：入参必须为非指针类型（来自 Record 列时为 gvar.Var），出参必须为指针类型
	err := gdb.GetConverter().RegisterTypeConverterFunc(func(in gvar.Var) (*UpperText, error) {
		return &UpperText{
			Value: strings.ToUpper(in.String()),
		}, nil
	})
	if err != nil {
		panic(err)
	}
}
```

更多 `Converter` 选项与自定义转换函数细节请参考 [类型转换-Converter](https://goframe.org/docs/core/gconv-converter) 与 [类型转换-自定义类型转换](https://goframe.org/docs/core/gconv-register-converter-func)。

## 查询扫描侧：实现 `UnmarshalValue` 等反序列化接口

如果自定义类型归当前项目维护，也可以直接为该类型实现 `gconv.IUnmarshalValue` 接口（或标准库 `encoding.TextUnmarshaler` / `json.Unmarshaler`），无需额外在 `gdb.GetConverter()` 中注册，无论是作为直接转换目标还是作为结构体属性都能自动生效：

```go
// 必须使用指针接收者实现 UnmarshalValue
type CommaTags []string

func (t *CommaTags) UnmarshalValue(value any) error {
	raw := strings.TrimSpace(gconv.String(value))
	if raw == "" {
		*t = nil
		return nil
	}
	*t = strings.Split(raw, ",")
	return nil
}
```

关于 `UnmarshalValue`、`UnmarshalText`、`UnmarshalJSON` 与 `Set` 接口的完整规范与匹配优先级，请参考 [类型转换-UnmarshalValue](https://goframe.org/docs/core/gconv-unmarshal-value) 章节。

## 写入参数侧：`ConvertValueForField` 接口支持机制

当通过 `Insert`、`Save`、`Replace`、`Update` 向数据库提交数据时，`gdb` 会逐字段调用 `Core.ConvertValueForField(ctx, fieldType, fieldValue)`（源码位于 `database/gdb/gdb_core_structure.go`）完成参数序列化。其核心处理顺序如下：

| 优先级 | 类型 / 接口 | 转换行为 |
| --- | --- | --- |
| 1 | `time.Time` / `*time.Time` / `gtime.Time` / `*gtime.Time` | 零值转为 `nil`（写入 `NULL`）；非零值按目标列类型格式化（`year` -> `"2006"`，`date` -> `"2006-01-02"`，`time` -> `"15:04:05"`，其余保留时间值）。 |
| 2 | `driver.Valuer`（`database/sql/driver`） | 调用 `Value() (driver.Value, error)` 并将返回值直接提交给数据库驱动，常用于 `sql.NullString`、`decimal.Decimal` 或自定义值对象。 |
| 3 | 切片 / 数组 / Map（`[]byte` 除外） | 自动通过 `json.Marshal` 序列化为 JSON 字节流写入；`[]byte` 保持原样写入二进制列。 |
| 4 | 自定义结构体实现 `IsNil() bool` | 若返回 `true`，自动转为 `nil` 向数据库写入 `NULL`（对应 `gdb` 内部 `iNil` 接口，适合封装可空值类型）。 |
| 5 | 自定义结构体实现 `String() string` | 若未触发 `IsNil()` 且实现了 `fmt.Stringer`（`String() string`），调用 `String()` 转为字符串写入。 |
| 6 | 其他自定义结构体 | 以上均不满足时，自动通过 `json.Marshal` 序列化为 JSON 字节流写入。 |

### 示例 1：实现 `driver.Valuer` + `UnmarshalValue` 完成读写闭环

```go
package main

import (
	"database/sql/driver"
	"strings"

	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/os/gctx"
	"github.com/gogf/gf/v2/util/gconv"
)

type CommaTags []string

// Value 实现 database/sql/driver.Valuer 接口，控制写入数据库时的格式
func (t CommaTags) Value() (driver.Value, error) {
	if len(t) == 0 {
		return "", nil
	}
	return strings.Join(t, ","), nil
}

// UnmarshalValue 实现 gconv.IUnmarshalValue 接口，控制查询 Scan 时的解析逻辑
func (t *CommaTags) UnmarshalValue(v any) error {
	s := strings.TrimSpace(gconv.String(v))
	if s == "" {
		*t = nil
		return nil
	}
	*t = strings.Split(s, ",")
	return nil
}

type Article struct {
	Id    uint64    `orm:"id"`
	Title string    `orm:"title"`
	Tags  CommaTags `orm:"tags"`
}

func main() {
	var ctx = gctx.New()

	// 写入时自动调用 CommaTags.Value() -> "go,goframe,orm"
	_, err := g.Model("article").Ctx(ctx).Data(Article{
		Title: "GoFrame ORM",
		Tags:  CommaTags{"go", "goframe", "orm"},
	}).Insert()
	if err != nil {
		g.Log().Fatal(ctx, err)
	}

	// 查询时自动调用 (*CommaTags).UnmarshalValue() 还原为切片
	var article *Article
	err = g.Model("article").Ctx(ctx).Where("title", "GoFrame ORM").Scan(&article)
	if err != nil {
		g.Log().Fatal(ctx, err)
	}
	g.Log().Debug(ctx, article)
}
```

### 示例 2：自定义可空结构体实现 `IsNil() bool` 与 `String() string`

```go
package main

import (
	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/os/gctx"
)

// NullableRemark 封装可空文本字段
type NullableRemark struct {
	Text  string
	Valid bool
}

// IsNil 返回 true 时，gdb 在写入/更新阶段会自动将该字段转为 NULL
func (n NullableRemark) IsNil() bool {
	return !n.Valid
}

// String 在 Valid 为 true 时提供写入数据库的字符串表示
func (n NullableRemark) String() string {
	return n.Text
}

func main() {
	var ctx = gctx.New()

	// Valid=false -> IsNil() 返回 true -> 数据库中 remark 列写入 NULL
	_, err := g.Model("user").Ctx(ctx).Data(g.Map{
		"name":   "john",
		"remark": NullableRemark{Valid: false},
	}).Insert()
	if err != nil {
		g.Log().Fatal(ctx, err)
	}

	// Valid=true -> IsNil() 返回 false -> 调用 String() 写入 "vip customer"
	_, err = g.Model("user").Ctx(ctx).Data(g.Map{
		"name":   "alice",
		"remark": NullableRemark{Text: "vip customer", Valid: true},
	}).Insert()
	if err != nil {
		g.Log().Fatal(ctx, err)
	}
}
```
