---
title: "安全类型-方法介绍"
url: "https://goframe.org/docs/components/container-gtype-funcs"
markdown_url: "https://goframe.org/docs/components/container-gtype-funcs.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "组件列表"
category: "组件列表 / 数据结构 / 安全类型-gtype"
published: "2026-12-18"
updated: "2026-12-18"
description: "全面梳理GoFrame框架container/gtype组件的全部14个并发安全导出类型（Any、Interface、Bool、Byte、Bytes、Float32、Float64、Int、Int32、Int64、String、Uint、Uint32、Uint64）与构造函数，提供各类型方法能力对比矩阵（Add、Cas与通用方法），详解各核心方法签名、底层原子实现注意事项及完整代码示例。"
keywords: ["GoFrame", "GoFrame框架", "gtype", "安全类型", "方法介绍", "并发安全", "atomic", "Cas", "Add", "Set", "Val", "Clone", "DeepCopy", "MarshalJSON", "UnmarshalJSON", "UnmarshalValue", "原子操作"]
---

# 安全类型-方法介绍

:::tip
以下常用方法列表基于 `GoFrame v2.10.6` 源码整理，更多细节及最新更新请参考代码文档：[https://pkg.go.dev/github.com/gogf/gf/v2/container/gtype](https://pkg.go.dev/github.com/gogf/gf/v2/container/gtype)。
:::

## 全部导出类型与构造函数

`gtype` 共导出 **14 个并发安全类型**（其中 `Any` 为 `Interface` 的类型别名），底层均基于 `sync/atomic` 原子操作实现，无需业务层维护额外的互斥锁。

| 导出类型 | 底层包装类型 | 底层原子存储 | 构造函数 |
| :--- | :--- | :--- | :--- |
| `Any`（`= Interface`） | `any` | `atomic.Value` | `New(value ...any) *Any`<br />`NewAny(value ...any) *Any` |
| `Interface` | `any` | `atomic.Value` | `NewInterface(value ...any) *Interface` |
| `Bool` | `bool` | `int32` | `NewBool(value ...bool) *Bool` |
| `Byte` | `byte`（`uint8`） | `int32` | `NewByte(value ...byte) *Byte` |
| `Bytes` | `[]byte` | `atomic.Value` | `NewBytes(value ...[]byte) *Bytes` |
| `Float32` | `float32` | `uint32`（IEEE-754 位模式） | `NewFloat32(value ...float32) *Float32` |
| `Float64` | `float64` | `uint64`（IEEE-754 位模式） | `NewFloat64(value ...float64) *Float64` |
| `Int` | `int` | `int64` | `NewInt(value ...int) *Int` |
| `Int32` | `int32` | `int32` | `NewInt32(value ...int32) *Int32` |
| `Int64` | `int64` | `int64` | `NewInt64(value ...int64) *Int64` |
| `String` | `string` | `atomic.Value` | `NewString(value ...string) *String` |
| `Uint` | `uint` | `uint64` | `NewUint(value ...uint) *Uint` |
| `Uint32` | `uint32` | `uint32` | `NewUint32(value ...uint32) *Uint32` |
| `Uint64` | `uint64` | `uint64` | `NewUint64(value ...uint64) *Uint64` |

:::note
- `gtype` **不提供** `Int8`、`Int16`、`Uint8`、`Uint16` 类型（`uint8` 可直接使用 `Byte`，其余窄整型建议使用 `Int32` / `Uint32` 或 `Int` / `Uint`）。
- `gtype` **不提供**泛型包装类型 `TType[T]`；如需对任意自定义类型指针进行强类型原子存取，可结合 Go 标准库 `atomic.Pointer[T]` 或使用 `gtype.Any`。
:::

---

## 各类型方法能力对比矩阵

| 类型分组 | 包含类型 | `Add` | `Cas` | 通用方法（`Clone` / `Set` / `Val` / `String` / `DeepCopy` / `MarshalJSON` / `UnmarshalJSON` / `UnmarshalValue`） |
| :--- | :--- | :---: | :---: | :---: |
| **数值型** | `Byte`、`Int`、`Int32`、`Int64`、`Uint`、`Uint32`、`Uint64`、`Float32`、`Float64` | 支持 | 支持 | 全部支持 |
| **布尔型** | `Bool` | 不支持 | 支持 | 全部支持 |
| **引用 / 任意类型** | `String`、`Bytes`、`Interface`、`Any` | 不支持 | 不支持 | 全部支持 |

---

## 核心方法详解

以下以具体代表类型展示全部导出方法的签名、语义与注意事项（其中 `T` 表示对应底层 Go 类型）。

### `New` / `New*`

- **说明**：创建并返回一个并发安全类型实例，可选传入初始值 `value`；未传入时使用对应类型的零值初始化。其中 `gtype.New` 是 `gtype.NewAny` 的别名。
- **格式**：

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

- **说明**：原子读取并返回当前存储的值。
- **格式**：

```go
// 以 Int、Bool、String、Interface 为例，其他类型同理
func (v *Int) Val() int
func (v *Bool) Val() bool
func (v *String) Val() string
func (v *Interface) Val() any
```

### `Set`

- **说明**：原子写入新值 `value`，并返回写入前的旧值 `old`。
- **格式**：

```go
func (v *Int) Set(value int) (old int)
func (v *Bool) Set(value bool) (old bool)
func (v *String) Set(value string) (old string)
func (v *Bytes) Set(value []byte) (old []byte)
func (v *Interface) Set(value any) (old any)
```

:::warning
`String`、`Bytes`、`Interface`（含 `Any`）底层使用标准库 `atomic.Value` 实现，调用 `Set` 时需特别注意：
1. `Interface.Set(value)` / `Any.Set(value)` 不可传入 `nil`，且后续每次写入的值必须与首次写入的值具有**相同的具体动态类型**，否则 `atomic.Value.Store` 会触发 `panic`。
2. `Bytes.Set(value)` 传入的 `[]byte` 虽允许为 typed nil slice（因为动态类型固定为 `[]byte`），但官方注释仍建议不要传入 `nil`。
3. 数值型与 `Bool` 的 `Set` 通过 `atomic.Swap*` 原子返回旧值；而 `String`、`Bytes`、`Interface` 的 `Set` 是先 `Load` 再 `Store`，在高并发竞态下返回的 `old` 不具备严格原子交换语义。
:::

### `Add`（仅数值型）

- **说明**：原子地将当前值加上增量 `delta` 并返回**更新后的新值**（传入负数即可实现原子递减；无符号类型遵循补码回绕规则）。`Float32` / `Float64` 内部基于 `math.Float*bits` 与 `CAS` 循环实现。
- **支持类型**：`Byte`、`Int`、`Int32`、`Int64`、`Uint`、`Uint32`、`Uint64`、`Float32`、`Float64`。
- **格式**：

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

### `Cas`（数值型与 `Bool`）

- **说明**：执行原子比较并交换（Compare-And-Swap）：仅当当前值等于 `old` 时才将其替换为 `new` 并返回 `true`，否则不修改并返回 `false`。常用于无锁状态机切换与幂等初始化。
- **支持类型**：全部 9 个数值型以及 `Bool`。
- **格式**：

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

### `Clone` 与 `DeepCopy`

- **说明**：
  - `Clone()`：克隆并返回一个同类型的新并发安全实例。注意对 `Bytes` 而言，`Clone()` 是**浅拷贝**（复用底层字节数组）；对 `Interface`/`Any` 而言，`Clone()` 仅复制接口值引用。
  - `DeepCopy()`：实现深拷贝接口，若接收者 `v == nil` 安全返回 `nil`。对 `Bytes` 会重新分配切片并复制字节内容；对 `Interface`/`Any` 会递归深拷贝内部对象。
- **格式**：

```go
func (v *Int) Clone() *Int
func (v *Int) DeepCopy() any

func (v *Bytes) Clone() *Bytes
func (v *Bytes) DeepCopy() any

func (v *Interface) Clone() *Interface
func (v *Interface) DeepCopy() any
```

### `String`

- **说明**：实现 `fmt.Stringer` 接口，将当前值格式化为字符串返回（`Bytes` 将字节切片转为 `string`；`Byte` 按十进制无符号整数格式化；`Bool` 返回 `"true"` 或 `"false"`）。
- **格式**：

```go
func (v *Int) String() string
func (v *Bool) String() string
func (v *Bytes) String() string
func (v *Interface) String() string
```

### `MarshalJSON`、`UnmarshalJSON` 与 `UnmarshalValue`

- **说明**：
  - `MarshalJSON()`：实现 `encoding/json.Marshaler` 接口。所有 14 个类型的 `MarshalJSON` 均采用**值接收者**（如 `func (v Int) MarshalJSON() ([]byte, error)`），因此在结构体中无论是以值字段还是指针字段嵌入，都能正确序列化为 JSON。其中 `Bytes` 按标准 `Base64` 编码输出为 JSON 字符串。
  - `UnmarshalJSON(b []byte) error`：实现 `encoding/json.Unmarshaler` 接口，将 JSON 字节解码并原子写入对象（`Bytes` 自动执行 `Base64` 解码）。
  - `UnmarshalValue(value any) error`：实现 `GoFrame` 内部的 `gconv` 通用转换接口，支持将任意类型通过 `gconv` 转换并写入（便于在 `gconv.Struct`、请求参数绑定与配置解析中直接使用 `gtype` 字段）。
- **格式**：

```go
func (v Int) MarshalJSON() ([]byte, error)
func (v *Int) UnmarshalJSON(b []byte) error
func (v *Int) UnmarshalValue(value any) error
```

---

## 综合使用示例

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

    // 1. Bool 的 Cas 状态切换（无锁幂等启动）
    fmt.Println("start once:", state.Running.Cas(false, true))  // true
    fmt.Println("start twice:", state.Running.Cas(false, true)) // false

    // 2. 数值型的 Add、Set、Cas
    fmt.Println("counter +5:", state.Counter.Add(5))            // 15
    fmt.Println("counter -3:", state.Counter.Add(-3))           // 12
    fmt.Println("score +2.25:", state.Score.Add(2.25))          // 3.75
    fmt.Println("cas 12->20:", state.Counter.Cas(12, 20))       // true

    // 3. String / Bytes 的读写与深拷贝
    oldTag := state.Tag.Set("v2.10.6")
    fmt.Println("oldTag:", oldTag, "newTag:", state.Tag.Val())

    copiedPayload := state.Payload.DeepCopy().(*gtype.Bytes)
    copiedPayload.Val()[0] = 'H'
    fmt.Println("origin payload:", state.Payload.String(), "copied:", copiedPayload.String())

    // 4. JSON 序列化与反序列化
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
