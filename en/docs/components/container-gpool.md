---
title: "Pool"
url: "https://goframe.org/en/docs/components/container-gpool"
markdown_url: "https://goframe.org/en/docs/components/container-gpool.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Components"
category: "Components / Data Structures / 对象复用-gpool"
published: "2024-11-24"
updated: "2024-11-27"
description: "The basic functions and use cases of the object reuse pool gpool in the GoFrame framework, including providing object cache reuse, expiration time, and the definition of creation and destruction methods. The difference between gpool design and sync.Pool lies in the support of expiration time and the different functions of alleviating GC pressure, it is concurrency safe."
keywords: ["object reuse", "GoFrame framework", "gpool", "expiration time", "creation method", "destruction method", "concurrency safety", "sync.Pool", "GC pressure", "cache reuse"]
---

# Pool

## Introduction

Object reuse pool (concurrency safe). Provides cached reuse of objects with support for defining `expiration time`, `creation method`, and `destruction method`.

**Use Cases**:

Any object reuse scenario that needs to support timed expiration.

**Usage**:

```go
import "github.com/gogf/gf/v2/container/gpool"
```

**API Documentation**:

[https://pkg.go.dev/github.com/gogf/gf/v2/container/gpool](https://pkg.go.dev/github.com/gogf/gf/v2/container/gpool)

Two points to note:

1. The expiration time type of the `New` method is `time.Duration`.
2. The object `creation method` (`newFunc NewFunc`) return value includes an `error` return, which can provide feedback on the reason for failure when object creation fails.
3. The object `destruction method` (`expireFunc...ExpireFunc`) is an optional parameter for automatically invoking custom methods to destroy objects when they timeout/pool closure.

## `gpool` vs `sync.Pool`

`gpool` and `sync.Pool` both achieve object reuse, but their design intentions and use cases are quite different.

The object lifecycle in `sync.Pool` does not support customizable expiration time because `sync.Pool` is not a `Cache`; the original intention of `sync.Pool` is to alleviate GC `pressure`, and the objects in `sync.Pool` are all cleared before `GC` starts; furthermore, `sync.Pool` does not support object creation and destruction methods.

## Documentation

## Directory Index

- [Pool - Usage](https://goframe.org/en/docs/components/container-gpool-example.md): Using gpool for object reuse in the GoFrame framework. In the example, we create and operate an object pool,…
