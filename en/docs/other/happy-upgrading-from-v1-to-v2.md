---
title: "Happily Upgrade from v1 to v2"
url: "https://goframe.org/en/docs/other/happy-upgrading-from-v1-to-v2"
markdown_url: "https://goframe.org/en/docs/other/happy-upgrading-from-v1-to-v2.md"
locale: "en"
version: "2.10.x(Latest)"
section: "References"
category: "References"
published: "2024-11-24"
updated: "2026-12-18"
description: "Comprehensive guide to smoothly upgrading from GoFrame v1 to the latest v2 release (such as v2.10.6). Covers the Go 1.25.0 minimum toolchain requirement, the final v1.16.9 compatibility release, global import path migration, decoupled contrib database drivers and Redis adapter blank imports, context.Context signature updates, built-in gf up and gf fix CLI tools, and official Go generics support introduced in container packages in v2.10."
keywords: ["GoFrame", "GoFrame Framework", "Upgrade Guide", "v1 to v2", "Compatibility", "Import Paths", "contrib drivers", "gredis", "Go 1.25", "v1.16.9", "gf up", "gf fix", "Go Generics", "container", "Project Directory", "CLI Tool"]
---

# Happily Upgrade from v1 to v2

## Overview

`GoFrame v2` is a milestone release series introducing end-to-end `context.Context` propagation, `OpenTelemetry` observability, standardized routing with automatic `OpenAPIv3` documentation, interface-oriented core abstractions, and official Go generics across `container/*` data structures.

If you are starting a new project, begin directly with the latest `v2` release (currently `v2.10.6`). For existing `v1` applications, upgrading to `v2` is strongly recommended for ongoing security fixes, performance improvements, and ecosystem support.

Key points to review before upgrading from `v1` to the latest `v2`:

1. **Go version requirement**: The latest `GoFrame v2.10.6` requires `Go >= 1.25.0`. Verify your local and CI Go toolchains first.
2. **Module path change**: Following Go module semantic versioning rules, `v2` import paths use `github.com/gogf/gf/v2/...` and require a global import replacement.
3. **Decoupled `contrib` database drivers and Redis adapter**: Database drivers (`contrib/drivers/*`) and the Redis implementation (`contrib/nosql/redis/v2`) are now separate modules that must be explicitly installed and **blank-imported**.
4. **Universal `context.Context` and core signature updates**: Most core component APIs (`glog`, `gdb`, `gcfg`, `gcron`, `gredis`, `gvalid`, etc.) require `ctx context.Context` as the first parameter, and several `g.*` helpers have updated signatures or casing (such as `g.Client()` returning `*gclient.Client`, `g.DB()` returning the `gdb.DB` interface, and `g.TCPServer` / `g.UDPServer`; see [Objects](https://goframe.org/en/docs/core/g)).
5. **Upgrade & auto-fix CLI tooling**: While the major `v1 -> v2` jump requires compiler-guided code updates, once on `v2` you can use the built-in `gf up` and `gf fix` CLI commands to automate future framework upgrades and minor compatibility fixes.

## Compatibility Between v1 and v2

To support incremental migration where a codebase temporarily depends on both `v1` and `v2`, the team published **`v1.16.9`** as the final `v1` release (resolving legacy `otel` issues including `attribute.Any` and `metric/registry`).

However, keeping both major versions simultaneously increases binary size and reduces maintainability; plan to complete the migration to `v2` as soon as practical.

## Prerequisite: Check Your Go Toolchain Version

`GoFrame v2.10.6` declares **`go 1.25.0`** in its `go.mod`:

```bash
# Confirm your Go version is >= go1.25.0
go version
```

If legacy deployment constraints prevent upgrading to `Go 1.25+`, pin an earlier compatible `v2.x` tag instead of fetching `@latest`.

## Replace Dependencies with v2

Globally replace `import` paths across your project:

```text
"github.com/gogf/gf/  =>  "github.com/gogf/gf/v2/
```

Example:

![](https://goframe.org/markdown/6e0a32d42cc581bd2f4220d721714f41.png)

Then install the latest `GoFrame v2` main module:

```bash
go get -u github.com/gogf/gf/v2@latest
```

## Install and Import Decoupled Database Drivers and Redis Adapter

Starting from `GoFrame v2.1`, to keep the core module lightweight and free of unnecessary third-party dependencies, database drivers and the Redis adapter were moved into separate `contrib/` modules. **You must install them explicitly and add blank imports in your entry file (e.g., `main.go`)**; otherwise runtime lookups will fail with missing driver/adapter errors.

### 1. Database Drivers (`contrib/drivers/*`)

Twelve official database driver modules are maintained under `contrib/drivers/`: `mysql`, `mariadb`, `tidb`, `oceanbase`, `pgsql`, `gaussdb`, `dm`, `mssql`, `oracle`, `sqlite`, `sqlitecgo`, and `clickhouse`. Example for `MySQL`:

```bash
go get github.com/gogf/gf/contrib/drivers/mysql/v2@latest
```

```go
import (
	_ "github.com/gogf/gf/contrib/drivers/mysql/v2"
)
```

See [ORM Driver Support and Features](https://goframe.org/en/docs/core/gdb-drivers) for all 12 drivers and dialect details.

### 2. Redis Adapter (`contrib/nosql/redis/v2`)

In `v2`, `gredis` adopts an interface-based adapter design supporting standalone and cluster deployments. The default adapter lives in `contrib/nosql/redis/v2` (built on `go-redis/v9`), and configuration formats differ from `v1`:

```bash
go get github.com/gogf/gf/contrib/nosql/redis/v2@latest
```

```go
import (
	_ "github.com/gogf/gf/contrib/nosql/redis/v2"
)
```

See [NoSQL Redis](https://goframe.org/en/docs/components/contrib-nosql-redis) for updated configuration and usage examples.

## Project Directory Adjustments

If your project follows the official `GoFrame` layout, refer to the latest `v2` structure guide to update your directory layout incrementally: [Project Structure🔥](https://goframe.org/en/docs/design/project-structure).

Note that the `v2` `gf` CLI only scaffolds projects using the modern `v2` directory layout.

## Compile, Run, and Fix Breaking Changes

After replacing imports and adding the required `contrib` modules, run `go mod tidy` and `go build ./...`, then address compiler errors step by step (primarily passing `ctx context.Context` and updating `g.Client()` / `g.DB()` / `g.TCPServer()` calls).

Once migrated to `v2`, you can also run the built-in compatibility fixer for minor `v2.x` upgrades:

```bash
gf fix
```

## Important Changes to the CLI

1. **CLI merged into the main repository**: The old standalone `gf-cli` repository is archived and unmaintained. The CLI source now lives in [cmd/gf](https://github.com/gogf/gf/tree/master/cmd/gf) to stay synchronized with framework releases. Install the latest version via `go install github.com/gogf/gf/cmd/gf/v2@latest`.
2. **Built-in `gf up` and `gf fix` upgrade commands**: Starting from `v2.3`, the `gf` CLI provides dedicated upgrade and auto-fix commands replacing the legacy `v1` `update` command:
   - [`gf up`](https://goframe.org/en/docs/cli/up): Upgrades the `GoFrame` core module and all `contrib` dependencies in `go.mod` to the latest release, and optionally upgrades the `gf` CLI itself (`-c`/`-a`, supporting both HTTP binary download and `go install`).
   - [`gf fix`](https://goframe.org/en/docs/cli/fix): Automatically detects the `GoFrame` version in `go.mod` and idempotently migrates minor breaking changes (such as `*gdb.TX` -> `gdb.TX`, `gtcp`/`gudp` deadline method renames, and `BindHookHandlerByMap` key type updates).
3. **`swagger` command removed**: `v1`'s `gf swagger` relied on third-party `swag` comment annotations generating `Swagger 2.0`, which easily drifted out of sync with code. `v2` replaces it with struct-based standardized routes that automatically generate live `OpenAPIv3` specs directly from request/response structs (see [API Document](https://goframe.org/en/docs/web/api-document)). If you still require annotation-based docs, install [swaggo/swag](https://github.com/swaggo/swag) directly.

## Architecture Evolution and Go Generics

1. **Interface-first design**: Core components (`gdb.DB`, `gcfg.Adapter`, `gcache.Adapter`, `gredis.Adapter`, `glog.ILogger`) use clean interface abstractions for extensibility and testability.
2. **Dual evolution of `gvar` and official Go generics**:
   - `gvar.Var` remains a versatile dynamic variable type for configuration lookups, loose-typed ORM scanning, and convenient cross-type conversions.
   - **Starting from `GoFrame v2.10`, official Go generics have been formally introduced across the `container/*` packages**, including `garray.TArray[T]`, `garray.SortedTArray[T]`, `glist.TList[T]`, `gmap.KVMap[K, V]`, `gmap.ListKVMap[K, V]`, `gmap.TreeKVMap[K, V]`, `gpool.TPool[T]`, `gqueue.TQueue[T]`, `gring.TRing[T]`, `gset.TSet[T]`, and `gtree.AVLKVTree[K, V]`, `gtree.BKVTree[K, V]`, `gtree.RedBlackKVTree[K, V]`. They provide compile-time type safety and improved performance while maintaining full backward compatibility with legacy non-generic containers. See [Data Structures](https://goframe.org/en/docs/components/container).
3. **Facade API reference**: For all `v2` `frame/g` type aliases (including `g.Meta`), component accessors, and utility helpers, see [Object Management-g](https://goframe.org/en/docs/components/frame-g).
