---
title: "二进制编解码-gbinary"
url: "https://goframe.org/docs/components/encoding-gbinary"
markdown_url: "https://goframe.org/docs/components/encoding-gbinary.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "组件列表"
category: "组件列表 / 编码解码"
published: "2024-10-21"
updated: "2026-12-18"
description: "详细介绍 GoFrame 框架 encoding/gbinary 包的二进制数据编解码功能，支持各种基础数据类型与字节切片之间的双向转换及按位操作，广泛应用于网络协议通信与二进制文件处理。涵盖默认小端序方法族（Encode、EncodeByLength、Decode、Encode*/DecodeTo*）、显式小端序 Le* 与大端序 Be* 完整方法族、LeFillUpSize/BeFillUpSize 字节补齐以及 Bit 按位编解码接口与完整可运行示例。"
keywords: ["GoFrame", "GoFrame框架", "gbinary", "二进制编解码", "小端序", "大端序", "LittleEndian", "BigEndian", "Encode", "Decode", "EncodeByLength", "LeEncode", "BeEncode", "LeFillUpSize", "BeFillUpSize", "位操作", "EncodeBits", "EncodeBitsToBytes", "网络通信"]
---

# 二进制编解码-gbinary

## 基本介绍

`GoFrame` 框架提供了独立的二进制数据操作包 `gbinary`，主要用于各种基础数据类型与 `[]byte` 二进制字节切片之间的相互转换，同时提供针对整型数据的按位（`Bit`）处理能力，常用于网络协议通信的数据编解码以及二进制文件读写场景。

`gbinary` 同时支持**小端序（LittleEndian）**与**大端序（BigEndian，即网络字节序）**两套编解码实现，默认无前缀方法（如 `Encode`、`Decode`、`EncodeInt16` 等）底层均采用**小端序（`Le*`）**。

**使用方式**：

```go
import "github.com/gogf/gf/v2/encoding/gbinary"
```

**接口文档**：

[https://pkg.go.dev/github.com/gogf/gf/v2/encoding/gbinary](https://pkg.go.dev/github.com/gogf/gf/v2/encoding/gbinary)

## 接口列表

### 1. 默认接口（小端序 `LittleEndian`）

默认无前缀方法全部直接委托给对应的 `Le*` 小端序实现：

```go
func Encode(values ...any) []byte
func EncodeByLength(length int, values ...any) []byte
func EncodeInt(i int) []byte
func EncodeInt8(i int8) []byte
func EncodeInt16(i int16) []byte
func EncodeInt32(i int32) []byte
func EncodeInt64(i int64) []byte
func EncodeUint(i uint) []byte
func EncodeUint8(i uint8) []byte
func EncodeUint16(i uint16) []byte
func EncodeUint32(i uint32) []byte
func EncodeUint64(i uint64) []byte
func EncodeBool(b bool) []byte
func EncodeFloat32(f float32) []byte
func EncodeFloat64(f float64) []byte
func EncodeString(s string) []byte

func Decode(b []byte, values ...any) error
func DecodeToInt(b []byte) int
func DecodeToInt8(b []byte) int8
func DecodeToInt16(b []byte) int16
func DecodeToInt32(b []byte) int32
func DecodeToInt64(b []byte) int64
func DecodeToUint(b []byte) uint
func DecodeToUint8(b []byte) uint8
func DecodeToUint16(b []byte) uint16
func DecodeToUint32(b []byte) uint32
func DecodeToUint64(b []byte) uint64
func DecodeToBool(b []byte) bool
func DecodeToFloat32(b []byte) float32
func DecodeToFloat64(b []byte) float64
func DecodeToString(b []byte) string
```

### 2. 显式小端序接口（`Le*`）

当需要明确表明使用小端序，或需要按小端序规则补齐字节长度（`LeFillUpSize`）时，可直接调用 `Le*` 方法族：

```go
func LeEncode(values ...any) []byte
func LeEncodeByLength(length int, values ...any) []byte
func LeEncodeInt(i int) []byte
func LeEncodeInt8(i int8) []byte
func LeEncodeInt16(i int16) []byte
func LeEncodeInt32(i int32) []byte
func LeEncodeInt64(i int64) []byte
func LeEncodeUint(i uint) []byte
func LeEncodeUint8(i uint8) []byte
func LeEncodeUint16(i uint16) []byte
func LeEncodeUint32(i uint32) []byte
func LeEncodeUint64(i uint64) []byte
func LeEncodeBool(b bool) []byte
func LeEncodeFloat32(f float32) []byte
func LeEncodeFloat64(f float64) []byte
func LeEncodeString(s string) []byte

func LeDecode(b []byte, values ...any) error
func LeDecodeToInt(b []byte) int
func LeDecodeToInt8(b []byte) int8
func LeDecodeToInt16(b []byte) int16
func LeDecodeToInt32(b []byte) int32
func LeDecodeToInt64(b []byte) int64
func LeDecodeToUint(b []byte) uint
func LeDecodeToUint8(b []byte) uint8
func LeDecodeToUint16(b []byte) uint16
func LeDecodeToUint32(b []byte) uint32
func LeDecodeToUint64(b []byte) uint64
func LeDecodeToBool(b []byte) bool
func LeDecodeToFloat32(b []byte) float32
func LeDecodeToFloat64(b []byte) float64
func LeDecodeToString(b []byte) string

func LeFillUpSize(b []byte, l int) []byte
```

### 3. 显式大端序接口（`Be*`）

在 TCP/UDP 网络协议、跨平台二进制格式等要求使用**网络字节序（BigEndian）**的场景中，应使用 `Be*` 方法族：

```go
func BeEncode(values ...any) []byte
func BeEncodeByLength(length int, values ...any) []byte
func BeEncodeInt(i int) []byte
func BeEncodeInt8(i int8) []byte
func BeEncodeInt16(i int16) []byte
func BeEncodeInt32(i int32) []byte
func BeEncodeInt64(i int64) []byte
func BeEncodeUint(i uint) []byte
func BeEncodeUint8(i uint8) []byte
func BeEncodeUint16(i uint16) []byte
func BeEncodeUint32(i uint32) []byte
func BeEncodeUint64(i uint64) []byte
func BeEncodeBool(b bool) []byte
func BeEncodeFloat32(f float32) []byte
func BeEncodeFloat64(f float64) []byte
func BeEncodeString(s string) []byte

func BeDecode(b []byte, values ...any) error
func BeDecodeToInt(b []byte) int
func BeDecodeToInt8(b []byte) int8
func BeDecodeToInt16(b []byte) int16
func BeDecodeToInt32(b []byte) int32
func BeDecodeToInt64(b []byte) int64
func BeDecodeToUint(b []byte) uint
func BeDecodeToUint8(b []byte) uint8
func BeDecodeToUint16(b []byte) uint16
func BeDecodeToUint32(b []byte) uint32
func BeDecodeToUint64(b []byte) uint64
func BeDecodeToBool(b []byte) bool
func BeDecodeToFloat32(b []byte) float32
func BeDecodeToFloat64(b []byte) float64
func BeDecodeToString(b []byte) string

func BeFillUpSize(b []byte, l int) []byte
```

#### 定长编码与字节补齐说明

| 方法 | 说明 |
| --- | --- |
| `EncodeByLength(length int, values ...any) []byte`<br />`LeEncodeByLength` / `BeEncodeByLength` | 先对 `values` 执行对应字节序编码；若结果长度小于 `length`，在末尾追加 `0x00` 补足；若结果长度大于 `length`，则截断为前 `length` 个字节 `b[0:length]`。 |
| `LeFillUpSize(b []byte, l int) []byte` | 按小端序将字节切片 `b` 补齐或截断至长度 `l`：若 `len(b) >= l` 返回 `b[:l]`；若不足则在**右侧（高位地址）**补 `0x00` 并返回新切片，不修改原切片。 |
| `BeFillUpSize(b []byte, l int) []byte` | 按大端序将字节切片 `b` 补齐或截断至长度 `l`：若 `len(b) >= l` 返回 `b[:l]`；若不足则在**左侧（高位字节）**补 `0x00` 并返回新切片，不修改原切片。 |

### 4. 按位处理接口（`Bit`）

`gbinary` 还提供了一组实验性的按位编解码接口，其中 `Bit` 表示单个二进制位（`0` 或 `1`）：

```go
type Bit int8

func EncodeBits(bits []Bit, i int, l int) []Bit
func EncodeBitsWithUint(bits []Bit, ui uint, l int) []Bit
func EncodeBitsToBytes(bits []Bit) []byte
func DecodeBits(bits []Bit) int
func DecodeBitsToUint(bits []Bit) uint
func DecodeBytesToBits(bs []byte) []Bit
```

:::info `EncodeBitsToBytes` 切片安全说明（`v2.10.6+`）
`EncodeBitsToBytes` 会从左到右每 `8` 位编码为 `1` 个字节，末尾不足 `8` 位时补 `0`。自 `v2.10.6` 起，当需要补 `0` 对齐字节边界时，内部会复制到新分配的切片中再转换，**不再修改调用方传入切片的底层数组及剩余容量（spare capacity）**。
:::

## 使用示例

### 1. 基本二进制编码与解码（默认小端序）

下面的示例演示了 `Encode` / `Decode`、`EncodeByLength` 以及各类基础数据类型的编解码操作：

```go
package main

import (
	"fmt"

	"github.com/gogf/gf/v2/encoding/gbinary"
	"github.com/gogf/gf/v2/os/gctx"
	"github.com/gogf/gf/v2/os/glog"
)

func main() {
	// 使用 gbinary.Encode 对基本数据类型进行二进制打包（默认小端序）
	// 18 按 int 自动编码为 1 字节，300 自动编码为 2 字节，1.01 为 float64 占 8 字节
	buffer := gbinary.Encode(18, 300, 1.01)
	fmt.Println("Encoded bytes:", buffer)

	// 使用 gbinary.Decode 按定长类型解包，参数必须为字长确定的变量指针
	// 例如：*int8/16/32/64、*uint8/16/32/64、*float32/64
	var (
		i1 int8
		i2 int16
		f3 float64
	)
	if err := gbinary.Decode(buffer, &i1, &i2, &f3); err != nil {
		glog.Error(gctx.New(), err)
	} else {
		fmt.Println("Decoded values:", i1, i2, f3)
	}

	// 定长编码：不足补 0，超出截断
	fmt.Println("EncodeByLength(4, 300):", gbinary.EncodeByLength(4, 300))

	// 编码/解析 int，自动识别变量最小字节长度（1/2/4/8 字节）
	fmt.Println(gbinary.DecodeToInt(gbinary.EncodeInt(1)))
	fmt.Println(gbinary.DecodeToInt(gbinary.EncodeInt(300)))
	fmt.Println(gbinary.DecodeToInt(gbinary.EncodeInt(70000)))
	fmt.Println(gbinary.DecodeToInt(gbinary.EncodeInt(2000000000)))
	fmt.Println(gbinary.DecodeToInt(gbinary.EncodeInt(500000000000)))

	// 编码/解析 uint，自动识别变量最小字节长度（1/2/4/8 字节）
	fmt.Println(gbinary.DecodeToUint(gbinary.EncodeUint(1)))
	fmt.Println(gbinary.DecodeToUint(gbinary.EncodeUint(300)))
	fmt.Println(gbinary.DecodeToUint(gbinary.EncodeUint(70000)))
	fmt.Println(gbinary.DecodeToUint(gbinary.EncodeUint(2000000000)))
	fmt.Println(gbinary.DecodeToUint(gbinary.EncodeUint(500000000000)))

	// 编码/解析定长整型 int8/16/32/64 与 uint8/16/32/64
	fmt.Println(gbinary.DecodeToInt8(gbinary.EncodeInt8(int8(100))))
	fmt.Println(gbinary.DecodeToInt16(gbinary.EncodeInt16(int16(100))))
	fmt.Println(gbinary.DecodeToInt32(gbinary.EncodeInt32(int32(100))))
	fmt.Println(gbinary.DecodeToInt64(gbinary.EncodeInt64(int64(100))))
	fmt.Println(gbinary.DecodeToUint8(gbinary.EncodeUint8(uint8(100))))
	fmt.Println(gbinary.DecodeToUint16(gbinary.EncodeUint16(uint16(100))))
	fmt.Println(gbinary.DecodeToUint32(gbinary.EncodeUint32(uint32(100))))
	fmt.Println(gbinary.DecodeToUint64(gbinary.EncodeUint64(uint64(100))))

	// 编码/解析 bool 与 string
	fmt.Println(gbinary.DecodeToBool(gbinary.EncodeBool(true)))
	fmt.Println(gbinary.DecodeToString(gbinary.EncodeString("I'm string!")))
}
```

以上程序执行结果为：

```text
Encoded bytes: [18 44 1 41 92 143 194 245 40 240 63]
Decoded values: 18 300 1.01
EncodeByLength(4, 300): [44 1 0 0]
1
300
70000
2000000000
500000000000
1
300
70000
2000000000
500000000000
100
100
100
100
100
100
100
100
true
I'm string!
```

### 2. 小端序（`Le*`）与大端序（`Be*`）及字节补齐

下面的示例展示了小端序与大端序的字节排列差异、网络协议帧编解码，以及 `LeFillUpSize` 与 `BeFillUpSize` 的补零方向区别：

```go
package main

import (
	"fmt"

	"github.com/gogf/gf/v2/encoding/gbinary"
)

func main() {
	// 300 = 0x012C：小端序低字节在前 [44 1]，大端序高字节在前 [1 44]
	leBytes := gbinary.LeEncodeUint16(300)
	beBytes := gbinary.BeEncodeUint16(300)
	fmt.Println("LeEncodeUint16(300):", leBytes, "-> LeDecodeToUint16:", gbinary.LeDecodeToUint16(leBytes))
	fmt.Println("BeEncodeUint16(300):", beBytes, "-> BeDecodeToUint16:", gbinary.BeDecodeToUint16(beBytes))

	// 使用大端序（网络字节序）打包并解包协议头：版本(uint8) + 消息类型(uint16) + 长度(uint32)
	packet := gbinary.BeEncode(uint8(1), uint16(1001), uint32(64))
	var (
		version uint8
		msgType uint16
		bodyLen uint32
	)
	if err := gbinary.BeDecode(packet, &version, &msgType, &bodyLen); err != nil {
		panic(err)
	}
	fmt.Printf("Packet: %v -> version=%d msgType=%d bodyLen=%d\n", packet, version, msgType, bodyLen)

	// 字节补齐：小端序在右侧补 0，大端序在左侧补 0
	raw := []byte{0x01, 0x2c}
	fmt.Println("LeFillUpSize(raw, 4):", gbinary.LeFillUpSize(raw, 4))
	fmt.Println("BeFillUpSize(raw, 4):", gbinary.BeFillUpSize(raw, 4))
}
```

以上程序执行结果为：

```text
LeEncodeUint16(300): [44 1] -> LeDecodeToUint16: 300
BeEncodeUint16(300): [1 44] -> BeDecodeToUint16: 300
Packet: [1 3 233 0 0 0 64] -> version=1 msgType=1001 bodyLen=64
LeFillUpSize(raw, 4): [1 44 0 0]
BeFillUpSize(raw, 4): [0 0 1 44]
```

### 3. 按位编解码（`Bit` 操作）

下面的示例演示如何将多个定长位宽的整型字段紧凑编码到比特流中，再转换为字节切片并还原：

```go
package main

import (
	"fmt"

	"github.com/gogf/gf/v2/encoding/gbinary"
)

func main() {
	// 将版本号 3（占 4 bit）与状态值 10（占 4 bit）打包为 8 bit
	var bits []gbinary.Bit
	bits = gbinary.EncodeBits(bits, 3, 4)
	bits = gbinary.EncodeBitsWithUint(bits, 10, 4)
	fmt.Println("Bits:", bits)

	// 转为字节切片（0011_1010 = 0x3a = 58）
	encoded := gbinary.EncodeBitsToBytes(bits)
	fmt.Printf("Bytes: [0x%02x]\n", encoded[0])

	// 从字节切片还原比特流并按位段解码
	decodedBits := gbinary.DecodeBytesToBits(encoded)
	fmt.Println("Version:", gbinary.DecodeBits(decodedBits[:4]))
	fmt.Println("Status:", gbinary.DecodeBitsToUint(decodedBits[4:8]))
}
```

以上程序执行结果为：

```text
Bits: [0 0 1 1 1 0 1 0]
Bytes: [0x3a]
Version: 3
Status: 10
```

## 编解码注意事项

1. **编码与变量长度**
   - `Encode` / `LeEncode` / `BeEncode` 会对每个参数进行类型断言并自动选择最小字节长度存储 `int`/`uint`（长度范围 `1`/`2`/`4`/`8` 字节）。例如 `int(18)` 占 `1` 字节，`int(300)` 占 `2` 字节。
   - 当编码参数列表中遇到 `nil` 时，`Encode` 会立即停止并返回已写入的字节。对于未被显式分支匹配的类型，会尝试使用标准库 `binary.Write`；若仍不支持，则回退为 `fmt.Sprintf("%v", value)` 的字符串字节。
   - 在协议通信、文件持久化等对字节布局有严格要求的场景中，建议显式使用 `int8`/`int16`/`int32`/`int64`、`uint8`/`uint16`/`uint32`/`uint64`、`float32`/`float64` 等定长类型，以便解码端按固定字节长度准确解包。

2. **解码与边界行为**
   - `Decode` / `LeDecode` / `BeDecode` 底层调用 `encoding/binary.Read`，接收的解包目标**必须为定长类型变量的指针**（如 `*int8/16/32/64`、`*uint8/16/32/64`、`*float32/64` 或定长数组/切片）；若传入 `*int` 或 `*uint` 等长度不固定的类型，解码会返回错误。
   - `DecodeToInt` / `DecodeToUint`（以及 `Le*`/`Be*` 对应版本）会根据输入切片长度（`1-8` 字节）自动识别并解析；`DecodeToInt16/32/64`、`DecodeToUint16/32/64`、`DecodeToFloat32/64` 内部会自动调用 `LeFillUpSize` / `BeFillUpSize` 补齐长度。
   - `DecodeToInt8` / `DecodeToUint8`（以及 `Le*`/`Be*` 对应版本）在输入切片为空（`len(b) == 0`）时会触发 `panic`，调用前请确保字节切片非空。
   - `DecodeToBool`（以及 `Le*`/`Be*` 对应版本）在输入切片去除全部 `\x00` 字节后仍有剩余字节时返回 `true`，否则返回 `false`。
