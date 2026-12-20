---
title: "Redis - Interface"
url: "https://goframe.org/en/docs/components/contrib-nosql-redis-interface"
markdown_url: "https://goframe.org/en/docs/components/contrib-nosql-redis-interface.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Components"
category: "Components / NoSQL Redis"
published: "2024-11-24"
updated: "2026-12-18"
description: "Detailed guide to the interface-based architecture of GoFrame's gredis component, presenting the complete Adapter, AdapterGroup, AdapterOperation, and RedisRawClient interfaces, documenting RegisterAdapterFunc, NewWithAdapter, SetAdapter, and GetAdapter (including SetAdapter group-caching caveats), and providing a full custom Redis Adapter example overriding Do."
keywords: ["GoFrame", "GoFrame framework", "gredis", "Redis", "interface design", "Adapter", "AdapterOperation", "AdapterGroup", "AdapterFunc", "RedisRawClient", "RegisterAdapterFunc", "NewWithAdapter", "SetAdapter", "GetAdapter", "custom Redis Adapter", "extend Redis methods"]
---

# Redis - Interface

`gredis` adopts an interface-based architecture that cleanly decouples the core interface definitions (`database/gredis`) from underlying driver implementations (such as the official community adapter `contrib/nosql/redis`), delivering high flexibility and extensibility.

## Interface Definition

API Reference: [https://pkg.go.dev/github.com/gogf/gf/v2/database/gredis#Adapter](https://pkg.go.dev/github.com/gogf/gf/v2/database/gredis#Adapter)

A custom adapter implements `gredis.Adapter`, which composes `AdapterGroup` (the 8 operation groups; see [Redis - Group Operations](https://goframe.org/en/docs/components/contrib-nosql-redis-group)) and `AdapterOperation` (core command execution, connection checkout, and raw client access). From `database/gredis/gredis_adapter.go`:

```go
// Adapter is an interface for universal redis operations.
type Adapter interface {
    AdapterGroup
    AdapterOperation
}

// AdapterGroup is an interface managing group operations for redis.
type AdapterGroup interface {
    GroupGeneric() IGroupGeneric
    GroupHash() IGroupHash
    GroupList() IGroupList
    GroupPubSub() IGroupPubSub
    GroupScript() IGroupScript
    GroupSet() IGroupSet
    GroupSortedSet() IGroupSortedSet
    GroupString() IGroupString
}

// RedisRawClient is a type alias for any, representing the raw underlying redis client.
type RedisRawClient any

// AdapterOperation is the core operation functions for redis.
// These functions can be easily overwritten by custom implements.
type AdapterOperation interface {
    // Do sends a command to the server and returns the received reply.
    // It uses json.Marshal for struct/slice/map type values before committing them to redis.
    Do(ctx context.Context, command string, args ...any) (*gvar.Var, error)

    // Conn retrieves and returns a connection object for continuous operations.
    // Note that you should call Close function manually if you do not use this connection any further.
    Conn(ctx context.Context) (conn Conn, err error)

    // Close closes current redis client, closes its connection pool and releases all its related resources.
    Close(ctx context.Context) (err error)

    // Client returns the underlying redis client instance.
    // This method provides access to the raw redis client for advanced operations
    // that are not covered by the standard redis adapter interface.
    Client() RedisRawClient
}
```

## Related Methods

`gredis` exposes the following functions and methods for registering, injecting, and retrieving adapters (from `database/gredis/gredis.go` and `gredis_redis.go`):

```go
// AdapterFunc is the factory function creating a redis adapter from a Config.
type AdapterFunc func(config *Config) Adapter

// RegisterAdapterFunc registers the global default adapter factory (used by gredis.New and g.Redis()).
func RegisterAdapterFunc(adapterFunc AdapterFunc)

// NewWithAdapter creates and initializes a *Redis client directly with the given custom adapter.
func NewWithAdapter(adapter Adapter) (*Redis, error)

// SetAdapter replaces the underlying adapter on the current redis client.
func (r *Redis) SetAdapter(adapter Adapter)

// GetAdapter returns the adapter currently set on the redis client.
func (r *Redis) GetAdapter() Adapter
```

:::warning
**Caveat for `SetAdapter`**: `(*Redis).SetAdapter(adapter)` only updates `r.localAdapter` and does **not** rebuild the embedded `r.localGroup` fields cached during initialization (so direct grouped calls like `Set`, `Get`, and `HSet` still reference the old adapter's `IGroup*` instances).

Therefore, **prefer injecting custom adapters through `gredis.RegisterAdapterFunc` (global default) or `gredis.NewWithAdapter(adapter)` (per-instance)**, both of which properly run `initGroup()` to wire up all group methods consistently.
:::

## Custom `Redis Adapter`

The community component `github.com/gogf/gf/contrib/nosql/redis/v2` provides the default `gredis.Adapter` implementation (`*redis.Redis`). To build a custom adapter or intercept low-level operations (for logging, metrics, encryption, or key prefixing), embed `*redis.Redis` and override the methods you need.

The example below implements a custom `Redis Adapter` that overrides `Do` to log every command before delegating to the community adapter:

```go
package main

import (
    "context"
    "fmt"

    "github.com/gogf/gf/contrib/nosql/redis/v2"

    "github.com/gogf/gf/v2/container/gvar"
    "github.com/gogf/gf/v2/database/gredis"
    "github.com/gogf/gf/v2/frame/g"
    "github.com/gogf/gf/v2/os/gctx"
)

var (
    ctx    = gctx.New()
    group  = "cache"
    config = gredis.Config{
        Address: "127.0.0.1:6379",
        Db:      1,
    }
)

// MyRedis wraps the community default adapter to intercept Do calls.
type MyRedis struct {
    *redis.Redis
}

// Do implements and overrides AdapterOperation.Do.
func (r *MyRedis) Do(ctx context.Context, command string, args ...any) (*gvar.Var, error) {
    fmt.Println("MyRedis Do:", command, args)
    return r.Redis.Do(ctx, command, args...)
}

func main() {
    gredis.RegisterAdapterFunc(func(config *gredis.Config) gredis.Adapter {
        r := &MyRedis{redis.New(config)}
        // Required so grouped methods (e.g., Set/Get) route through the overridden Do.
        r.AdapterOperation = r
        return r
    })
    gredis.SetConfig(&config, group)

    _, err := g.Redis(group).Set(ctx, "key", "value")
    if err != nil {
        g.Log().Fatal(ctx, err)
    }
    value, err := g.Redis(group).Get(ctx, "key")
    if err != nil {
        g.Log().Fatal(ctx, err)
    }
    fmt.Println(value.String())
}
```

:::tip
Setting **`r.AdapterOperation = r`** is essential when wrapping `*redis.Redis`: all 8 operation groups (`GroupString`, `GroupHash`, etc.) inside `contrib/nosql/redis` execute commands via `r.AdapterOperation.Do(...)`. Pointing `AdapterOperation` to the outer wrapper ensures grouped methods like `Set` and `Get` invoke your overridden `MyRedis.Do`.
:::

Terminal output after execution:

```text
MyRedis Do: Set [key value]
MyRedis Do: Get [key]
value
```
