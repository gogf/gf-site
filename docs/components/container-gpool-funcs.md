---
title: "对象复用-方法介绍"
url: "https://goframe.org/docs/components/container-gpool-funcs"
markdown_url: "https://goframe.org/docs/components/container-gpool-funcs.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "组件列表"
category: "组件列表 / 数据结构 / 对象复用-gpool"
published: "2026-12-18"
updated: "2026-12-18"
description: "详细介绍GoFrame框架container/gpool组件中Pool与v2.10+泛型TPool[T]的完整API参考，涵盖New与NewTPool构造函数、函数类型定义、TTL/NewFunc/ExpireFunc导出字段、Get/Put/MustPut/Size/Clear/Close核心方法，以及ttl==0、ttl<0、ttl>0三种过期语义与后台定时清理机制。"
keywords: ["GoFrame", "GoFrame框架", "gpool", "对象复用", "对象池", "方法介绍", "TPool", "NewTPool", "TPoolNewFunc", "TPoolExpireFunc", "NewFunc", "ExpireFunc", "TTL过期语义", "Get", "Put", "MustPut", "Size", "Clear", "Close"]
---

# 对象复用-方法介绍

:::tip
以下方法列表基于 `GoFrame v2.10.6` 源码整理，更多细节及最新更新请参考代码文档：[https://pkg.go.dev/github.com/gogf/gf/v2/container/gpool](https://pkg.go.dev/github.com/gogf/gf/v2/container/gpool)。新项目推荐优先使用 `v2.10.0+` 提供的类型安全泛型对象池 `TPool[T]`。
:::

## 类型定义与导出字段

`gpool` 同时提供泛型对象池 `TPool[T any]` 与传统非泛型对象池 `Pool`（`Pool` 内部直接内嵌 `*TPool[any]`，二者具备完全一致的并发安全能力与过期机制）：

```go
// 泛型对象池（v2.10.0+，推荐）
type TPool[T any] struct {
    TTL        time.Duration     // 池中对象的过期时长（创建后请勿动态修改）
    NewFunc    func() (T, error) // 池为空时用于创建新对象的回调函数
    ExpireFunc func(T)           // 对象过期、Clear 或池关闭时的销毁回调函数（如关闭 net.Conn / os.File）
    // 包含未导出内部字段（并发安全链表与关闭标记）
}

// 传统对象池（内嵌 *TPool[any]）
type Pool struct {
    *TPool[any]
}

// 泛型创建与销毁函数类型
type TPoolNewFunc[T any] func() (T, error)
type TPoolExpireFunc[T any] func(T)

// 传统创建与销毁函数类型别名
type NewFunc = TPoolNewFunc[any]
type ExpireFunc = TPoolExpireFunc[any]
```

| 导出字段 | 类型 | 说明 |
| :--- | :--- | :--- |
| `TTL` | `time.Duration` | 对象的生命周期配置。为保证执行效率，**初始化设定后请勿在运行期修改**。 |
| `NewFunc` | `func() (T, error)` | 当池中无可用对象时自动调用以创建新对象；若为 `nil`，池为空时 `Get()` 将返回错误。 |
| `ExpireFunc` | `func(T)` | 可选销毁回调，在对象超时失效、调用 `Clear()` 或池 `Close()` 时自动执行以释放外部资源。 |

---

## 三种 `TTL` 过期语义

`New` / `NewTPool` 的 `ttl` 参数支持三种明确语义（以毫秒精度计算过期时间戳）：

| `ttl` 取值 | 过期语义 | 内部行为说明 |
| :--- | :--- | :--- |
| `ttl == 0` | **永不过期** | `Put` 时记录 `expireAt = 0`；对象永久保留在池中直至被 `Get` 取出、`Clear()` 清空或池 `Close()`，后台定时器不会过期淘汰。 |
| `ttl < 0` | **使用归还后立即过期** | `Put` 时计算的 `expireAt` 小于当前时间，归还的对象不会在下一次 `Get` 中被复用，会在下次 `Get` 扫描或后台每秒巡检时触发 `ExpireFunc` 销毁（适用于临时禁用复用但保留统一创建/销毁逻辑的场景）。 |
| `ttl > 0` | **超时过期** | `Put` 时记录 `expireAt = 当前毫秒时间戳 + ttl`，未超时前可被 `Get` 反复复用；超时后会在 `Get` 惰性检查或后台 `gtimer` 每秒一次的 `checkExpireItems` 巡检中被移除并调用 `ExpireFunc`。 |

:::note
`gpool` 通过 `gtimer.AddSingleton` 每 **1 秒**执行一次后台过期巡检，因此超时对象的自动销毁存在最多约 `1` 秒的延迟（若在巡检前调用 `Get()`，则会实时跳过已过期对象并立即触发 `ExpireFunc`）。
:::

---

## 构造函数

### `NewTPool`（泛型，推荐）

- **说明**：创建并返回一个类型安全的泛型对象池 `*TPool[T]`。参数 `ttl` 指定过期时长，`newFunc` 为创建回调，`expireFunc` 为可选销毁回调。
- **格式**：

```go
func NewTPool[T any](ttl time.Duration, newFunc TPoolNewFunc[T], expireFunc ...TPoolExpireFunc[T]) *TPool[T]
```

### `New`（传统 `any`）

- **说明**：创建并返回一个传统对象池 `*Pool`（内部委托给 `NewTPool[any]`）。
- **格式**：

```go
func New(ttl time.Duration, newFunc NewFunc, expireFunc ...ExpireFunc) *Pool
```

---

## 核心方法

以下方法在 `*TPool[T]` 与 `*Pool` 上均完整提供：

### `Get`

- **说明**：从池头部取出一个未过期的可用对象；若取出的队首对象已过期，则自动调用 `ExpireFunc`（若已设置）销毁并继续向后查找。若池为空且定义了 `NewFunc`，则调用 `NewFunc()` 创建并返回新对象；若池为空且 `NewFunc == nil`，则返回错误码为 `gcode.CodeInvalidOperation` 的错误 `"pool is empty"`。
- **格式**：

```go
func (p *TPool[T]) Get() (value T, err error)
func (p *Pool) Get() (any, error)
```

### `Put`

- **说明**：将对象 `value` 放回池尾部并按当前 `TTL` 计算过期时间戳。若对象池已调用 `Close()` 关闭，则返回错误码为 `gcode.CodeInvalidOperation` 的错误 `"pool is closed"`。
- **格式**：

```go
func (p *TPool[T]) Put(value T) error
func (p *Pool) Put(value any) error
```

### `MustPut`

- **说明**：与 `Put` 功能一致，但当发生错误（如对象池已关闭）时直接触发 `panic`。
- **格式**：

```go
func (p *TPool[T]) MustPut(value T)
func (p *Pool) MustPut(value any)
```

### `Size`

- **说明**：返回池中当前缓存的对象数量（包含尚未被惰性淘汰或后台巡检清理的已过期对象）。
- **格式**：

```go
func (p *TPool[T]) Size() int
func (p *Pool) Size() int
```

### `Clear`

- **说明**：立即清空池中所有缓存对象。若设置了 `ExpireFunc`，会同步遍历每个被移除的对象并逐一调用 `ExpireFunc` 进行资源释放；未设置时直接清空底层链表。注意 `Clear()` 不会关闭对象池，后续仍可继续 `Get` / `Put`。
- **格式**：

```go
func (p *TPool[T]) Clear()
func (p *Pool) Clear()
```

### `Close`

- **说明**：标记关闭当前对象池。关闭后继续调用 `Put` / `MustPut` 将返回 `"pool is closed"` 错误；后台巡检定时器在下一次触发（每秒一次）时会自动使用 `ExpireFunc`（若已设置）销毁池中剩余的所有对象并退出定时任务。通常全局复用的对象池无需手动调用，局部临时对象池建议配合 `defer pool.Close()` 及时释放后台定时器与缓存资源。
- **格式**：

```go
func (p *TPool[T]) Close()
func (p *Pool) Close()
```

---

## 综合使用示例

### 泛型 `TPool[T]` 完整生命周期示例

```go
package main

import (
    "fmt"
    "time"

    "github.com/gogf/gf/v2/container/gpool"
)

type WorkerConn struct {
    ID int
}

func main() {
    nextID := 0

    // 创建 TTL 为 2 秒的泛型对象池
    pool := gpool.NewTPool[*WorkerConn](
        2*time.Second,
        func() (*WorkerConn, error) {
            nextID++
            fmt.Printf("create conn #%d\n", nextID)
            return &WorkerConn{ID: nextID}, nil
        },
        func(c *WorkerConn) {
            fmt.Printf("expire/destroy conn #%d\n", c.ID)
        },
    )
    defer pool.Close()

    // 1. 池为空，触发 NewFunc 创建 #1
    c1, err := pool.Get()
    if err != nil {
        panic(err)
    }
    fmt.Println("got:", c1.ID, "pool size:", pool.Size()) // got: 1 pool size: 0

    // 2. 归还对象至池中
    if err = pool.Put(c1); err != nil {
        panic(err)
    }
    fmt.Println("after put, pool size:", pool.Size()) // 1

    // 3. 在 TTL 内再次获取，直接复用 #1（无需类型断言）
    c2, err := pool.Get()
    if err != nil {
        panic(err)
    }
    fmt.Println("reused:", c2.ID) // 1

    // 4. 放回后调用 Clear，立即触发 ExpireFunc 并清空池
    pool.MustPut(c2)
    pool.Clear()
    fmt.Println("after clear, pool size:", pool.Size()) // 0
}
```

### `ttl < 0` 立即过期语义示例

```go
package main

import (
    "fmt"
    "time"

    "github.com/gogf/gf/v2/container/gpool"
)

func main() {
    seq := 0
    // ttl < 0：对象归还后立即过期，下次 Get 不会复用而是重新创建
    pool := gpool.NewTPool[int](
        -1*time.Second,
        func() (int, error) {
            seq++
            return seq, nil
        },
        func(v int) {
            fmt.Println("expired:", v)
        },
    )
    defer pool.Close()

    v1, _ := pool.Get() // 1
    pool.MustPut(v1)

    // 立即再次 Get：v1 已过期并触发 ExpireFunc，新创建并返回 2
    v2, _ := pool.Get() // 2
    fmt.Println("v1:", v1, "v2:", v2)
}
```
