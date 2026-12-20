---
title: "Container"
url: "https://goframe.org/en/docs/components/container"
markdown_url: "https://goframe.org/en/docs/components/container.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Components"
category: "Components / Data Structures"
published: "2024-11-24"
updated: "2026-12-18"
description: "Complete overview of all 10 container subpackages in GoFrame (garray, glist, gmap, gpool, gqueue, gring, gset, gtree, gtype, gvar). Includes a side-by-side matrix covering use cases, safe ...bool concurrency conventions, v2.10+ compile-time generic types and constraints, NilChecker support, choosing between compile-time generic containers and runtime gvar.Var, and deprecation guidance for gring."
keywords: ["data structures", "GoFrame", "GoFrame framework", "container components", "container", "garray", "glist", "gmap", "gpool", "gqueue", "gring", "gset", "gtree", "gtype", "gvar", "generic containers", "NilChecker", "concurrency safe"]
---

# Container

## Overview

GoFrame's `container` module provides 10 ready-to-use data structure and concurrency container packages covering arrays, maps, doubly linked lists, sets, balanced trees, queues, object pools, atomic scalar types, and runtime universal variables.

Starting from **`v2.10`**, most containers ship with compile-time **generic types** that coexist with the traditional non-generic types and share the same underlying implementation. Generic containers are recommended for new projects for compile-time type checking, zero type assertions, and superior IDE completion.

## Package Comparison Matrix

| Package | Guide | Traditional Types | `v2.10+` Generic Types & Constraints | Concurrency Safety | `NilChecker` Support | Typical Use Cases |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `garray` | [Array](https://goframe.org/en/docs/components/container-garray) | `Array`, `IntArray`, `StrArray`, `Sorted*Array` | `TArray[T comparable]`<br />`SortedTArray[T comparable]` | Optional `safe ...bool` (default `false`) | No (offers `FilterNil`) | Dynamic slice operations, auto-sorted slices, deduplication, left/right pop, random sampling |
| `gmap` | [Map](https://goframe.org/en/docs/components/container-gmap) | `Map`/`AnyAnyMap`, `StrAnyMap`, `IntIntMap`, `ListMap`, `TreeMap`, etc. | `KVMap[K comparable, V any]`<br />`ListKVMap[K comparable, V any]`<br />`TreeKVMap[K comparable, V any]` | Optional `safe ...bool` (default `false`) | **Yes** (`KVMap` / `ListKVMap` / `TreeKVMap`) | High-frequency KV caches, insertion-ordered maps (`ListKVMap`), key-sorted maps (`TreeKVMap`) |
| `glist` | [List](https://goframe.org/en/docs/components/container-glist) | `List`, `Element` | `TList[T any]`<br />`TElement[T any]` | Optional `safe ...bool` (default `false`) | No | Doubly linked list with frequent head/tail/middle insertions or removals, LRU backing list |
| `gset` | [Set](https://goframe.org/en/docs/components/container-gset) | `Set`, `IntSet`, `StrSet` | `TSet[T comparable]` | Optional `safe ...bool` (default `false`) | **Yes** (`TSet`) | Deduplicated sets, intersect/union/diff/subset operations |
| `gtype` | [Type](https://goframe.org/en/docs/components/container-gtype) | `Bool`, `Int`/`Int32`/`Int64`, `Uint*`, `Float*`, `Byte`/`Bytes`, `String`, `Any`/`Interface` | None (dedicated atomic scalar wrappers) | **Always safe** (`sync/atomic`) | N/A | Concurrent counters, boolean flags, lock-free atomic reference swaps |
| `gvar` | [Var](https://goframe.org/en/docs/components/container-gvar) | `Var`, `Vars` | None (runtime dynamic variable) | Optional `safe ...bool` (default `false`) | N/A | Config values, dynamic DB columns, untyped JSON/HTTP parameters with rich type conversions |
| `gtree` | [Tree](https://goframe.org/en/docs/components/container-gtree) | `RedBlackTree`, `AVLTree`, `BTree` | `RedBlackKVTree[K comparable, V any]`<br />`AVLKVTree[K comparable, V any]`<br />`BKVTree[K comparable, V any]` | Optional `safe ...bool` (default `false`) | **Yes** (all three generic trees) | Ordered key-value storage, floor/ceiling range lookups, concurrent priority queues via red-black `PopLeft`/`PopRight` |
| `gpool` | [Pool](https://goframe.org/en/docs/components/container-gpool) | `Pool`, `NewFunc`, `ExpireFunc` | `TPool[T any]`<br />`TPoolNewFunc[T any]`<br />`TPoolExpireFunc[T any]` | **Always safe** | No | TTL-expiring reusable object/connection/client pools with custom creation & expiration hooks |
| `gqueue` | [Queue](https://goframe.org/en/docs/components/container-gqueue) | `Queue` | `TQueue[T any]` | **Always safe** | No | Producer-consumer FIFO queues supporting both unbounded dynamic growth and bounded high-throughput buffers |
| `gring` | [Ring](https://goframe.org/en/docs/components/container-gring) | `Ring` (**Deprecated**) | `TRing[T any]` (package **Deprecated**) | Optional `safe ...bool` (default `false`) | No | Circular buffers / rings (deprecated; avoid in new projects) |

:::warning `gring` Is Deprecated
The `container/gring` package is marked `Deprecated` in the GoFrame source code and kept only for backward compatibility. For new projects requiring circular or queue structures, consider the standard library's `container/ring`, `glist.TList[T]`, or `gqueue.TQueue[T]` instead.
:::

## Design Conventions & Selection Guide

### 1. Concurrency Safety Switch (`safe ...bool`)

- `garray`, `gmap`, `glist`, `gset`, `gtree`, `gvar`, and `gring` follow a consistent opt-in convention: their constructors accept an optional trailing `safe ...bool` parameter defaulting to **`false`** (lock-free for zero overhead in single-goroutine usage). Passing `true` enables internal read-write locks or atomic wrappers. The switch is fixed at initialization time and cannot be toggled afterward.
- `gtype`, `gpool`, and `gqueue` are purpose-built for concurrency and are **always concurrent-safe** without needing a `safe` flag.

### 2. Compile-Time Generic Containers vs Runtime `gvar.Var`

Historically, `gvar` has been described as a "runtime generic variable", which serves a different purpose from Go 1.18+ / GoFrame `v2.10+` **compile-time generic containers**:

- **Choose compile-time generic containers (`TArray`, `KVMap`, `TList`, `TSet`, `*KVTree`, `TPool`, `TQueue`)** when element or key/value types are known at compile time and you want strong type checking, no `any` boxing/assertions, better performance, and full IDE support.
- **Choose runtime `gvar.Var`** when values come from dynamically typed sources (configuration files, dynamic SQL columns, loosely typed JSON/form inputs) and you need convenient chained conversions such as `.Int()`, `.String()`, `.Bool()`, `.Time()`, or `.Struct(&dst)`.

### 3. `typed nil` Handling & `NilChecker`

Generic containers that filter nil values on write or lazy-load paths (`gmap.KVMap`, `gmap.ListKVMap`, `gmap.TreeKVMap`, `gset.TSet`, `gtree.RedBlackKVTree`, `gtree.AVLKVTree`, `gtree.BKVTree`) automatically fall back to `empty.IsNil` to detect `typed nil` pointers without polluting caches. You can also register a typed `NilChecker` via `New*WithChecker*` or `SetNilChecker` to eliminate reflection overhead on hot paths or filter business-level invalid values.

For the full exported symbol matrix and method-level trigger behavior, see [Generic Containers - NilChecker & typed nil](https://goframe.org/en/docs/components/container-generic-nil-checker).

## Components

## Directory Index

- **[Map](https://goframe.org/en/docs/components/container-gmap.md)** (4 docs): Overview and selection guide for GoFrame's gmap dictionary containers, covering traditional HashMap (AnyAnyMap),…
- **[Array](https://goframe.org/en/docs/components/container-garray.md)** (3 docs): Comprehensive overview of the garray array container package in the GoFrame framework. garray provides normal arrays…
- **[Set](https://goframe.org/en/docs/components/container-gset.md)** (4 docs): Overview of GoFrame's gset container for deduplicated collections with optional concurrency safety. Covers built-in non…
- **[List](https://goframe.org/en/docs/components/container-glist.md)** (4 docs): Overview of GoFrame's container/glist concurrency-safe doubly linked list package, covering both traditional…
- **[Generic](https://goframe.org/en/docs/components/container-gvar.md)** (4 docs): GoFrame's container/gvar package provides the runtime dynamic universal variable gvar.Var and the slice wrapper…
- **[Safe Type](https://goframe.org/en/docs/components/container-gtype.md)** (4 docs): The concurrency-safe basic types package gtype in the GoFrame framework is built on sync/atomic primitives and provides…
- **[Queue](https://goframe.org/en/docs/components/container-gqueue.md)** (3 docs): The concurrent-safe FIFO queue component gqueue in the GoFrame framework supports both unlimited dynamic queues and…
- **[Tree](https://goframe.org/en/docs/components/container-gtree.md)** (3 docs): Comprehensive overview of GoFrame's gtree tree container package, covering both traditional and v2.10+ compile-time…
- **[Pool](https://goframe.org/en/docs/components/container-gpool.md)** (3 docs): Overview of GoFrame's concurrency-safe object reuse pool container/gpool, covering its core features, v2.10+ generic…
- **[Concurrency-Safe Ring-gring](https://goframe.org/en/docs/components/container-gring.md)** (3 docs): Overview of GoFrame's container/gring concurrency-safe ring package, covering its circular buffer behavior and the…
- [Generic Containers - NilChecker & typed nil](https://goframe.org/en/docs/components/container-generic-nil-checker.md): In-depth guide to default typed nil detection and custom NilChecker functions across GoFrame v2.10+ generic containers…
