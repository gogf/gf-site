---
title: "Binary"
url: "https://goframe.org/en/docs/components/encoding-gbinary"
markdown_url: "https://goframe.org/en/docs/components/encoding-gbinary.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Components"
category: "Components / Encoding & Decoding"
published: "2024-11-24"
updated: "2026-12-18"
description: "Complete guide to the encoding/gbinary package in GoFrame for converting between Go basic data types and byte slices as well as bit-level integer encoding. Covers default Little-Endian APIs (Encode, EncodeByLength, Decode, Encode*/DecodeTo*), explicit Little-Endian (Le*) and Big-Endian (Be*) families, LeFillUpSize/BeFillUpSize byte padding, Bit manipulation APIs, and runnable examples."
keywords: ["GoFrame", "GoFrame framework", "gbinary", "binary encoding", "binary decoding", "LittleEndian", "BigEndian", "Encode", "Decode", "EncodeByLength", "LeEncode", "BeEncode", "LeFillUpSize", "BeFillUpSize", "bit manipulation", "EncodeBits", "EncodeBitsToBytes", "network byte order"]
---

# Binary

## Introduction

The `GoFrame` framework provides the `gbinary` package for converting between basic Go data types and `[]byte` slices, along with bit-level (`Bit`) integer encoding and decoding. It is commonly used for network protocol serialization and binary file I/O.

`gbinary` provides both **Little-Endian (`Le*`)** and **Big-Endian (`Be*`, network byte order)** API families. All default unprefixed functions (such as `Encode`, `Decode`, and `EncodeInt16`) use **Little-Endian (`Le*`)** underneath.

**Usage**:

```go
import "github.com/gogf/gf/v2/encoding/gbinary"
```

**API Documentation**:

[https://pkg.go.dev/github.com/gogf/gf/v2/encoding/gbinary](https://pkg.go.dev/github.com/gogf/gf/v2/encoding/gbinary)

## API Reference

### 1. Default APIs (Little-Endian)

All default unprefixed functions delegate directly to their corresponding `Le*` Little-Endian implementations:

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

### 2. Explicit Little-Endian APIs (`Le*`)

Use the `Le*` family when you want Little-Endian byte order to be explicit in code, or when you need Little-Endian byte padding via `LeFillUpSize`:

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

### 3. Explicit Big-Endian APIs (`Be*`)

Use the `Be*` family for TCP/UDP network protocols or cross-platform binary formats that require **network byte order (Big-Endian)**:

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

#### Fixed-Length Encoding & Padding Reference

| Function | Description |
| --- | --- |
| `EncodeByLength(length int, values ...any) []byte`<br />`LeEncodeByLength` / `BeEncodeByLength` | Encodes `values` in the corresponding byte order; if the output is shorter than `length`, appends trailing `0x00` bytes; if longer, truncates to `b[0:length]`. |
| `LeFillUpSize(b []byte, l int) []byte` | Pads or truncates `b` to length `l` in Little-Endian order: returns `b[:l]` if `len(b) >= l`; otherwise copies into a new slice and pads `0x00` on the **right (high-address side)** without mutating `b`. |
| `BeFillUpSize(b []byte, l int) []byte` | Pads or truncates `b` to length `l` in Big-Endian order: returns `b[:l]` if `len(b) >= l`; otherwise copies into a new slice and pads `0x00` on the **left (most-significant side)** without mutating `b`. |

### 4. Bit-Level Manipulation APIs (`Bit`)

`gbinary` also provides an experimental set of bit-level encoding/decoding APIs where `Bit` represents a single binary digit (`0` or `1`):

```go
type Bit int8

func EncodeBits(bits []Bit, i int, l int) []Bit
func EncodeBitsWithUint(bits []Bit, ui uint, l int) []Bit
func EncodeBitsToBytes(bits []Bit) []byte
func DecodeBits(bits []Bit) int
func DecodeBitsToUint(bits []Bit) uint
func DecodeBytesToBits(bs []byte) []Bit
```

:::info Slice Safety in `EncodeBitsToBytes` (`v2.10.6+`)
`EncodeBitsToBytes` packs every `8` bits from left to right into one byte and zero-pads any trailing partial byte. Starting in `v2.10.6`, when padding is required, it copies into a newly allocated slice instead of appending to the caller's slice, **preventing mutation of the caller's backing array and spare capacity**.
:::

## Examples

### 1. Basic Binary Encoding & Decoding (Default Little-Endian)

The following example demonstrates `Encode` / `Decode`, `EncodeByLength`, and basic type encoding/decoding:

```go
package main

import (
	"fmt"

	"github.com/gogf/gf/v2/encoding/gbinary"
	"github.com/gogf/gf/v2/os/gctx"
	"github.com/gogf/gf/v2/os/glog"
)

func main() {
	// Pack basic data types into binary bytes using gbinary.Encode (Little-Endian by default).
	// int(18) encodes into 1 byte, int(300) into 2 bytes, and float64(1.01) into 8 bytes.
	buffer := gbinary.Encode(18, 300, 1.01)
	fmt.Println("Encoded bytes:", buffer)

	// Unpack with gbinary.Decode using pointers to fixed-width variables,
	// such as *int8/16/32/64, *uint8/16/32/64, or *float32/64.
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

	// Fixed-length encoding: zero-padded if shorter, truncated if longer
	fmt.Println("EncodeByLength(4, 300):", gbinary.EncodeByLength(4, 300))

	// Encode/Decode int with automatic minimum byte width detection (1/2/4/8 bytes)
	fmt.Println(gbinary.DecodeToInt(gbinary.EncodeInt(1)))
	fmt.Println(gbinary.DecodeToInt(gbinary.EncodeInt(300)))
	fmt.Println(gbinary.DecodeToInt(gbinary.EncodeInt(70000)))
	fmt.Println(gbinary.DecodeToInt(gbinary.EncodeInt(2000000000)))
	fmt.Println(gbinary.DecodeToInt(gbinary.EncodeInt(500000000000)))

	// Encode/Decode uint with automatic minimum byte width detection (1/2/4/8 bytes)
	fmt.Println(gbinary.DecodeToUint(gbinary.EncodeUint(1)))
	fmt.Println(gbinary.DecodeToUint(gbinary.EncodeUint(300)))
	fmt.Println(gbinary.DecodeToUint(gbinary.EncodeUint(70000)))
	fmt.Println(gbinary.DecodeToUint(gbinary.EncodeUint(2000000000)))
	fmt.Println(gbinary.DecodeToUint(gbinary.EncodeUint(500000000000)))

	// Encode/Decode fixed-width int8/16/32/64 and uint8/16/32/64
	fmt.Println(gbinary.DecodeToInt8(gbinary.EncodeInt8(int8(100))))
	fmt.Println(gbinary.DecodeToInt16(gbinary.EncodeInt16(int16(100))))
	fmt.Println(gbinary.DecodeToInt32(gbinary.EncodeInt32(int32(100))))
	fmt.Println(gbinary.DecodeToInt64(gbinary.EncodeInt64(int64(100))))
	fmt.Println(gbinary.DecodeToUint8(gbinary.EncodeUint8(uint8(100))))
	fmt.Println(gbinary.DecodeToUint16(gbinary.EncodeUint16(uint16(100))))
	fmt.Println(gbinary.DecodeToUint32(gbinary.EncodeUint32(uint32(100))))
	fmt.Println(gbinary.DecodeToUint64(gbinary.EncodeUint64(uint64(100))))

	// Encode/Decode bool and string
	fmt.Println(gbinary.DecodeToBool(gbinary.EncodeBool(true)))
	fmt.Println(gbinary.DecodeToString(gbinary.EncodeString("I'm string!")))
}
```

Output:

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

### 2. Little-Endian (`Le*`) vs Big-Endian (`Be*`) & Byte Padding

The following example compares Little-Endian and Big-Endian byte layouts, encodes a network protocol header in Big-Endian, and demonstrates `LeFillUpSize` vs `BeFillUpSize`:

```go
package main

import (
	"fmt"

	"github.com/gogf/gf/v2/encoding/gbinary"
)

func main() {
	// 300 = 0x012C: Little-Endian puts low byte first [44 1]; Big-Endian puts high byte first [1 44]
	leBytes := gbinary.LeEncodeUint16(300)
	beBytes := gbinary.BeEncodeUint16(300)
	fmt.Println("LeEncodeUint16(300):", leBytes, "-> LeDecodeToUint16:", gbinary.LeDecodeToUint16(leBytes))
	fmt.Println("BeEncodeUint16(300):", beBytes, "-> BeDecodeToUint16:", gbinary.BeDecodeToUint16(beBytes))

	// Pack and unpack a Big-Endian (network byte order) header: version(uint8) + msgType(uint16) + bodyLen(uint32)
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

	// Byte padding: Little-Endian pads zeros on the right, Big-Endian pads zeros on the left
	raw := []byte{0x01, 0x2c}
	fmt.Println("LeFillUpSize(raw, 4):", gbinary.LeFillUpSize(raw, 4))
	fmt.Println("BeFillUpSize(raw, 4):", gbinary.BeFillUpSize(raw, 4))
}
```

Output:

```text
LeEncodeUint16(300): [44 1] -> LeDecodeToUint16: 300
BeEncodeUint16(300): [1 44] -> BeDecodeToUint16: 300
Packet: [1 3 233 0 0 0 64] -> version=1 msgType=1001 bodyLen=64
LeFillUpSize(raw, 4): [1 44 0 0]
BeFillUpSize(raw, 4): [0 0 1 44]
```

### 3. Bit-Level Encoding & Decoding (`Bit`)

The following example packs multiple fixed-bit-width integer fields into a bit stream, converts them to bytes, and decodes them back:

```go
package main

import (
	"fmt"

	"github.com/gogf/gf/v2/encoding/gbinary"
)

func main() {
	// Pack version=3 (4 bits) and status=10 (4 bits) into an 8-bit sequence
	var bits []gbinary.Bit
	bits = gbinary.EncodeBits(bits, 3, 4)
	bits = gbinary.EncodeBitsWithUint(bits, 10, 4)
	fmt.Println("Bits:", bits)

	// Convert bit stream to bytes (0011_1010 = 0x3a = 58)
	encoded := gbinary.EncodeBitsToBytes(bits)
	fmt.Printf("Bytes: [0x%02x]\n", encoded[0])

	// Restore bit stream from bytes and decode individual bit fields
	decodedBits := gbinary.DecodeBytesToBits(encoded)
	fmt.Println("Version:", gbinary.DecodeBits(decodedBits[:4]))
	fmt.Println("Status:", gbinary.DecodeBitsToUint(decodedBits[4:8]))
}
```

Output:

```text
Bits: [0 0 1 1 1 0 1 0]
Bytes: [0x3a]
Version: 3
Status: 10
```

## Notes

1. **Encoding & Variable Length**
   - `Encode` / `LeEncode` / `BeEncode` inspect each argument's dynamic type and store `int`/`uint` values in the smallest byte width (`1`/`2`/`4`/`8` bytes). For example, `int(18)` occupies `1` byte and `int(300)` occupies `2` bytes.
   - If a `nil` argument is encountered in `values`, `Encode` stops immediately and returns the bytes accumulated so far. For unrecognized types, it attempts `binary.Write` and falls back to string bytes via `fmt.Sprintf("%v", value)` on error.
   - For network protocols or persistent binary layouts where exact byte offsets matter, always prefer fixed-width types (`int8`/`int16`/`int32`/`int64`, `uint8`/`uint16`/`uint32`/`uint64`, `float32`/`float64`) so the decoder can unpack deterministically.

2. **Decoding & Edge Cases**
   - `Decode` / `LeDecode` / `BeDecode` use `encoding/binary.Read` internally and require **pointers to fixed-size types** (such as `*int8/16/32/64`, `*uint8/16/32/64`, `*float32/64`, or fixed-size arrays/slices). Passing `*int` or `*uint` fails with an error because their width is platform-dependent.
   - `DecodeToInt` / `DecodeToUint` (and their `Le*`/`Be*` variants) infer the integer width automatically from input slices of `1-8` bytes. `DecodeToInt16/32/64`, `DecodeToUint16/32/64`, and `DecodeToFloat32/64` automatically pad shorter slices using `LeFillUpSize` / `BeFillUpSize`.
   - `DecodeToInt8` / `DecodeToUint8` (and their `Le*`/`Be*` variants) **panic** if passed an empty slice (`len(b) == 0`). Always check slice length before decoding.
   - `DecodeToBool` (and its `Le*`/`Be*` variants) returns `true` if any non-zero byte remains after trimming `\x00` bytes from both ends, and `false` otherwise.
