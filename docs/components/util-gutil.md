---
title: "工具方法-gutil"
url: "https://goframe.org/docs/components/util-gutil"
markdown_url: "https://goframe.org/docs/components/util-gutil.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "组件列表"
category: "组件列表 / 实用工具"
published: "2024-10-21"
updated: "2026-12-18"
description: "全面介绍GoFrame框架实用工具中的常用工具方法组件util/gutil，涵盖数据格式化打印（Dump/DumpWithType/DumpWithOption/DumpTo/DumpJson）、安全异步协程与异常捕获（Go/Try/TryCatch/Throw）、深拷贝与空值/类型/默认值辅助、泛型与基础比较器（ComparatorT/ComparatorTStr及各基础类型比较器）、Keys/Values与Map/Slice/List集合工具、结构体默认值填充与反射解引用等完整核心能力与可编译示例。"
keywords: ["GoFrame", "GoFrame框架", "gutil", "util/gutil", "工具方法", "Dump", "DumpWithType", "DumpWithOption", "DumpTo", "DumpJson", "gutil.Go", "TryCatch", "Throw", "Copy", "IsEmpty", "IsTypeOf", "Comparator", "ComparatorT", "MapMerge", "SliceToMap", "ListItemValues", "FillStructWithDefault", "OriginValueAndKind"]
---

# 工具方法-gutil

## 基本介绍

`gutil` 组件（`github.com/gogf/gf/v2/util/gutil`）封装了 `Go` 开发中常用的基础工具函数与类型，涵盖以下核心能力：

1. **数据格式化打印与调试**：`Dump`、`DumpWithType`、`DumpWithOption`、`DumpTo`、`DumpJson`
2. **安全异步协程与异常捕获**：`Go`、`Try`、`TryCatch`、`Throw`
3. **深拷贝、空值/类型判断与默认值**：`Copy`、`IsEmpty`、`IsTypeOf`、`GetOrDefaultStr`、`GetOrDefaultAny`
4. **泛型与基础比较器**：`ComparatorT`、`ComparatorTStr`、`Comparator` 及各基础类型比较器（供 `gtree`、`garray` 等有序容器使用）
5. **集合操作工具**：`Keys`、`Values`、`Map*` 系列、`Slice*` 系列、`List*` 系列与 `ItemValue`
6. **结构体与反射辅助**：`StructToSlice`、`FillStructWithDefault`、`OriginValueAndKind`、`OriginTypeAndKind`

**使用方式**：

```go
import "github.com/gogf/gf/v2/util/gutil"
```

**接口文档**：

[https://pkg.go.dev/github.com/gogf/gf/v2/util/gutil](https://pkg.go.dev/github.com/gogf/gf/v2/util/gutil)

## 数据格式化打印

`gutil` 提供了一组可读性极强的数据结构打印函数，常用于开发调试与对象检查。

```go
type DumpOption struct {
	WithType     bool // 是否附带变量类型与长度信息
	ExportedOnly bool // 针对结构体是否仅输出可导出字段（默认 false，会输出非导出字段）
}

func Dump(values ...any)
func DumpWithType(values ...any)
func DumpWithOption(value any, option DumpOption)
func DumpTo(writer io.Writer, value any, option DumpOption)
func DumpJson(value any)
```

| 函数 | 说明 |
| --- | --- |
| `Dump` | 以缩进美化格式将任意变量打印至标准输出（等价于 `WithType: false, ExportedOnly: false`） |
| `DumpWithType` | 与 `Dump` 类似，但额外附带每个字段的类型及长度信息（`WithType: true`） |
| `DumpWithOption` | 根据自定义 `DumpOption` 控制是否输出类型以及是否仅输出结构体导出字段 |
| `DumpTo` | 将格式化后的内容写入指定的 `io.Writer` |
| `DumpJson` | 美化打印 `JSON` 内容至标准输出；支持 `string`、`[]byte` 或任意可 `json.Marshal` 的 Go 对象 |

### `Dump` 与 `DumpWithType` 示例

```go
package main

import (
	"github.com/gogf/gf/v2/util/gutil"
)

type User struct {
	Name string
	Age  int
}

type Location struct {
	Province string
	City     string
}

type UserInfo struct {
	U User
	L Location
}

func main() {
	userList := []UserInfo{
		{
			U: User{Name: "郭强", Age: 18},
			L: Location{Province: "四川", City: "成都"},
		},
		{
			U: User{Name: "黄骞", Age: 18},
			L: Location{Province: "江苏", City: "南京"},
		},
	}

	gutil.Dump(userList)
	gutil.DumpWithType(userList)
}
```

执行后，`Dump` 输出：

```text
[
    {
        U: {
            Name: "郭强",
            Age:  18,
        },
        L: {
            Province: "四川",
            City:     "成都",
        },
    },
    {
        U: {
            Name: "黄骞",
            Age:  18,
        },
        L: {
            Province: "江苏",
            City:     "南京",
        },
    },
]
```

`DumpWithType` 输出：

```text
[]main.UserInfo(2) [
    main.UserInfo(2) {
        U: main.User(2) {
            Name: string(6) "郭强",
            Age:  int(18),
        },
        L: main.Location(2) {
            Province: string(6) "四川",
            City:     string(6) "成都",
        },
    },
    main.UserInfo(2) {
        U: main.User(2) {
            Name: string(6) "黄骞",
            Age:  int(18),
        },
        L: main.Location(2) {
            Province: string(6) "江苏",
            City:     string(6) "南京",
        },
    },
]
```

### `DumpWithOption`、`DumpTo` 与 `DumpJson` 示例

```go
package main

import (
	"bytes"
	"fmt"

	"github.com/gogf/gf/v2/util/gutil"
)

type Account struct {
	Name     string `json:"name"`
	Age      int    `json:"age"`
	password string // 非导出字段
}

func main() {
	acc := Account{
		Name:     "john",
		Age:      18,
		password: "secret",
	}

	// 1. 仅打印导出字段并附带类型信息
	gutil.DumpWithOption(acc, gutil.DumpOption{
		WithType:     true,
		ExportedOnly: true,
	})

	// 2. 写入自定义 io.Writer
	buf := bytes.NewBuffer(nil)
	gutil.DumpTo(buf, acc, gutil.DumpOption{ExportedOnly: true})
	fmt.Println("Buffer output:\n" + buf.String())

	// 3. 美化打印 JSON（可直接传结构体、JSON 字符串或 []byte）
	gutil.DumpJson(acc)
}
```

## 安全异步协程与异常捕获

在 `Go` 中，子协程内未捕获的 `panic` 会导致整个进程崩溃。`gutil` 提供了类似 `try...catch` 的异常捕获原语及带异常恢复的异步协程启动方法。

```go
func Go(
	ctx context.Context,
	goroutineFunc func(ctx context.Context),
	recoverFunc func(ctx context.Context, exception error),
)
func Try(ctx context.Context, try func(ctx context.Context)) (err error)
func TryCatch(ctx context.Context, try func(ctx context.Context), catch func(ctx context.Context, exception error))
func Throw(exception any)
```

- **`Go`**：启动一个异步协程并自动通过 `TryCatch` 包裹执行 `goroutineFunc`。当 `goroutineFunc` 发生 `panic` 时，若 `recoverFunc != nil` 则回调处理；若 `recoverFunc == nil` 则静默忽略异常。注意：如果 `recoverFunc` 自身再次触发 `panic`，该 `panic` 不会被二次捕获。
- **`Try`**：执行 `try(ctx)` 并捕获内部 `panic` 转换为 `error` 返回；若 `panic` 的值已是携带堆栈的 `gerror` 则保留原错误，否则以 `gcode.CodeInternalPanic` 包装。
- **`TryCatch`**：执行 `try(ctx)`，出现异常且 `catch != nil` 时将转换后的 `error` 传入 `catch(ctx, exception)`。
- **`Throw`**：触发 `panic(exception)`，可被 `Try`、`TryCatch` 或原生 `recover()` 捕获。

```go
package main

import (
	"context"
	"fmt"

	"github.com/gogf/gf/v2/os/gctx"
	"github.com/gogf/gf/v2/util/gutil"
)

func main() {
	ctx := gctx.New()

	// 1. Try 捕获 panic 并返回 error
	err := gutil.Try(ctx, func(ctx context.Context) {
		gutil.Throw("something went wrong")
	})
	fmt.Println("Try error:", err)

	// 2. TryCatch 同步捕获处理
	gutil.TryCatch(ctx, func(ctx context.Context) {
		gutil.Throw("business panic")
	}, func(ctx context.Context, exception error) {
		fmt.Println("TryCatch caught:", exception)
	})

	// 3. Go 安全启动异步协程
	done := make(chan struct{})
	gutil.Go(ctx, func(ctx context.Context) {
		panic("async worker panic")
	}, func(ctx context.Context, exception error) {
		defer close(done)
		fmt.Println("Go recovered:", exception)
	})
	<-done
}
```

## 深拷贝、空值/类型判断与默认值

```go
func Copy(src any) (dst any)
func IsEmpty(value any) bool
func IsTypeOf(value, valueInExpectType any) bool
func GetOrDefaultStr(def string, param ...string) string
func GetOrDefaultAny(def any, param ...any) any
```

| 函数 | 说明 |
| --- | --- |
| `Copy` | 对任意 Go 值执行深拷贝并返回副本。**注意**：受 Go 反射限制，结构体中的**非导出字段**（小写字母开头）无法被深拷贝 |
| `IsEmpty` | 判断给定值是否为空；对于 `nil`、`0`、`false`、`""`、长度为 `0` 的切片/Map/通道、零值 `time.Time` 等返回 `true`，其余返回 `false` |
| `IsTypeOf` | 判断 `value` 与 `valueInExpectType` 的运行时类型（`reflect.TypeOf`）是否完全一致 |
| `GetOrDefaultStr` | 若可变参数 `param` 传入且 `param[0] != ""` 则返回 `param[0]`，否则返回默认值 `def` |
| `GetOrDefaultAny` | 若可变参数 `param` 传入且 `param[0] != nil` 则返回 `param[0]`，否则返回默认值 `def` |

```go
package main

import (
	"fmt"

	"github.com/gogf/gf/v2/util/gutil"
)

func main() {
	// 深拷贝
	orig := map[string]any{"name": "goframe", "tags": []string{"go", "web"}}
	cloned := gutil.Copy(orig).(map[string]any)
	cloned["name"] = "changed"
	fmt.Println("orig:", orig["name"], "cloned:", cloned["name"])

	// 空值与类型判断
	fmt.Println("IsEmpty(0):", gutil.IsEmpty(0))
	fmt.Println("IsEmpty([]int{}):", gutil.IsEmpty([]int{}))
	fmt.Println("IsTypeOf:", gutil.IsTypeOf(123, 0))

	// 默认值辅助
	fmt.Println("GetOrDefaultStr:", gutil.GetOrDefaultStr("default", ""))
	fmt.Println("GetOrDefaultAny:", gutil.GetOrDefaultAny(100, nil))
}
```

## 泛型与基础比较器

`gutil` 内置了标准化的比较器类型与实现，约定返回值规则为：

- `a < b`：返回负数
- `a == b`：返回 `0`
- `a > b`：返回正数

这些比较器被广泛应用于 `gtree`、`garray.SortedArray` 等有序容器组件。

```go
// 泛型比较器
func ComparatorT[T cmp.Ordered](a, b T) int
func ComparatorTStr[T any](a, b T) int

// 通用 any 比较器类型及内置实现
type Comparator func(a, b any) int

func ComparatorString(a, b any) int
func ComparatorInt(a, b any) int
func ComparatorInt8(a, b any) int
func ComparatorInt16(a, b any) int
func ComparatorInt32(a, b any) int
func ComparatorInt64(a, b any) int
func ComparatorUint(a, b any) int
func ComparatorUint8(a, b any) int
func ComparatorUint16(a, b any) int
func ComparatorUint32(a, b any) int
func ComparatorUint64(a, b any) int
func ComparatorFloat32(a, b any) int
func ComparatorFloat64(a, b any) int
func ComparatorByte(a, b any) int
func ComparatorRune(a, b any) int
func ComparatorTime(a, b any) int
```

- `ComparatorT[T cmp.Ordered]`：基于 Go 标准库 `cmp.Compare` 实现，类型安全且无反射与装箱开销，推荐配合泛型容器使用。
- `ComparatorTStr[T any]`：将泛型参数通过 `gconv.String` 转换为字符串后比较。
- `Comparator*` 基础比较器：接收 `any` 类型，内部通过 `gconv` 转换后进行比较（`ComparatorTime` 使用 `time.Time.Compare`）。

```go
package main

import (
	"fmt"

	"github.com/gogf/gf/v2/util/gutil"
)

func main() {
	fmt.Println(gutil.ComparatorT(10, 20))        // -1
	fmt.Println(gutil.ComparatorT("b", "a"))      // 1
	fmt.Println(gutil.ComparatorTStr(100, 100))   // 0
	fmt.Println(gutil.ComparatorString("a", "b")) // -1
	fmt.Println(gutil.ComparatorInt("10", 5))     // 1
}
```

## 集合工具：`Keys`、`Values` 与 `Map*` 系列

### `Keys` 与 `Values`

```go
func Keys(mapOrStruct any) (keysOrAttrs []string)
func Values(mapOrStruct any) (values []any)
```

支持从任意 `map`、`struct` 及其指针中提取所有键名/字段名或对应的值切片；当结构体包含匿名嵌入结构体时会自动递归展开。

### `Map*` 系列方法

```go
func MapCopy(data map[string]any) (copy map[string]any)
func MapContains(data map[string]any, key string) (ok bool)
func MapDelete(data map[string]any, keys ...string)
func MapMerge(dstMap map[string]any, srcMaps ...map[string]any)
func MapMergeCopy(srcMaps ...map[string]any) (copy map[string]any)
func MapPossibleItemByKey(data map[string]any, key string) (foundKey string, foundValue any)
func MapContainsPossibleKey(data map[string]any, key string) bool
func MapOmitEmpty(data map[string]any)
func MapToSlice(data any) []any
```

| 函数 | 说明 |
| --- | --- |
| `MapCopy` | 对 `map[string]any` 执行浅拷贝 |
| `MapContains` | 检查 `map[string]any` 是否包含指定 `key` |
| `MapDelete` | 从 `map[string]any` 中批量删除多个 `keys` |
| `MapMerge` | 将一个或多个 `srcMaps` 原地合并到 `dstMap` 中（同名键后覆盖前） |
| `MapMergeCopy` | 合并多个 `srcMaps` 并返回一个全新的 `map[string]any` |
| `MapPossibleItemByKey` | 忽略大小写与连接符号（如 `_`、`-`）模糊查找匹配的键值对（性能开销相对较高） |
| `MapContainsPossibleKey` | 忽略大小写与连接符号模糊检查 `key` 是否存在（性能开销相对较高） |
| `MapOmitEmpty` | 原地删除 `data` 中所有满足 `IsEmpty(v)` 的空值项 |
| `MapToSlice` | 将任意 `map` 转为键值交替切片，例如 `{"K1": "v1", "K2": "v2"}` 转为 `["K1", "v1", "K2", "v2"]` |

```go
package main

import (
	"fmt"

	"github.com/gogf/gf/v2/util/gutil"
)

func main() {
	m1 := map[string]any{"user_name": "john", "empty": "", "age": 18}
	m2 := map[string]any{"role": "admin"}

	merged := gutil.MapMergeCopy(m1, m2)
	gutil.MapOmitEmpty(merged)
	fmt.Println("Keys:", gutil.Keys(merged))

	k, v := gutil.MapPossibleItemByKey(merged, "UserName")
	fmt.Println("Fuzzy match:", k, "=", v)
}
```

## 集合工具：`Slice*` 与 `List*` 系列

### `Slice*` 系列方法

```go
func SliceCopy(slice []any) []any
func SliceInsertBefore(slice []any, index int, values ...any) (newSlice []any)
func SliceInsertAfter(slice []any, index int, values ...any) (newSlice []any)
func SliceDelete(slice []any, index int) (newSlice []any)
func SliceToMap(slice any) map[string]any
func SliceToMapWithColumnAsKey(slice any, key any) map[any]any
```

| 函数 | 说明 |
| --- | --- |
| `SliceCopy` | 对 `[]any` 执行浅拷贝 |
| `SliceInsertBefore` | 在指定索引 `index` 之前插入一个或多个元素并返回新切片（索引越界时返回原切片） |
| `SliceInsertAfter` | 在指定索引 `index` 之后插入一个或多个元素并返回新切片（索引越界时返回原切片） |
| `SliceDelete` | 删除指定索引 `index` 处元素并返回新切片（索引越界时返回原切片） |
| `SliceToMap` | 将偶数长度的切片两两配对转为 `map[string]any`（如 `["K1", "v1", "K2", "v2"]`），若长度为奇数则返回 `nil` |
| `SliceToMapWithColumnAsKey` | 将元素为 `map` 或 `struct` 的切片按指定列/字段 `key` 的值映射为 `map[any]any` |

### `List*` 与 `ItemValue` 方法

```go
func ItemValue(item any, key any) (value any, found bool)
func ListItemValues(list any, key any, subKey ...any) (values []any)
func ListItemValuesUnique(list any, key string, subKey ...any) []any
func ListToMapByKey(list []map[string]any, key string) map[string]any
```

| 函数 | 说明 |
| --- | --- |
| `ItemValue` | 从 `map`、`*map`、`struct`、`*struct` 或切片中提取指定 `key` 对应的值 |
| `ListItemValues` | 从 `[]map` 或 `[]struct` 列表中提取所有元素的 `key`（以及可选嵌套 `subKey`）字段值切片 |
| `ListItemValuesUnique` | 与 `ListItemValues` 类似，并对提取结果去重 |
| `ListToMapByKey` | 将 `[]map[string]any` 按指定键 `key` 转为 `map[string]any`；若存在重复键，所有键对应的值将统一转为 `[]any` 切片 |

```go
package main

import (
	"fmt"

	"github.com/gogf/gf/v2/util/gutil"
)

func main() {
	// Slice 操作
	s := gutil.SliceInsertBefore([]any{1, 2, 3}, 1, 8, 9)
	fmt.Println("InsertBefore:", s) // [1 8 9 2 3]
	fmt.Println("SliceToMap:", gutil.SliceToMap([]any{"k1", "v1", "k2", "v2"}))

	// List 提取字段值与去重
	users := []map[string]any{
		{"id": 1, "dept": "eng"},
		{"id": 2, "dept": "ops"},
		{"id": 3, "dept": "eng"},
	}
	fmt.Println("IDs:", gutil.ListItemValues(users, "id"))             // [1 2 3]
	fmt.Println("Unique Depts:", gutil.ListItemValuesUnique(users, "dept")) // [eng ops]
	fmt.Println("By ID:", gutil.ListToMapByKey(users, "id"))
}
```

## 结构体与反射辅助

```go
func StructToSlice(data any) []any
func FillStructWithDefault(structPtr any) error

type (
	OriginValueAndKindOutput = reflection.OriginValueAndKindOutput
	OriginTypeAndKindOutput  = reflection.OriginTypeAndKindOutput
)
func OriginValueAndKind(value any) (out OriginValueAndKindOutput)
func OriginTypeAndKind(value any) (out OriginTypeAndKindOutput)
```

- **`StructToSlice(data any) []any`**：将结构体（或其指针）转换为键与值交替排列的切片 `["Field1", val1, "Field2", val2, ...]`。内部使用 `gconv.Map`，因此若结构体字段定义了转换标签会优先采用标签名。
- **`FillStructWithDefault(structPtr any) error`**：根据结构体字段上的 `default` 或短标签 `d` 自动为**空值字段**填充默认值（会递归处理嵌入及值类型嵌套结构体）。入参必须为非空结构体指针（`*struct`）。
- **`OriginValueAndKind` / `OriginTypeAndKind`**：剥离多层指针嵌套，一次性返回原始输入（`InputValue` / `InputType`、`InputKind`）与最底层解引用后的真实值/类型及种类（`OriginValue` / `OriginType`、`OriginKind`）。

```go
package main

import (
	"fmt"

	"github.com/gogf/gf/v2/util/gutil"
)

type Config struct {
	Host    string `d:"127.0.0.1"`
	Port    int    `default:"8080"`
	Enabled bool   `d:"true"`
}

func main() {
	cfg := Config{}
	if err := gutil.FillStructWithDefault(&cfg); err != nil {
		panic(err)
	}
	fmt.Printf("Filled config: %+v\n", cfg)

	fmt.Println("StructToSlice:", gutil.StructToSlice(&cfg))

	ptr := &cfg
	origin := gutil.OriginTypeAndKind(&ptr)
	fmt.Println("InputKind:", origin.InputKind, "OriginKind:", origin.OriginKind)
}
```
