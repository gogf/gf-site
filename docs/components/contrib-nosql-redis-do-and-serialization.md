---
title: "Redis-命令交互"
url: "https://goframe.org/docs/components/contrib-nosql-redis-do-and-serialization"
markdown_url: "https://goframe.org/docs/components/contrib-nosql-redis-do-and-serialization.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "组件列表"
category: "组件列表 / NoSQL Redis"
published: "2024-10-21"
updated: "2026-12-18"
description: "介绍在GoFrame框架中使用gredis组件的Do与MustDo通用命令通道执行任意Redis命令，详细说明引入社区适配器驱动的必要性，以及传入struct、map、slice、array时的自动JSON序列化机制、[]byte原样字节写入例外规则和借助gvar.Var进行类型安全反序列化的完整示例。"
keywords: ["GoFrame", "GoFrame框架", "gredis", "Redis命令交互", "Do方法", "MustDo", "自动序列化", "自动反序列化", "JSON序列化", "gvar.Var", "结构体存取", "map存取", "slice存取", "字节切片", "Redis API", "社区驱动"]
---

# Redis-命令交互

## `Do` 方法

`Do` 是通用的命令交互方法，用于向 `Redis Server` 发送同步指令并获取返回值（`*gvar.Var`）。`Do` 方法最大的特点是直接使用原生 `Redis` 命令名与参数和服务端交互，扩展性极强：凡是 8 大强类型分组接口（见 [Redis-分组操作](https://goframe.org/docs/components/contrib-nosql-redis-group)）未封装的命令，均可通过 `Do` 方法直接执行。

除 `Do(ctx, command, args...) (*gvar.Var, error)` 外，`gredis.Redis` 还提供 `MustDo(ctx, command, args...) *gvar.Var`（内部发生错误时直接 `panic`）。

:::note
运行示例前，请务必在代码中匿名导入社区 `Redis` 驱动适配器：

```go
import _ "github.com/gogf/gf/contrib/nosql/redis/v2"
```

否则调用 `g.Redis()` 时会因未注册默认 `Adapter` 而报错或 `panic`（`redis adapter is not set, missing configuration or adapter register?`）。
:::

使用示例：

```go
package main

import (
    "fmt"

    _ "github.com/gogf/gf/contrib/nosql/redis/v2"

    "github.com/gogf/gf/v2/frame/g"
    "github.com/gogf/gf/v2/os/gctx"
)

func main() {
    var (
        ctx = gctx.New()
    )
    v, err := g.Redis().Do(ctx, "SET", "k", "v")
    if err != nil {
        g.Log().Fatal(ctx, err)
    }
    fmt.Println(v.String())
}
```

## 自动序列化/反序列化

当传递给 `Do`（以及各分组方法）的参数底层类型为 `struct`、`map`、`slice` 或 `array` 时，社区适配器 `contrib/nosql/redis` 内部会自动使用 `gjson.Marshal` 对其进行 `JSON` 序列化后再写入 `Redis`；读取数据时，可直接借助返回的 `*gvar.Var` 对象的 `.Map()`、`.Struct(&dst)`、`.Structs(&dst)` 等转换方法完成反序列化。

:::tip
**`[]byte` 例外规则**：如果参数本身是 `[]byte` 字节切片，底层会跳过 `JSON` 序列化而直接作为原始字节写入 `Redis`（便于存储二进制数据或已编码的字节流）。
:::

### `map` 存取

```go
package main

import (
    "fmt"

    _ "github.com/gogf/gf/contrib/nosql/redis/v2"

    "github.com/gogf/gf/v2/container/gvar"
    "github.com/gogf/gf/v2/frame/g"
    "github.com/gogf/gf/v2/os/gctx"
)

func main() {
    var (
        ctx    = gctx.New()
        err    error
        result *gvar.Var
        key    = "user"
        data   = g.Map{
            "id":   10000,
            "name": "john",
        }
    )
    _, err = g.Redis().Do(ctx, "SET", key, data)
    if err != nil {
        panic(err)
    }
    result, err = g.Redis().Do(ctx, "GET", key)
    if err != nil {
        panic(err)
    }
    fmt.Println(result.Map())
}
```

### `struct` 存取

```go
package main

import (
    "fmt"

    _ "github.com/gogf/gf/contrib/nosql/redis/v2"

    "github.com/gogf/gf/v2/container/gvar"
    "github.com/gogf/gf/v2/frame/g"
    "github.com/gogf/gf/v2/os/gctx"
)

func main() {
    type User struct {
        Id   int
        Name string
    }

    var (
        ctx    = gctx.New()
        err    error
        result *gvar.Var
        key    = "user"
        user   = User{
            Id:   10000,
            Name: "john",
        }
    )

    _, err = g.Redis().Do(ctx, "SET", key, user)
    if err != nil {
        panic(err)
    }
    result, err = g.Redis().Do(ctx, "GET", key)
    if err != nil {
        panic(err)
    }

    var user2 *User
    if err = result.Struct(&user2); err != nil {
        panic(err)
    }
    fmt.Println(user2.Id, user2.Name)
}
```
