---
title: "缓存管理"
url: "https://goframe.org/docs/core/gcache"
markdown_url: "https://goframe.org/docs/core/gcache.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "核心组件"
category: "核心组件 / 缓存管理"
published: "2024-10-21"
updated: "2026-12-18"
description: "GoFrame框架中的gcache模块提供统一的缓存管理功能，内置基于sync.OnceValue懒加载初始化的高速内存缓存适配实现，并支持灵活扩展自定义缓存适配器与Redis缓存。所有查询与更新方法统一返回*gvar.Var泛型对象以安全完成类型转换，同时支持DurationNoExpire永不过期常量与灵活的过期控制策略。"
keywords: ["GoFrame", "GoFrame框架", "gcache", "缓存管理", "内存缓存", "Redis缓存", "缓存适配", "键值对", "接口设计", "数据类型转换", "适配器接口", "gvar", "DurationNoExpire", "懒加载", "sync.OnceValue", "缓存过期"]
---

# 缓存管理

## 基本介绍

`gcache` 是提供统一缓存管理能力的组件，定义了可供开发者灵活自定义接入的缓存适配接口 `Adapter`，并默认提供了高速内存缓存适配实现 `AdapterMemory`。

**使用方式**：

```go
import "github.com/gogf/gf/v2/os/gcache"
```

**接口文档**：

[https://pkg.go.dev/github.com/gogf/gf/v2/os/gcache](https://pkg.go.dev/github.com/gogf/gf/v2/os/gcache)

**简要介绍**：

1. `gcache` 默认提供高速内存缓存对象，既可以直接通过包方法操作全局默认缓存实例，也可以通过 `gcache.New(lruCap ...int)` 创建独立的内存缓存对象，或通过 `gcache.NewWithAdapter(adapter)` 基于自定义适配器（如 `Redis`）创建缓存对象。全局默认缓存实例采用 `sync.OnceValue` 懒加载初始化，只有在首次调用 `gcache` 包方法时才会创建，避免了仅使用自定义适配器或 `Redis` 缓存时不必要的初始化开销；由于全局默认实例在进程内共享，通过包方法使用时需注意避免全局键名冲突。

2. `gcache` 使用的键名类型是 `any`（即 `interface{}`），而不是固定的 `string` 类型，这意味着可以使用任意可比较类型的变量作为键名。不过在大多数场景下建议使用 `string` 或 `[]byte` 作为键名，并在项目中保持键名数据类型一致，以便于维护（在使用 `Redis` 等外部适配器时，键名也会统一转换为字符串处理）。

3. `gcache` 存储的键值类型同样是 `any`，可以存储任意类型的数据。在 `GoFrame v2` 中，`Get`、`GetOrSet`、`GetOrSetFunc`、`GetOrSetFuncLock`、`Remove`、`Update` 等方法统一返回框架泛型对象 `*gvar.Var`（不提供 `GetInt`、`GetString` 等 `Get*` 快捷方法），开发者可直接调用 `*gvar.Var` 提供的类型转换方法（如 `Int()`、`String()`、`Struct()`、`Scan()` 等）按需转换为目标类型，避免在切换非内存缓存适配器时直接使用类型断言带来的风险。

4. `gcache` 的缓存过期时间参数 `duration` 类型为 `time.Duration`：在设置缓存时，`duration == 0`（可使用常量 `gcache.DurationNoExpire`）表示永不过期，`duration < 0` 表示立即过期，`duration > 0` 表示在指定时长后超时过期。

## 注意事项

### 关于键名数据类型

缓存组件中键值对的键名类型为 `any`，这种设计主要是为了兼顾通用性和易用性，但在内存缓存中使用时需要注意 `any`（接口值）的比较规则：只有 **数据** 和 **类型** 都相等才算真正匹配。我们来看一个例子：

```go
package main

import (
    "fmt"

    "github.com/gogf/gf/v2/os/gcache"
    "github.com/gogf/gf/v2/os/gctx"
)

func main() {
    var (
        ctx           = gctx.New()
        key1  int32   = 1
        key2  float64 = 1
        value         = `value`
    )
    _ = gcache.Set(ctx, key1, value, gcache.DurationNoExpire)
    fmt.Println(gcache.MustGet(ctx, key1).Val())
    fmt.Println(gcache.MustGet(ctx, key2).Val())
}
```

执行后，终端输出：

```text
value
<nil>
```

可以看到，虽然 `key1` 和 `key2` 的数值相同，但两者的类型不同，因此通过 `key2` 无法获取到对应键值。

### 关于获取对象键值

由于存储的键值类型是 `any`，获取后通常需要转换为业务所需的具体数据类型。如果直接使用类型断言，在切换底层适配器时会存在风险：`gcache` 采用 **适配器接口设计模式**，除默认的内存适配器外，其他持久化或分布式适配器（如 `Redis`）通常涉及序列化与反序列化存储，会改变原有的 Go 运行时类型，因此不推荐直接使用类型断言进行转换。

为此，`gcache` 在获取键值时并不直接返回 `any`，而是统一返回框架泛型对象 `*gvar.Var`，方便开发者根据业务场景安全地转换为所需类型。这在结构体对象的缓存存储与读取场景下尤为实用，例如：

```go
package main

import (
    "fmt"

    "github.com/gogf/gf/v2/os/gcache"
    "github.com/gogf/gf/v2/os/gctx"
)

func main() {
    type User struct {
        Id   int
        Name string
        Site string
    }
    var (
        ctx   = gctx.New()
        user  *User
        key   = `UserKey`
        value = &User{
            Id:   1,
            Name: "GoFrame",
            Site: "https://goframe.org",
        }
    )
    err := gcache.Set(ctx, key, value, gcache.DurationNoExpire)
    if err != nil {
        panic(err)
    }
    v, err := gcache.Get(ctx, key)
    if err != nil {
        panic(err)
    }
    if err = v.Scan(&user); err != nil {
        panic(err)
    }
    fmt.Printf(`%#v`, user)
}
```

执行后，终端输出：

```text
&main.User{Id:1, Name:"GoFrame", Site:"https://goframe.org"}
```

## 相关文档

## 目录导航

- [缓存管理-接口设计](https://goframe.org/docs/core/gcache-interface.md)：详细介绍GoFrame框架缓存管理组件gcache的接口化设计，完整列出Adapter接口的全部方法签名及Func回调类型定义。重点说明如何通过NewWithAdapter构造函数避免默认内存适配器后台定时器残留，以及如何使用SetAda…
- [缓存管理-内存缓存](https://goframe.org/docs/core/gcache-memory.md)：全面介绍GoFrame框架高速内存缓存组件gcache的默认适配器AdapterMemory，涵盖基本读写、过期控制与后台异步清理机制、GetOrSetFunc与GetOrSetFuncLock并发控制，以及基于同步立即淘汰与未命中不污染…
- [缓存管理-Redis缓存](https://goframe.org/docs/core/gcache-redis.md)：详细介绍GoFrame框架gcache模块的Redis缓存适配器AdapterRedis，展示如何通过gcache.NewWithAdapter与gcache.NewAdapterRedis避免多余内存定时器开销并快速接入Redis，同时…
- [缓存管理-方法介绍](https://goframe.org/docs/core/gcache-funcs.md)：全面介绍GoFrame框架v2.10.6缓存管理组件gcache的所有公开类型、常量、构造函数与方法，包括Func与DurationNoExpire、New/NewWithAdapter与内存及Redis适配器构造、SetIfNotExi…
