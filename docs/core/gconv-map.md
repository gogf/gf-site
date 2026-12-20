---
title: "类型转换-Map转换"
url: "https://goframe.org/docs/core/gconv-map"
markdown_url: "https://goframe.org/docs/core/gconv-map.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "核心组件"
category: "核心组件 / 类型转换"
published: "2024-10-21"
updated: "2026-12-18"
description: "详细讲解 `GoFrame` 框架类型转换组件中的映射系列转换方法，全面覆盖 `Map`、`MapStrStr`、`Maps`/`SliceMap`、`MapToMap` 与 `MapToMaps` 的最新方法签名、适用场景与 `MapOption` 选项配置。深入剖析结构体默认标签识别优先级顺序（`gconv, param, c, p, json`）、空值忽略标签 `omitempty` 必须配合 `OmitEmpty: true` 选项生效的底层规则、递归深层转换、字符串及奇偶元素切片转映射，以及已废弃深层转换方法的平滑迁移指南。"
keywords: ["GoFrame", "GoFrame框架", "类型转换", "gconv", "Map转换", "MapOption", "MapStrStr", "Maps", "SliceMap", "MapToMap", "MapToMaps", "属性标签", "omitempty", "递归转换", "自定义标签", "JSON转Map", "切片转Map"]
---

# 类型转换-Map转换

`gconv` 提供了完整的 `Map` 系列类型转换方法，支持将任意 `map`、`struct` / `*struct`、`JSON` 字符串 / `[]byte` 以及奇偶元素切片/数组转换为 `map[string]any`、`map[string]string`、Map 切片或任意目标 `map` 类型。若输入无法转换，包级转换函数返回 `nil`。

## 方法定义与 `MapOption`

常用 `Map` 系列转换方法（源码位于 `util/gconv/gconv_map.go`、`gconv_maps.go`、`gconv_maptomap.go`、`gconv_maptomaps.go`）：

```go
// 将任意值转换为 map[string]any
func Map(value any, option ...MapOption) map[string]any

// 将任意值转换为 map[string]string
func MapStrStr(value any, option ...MapOption) map[string]string

// 将切片、JSON 数组字符串/[]byte 等转换为 []map[string]any
func Maps(value any, option ...MapOption) []map[string]any

// SliceMap 是 Maps 的别名
func SliceMap(anyInput any, option ...MapOption) []map[string]any

// 将任意 map（或可转为 map 的值）转换为目标 map 指针（如 *map[int]string、*map[string]User）
func MapToMap(params any, pointer any, mapping ...map[string]string) error

// 将切片（如 []map、[]*map、[]struct、[]*struct）转换为目标 map 切片指针（如 *[]map[string]string）
func MapToMaps(params any, pointer any, mapping ...map[string]string) error
```

`MapOption` 选项结构体定义如下（源码位于 `util/gconv/internal/converter/converter_map.go`）：

```go
type MapOption struct {
	// 是否递归转换嵌套的 struct/*struct、map、slice 等属性
	Deep bool

	// 是否过滤带有 omitempty 标签且为空值（nil、0、""、空切片/Map 等）的结构体属性
	OmitEmpty bool

	// 自定义优先识别的 struct tag 名称列表（会前置到默认标签优先级之前）
	Tags []string

	// 单个元素转换失败时是否继续转换其余元素
	ContinueOnError bool
}
```

:::warning 已废弃的 `*Deep` 方法说明
以下方法在源码中均已标记 `Deprecated`，请统一改用 `MapOption{Deep: true}`：

| 已废弃方法 | 推荐替代写法 |
| --- | --- |
| `gconv.MapDeep(value, tags...)` | `gconv.Map(value, gconv.MapOption{Deep: true, Tags: tags})` |
| `gconv.MapStrStrDeep(value, tags...)` | `gconv.MapStrStr(value, gconv.MapOption{Deep: true, Tags: tags})` |
| `gconv.MapsDeep(value, tags...)` | `gconv.Maps(value, gconv.MapOption{Deep: true, Tags: tags})` |
| `gconv.SliceMapDeep(value)` | `gconv.SliceMap(value, gconv.MapOption{Deep: true})` |
:::

:::tip 需要捕获转换错误时
包级 `gconv.Map`、`gconv.MapStrStr`、`gconv.Maps` 会忽略内部错误并返回结果（或 `nil`）。如需显式获取 `error`，请通过 `gconv.NewConverter()` 调用 `converter.Map`、`converter.MapStrStr`、`converter.SliceMap`，详见 [类型转换-Converter](https://goframe.org/docs/core/gconv-converter)。
:::

## 基本示例

支持将 `struct`、`*struct`、任意类型 `map`、`JSON` 字符串 / `[]byte`，以及切片/数组（偶数下标为键、奇数下标为值；长度为奇数时最后一个键对应的值为 `nil`）转换为 `map[string]any`：

```go
package main

import (
	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/util/gconv"
)

func main() {
	type User struct {
		Uid  int    `c:"uid"`
		Name string `c:"name"`
	}
	// 结构体对象
	g.Dump(gconv.Map(User{
		Uid:  1,
		Name: "john",
	}))
	// 结构体指针
	g.Dump(gconv.Map(&User{
		Uid:  1,
		Name: "john",
	}))
	// 任意 map 类型
	g.Dump(gconv.Map(map[int]int{
		100: 10000,
	}))
	// JSON 对象字符串或 []byte
	g.Dump(gconv.Map(`{"id":1,"name":"john"}`))
	g.Dump(gconv.Map([]byte(`{"city":"Beijing"}`)))
	// 奇偶元素切片：偶数下标为 key，奇数下标为 value（奇数长度时末尾值为 nil）
	g.Dump(gconv.Map([]string{"k1", "v1", "k2", "v2"}))
	g.Dump(gconv.Map([]string{"k1", "v1", "k2"}))
}
```

执行后，终端输出：

```
{
    "name": "john",
    "uid":  1,
}
{
    "name": "john",
    "uid":  1,
}
{
    "100": 10000,
}
{
    "id":   1,
    "name": "john",
}
{
    "city": "Beijing",
}
{
    "k1": "v1",
    "k2": "v2",
}
{
    "k1": "v1",
    "k2": nil,
}
```

## 属性标签与 `omitempty`

当转换 `struct` / `*struct` 类型时，仅转换公开属性（首字母大写），并自动识别结构体标签。默认标签识别优先级由 `gtag.StructTagPriority` 定义（源码位于 `util/gtag/gtag.go`），顺序为：

**`gconv` > `param` > `c` > `p` > `json`**（若均未设置，则使用结构体属性原名；推荐优先使用短标签 `c`、`p` 或标准 `json` 标签）。

同时支持以下标签属性特性：

- **`-` 忽略字段**：如 `` `c:"-"` `` 或 `` `json:"-"` ``，表示该属性不参与转换；
- **`omitempty` 忽略空值**：如 `` `c:"nickname,omitempty"` `` 或 `` `json:"nickname,omitempty"` ``。**注意**：根据源码实现（`converter_map.go`），标签中的 `,omitempty` **必须配合传入 `gconv.MapOption{OmitEmpty: true}`** 才会过滤空值字段（`nil`、`0`、`""`、空切片/Map 等）；默认不传 `OmitEmpty: true` 时仍会保留该键及其空值。

```go
package main

import (
	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/util/gconv"
)

func main() {
	type User struct {
		Uid      int
		Name     string `c:"-"`
		NickName string `c:"nickname,omitempty"`
		Pass1    string `c:"password1"`
		Pass2    string `c:"password2"`
	}
	user := User{
		Uid:   100,
		Name:  "john",
		Pass1: "123",
		Pass2: "456",
	}

	// 默认调用：不会触发 omitempty 过滤，"nickname": "" 仍会保留
	g.Dump(gconv.Map(user))

	// 开启 OmitEmpty: true 后，带 omitempty 标签且为空的 NickName 字段会被忽略
	g.Dump(gconv.Map(user, gconv.MapOption{OmitEmpty: true}))
}
```

执行后，终端输出：

```
{
    "Uid":       100,
    "nickname":  "",
    "password1": "123",
    "password2": "456",
}
{
    "Uid":       100,
    "password1": "123",
    "password2": "456",
}
```

## 自定义标签

我们可以给 `struct` 的属性自定义标签名称，并在调用 `gconv.Map` 时通过 `gconv.MapOption{Tags: []string{...}}` 指定优先识别的标签列表。自定义标签会被追加到默认优先级（`gconv, param, c, p, json`）之前；当传入单个元素时也支持逗号分隔写法（如 `[]string{"my-tag,orm"}`）。

```go
package main

import (
	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/util/gconv"
)

func main() {
	type User struct {
		Id   int    `c:"uid"`
		Name string `my-tag:"nick-name" c:"name"`
	}
	user := &User{
		Id:   1,
		Name: "john",
	}
	g.Dump(gconv.Map(user, gconv.MapOption{
		Tags: []string{"my-tag"},
	}))
}
```

执行后，输出结果为：

```
{
    "nick-name": "john",
    "uid":       1,
}
```

## 递归转换（`Deep: true`）

默认情况下，当 `struct` 的具名属性是另一个 `struct` / `*struct` 时（非无标签的匿名嵌入结构体），`gconv.Map(user)` 会保留该属性原始结构体对象作为键值；若希望递归将嵌套的子结构体、嵌套 `map` 和切片内的对象一并转换为 `map[string]any`，请传入 `gconv.MapOption{Deep: true}`：

```go
package main

import (
	"fmt"
	"reflect"

	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/util/gconv"
)

func main() {
	type Base struct {
		Id   int    `c:"id"`
		Date string `c:"date"`
	}
	type User struct {
		UserBase Base   `c:"base"`
		Passport string `c:"passport"`
		Password string `c:"password"`
		Nickname string `c:"nickname"`
	}
	user := &User{
		UserBase: Base{
			Id:   1,
			Date: "2026-01-01",
		},
		Passport: "john",
		Password: "123456",
		Nickname: "JohnGuo",
	}

	m1 := gconv.Map(user)
	m2 := gconv.Map(user, gconv.MapOption{Deep: true})
	g.Dump(m1, m2)
	fmt.Println(reflect.TypeOf(m1["base"]))
	fmt.Println(reflect.TypeOf(m2["base"]))
}
```

执行后，终端输出结果为：

```
{
    "base":     {
        Id:   1,
        Date: "2026-01-01",
    },
    "nickname": "JohnGuo",
    "passport": "john",
    "password": "123456",
}
{
    "base":     {
        "date": "2026-01-01",
        "id":   1,
    },
    "nickname": "JohnGuo",
    "passport": "john",
    "password": "123456",
}
main.Base
map[string]interface {}
```

## 其他常用 Map 转换方法

### `MapStrStr` 转换为字符串键值对

`gconv.MapStrStr` 将任意 `map`、`struct` 或 `JSON` 对象字符串转换为 `map[string]string`，同样支持通过 `gconv.MapOption` 配置 `Deep`、`OmitEmpty`、`Tags` 等选项：

```go
package main

import (
	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/util/gconv"
)

func main() {
	type User struct {
		Uid      int    `c:"uid"`
		Name     string `c:"name"`
		NickName string `c:"nickname,omitempty"`
	}
	m := gconv.MapStrStr(User{Uid: 100, Name: "john"}, gconv.MapOption{
		OmitEmpty: true,
	})
	g.Dump(m)
}
```

输出：

```
{
    "name": "john",
    "uid":  "100",
}
```

### `Maps` / `SliceMap` 转换为 Map 切片

`gconv.Maps`（别名 `gconv.SliceMap`）用于将结构体切片、Map 切片或 `JSON` 数组字符串 / `[]byte` 转换为 `[]map[string]any`，同样支持 `gconv.MapOption`：

```go
package main

import (
	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/util/gconv"
)

func main() {
	type User struct {
		Id   int    `c:"uid"`
		Name string `c:"name"`
	}
	// 结构体切片转 []map[string]any
	list := gconv.Maps([]User{
		{Id: 1, Name: "john"},
		{Id: 2, Name: "smith"},
	})
	g.Dump(list)

	// JSON 数组字符串转 []map[string]any
	jsonList := gconv.SliceMap(`[{"uid":1,"name":"john"},{"uid":2,"name":"smith"}]`)
	g.Dump(jsonList)
}
```

### `MapToMap` 与 `MapToMaps` 任意 Map 类型互转

当目标类型并非 `map[string]any`，而是具体键值类型的 `map`（如 `map[int]string`、`map[string]User`）或 Map 切片（如 `[]map[string]string`）时，可使用 `gconv.MapToMap` 与 `gconv.MapToMaps`（底层均委托给 `gconv.Scan`，支持可选的 `mapping` 参数用于元素为 `struct` 时的字段映射）：

```go
package main

import (
	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/util/gconv"
)

func main() {
	// map[string]any -> map[int]string
	var intStrMap map[int]string
	if err := gconv.MapToMap(map[string]any{"1": 100, "2": "hello"}, &intStrMap); err != nil {
		panic(err)
	}
	g.Dump(intStrMap)

	// []map[string]any -> []map[string]string
	var strMapSlice []map[string]string
	srcSlice := []map[string]any{
		{"id": 1, "name": "john"},
		{"id": 2, "name": "smith"},
	}
	if err := gconv.MapToMaps(srcSlice, &strMapSlice); err != nil {
		panic(err)
	}
	g.Dump(strMapSlice)
}
```

执行后，输出结果为：

```
{
    1: "100",
    2: "hello",
}
[
    {
        "id":   "1",
        "name": "john",
    },
    {
        "id":   "2",
        "name": "smith",
    },
]
```

## 相关文档

- [类型转换-Struct转换](https://goframe.org/docs/core/gconv-struct)
- [类型转换-Scan转换](https://goframe.org/docs/core/gconv-scan)
- [类型转换-ScanList转换](https://goframe.org/docs/core/gconv-scan-list)
- [类型转换-动态与指针转换](https://goframe.org/docs/core/gconv-dynamic-and-ptr)
- [类型转换-Converter](https://goframe.org/docs/core/gconv-converter)
