---
title: "Interface and Generic"
url: "https://goframe.org/en/docs/design/interface-generic"
markdown_url: "https://goframe.org/en/docs/design/interface-generic.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Framework Design"
category: "Framework Design"
published: "2024-11-24"
updated: "2026-12-18"
description: "Explore the three complementary abstraction layers in GoFrame v2.10: interface-driven component design (Adapter, Driver, Storage, Registry, Selector, Provider), dynamic variables across storage boundaries (gvar.Var), and Go 1.25 native compile-time generics for concurrent-safe containers (KVMap, TArray, TSet, TPool), typed configuration loaders (gcfg.Loader), and generic comparators, with clear selection guidance."
keywords: ["GoFrame", "Interface Design", "Go Native Generics", "Dynamic Variable", "gvar", "KVMap", "TArray", "SortedTArray", "TSet", "TList", "TQueue", "TRing", "TPool", "gcfg.Loader", "Adapter", "Driver", "Storage", "Registry", "Selector", "Provider"]
---

# Interface and Generic

## 1. Introduction

Interface abstraction and generics are two complementary pillars of modern Go software design. In `GoFrame v2.10` (requiring `Go 1.25.0+`), the framework organizes its abstractions into three distinct layers to balance **extensibility, boundary flexibility, and compile-time type safety**:

| Abstraction Layer | Core Mechanism & Key APIs | Typical Use Cases | Compile-Time Type Safety | Recommendation |
| --- | --- | --- | --- | --- |
| **Component Interfaces** | `Adapter`, `Driver`, `Storage`, `Registry`, `Selector`, `Provider` | Decoupling and swapping storage backends, config centers, caches, databases, registries, and metric providers | Strong interface contracts | Abstract on demand; avoid over-abstraction |
| **Dynamic Boundary Variable** | `gvar.Var` (alias `g.Var`) | Reading across serialization/storage boundaries (config, cache, session, DB fields, Redis replies, HTTP params) | None (runtime dynamic conversion) | Use at external boundaries only; avoid overusing in business models |
| **Go Native Generics** | `KVMap[K, V]`, `TArray[T]`, `TSet[T]`, `TPool[T]`, `gcfg.Loader[T]`, `ComparatorT[T]` | Concurrent-safe containers, object pools, sorted collections, typed config loading with hot-reload, generic comparators | Strong compile-time safety (zero `any` boxing) | **Strongly recommended** |

:::tip
Before Go 1.18 introduced native generics, earlier GoFrame documentation informally referred to `gvar.Var` as "generics". In `GoFrame v2.10`, it is important to distinguish them clearly: **`gvar.Var` is a runtime dynamic variable wrapper for external boundaries**, whereas **containers and utilities built with Go's `[T]` type parameters provide true compile-time generics**.
:::

## 2. Component Interface Design

Interfaces provide a higher level of abstraction. Core `GoFrame` components expose clean interface contracts instead of coupling callers to a single concrete implementation. Users can seamlessly plug in official `contrib/` implementations or custom implementations for strong flexibility and extensibility.

### Overview of Core Component Interfaces

The following table summarizes the interface contracts across major `GoFrame v2.10` components:

| Package | Interface Name | Configuration / Registration | Built-in & Ecosystem Implementations |
| --- | --- | --- | --- |
| `os/gcfg` | `Adapter` / `WatcherAdapter` | `SetAdapter` / `GetAdapter` | `AdapterFile`, `AdapterContent`, `contrib/config/{apollo,consul,kubecm,nacos,polaris}` |
| `os/gcache` | `Adapter` | `SetAdapter` / `GetAdapter` | `AdapterMemory` (default), `AdapterRedis` |
| `os/gsession` | `Storage` | `Manager.SetStorage` / `Manager.GetStorage` | `StorageFile` (default), `StorageMemory`, `StorageRedis`, `StorageRedisHashTable` |
| `database/gdb` | `Driver` | `gdb.Register` | `contrib/drivers/{mysql,pgsql,mssql,sqlite,sqlitecgo,oracle,dm,clickhouse,...}` |
| `database/gredis` | `Adapter` | `SetAdapter` / `GetAdapter` / `RegisterAdapterFunc` | `contrib/nosql/redis` (powered by `go-redis`) |
| `net/gsvc` | `Registry` (`Registrar` + `Discovery`) | `gsvc.SetRegistry` / `gsvc.GetRegistry` | `contrib/registry/{etcd,consul,nacos,polaris,zookeeper,file}` |
| `net/gsel` | `Selector` / `Builder` | `gsel.SetBuilder` / `gsel.GetBuilder` | `Random`, `RoundRobin`, `Weight`, `LeastConnection` |
| `os/gmetric` | `Provider` / `GlobalProvider` | `gmetric.SetGlobalProvider` | `contrib/metric/otelmetric` |

### Swapping Component Implementations

Most components name their abstraction layer `Adapter` and expose `SetAdapter` / `GetAdapter`, while domain-specific components use semantic names such as `gsession.Storage`, `gdb.Driver`, or `gsvc.Registry`. The example below shows swapping storage/adapter implementations in `gsession` and `gcache`:

```go
package main

import (
	"context"
	"fmt"
	"time"

	"github.com/gogf/gf/v2/os/gcache"
	"github.com/gogf/gf/v2/os/gsession"
)

func main() {
	ctx := context.Background()

	// 1. gsession defaults to StorageFile and can easily switch to Memory or Redis.
	// For distributed setups, pass gsession.NewStorageRedis(g.Redis()) or StorageRedisHashTable.
	sessionManager := gsession.New(time.Hour, gsession.NewStorageMemory())
	session := sessionManager.New(ctx)
	_ = session.Set("uid", 1001)
	v, _ := session.Get("uid")
	fmt.Println("session uid:", v.Int())

	// 2. gcache defaults to AdapterMemory and can switch to AdapterRedis or a custom Adapter.
	cache := gcache.New()
	cache.SetAdapter(gcache.NewAdapterMemory())
	_ = cache.Set(ctx, "greeting", "hello goframe", time.Minute)
	val, _ := cache.Get(ctx, "greeting")
	fmt.Println("cache greeting:", val.String())
}
```

## 3. Dynamic Variable Across Storage Boundaries (`gvar.Var`)

Interface design makes backends interchangeable, yet external storage boundaries (files, databases, `Redis`, configuration centers, network payloads) frequently deal with dynamically typed data. For these boundary scenarios, `GoFrame` provides the runtime dynamic variable `gvar.Var` (commonly aliased as `g.Var`).

![Component interfaces and gvar.Var dynamic boundary overview](https://goframe.org/markdown/f7c64eb343963d83adee0800a7774045.png)

### 1. Enhancing Boundary Flexibility and Simplifying APIs

Without `gvar.Var`, components like `gcfg`, `gcache`, `gsession`, and `gredis` would either have to declare dozens of repetitive type-specific methods (`GetInt`, `GetInt64`, `GetString`, `GetBool`, ...) on every interface, or return bare `any` and force repetitive type assertions at every call site.

Returning `*gvar.Var` keeps interfaces compact while giving callers ergonomic, assertion-first conversions backed by `gconv` (which checks fast type assertions before falling back to reflection):

```go
package main

import (
	"fmt"

	"github.com/gogf/gf/v2/frame/g"
)

func main() {
	var v *g.Var = g.NewVar("10086")

	fmt.Println("Int:", v.Int())
	fmt.Println("Int64:", v.Int64())
	fmt.Println("String:", v.String())
	fmt.Println("Bool:", v.Bool())
	fmt.Println("Float64:", v.Float64())
}
```

### 2. Unified Access Shielding Serialization Differences

When data crosses external storage or network boundaries, serialization and deserialization (such as `JSON` encoding in `Redis` or file storage) often erase concrete Go types.

Using `*gvar.Var`'s `Scan` method shields upper-layer business code from backend differences: regardless of whether the session backend is `StorageMemory`, `StorageFile`, or `StorageRedis`, callers restore the target struct in the exact same way:

```go
package main

import (
	"context"
	"fmt"
	"time"

	"github.com/gogf/gf/v2/os/gsession"
)

type User struct {
	Id       int    `json:"id"`
	Nickname string `json:"nickname"`
}

func main() {
	ctx := context.Background()
	manager := gsession.New(time.Hour, gsession.NewStorageMemory())
	session := manager.New(ctx)

	if err := session.Set("user", &User{Id: 1, Nickname: "John"}); err != nil {
		panic(err)
	}

	// Upper-layer code uniformly restores the typed struct via Scan,
	// regardless of whether Storage is Memory, File, or Redis.
	v, err := session.Get("user")
	if err != nil {
		panic(err)
	}
	var user *User
	if err = v.Scan(&user); err != nil {
		panic(err)
	}
	fmt.Printf("loaded user: %+v\n", user)
}
```

For the full list of `gvar.Var` methods, see [Generic Type - gvar](https://goframe.org/en/docs/components/container-gvar).

## 4. Go Native Compile-Time Generics (`[T]`)

Built on `Go 1.25`, `GoFrame v2.10` comprehensively embraces **Go native compile-time generics** across its data structure containers, configuration loader, and comparator utilities. Compared to legacy `any`-based containers, native generics enforce type correctness at compile time while eliminating `any` boxing allocations, runtime type assertions, and reflection overhead.

### 1. Generic Concurrent-Safe Containers

The table below lists all native generic containers provided in `GoFrame v2.10` (except `TQueue` and `TPool`, which are concurrent-safe by default, all other containers accept an optional `safe ...bool` argument to toggle mutex protection):

| Package | Generic Type Signature | Common Constructors | Description |
| --- | --- | --- | --- |
| `container/garray` | `TArray[T comparable]` | `NewTArray[T]`, `NewTArrayFrom[T]` | Generic dynamic array with optional concurrency safety |
| `container/garray` | `SortedTArray[T comparable]` | `NewSortedTArray[T]`, `NewSortedTArrayFrom[T]` | Generic sorted array using a typed comparator |
| `container/gmap` | `KVMap[K comparable, V any]` | `NewKVMap[K, V]`, `NewKVMapFrom[K, V]` | Generic hash map supporting `NilChecker[V]` |
| `container/gmap` | `ListKVMap[K comparable, V any]` | `NewListKVMap[K, V]`, `NewListKVMapFrom[K, V]` | Generic linked hash map preserving insertion order |
| `container/gmap` | `TreeKVMap[K comparable, V any]` | `NewTreeKVMap[K, V]`, `NewTreeKVMapFrom[K, V]` | Generic red-black tree map (alias for `gtree.RedBlackKVTree`) |
| `container/gset` | `TSet[T comparable]` | `NewTSet[T]`, `NewTSetFrom[T]` | Generic set with union, diff, and intersection operations |
| `container/glist` | `TList[T any]` | `NewT[T]`, `NewTFrom[T]` | Generic doubly linked list |
| `container/gqueue` | `TQueue[T any]` | `NewTQueue[T]` | Concurrent-safe generic unbounded/bounded queue |
| `container/gring` | `TRing[T any]` | `NewTRing[T]` | Generic fixed-capacity ring buffer |
| `container/gtree` | `RedBlackKVTree[K comparable, V any]` | `NewRedBlackKVTree[K, V]` | Generic Red-Black tree |
| `container/gtree` | `AVLKVTree[K comparable, V any]` | `NewAVLKVTree[K, V]` | Generic AVL balanced binary tree |
| `container/gtree` | `BKVTree[K comparable, V any]` | `NewBKVTree[K, V]` | Generic B-tree |
| `container/gpool` | `TPool[T any]` | `NewTPool[T]` | Concurrent-safe generic object pool with TTL expiration |

:::tip
When storing pointer or interface values inside generic containers such as `KVMap`, `ListKVMap`, `TSet`, or `RedBlackKVTree`, use `NewKVMapWithChecker` / `SetNilChecker` to handle Go's `typed-nil` semantics accurately. See [Generic Containers - NilChecker and typed-nil](https://goframe.org/en/docs/components/container-generic-nil-checker).
:::

The following example demonstrates `KVMap`, `TArray`, `SortedTArray`, `TSet`, `TPool`, and `gutil.ComparatorT`:

```go
package main

import (
	"fmt"
	"time"

	"github.com/gogf/gf/v2/container/garray"
	"github.com/gogf/gf/v2/container/gmap"
	"github.com/gogf/gf/v2/container/gpool"
	"github.com/gogf/gf/v2/container/gset"
	"github.com/gogf/gf/v2/util/gutil"
)

type User struct {
	Id   int64
	Name string
}

func main() {
	// 1. Concurrent-safe generic Map: compile-time typed key/value with zero assertions
	userMap := gmap.NewKVMap[string, *User](true)
	userMap.Set("u1", &User{Id: 1, Name: "Alice"})
	if u, ok := userMap.Search("u1"); ok {
		fmt.Println("user:", u.Id, u.Name)
	}

	// 2. Concurrent-safe generic array and sorted array (with gutil.ComparatorT[int])
	arr := garray.NewTArray[int](true)
	arr.Append(3, 1, 2)
	fmt.Println("array:", arr.Slice())

	sorted := garray.NewSortedTArray[int](gutil.ComparatorT[int], true)
	sorted.Add(30, 10, 20)
	fmt.Println("sorted:", sorted.Slice())

	// 3. Concurrent-safe generic set
	tags := gset.NewTSet[string](true)
	tags.Add("goframe", "generics", "goframe")
	fmt.Println("tags:", tags.Slice())

	// 4. Generic object reuse pool
	pool := gpool.NewTPool[*User](time.Minute, func() (*User, error) {
		return &User{Name: "pooled"}, nil
	})
	defer pool.Close()

	item, err := pool.Get()
	if err == nil {
		fmt.Println("from pool:", item.Name)
		_ = pool.Put(item)
	}
}
```

### 2. Generic Configuration Loader and Comparators

Beyond containers, `GoFrame v2.10` also brings compile-time generics to configuration management and utility packages:

- **`gcfg.Loader[T any]`** (`os/gcfg`): Binds a configuration key path directly to a strongly typed struct `T` via `gcfg.NewLoader[T]` or `gcfg.NewLoaderWithAdapter[T]`, supporting thread-safe `Get() T` reads and hot-reload callbacks via `OnChange(func(updated T) error)`. See [Configuration - Loader](https://goframe.org/en/docs/core/gcfg-loader).
- **`gutil.ComparatorT[T cmp.Ordered]` and `gutil.ComparatorTStr[T any]`** (`util/gutil`): Provide zero-reflection typed comparators for `SortedTArray`, `TreeKVMap`, `RedBlackKVTree`, `AVLKVTree`, and `BKVTree`.

```go
package main

import (
	"context"
	"fmt"

	"github.com/gogf/gf/v2/os/gcfg"
)

type AppConfig struct {
	Name    string `json:"name"`
	Timeout int    `json:"timeout"`
}

func main() {
	ctx := context.Background()
	adapter, err := gcfg.NewAdapterContent(`
app:
  name: "order-service"
  timeout: 30
`)
	if err != nil {
		panic(err)
	}

	// Bind configuration section to strongly typed AppConfig via generic Loader
	loader := gcfg.NewLoaderWithAdapter[AppConfig](adapter, "app").
		OnChange(func(updated AppConfig) error {
			fmt.Printf("config updated: %+v\n", updated)
			return nil
		})
	if err = loader.Load(ctx); err != nil {
		panic(err)
	}

	cfg := loader.Get()
	fmt.Printf("loaded app config: name=%s, timeout=%d\n", cfg.Name, cfg.Timeout)
}
```

## 5. Best Practices and Recommendations

Apply each abstraction layer where it fits best, and never conflate runtime dynamic variables with compile-time native generics:

1. **Avoid overusing `gvar.Var` and `any` in business models**: Because `gvar.Var` defers type checking to runtime, keep it restricted to boundary layers such as configuration, cache/session, external storage, and dynamic protocol parsing. Business-layer `API` contracts, `Service` method signatures, and `Model` structs should always use explicit, concrete types.
2. **Prefer Go native generic containers and utilities in business code**: For concurrent maps, sets, sorted slices, object pools, and strongly typed configuration binding, **prefer** `gmap.KVMap[K, V]`, `garray.TArray[T]`, `garray.SortedTArray[T]`, `gset.TSet[T]`, `gpool.TPool[T]`, and `gcfg.Loader[T]` over legacy `any`-based containers (`AnyAnyMap`, `Array`, `Set`). You gain compile-time type safety while avoiding `any` boxing and runtime assertion overhead.
3. **Introduce interfaces on demand**: Follow the framework's `Adapter`/`Storage`/`Driver` pattern when you genuinely need pluggable implementations or external dependency decoupling (e.g., storage engines, message queues, payment providers). For straightforward internal logic with a single implementation, write direct, readable concrete types rather than abstracting prematurely.
