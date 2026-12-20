---
title: "Safe Type - Methods"
url: "https://goframe.org/en/docs/components/container-gtype-funcs"
markdown_url: "https://goframe.org/en/docs/components/container-gtype-funcs.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Components"
category: "Components / Data Structures / 安全类型-gtype"
published: "2026-12-18"
updated: "2026-12-18"
description: "Complete API reference for all 14 concurrency-safe exported types in GoFrame's container/gtype package (Any, Interface, Bool, Byte, Bytes, Float32, Float64, Int, Int32, Int64, String, Uint, Uint32, Uint64), including their constructors, a method capability comparison matrix (Add, Cas, and common methods), atomic implementation caveats, and runnable code examples."
keywords: ["GoFrame", "GoFrame Framework", "gtype", "Safe Type", "Method Reference", "Concurrent Safe", "atomic", "Cas", "Add", "Set", "Val", "Clone", "DeepCopy", "MarshalJSON", "UnmarshalJSON", "UnmarshalValue", "Atomic Operations"]
---

# Safe Type - Methods

:::tip
The method list below is verified against `GoFrame v2.10.6` source code. For the complete and latest API reference, see [https://pkg.go.dev/github.com/gogf/gf/v2/container/gtype](https://pkg.go.dev/github.com/gogf/gf/v2/container/gtype).
:::

## All Exported Types and Constructors

`gtype` exports **14 concurrency-safe types** (`Any` is a type alias for `Interface`). All of them are implemented using `sync/atomic` primitives so callers do not need to manage mutexes manually.

| Exported Type | Wrapped Go Type | Underlying Atomic Storage | Constructors |
| :--- | :--- | :--- | :--- |
| `Any` (`= Interface`) | `any` | `atomic.Value` | `New(value ...any) *Any`<br />`NewAny(value ...any) *Any` |
| `Interface` | `any` | `atomic.Value` | `NewInterface(value ...any) *Interface` |
| `Bool` | `bool` | `int32` | `NewBool(value ...bool) *Bool` |
| `Byte` | `byte` (`uint8`) | `int32` | `NewByte(value ...byte) *Byte` |
| `Bytes` | `[]byte` | `atomic.Value` | `NewBytes(value ...[]byte) *Bytes` |
| `Float32` | `float32` | `uint32` (IEEE-754 bit pattern) | `NewFloat32(value ...float32) *Float32` |
| `Float64` | `float64` | `uint64` (IEEE-754 bit pattern) | `NewFloat64(value ...float64) *Float64` |
| `Int` | `int` | `int64` | `NewInt(value ...int) *Int` |
| `Int32` | `int32` | `int32` | `NewInt32(value ...int32) *Int32` |
| `Int64` | `int64` | `int64` | `NewInt64(value ...int64) *Int64` |
| `String` | `string` | `atomic.Value` | `NewString(value ...string) *String` |
| `Uint` | `uint` | `uint64` | `NewUint(value ...uint) *Uint` |
| `Uint32` | `uint32` | `uint32` | `NewUint32(value ...uint32) *Uint32` |
| `Uint64` | `uint64` | `uint64` | `NewUint64(value ...uint64) *Uint64` |

:::note
- `gtype` does **not** provide `Int8`, `Int16`, `Uint8`, or `Uint16` (use `Byte` for `uint8`, and `Int32`/`Uint32` or `Int`/`Uint` for other narrow integer use cases).
- `gtype` does **not** provide a generic `TType[T]` wrapper; for strongly typed atomic pointer storage, consider Go's standard library `atomic.Pointer[T]` or `gtype.Any`.
:::

---

## Method Capability Matrix

| Type Category | Included Types | `Add` | `Cas` | Common Methods (`Clone` / `Set` / `Val` / `String` / `DeepCopy` / `MarshalJSON` / `UnmarshalJSON` / `UnmarshalValue`) |
| :--- | :--- | :---: | :---: | :---: |
| **Numeric** | `Byte`, `Int`, `Int32`, `Int64`, `Uint`, `Uint32`, `Uint64`, `Float32`, `Float64` | Yes | Yes | All supported |
| **Boolean** | `Bool` | No | Yes | All supported |
| **Reference / Dynamic** | `String`, `Bytes`, `Interface`, `Any` | No | No | All supported |

---

## Core Methods

Below are the signatures, behaviors, and important caveats for every exported method across `gtype` types.

### `New` / `New*`

- **Description**: Creates and returns a concurrency-safe wrapper instance, optionally initialized with `value` (defaults to the zero value of the wrapped type). `gtype.New` is an alias for `gtype.NewAny`.
- **Signature**:

```go
func New(value ...any) *Any
func NewAny(value ...any) *Any
func NewInterface(value ...any) *Interface
func NewBool(value ...bool) *Bool
func NewByte(value ...byte) *Byte
func NewBytes(value ...[]byte) *Bytes
func NewFloat32(value ...float32) *Float32
func NewFloat64(value ...float64) *Float64
func NewInt(value ...int) *Int
func NewInt32(value ...int32) *Int32
func NewInt64(value ...int64) *Int64
func NewString(value ...string) *String
func NewUint(value ...uint) *Uint
func NewUint32(value ...uint32) *Uint32
func NewUint64(value ...uint64) *Uint64
```

### `Val`

- **Description**: Atomically loads and returns the currently stored value.
- **Signature**:

```go
// Representative examples; other types follow the exact same pattern
func (v *Int) Val() int
func (v *Bool) Val() bool
func (v *String) Val() string
func (v *Interface) Val() any
```

### `Set`

- **Description**: Atomically stores `value` and returns the previous value `old`.
- **Signature**:

```go
func (v *Int) Set(value int) (old int)
func (v *Bool) Set(value bool) (old bool)
func (v *String) Set(value string) (old string)
func (v *Bytes) Set(value []byte) (old []byte)
func (v *Interface) Set(value any) (old any)
```

:::warning
Because `String`, `Bytes`, `Interface`, and `Any` are backed by `sync/atomic.Value`, keep the following rules in mind when calling `Set`:
1. `Interface.Set(value)` / `Any.Set(value)` must **not** be passed `nil`, and every subsequent stored value must have the **same concrete dynamic type** as the first stored value; otherwise `atomic.Value.Store` panics.
2. Although a typed `nil` `[]byte` shares the concrete type `[]byte`, the source comments for `Bytes.Set` advise against passing `nil`.
3. Numeric types and `Bool` use `atomic.Swap*` to return `old` atomically, whereas `String`, `Bytes`, and `Interface` perform a `Load` followed by a `Store`, so the returned `old` value is not a strict atomic swap under concurrent writes.
:::

### `Add` (Numeric Types Only)

- **Description**: Atomically adds `delta` to the stored value and returns the **updated new value** (pass a negative value to decrement signed numbers; unsigned types wrap using two's-complement arithmetic). `Float32` and `Float64` implement `Add` using `math.Float*bits` with a `CAS` loop.
- **Supported Types**: `Byte`, `Int`, `Int32`, `Int64`, `Uint`, `Uint32`, `Uint64`, `Float32`, `Float64`.
- **Signature**:

```go
func (v *Byte) Add(delta byte) (new byte)
func (v *Int) Add(delta int) (new int)
func (v *Int32) Add(delta int32) (new int32)
func (v *Int64) Add(delta int64) (new int64)
func (v *Uint) Add(delta uint) (new uint)
func (v *Uint32) Add(delta uint32) (new uint32)
func (v *Uint64) Add(delta uint64) (new uint64)
func (v *Float32) Add(delta float32) (new float32)
func (v *Float64) Add(delta float64) (new float64)
```

### `Cas` (Numeric Types & `Bool`)

- **Description**: Performs an atomic Compare-And-Swap: replaces the value with `new` and returns `true` only if the current value equals `old`; otherwise leaves it unchanged and returns `false`. Ideal for lock-free state transitions and one-time initialization.
- **Supported Types**: All 9 numeric types plus `Bool`.
- **Signature**:

```go
func (v *Bool) Cas(old, new bool) (swapped bool)
func (v *Byte) Cas(old, new byte) (swapped bool)
func (v *Int) Cas(old, new int) (swapped bool)
func (v *Int32) Cas(old, new int32) (swapped bool)
func (v *Int64) Cas(old, new int64) (swapped bool)
func (v *Uint) Cas(old, new uint) (swapped bool)
func (v *Uint32) Cas(old, new uint32) (swapped bool)
func (v *Uint64) Cas(old, new uint64) (swapped bool)
func (v *Float32) Cas(old, new float32) (swapped bool)
func (v *Float64) Cas(old, new float64) (swapped bool)
```

### `Clone` and `DeepCopy`

- **Description**:
  - `Clone()`: Returns a new concurrency-safe instance of the same type. Note that `Bytes.Clone()` performs a **shallow copy** (sharing the underlying byte slice), and `Interface.Clone()` / `Any.Clone()` copies only the interface header.
  - `DeepCopy()`: Implements deep copy and safely returns `nil` when the receiver `v == nil`. `Bytes.DeepCopy()` allocates and copies a fresh `[]byte`, and `Interface.DeepCopy()` recursively deep-copies the wrapped value.
- **Signature**:

```go
func (v *Int) Clone() *Int
func (v *Int) DeepCopy() any

func (v *Bytes) Clone() *Bytes
func (v *Bytes) DeepCopy() any

func (v *Interface) Clone() *Interface
func (v *Interface) DeepCopy() any
```

### `String`

- **Description**: Implements `fmt.Stringer` to format the current value as a string (`Bytes` converts `[]byte` to `string`, `Byte` formats as base-10 unsigned integer, `Bool` returns `"true"` or `"false"`).
- **Signature**:

```go
func (v *Int) String() string
func (v *Bool) String() string
func (v *Bytes) String() string
func (v *Interface) String() string
```

### `MarshalJSON`, `UnmarshalJSON`, and `UnmarshalValue`

- **Description**:
  - `MarshalJSON()`: Implements `encoding/json.Marshaler` using a **value receiver** across all 14 types (e.g., `func (v Int) MarshalJSON() ([]byte, error)`), so JSON serialization works seamlessly whether the field is stored by value or by pointer in a struct. `Bytes` encodes as a standard `Base64` JSON string.
  - `UnmarshalJSON(b []byte) error`: Implements `encoding/json.Unmarshaler` and atomically stores the decoded value (`Bytes` decodes standard `Base64`).
  - `UnmarshalValue(value any) error`: Implements `GoFrame`'s `gconv` conversion hook so `gtype` fields work directly with `gconv.Struct`, request parameter binding, and configuration parsing.
- **Signature**:

```go
func (v Int) MarshalJSON() ([]byte, error)
func (v *Int) UnmarshalJSON(b []byte) error
func (v *Int) UnmarshalValue(value any) error
```

---

## Comprehensive Usage Example

```go
package main

import (
    "encoding/json"
    "fmt"

    "github.com/gogf/gf/v2/container/gtype"
)

type ServiceState struct {
    Running *gtype.Bool    `json:"running"`
    Counter *gtype.Int64   `json:"counter"`
    Score   *gtype.Float64 `json:"score"`
    Tag     *gtype.String  `json:"tag"`
    Payload *gtype.Bytes   `json:"payload"`
}

func main() {
    state := ServiceState{
        Running: gtype.NewBool(false),
        Counter: gtype.NewInt64(10),
        Score:   gtype.NewFloat64(1.5),
        Tag:     gtype.NewString("v2.10"),
        Payload: gtype.NewBytes([]byte("hello")),
    }

    // 1. Lock-free one-time state transition with Bool.Cas
    fmt.Println("start once:", state.Running.Cas(false, true))  // true
    fmt.Println("start twice:", state.Running.Cas(false, true)) // false

    // 2. Numeric Add, Set, and Cas
    fmt.Println("counter +5:", state.Counter.Add(5))            // 15
    fmt.Println("counter -3:", state.Counter.Add(-3))           // 12
    fmt.Println("score +2.25:", state.Score.Add(2.25))          // 3.75
    fmt.Println("cas 12->20:", state.Counter.Cas(12, 20))       // true

    // 3. String / Bytes read/write and DeepCopy
    oldTag := state.Tag.Set("v2.10.6")
    fmt.Println("oldTag:", oldTag, "newTag:", state.Tag.Val())

    copiedPayload := state.Payload.DeepCopy().(*gtype.Bytes)
    copiedPayload.Val()[0] = 'H'
    fmt.Println("origin payload:", state.Payload.String(), "copied:", copiedPayload.String())

    // 4. JSON marshaling and unmarshaling
    data, err := json.Marshal(state)
    if err != nil {
        panic(err)
    }
    fmt.Println("json:", string(data))

    var decoded ServiceState
    decoded.Running = gtype.NewBool()
    decoded.Counter = gtype.NewInt64()
    decoded.Score = gtype.NewFloat64()
    decoded.Tag = gtype.NewString()
    decoded.Payload = gtype.NewBytes()
    if err = json.Unmarshal(data, &decoded); err != nil {
        panic(err)
    }
    fmt.Printf("decoded: running=%v counter=%d score=%.2f tag=%s payload=%s\n",
        decoded.Running.Val(), decoded.Counter.Val(), decoded.Score.Val(),
        decoded.Tag.Val(), decoded.Payload.String(),
    )
}
```
