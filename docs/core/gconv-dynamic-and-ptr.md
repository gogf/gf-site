---
title: "类型转换-动态与指针转换"
url: "https://goframe.org/docs/core/gconv-dynamic-and-ptr"
markdown_url: "https://goframe.org/docs/core/gconv-dynamic-and-ptr.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "核心组件"
category: "核心组件 / 类型转换"
published: "2026-12-18"
updated: "2026-12-18"
description: "系统介绍 `GoFrame` 框架类型转换组件 `gconv` 提供的四组高频实用转换能力：依据类型名称字符串或参考值执行动态转换的 `Convert` 与 `ConvertWithRefer` 方法、直接返回基础类型指针的 `Ptr` 系列指针构造函数族、支持自定义格式与 `v2.10` 时区保留特性的时间与时长转换函数，以及基于底层内存共享的零拷贝高性能字符串字节切片转换函数及其严格的安全使用前提与风险提示。"
keywords: ["GoFrame", "GoFrame框架", "类型转换", "gconv", "Convert", "ConvertWithRefer", "指针转换", "PtrString", "PtrInt", "PtrBool", "时间转换", "gconv.Time", "gconv.Duration", "gconv.GTime", "时区保留", "UnsafeStrToBytes", "UnsafeBytesToStr", "零拷贝"]
---

# 类型转换-动态与指针转换

除常见的基础类型、`Map`、`Struct`、`Scan` 转换外，`gconv` 包还提供了四组在业务开发与底层工具库中高频使用的转换能力：

1. **动态类型转换**：按类型名字符串或参考值动态转换（`Convert` / `ConvertWithRefer`）；
2. **指针构造转换函数族**：直接返回目标基础类型指针（`PtrAny`、`PtrString`、`PtrBool`、`PtrInt*`、`PtrUint*`、`PtrFloat*`）；
3. **时间与时长转换**：`Time`、`Duration`、`GTime`（含 `v2.10` typed 时间值时区保留特性）；
4. **零拷贝高性能转换**：`UnsafeStrToBytes` 与 `UnsafeBytesToStr`。

## 动态类型转换：`Convert` 与 `ConvertWithRefer`

源码位于 `util/gconv/gconv_convert.go` 与 `util/gconv/internal/converter/converter_convert.go`。

```go
// 按目标类型名称字符串将 fromValue 转换为目标类型。
// extraParams 用于传递额外转换参数（如时间格式字符串）。
func Convert(fromValue any, toTypeName string, extraParams ...any) any

// 参考 referValue 的 Go 类型将 fromValue 转换为对应类型（v2.6+ 新增）。
// referValue 可为具体类型值，也可为 reflect.Value。
func ConvertWithRefer(fromValue any, referValue any, extraParams ...any) any
```

:::tip 需要捕获转换错误时
包级 `gconv.Convert` 与 `gconv.ConvertWithRefer` 会忽略内部错误并返回转换结果（或零值）。如果业务需要显式获取错误，请通过 `gconv.NewConverter()` 或 `gconv.DefaultConverter()` 调用 `ConvertWithTypeName` / `ConvertWithRefer`（返回 `(any, error)`），详见 [类型转换-Converter](https://goframe.org/docs/core/gconv-converter)。
:::

### 支持的 `toTypeName` 类型清单

| 分类 | 支持的 `toTypeName` 字符串 | 说明 |
| --- | --- | --- |
| 整型与指针 | `int`、`*int`、`int8`、`*int8`、`int16`、`*int16`、`int32`、`*int32`、`int64`、`*int64` | 若入参已是同类型指针则直接返回 |
| 无符号整型与指针 | `uint`、`*uint`、`uint8`、`*uint8`、`uint16`、`*uint16`、`uint32`、`*uint32`、`uint64`、`*uint64` | 同上 |
| 浮点、布尔、字符串与指针 | `float32`、`*float32`、`float64`、`*float64`、`bool`、`*bool`、`string`、`*string` | 同上 |
| 切片类型 | `[]byte`、`[]uint8`、`[]int`、`[]int32`、`[]int64`、`[]uint`、`[]uint32`、`[]uint64`、`[]float32`、`[]float64`、`[]string` | 按 `SliceOption{ContinueOnError: true}` 执行元素转换 |
| 时间与时长 | `Time`、`time.Time`、`*time.Time`、`GTime`、`gtime.Time`、`*gtime.Time`、`Duration`、`time.Duration`、`*time.Duration` | 时间类型支持通过 `extraParams[0]` 指定 `gtime` 格式字符串（如 `"Y-m-d"`） |
| Map 类型 | `map[string]string`、`map[string]interface {}`、`[]map[string]interface {}` | 转换为对应 Map 或 Map 切片 |
| JSON 原始字节 | `RawMessage`、`json.RawMessage`、`jsontext.Value` | 将 `fromValue` 序列化为 JSON `[]byte`（兼容 `Go jsonv2` 中 `json.RawMessage` 为 `jsontext.Value` 别名的场景） |

### `ConvertWithRefer` 的增强能力

相较于仅凭字符串名称匹配的 `Convert`，`ConvertWithRefer` 额外保留了参考值的完整反射类型信息，因此在默认分支中还支持：

- **自定义衍生基础类型及其指针**：例如 `type PayMode int`，参考值为 `PayMode(0)` 或 `(*PayMode)(nil)` 时，可自动将 `"2"` 或 `2` 转换为 `PayMode(2)` 或 `*PayMode`；
- **自定义 Map 类型**：通过 `MapToMap` 完成键值类型转换；
- **已注册的自定义类型转换器**：优先命中通过 `RegisterTypeConverterFunc` / `RegisterAnyConverterFunc` 注册的转换逻辑（详见 [类型转换-自定义类型转换](https://goframe.org/docs/core/gconv-register-converter-func)）。
- 当 `toTypeName` 未命中内置分支且未提供 `referValue` 时，`Convert` 会原样返回 `fromValue`。

### 使用示例

```go
package main

import (
	"encoding/json"
	"fmt"
	"time"

	"github.com/gogf/gf/v2/util/gconv"
)

type Status int

func main() {
	// 1. Convert：按类型名字符串转换
	fmt.Printf("int64: %T = %v\n", gconv.Convert("123", "int64"), gconv.Convert("123", "int64"))
	fmt.Printf("[]int: %T = %v\n", gconv.Convert([]string{"1", "2"}, "[]int"), gconv.Convert([]string{"1", "2"}, "[]int"))

	// 使用 extraParams 传入 gtime 格式参数解析日期
	t := gconv.Convert("2026-10-01", "time.Time", "Y-m-d").(time.Time)
	fmt.Println("time:", t.Format(time.DateOnly))

	// 转换为 json.RawMessage / jsontext.Value（输出 JSON 字节切片）
	raw := gconv.Convert(map[string]any{"id": 1}, "json.RawMessage")
	fmt.Printf("raw: %s\n", raw.([]byte))

	// 2. ConvertWithRefer：根据参考值类型动态转换（支持自定义类型与指针）
	var statusRefer Status
	statusVal := gconv.ConvertWithRefer("3", statusRefer)
	fmt.Printf("Status: %T = %v\n", statusVal, statusVal)

	var statusPtrRefer *Status
	statusPtrVal := gconv.ConvertWithRefer(5, statusPtrRefer).(*Status)
	fmt.Printf("*Status: %T = %v\n", statusPtrVal, *statusPtrVal)

	// 参考 json.RawMessage
	rawByRefer := gconv.ConvertWithRefer(map[string]any{"ok": true}, json.RawMessage{})
	fmt.Printf("rawByRefer: %s\n", rawByRefer.([]byte))
}
```

## 指针构造转换函数族：`Ptr*`

源码位于 `util/gconv/gconv_ptr.go`。

在 `Go` 中无法对字面量或函数返回值直接取地址（例如 `&"abc"` 或 `&gconv.Int(v)` 均无法通过编译）。在构造包含可选指针字段的请求 `DTO`、数据库局部更新对象（`do` 结构体）、`Protobuf` 消息或单元测试用例时，`Ptr*` 函数族可以将任意输入值直接转换并返回对应类型的指针：

| 函数签名 | 底层转换函数 | 返回类型 |
| --- | --- | --- |
| `PtrAny(anyInput any) *any` | 直接取参地址 | `*any` |
| `PtrString(anyInput any) *string` | `String` | `*string` |
| `PtrBool(anyInput any) *bool` | `Bool` | `*bool` |
| `PtrInt(anyInput any) *int` | `Int` | `*int` |
| `PtrInt8(anyInput any) *int8` | `Int8` | `*int8` |
| `PtrInt16(anyInput any) *int16` | `Int16` | `*int16` |
| `PtrInt32(anyInput any) *int32` | `Int32` | `*int32` |
| `PtrInt64(anyInput any) *int64` | `Int64` | `*int64` |
| `PtrUint(anyInput any) *uint` | `Uint` | `*uint` |
| `PtrUint8(anyInput any) *uint8` | `Uint8` | `*uint8` |
| `PtrUint16(anyInput any) *uint16` | `Uint16` | `*uint16` |
| `PtrUint32(anyInput any) *uint32` | `Uint32` | `*uint32` |
| `PtrUint64(anyInput any) *uint64` | `Uint64` | `*uint64` |
| `PtrFloat32(anyInput any) *float32` | `Float32` | `*float32` |
| `PtrFloat64(anyInput any) *float64` | `Float64` | `*float64` |

### 使用示例

```go
package main

import (
	"fmt"

	"github.com/gogf/gf/v2/util/gconv"
)

type UpdateUserReq struct {
	Nickname *string
	Age      *int
	Enabled  *bool
	Balance  *float64
}

func main() {
	req := UpdateUserReq{
		Nickname: gconv.PtrString("alice"),
		Age:      gconv.PtrInt("28"),
		Enabled:  gconv.PtrBool(1),
		Balance:  gconv.PtrFloat64("199.50"),
	}
	fmt.Printf("Nickname=%s Age=%d Enabled=%v Balance=%.2f\n",
		*req.Nickname, *req.Age, *req.Enabled, *req.Balance)
}
```

## 时间与时长转换：`Time`、`Duration`、`GTime`

源码位于 `util/gconv/gconv_time.go` 与 `util/gconv/internal/converter/converter_time.go`。

```go
// 将任意类型转换为标准库 time.Time，可选指定 gtime 格式字符串（如 "Y-m-d H:i:s"）。
func Time(anyInput any, format ...string) time.Time

// 将任意类型转换为 time.Duration：
// - 已是 time.Duration 时直接返回；
// - 非纯数字字符串通过 gtime.ParseDuration 解析（支持 d/h/m/s/ms/us/ns 等单位）；
// - 纯数字或数值类型按纳秒（nanoseconds）转换为 time.Duration。
func Duration(anyInput any) time.Duration

// 将任意类型转换为 *gtime.Time：
// - 入参为 nil 时返回 nil；
// - 入参为空字符串 "" 时返回 gtime.New()；
// - 指定 format 时依次按 gtime.StrToTimeFormat 解析并返回首个匹配结果；
// - 未指定 format 时，纯数字走 gtime.NewFromTimeStamp，其他字符串走 gtime.StrToTime。
func GTime(anyInput any, format ...string) *gtime.Time
```

### `v2.10` 时区保留行为（`#4845`）

:::tip 版本增强（`#4845`）
自 `v2.10` 起，`gconv.Time`、`gconv.GTime` 以及将时间字段转换到 `time.Time` / `gtime.Time` 的 `gconv.Struct` / `gconv.Structs` / `gconv.Scan` 优化了 typed 时间值的转换路径，**完整保留原始时区（`time.Location`）与 Unix 时间戳**：

- 在未显式传入 `format` 参数时，转换前会先自动解包 `IVal` 包装类型（如 `*gvar.Var`）以及单键 `map`（如数据库 `ORM` 执行 `SELECT NOW()` 产生的 `map[string]any{"now": *gtime.Time}`）；
- 当解包后的源值为 `time.Time`、`*time.Time`、`gtime.Time` 或 `*gtime.Time` 时，直接走类型快路径保留原始 `Location` 与纳秒时刻，不再先经由不带时区的 `gtime.String()` 序列化后再按 `time.Local` 重新解析，彻底避免跨时区部署时的时间偏移问题；
- 注意：`gtime.String()` 与 `gconv.String(*gtime.Time)` 的字符串格式保持不变；不带时区信息的日期时间字符串（如 `"2026-01-02 15:04:05"`）仍按 `time.Local` 解析。
:::

### 使用示例

```go
package main

import (
	"fmt"
	"time"

	"github.com/gogf/gf/v2/container/gvar"
	"github.com/gogf/gf/v2/os/gtime"
	"github.com/gogf/gf/v2/util/gconv"
)

func main() {
	// 1. 字符串与时间戳转换
	fmt.Println("Time:", gconv.Time("2026-10-01 12:30:00"))
	fmt.Println("Time with format:", gconv.Time("2026/10/01", "Y/m/d"))
	fmt.Println("GTime:", gconv.GTime(1700000000))

	// 2. 时长转换（字符串支持 d/h/m/s 等单位，数字按纳秒处理）
	fmt.Println("Duration 1m30s:", gconv.Duration("1m30s"))
	fmt.Println("Duration 1d:", gconv.Duration("1d"))
	fmt.Println("Duration ns:", gconv.Duration(int64(time.Second)))

	// 3. v2.10 时区保留：gvar.Var 或单值 map 包裹的 UTC *gtime.Time 转换后仍保留 UTC 时区
	utcTime := time.Date(2026, 4, 22, 12, 0, 0, 0, time.UTC)
	wrapped := gvar.New(map[string]any{"now": gtime.NewFromTime(utcTime)})
	got := gconv.Time(wrapped)
	fmt.Println("Preserved UTC:", got.Location(), got.Unix() == utcTime.Unix())
}
```

## 零拷贝高性能转换：`UnsafeStrToBytes` 与 `UnsafeBytesToStr`

源码位于 `util/gconv/gconv_unsafe.go`，基于标准库 `unsafe.Slice`、`unsafe.StringData`、`unsafe.String` 与 `unsafe.SliceData` 实现，在 `string` 与 `[]byte` 之间转换时直接共享底层内存，**零拷贝、零堆内存分配**：

```go
// 将 string 零拷贝转换为 []byte。
func UnsafeStrToBytes(s string) []byte {
	return unsafe.Slice(unsafe.StringData(s), len(s))
}

// 将 []byte 零拷贝转换为 string。
func UnsafeBytesToStr(b []byte) string {
	return unsafe.String(unsafe.SliceData(b), len(b))
}
```

:::warning 安全使用前提（务必遵守）
`Unsafe*` 函数突破了 `Go` 常规类型转换的内存拷贝隔离，仅建议在明确存在性能瓶颈的热点只读路径中使用，并严格遵守以下前提：

1. **禁止修改 `UnsafeStrToBytes(s)` 返回的 `[]byte`**：`Go` 的 `string` 语义不可变，且字面量可能位于只读内存段。对返回的 `[]byte` 执行任何写入操作都会破坏字符串不可变性，甚至直接触发进程 `SIGSEGV` 崩溃！返回的切片只应传入**只读消费者**（如 `io.Writer.Write`、`hash.Hash.Write`、`json.Unmarshal` 等）。
2. **禁止在结果 `string` 仍存活期间修改 `UnsafeBytesToStr(b)` 的原始 `b`**：若后续修改或复用（如 `sync.Pool` 归还）了切片 `b`，已生成的 `string` 内容会随之静默变化，引发数据竞争、哈希表 `map` 键失效等难以排查的严重 Bug。
3. **常规业务优先使用标准转换**：在非极端热点路径中，直接使用 `[]byte(s)` / `string(b)`（以及 `gconv.Bytes` / `gconv.String`）更安全且编译器本身已对许多只读场景做了零拷贝优化。
:::

### 使用示例

```go
package main

import (
	"crypto/sha256"
	"fmt"

	"github.com/gogf/gf/v2/util/gconv"
)

func main() {
	// 安全场景 1：将 string 零拷贝转为只读 []byte 计算摘要（不修改切片内容）
	text := "hello goframe"
	sum := sha256.Sum256(gconv.UnsafeStrToBytes(text))
	fmt.Printf("sha256: %x\n", sum)

	// 安全场景 2：确定不再修改 buf 后，零拷贝转为 string 使用
	buf := []byte("readonly-payload")
	str := gconv.UnsafeBytesToStr(buf)
	fmt.Println("str:", str)
}
```

## 相关文档

- [类型转换-基本类型](https://goframe.org/docs/core/gconv-basic)
- [类型转换-Converter](https://goframe.org/docs/core/gconv-converter)
- [类型转换-自定义类型转换](https://goframe.org/docs/core/gconv-register-converter-func)
- [类型转换-ScanList转换](https://goframe.org/docs/core/gconv-scan-list)
