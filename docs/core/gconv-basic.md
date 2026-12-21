---
title: "类型转换-基本类型"
url: "https://goframe.org/docs/core/gconv-basic"
markdown_url: "https://goframe.org/docs/core/gconv-basic.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "核心组件"
category: "核心组件 / 类型转换"
published: "2024-10-21"
updated: "2026-12-21"
description: "全面介绍 `GoFrame` 框架类型转换组件 `gconv` 的常用基本标量类型与基础切片类型转换功能。涵盖有符号整型、无符号整型、浮点型、布尔型、字符串、字节与字节切片（`Byte`/`Bytes`）、字符与字符切片（`Rune`/`Runes`）以及完整的基础切片转换函数族（`SliceAny`/`SliceBool`/`SliceInt*`/`SliceUint*`/`SliceFloat*`/`SliceStr` 及其复数别名），并结合源码准确说明字符串转整数时的十六进制与十进制解析规则及布尔值判定规则。"
keywords: ["GoFrame", "GoFrame框架", "类型转换", "基本类型", "gconv", "Int转换", "Uint转换", "Float转换", "Bool转换", "Byte", "Rune", "Runes", "字符串转换", "切片转换", "SliceInt", "十六进制"]
---

# 类型转换-基本类型

`gconv` 包提供了丰富的常用基本类型及基础切片类型转换函数，函数设计简洁直观，统一接收 `any` 参数并返回目标类型值（转换失败时返回对应类型的零值）。

:::tip
更多类型转换方法请参考接口文档：[https://pkg.go.dev/github.com/gogf/gf/v2/util/gconv](https://pkg.go.dev/github.com/gogf/gf/v2/util/gconv)。如果需要获取底层转换错误（而非忽略错误返回零值），可以使用 `gconv.NewConverter()` 实例方法，详见 [类型转换-Converter](https://goframe.org/docs/core/gconv-converter)。
:::

## 方法概览

### 1. 基础标量与字节/字符类型

| 分类 | 方法 | 返回类型 | 说明 |
| --- | --- | --- | --- |
| 有符号整型 | `Int` / `Int8` / `Int16` / `Int32` / `Int64` | `int` / `int8` / `int16` / `int32` / `int64` | 支持数值、布尔、字节切片及十进制/十六进制/浮点字符串转换 |
| 无符号整型 | `Uint` / `Uint8` / `Uint16` / `Uint32` / `Uint64` | `uint` / `uint8` / `uint16` / `uint32` / `uint64` | 支持非负数值、布尔、字节切片及十进制/十六进制/浮点字符串转换 |
| 浮点型 | `Float32` / `Float64` | `float32` / `float64` | 支持数值、布尔、字节切片及数字字符串转换 |
| 布尔型 | `Bool` | `bool` | 支持布尔、数值、字符串及集合空值判断 |
| 字符串 | `String` | `string` | 最常用的字符串转换方法，支持各类基础类型、切片、`map`、`struct`（自动 `JSON` 序列化） |
| 字节类型 | `Byte` / `Bytes` | `byte` / `[]byte` | `Byte` 底层按 `Uint8` 转换；`Bytes` 支持字符串、`[]byte`、整型切片、`map` 及二进制编码 |
| 字符类型 | `Rune` / `Runes` | `rune` / `[]rune` | `Rune` 底层按 `Int32` 转换；`Runes` 先转为字符串再转为 `[]rune` 切片 |

### 2. 基础切片类型转换函数族

`gconv` 为每种基础切片均提供了 **复数形式** 与 **`Slice*` 别名形式**（二者完全等价，默认容错 `ContinueOnError: true`），不仅支持切片/数组之间的类型转换，还支持将 `JSON` 数组字符串（如 `"[1, 2, 3]"`）或单个标量值自动包装转换为目标切片：

| 目标切片类型 | 复数方法 | `Slice*` 别名 |
| --- | --- | --- |
| `[]any` | `Interfaces(anyInput any) []any` | `SliceAny(anyInput any) []any` |
| `[]bool` | `Bools(anyInput any) []bool` | `SliceBool(anyInput any) []bool` |
| `[]int` | `Ints(anyInput any) []int` | `SliceInt(anyInput any) []int` |
| `[]int32` | `Int32s(anyInput any) []int32` | `SliceInt32(anyInput any) []int32` |
| `[]int64` | `Int64s(anyInput any) []int64` | `SliceInt64(anyInput any) []int64` |
| `[]uint` | `Uints(anyInput any) []uint` | `SliceUint(anyInput any) []uint` |
| `[]uint32` | `Uint32s(anyInput any) []uint32` | `SliceUint32(anyInput any) []uint32` |
| `[]uint64` | `Uint64s(anyInput any) []uint64` | `SliceUint64(anyInput any) []uint64` |
| `[]float32` | `Float32s(anyInput any) []float32` | `SliceFloat32(anyInput any) []float32` |
| `[]float64` | `Floats(anyInput any) []float64` / `Float64s(anyInput any) []float64` | `SliceFloat(anyInput any) []float64` / `SliceFloat64(anyInput any) []float64` |
| `[]string` | `Strings(anyInput any) []string` | `SliceStr(anyInput any) []string` |

## 基本示例

### 1. 基础类型转换

```go
package main

import (
	"fmt"

	"github.com/gogf/gf/v2/util/gconv"
)

func main() {
	i := 123.456
	fmt.Printf("%10s %v\n", "Int:", gconv.Int(i))
	fmt.Printf("%10s %v\n", "Int8:", gconv.Int8(i))
	fmt.Printf("%10s %v\n", "Int16:", gconv.Int16(i))
	fmt.Printf("%10s %v\n", "Int32:", gconv.Int32(i))
	fmt.Printf("%10s %v\n", "Int64:", gconv.Int64(i))
	fmt.Printf("%10s %v\n", "Uint:", gconv.Uint(i))
	fmt.Printf("%10s %v\n", "Uint8:", gconv.Uint8(i))
	fmt.Printf("%10s %v\n", "Uint16:", gconv.Uint16(i))
	fmt.Printf("%10s %v\n", "Uint32:", gconv.Uint32(i))
	fmt.Printf("%10s %v\n", "Uint64:", gconv.Uint64(i))
	fmt.Printf("%10s %v\n", "Float32:", gconv.Float32(i))
	fmt.Printf("%10s %v\n", "Float64:", gconv.Float64(i))
	fmt.Printf("%10s %v\n", "Bool:", gconv.Bool(i))
	fmt.Printf("%10s %v\n", "String:", gconv.String(i))
	fmt.Printf("%10s %v\n", "Byte:", gconv.Byte(65))
	fmt.Printf("%10s %v\n", "Bytes:", gconv.Bytes(i))
	fmt.Printf("%10s %v\n", "Rune:", gconv.Rune(65))
	fmt.Printf("%10s %v\n", "Runes:", gconv.Runes("GoFrame"))
}
```

执行后，输出结果为：

```text
      Int: 123
     Int8: 123
    Int16: 123
    Int32: 123
    Int64: 123
     Uint: 123
    Uint8: 123
   Uint16: 123
   Uint32: 123
   Uint64: 123
  Float32: 123.456
  Float64: 123.456
     Bool: true
   String: 123.456
     Byte: 65
    Bytes: [119 190 159 26 47 221 94 64]
     Rune: 65
    Runes: [71 111 70 114 97 109 101]
```

### 2. 切片类型转换

```go
package main

import (
	"fmt"

	"github.com/gogf/gf/v2/util/gconv"
)

func main() {
	src := []any{"1", 2, 3.5}
	fmt.Printf("%14s %#v\n", "SliceAny:", gconv.SliceAny(src))
	fmt.Printf("%14s %#v\n", "SliceStr:", gconv.SliceStr(src))
	fmt.Printf("%14s %#v\n", "SliceInt:", gconv.SliceInt(src))
	fmt.Printf("%14s %#v\n", "Int32s:", gconv.Int32s(src))
	fmt.Printf("%14s %#v\n", "Int64s:", gconv.Int64s(src))
	fmt.Printf("%14s %#v\n", "SliceUint:", gconv.SliceUint(src))
	fmt.Printf("%14s %#v\n", "Uint32s:", gconv.Uint32s(src))
	fmt.Printf("%14s %#v\n", "Uint64s:", gconv.Uint64s(src))
	fmt.Printf("%14s %#v\n", "Float32s:", gconv.Float32s(src))
	fmt.Printf("%14s %#v\n", "Float64s:", gconv.Float64s(src))
	fmt.Printf("%14s %#v\n", "SliceBool:", gconv.SliceBool([]any{1, 0, "true", "off"}))
	// 支持直接解析 JSON 数组字符串
	fmt.Printf("%14s %#v\n", "JSON->Ints:", gconv.Ints(`[10, 20, 30]`))
}
```

执行后，输出结果为：

```text
     SliceAny: []interface {}{"1", 2, 3.5}
     SliceStr: []string{"1", "2", "3.5"}
     SliceInt: []int{1, 2, 3}
       Int32s: []int32{1, 2, 3}
       Int64s: []int64{1, 2, 3}
    SliceUint: []uint{0x1, 0x2, 0x3}
      Uint32s: []uint32{0x1, 0x2, 0x3}
      Uint64s: []uint64{0x1, 0x2, 0x3}
     Float32s: []float32{1, 2, 3.5}
     Float64s: []float64{1, 2, 3.5}
    SliceBool: []bool{true, false, true, false}
   JSON->Ints: []int{10, 20, 30}
```

## 注意事项

### 字符串数值解析规则

当 `gconv.Int*` / `gconv.Uint*` 的输入参数为字符串时，底层按如下顺序解析（源码位于 `util/gconv/internal/converter/converter_int.go` 与 `converter_uint.go`）：

1. **符号处理（仅 `Int*`）**：识别前导 `+` 或 `-` 符号。
2. **十六进制解析**：以 `0x` 或 `0X` 开头的字符串按十六进制（`base 16`）解析。例如 `gconv.Int("0xff")` 返回 `255`，`gconv.Int("-0xA")` 返回 `-10`，`gconv.Uint("0X10")` 返回 `16`。
3. **十进制解析与边界值保护**：不带 `0x`/`0X` 前缀的字符串按 **十进制（`base 10`）** 解析。自 `v2.10.7` 起，`gconv.Int64` 对最小 `int64` 字符串 `"-9223372036854775808"` 与 `"-0x8000000000000000"` 做了精确识别，在所有平台架构（含 `arm64`）下均准确返回 `math.MinInt64`，不再回退浮点路径产生精度误差或返回 `0`。
4. **浮点字符串兜底**：若无法直接按整数解析，则尝试按 `Float64` 解析并截断取整（例如 `gconv.Int("123.456")` 返回 `123`，`"NaN"` 返回 `0`）；仍无法解析时包级函数返回 `0`。

:::note 不自动按八进制或二进制解析
`gconv.Int*` / `gconv.Uint*` **不会** 将前导 `0`、`0o` 或 `0b` 字符串按八进制或二进制解析：
- 前导零字符串（如 `"010"`）会按 **十进制** 解析为 `10`（而不是八进制 `8`），避免了业务编号、日期/月份字符串（如 `"08"`、`"09"`）被误解析的问题；
- `"0o10"`、`"0b1010"` 等前缀字符串无法通过十六进制、十进制或浮点解析，`gconv.Int` 将返回 `0`。如需显式解析八进制或二进制字符串，请使用标准库 `strconv.ParseInt(s, 0, 64)` / `strconv.ParseUint(s, 0, 64)`。
:::

```go
package main

import (
	"fmt"

	"github.com/gogf/gf/v2/util/gconv"
)

func main() {
	fmt.Println(gconv.Int("0xff"))     // 255（十六进制）
	fmt.Println(gconv.Int("-0xA"))     // -10（带符号十六进制）
	fmt.Println(gconv.Uint("0X10"))    // 16（十六进制）
	fmt.Println(gconv.Int("010"))      // 10（按十进制解析，而非八进制 8）
	fmt.Println(gconv.Int("123.456"))  // 123（浮点字符串截断取整）
	fmt.Println(gconv.Int("0o10"))     // 0（不支持 0o 前缀）
	fmt.Println(gconv.Int("0b1010"))   // 0（不支持 0b 前缀）
}
```

### 布尔值转换规则

`gconv.Bool` 在以下情况返回 `false`，其余非空值通常返回 `true`：

- `nil`、布尔值 `false`、数值 `0` / `0.0`；
- 长度为 `0` 的空 `slice`、`array` 或 `map`；
- 字符串（不区分大小写）为 `""`、`"0"`、`"false"`、`"off"`、`"no"`，以及标准库 `strconv.ParseBool` 判定为 `false` 的字面量（如 `"f"`、`"F"`）。
