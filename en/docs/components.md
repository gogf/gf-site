---
title: "Components Category"
url: "https://goframe.org/en/docs/components"
markdown_url: "https://goframe.org/en/docs/components.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Components"
category: "Components"
published: "2024-11-24"
updated: "2026-12-18"
description: "Comprehensive overview and index of GoFrame v2 components, covering all 84 core public packages in github.com/gogf/gf/v2 organized into Application Framework, Service Governance, and Utility Libraries, plus all 29 standalone official ecosystem modules under contrib/ including database drivers, config centers, service registries, gRPC, OpenTelemetry tracing and metrics, Redis adapter, and SDK client."
keywords: ["GoFrame", "GoFrame framework", "components category", "core modules", "ecosystem modules", "contrib", "application framework", "service governance", "utility libraries", "module index", "database drivers", "config adapters", "service registry", "OpenTelemetry", "ghttp", "gdb", "gredis", "gcache", "glog"]
---

# Components Category

`GoFrame` is composed of cohesive, loosely coupled modules that can be used either as a full-featured application framework or imported independently as standalone libraries. This page provides the complete overview and documentation index for all `GoFrame v2` core modules and official ecosystem (`contrib/`) modules.

## Module Architecture

### Core Modules (`github.com/gogf/gf/v2`)

The main `GoFrame` module provides 84 lightweight, foundational public packages with minimal external dependencies, maintained directly in the `gf` repository. They span the application runtime framework, microservice governance abstractions, and general-purpose utility libraries.

### Ecosystem Modules (`contrib/`)

In `GoFrame v2`, official extensions and adapters are consolidated under the [`contrib/`](https://github.com/gogf/gf/tree/master/contrib) directory of the main repository. Each ecosystem module has its own independent `go.mod` (`github.com/gogf/gf/contrib/.../v2`) so applications can install only the drivers or adapters they need via `go get` without pulling heavy third-party dependencies into the core module. Because most ecosystem modules are concrete interface implementations of core abstractions, you can consult both each module's `README.MD` and the corresponding core documentation below.

## Component Overview Index

### Application Framework

Runtime components required to build a complete application: entry facade, network communication, data access, and common services.

| Top-level Package | Sub-packages (Documentation) | Description |
| --- | --- | --- |
| `frame/` | [`g`](https://goframe.org/en/docs/components/frame-g), [`gins`](https://goframe.org/en/docs/components/frame-gins) | Application facade and singleton container. `g` exposes global entry points such as `g.Server()`, `g.DB()`, and `g.Cfg()` along with common type aliases; `gins` handles singleton registration and configuration-driven auto-assembly |
| `net/` | [`ghttp`](https://goframe.org/en/docs/components/net-ghttp), [`gclient`](https://goframe.org/en/docs/components/net-gclient), [`gtcp`](https://goframe.org/en/docs/components/network-gtcp), [`gudp`](https://goframe.org/en/docs/components/network-gudp), [`gipv4`](https://goframe.org/en/docs/components/network-gipv4), [`gipv6`](https://goframe.org/en/docs/components/network-gipv6) | Network communication. `ghttp` provides routing, middleware, static files, WebSocket, and graceful restart; `gclient` provides a chainable HTTP client; `gtcp`/`gudp` provide TCP/UDP servers and clients; `gipv4`/`gipv6` provide IP address parsing and validation |
| `database/` | [`gdb`](https://goframe.org/en/docs/components/database-gdb), [`gredis`](https://goframe.org/en/docs/components/database-gredis) | Data access. `gdb` is a driver-agnostic ORM supporting models, transactions, soft delete, sharding, and hooks; `gredis` defines the Redis client abstraction with single-node, cluster, and sentinel modes |
| `os/` | [`gcfg`](https://goframe.org/en/docs/components/os-gcfg), [`glog`](https://goframe.org/en/docs/components/os-glog), [`gcache`](https://goframe.org/en/docs/components/os-gcache), [`gsession`](https://goframe.org/en/docs/components/os-gsession), [`gview`](https://goframe.org/en/docs/components/os-gview), [`gcron`](https://goframe.org/en/docs/components/os-gcron), [`gtimer`](https://goframe.org/en/docs/components/os-gtimer) | Application services. Configuration with multi-format support and hot reload; leveled logging with rotation and trace context; in-memory LRU cache with expiry and pluggable adapters; session storage via file, memory, or Redis; template engine with built-in functions and i18n; second-level cron scheduler and high-performance timer |

### Service Governance

Abstraction layer for microservice and cloud-native scenarios. Core packages define interfaces and common capabilities only; concrete implementations live in `contrib/`.

| Top-level Package | Sub-packages (Documentation) | Description |
| --- | --- | --- |
| `net/` | [`gsvc`](https://goframe.org/en/docs/components/net-gsvc), [`gsel`](https://goframe.org/en/docs/components/net-gsel), [`gtrace`](https://goframe.org/en/docs/components/net-gtrace), [`goai`](https://goframe.org/en/docs/components/net-goai) | `gsvc` defines service registration and discovery interfaces; `gsel` defines load-balancing selectors; `gtrace` wraps OpenTelemetry distributed tracing; `goai` generates OpenAPIv3 specifications |
| `os/` | [`gmetric`](https://goframe.org/en/docs/components/os-gmetric) | Metrics abstraction layer defining `Counter`, `UpDownCounter`, `Histogram`, and observable instruments (`ObservableCounter`, `ObservableUpDownCounter`, `ObservableGauge`); see `contrib/metric/otelmetric` for reporting implementations |

### Utility Libraries

General-purpose capabilities that can be imported independently without the framework runtime.

| Top-level Package | Sub-packages (Documentation) | Description |
| --- | --- | --- |
| `os/` | [`gfile`](https://goframe.org/en/docs/components/os-gfile), [`gfsnotify`](https://goframe.org/en/docs/components/os-gfsnotify), [`gproc`](https://goframe.org/en/docs/components/os-gproc), [`grpool`](https://goframe.org/en/docs/components/os-grpool), [`gfpool`](https://goframe.org/en/docs/components/os-gfpool), [`gctx`](https://goframe.org/en/docs/components/os-gctx), [`genv`](https://goframe.org/en/docs/components/os-genv), [`gtime`](https://goframe.org/en/docs/components/os-gtime), [`gres`](https://goframe.org/en/docs/components/os-gres), [`gspath`](https://goframe.org/en/docs/components/os-gspath), [`gstructs`](https://goframe.org/en/docs/components/os-gstructs), [`gbuild`](https://goframe.org/en/docs/components/os-gbuild), [`gcmd`](https://goframe.org/en/docs/components/os-gcmd), [`gmlock`](https://goframe.org/en/docs/components/os-gmlock), [`gmutex`](https://goframe.org/en/docs/components/os-gmutex) | System and runtime utilities: file I/O, file watching, process management, goroutine pool, file pointer pool, context, environment variables, time handling, resource packaging, search paths, struct reflection, build info, CLI parsing, memory locks, and mutexes |
| `container/` | [`garray`](https://goframe.org/en/docs/components/container-garray), [`gmap`](https://goframe.org/en/docs/components/container-gmap), [`gset`](https://goframe.org/en/docs/components/container-gset), [`glist`](https://goframe.org/en/docs/components/container-glist), [`gqueue`](https://goframe.org/en/docs/components/container-gqueue), [`gring`](https://goframe.org/en/docs/components/container-gring), [`gtree`](https://goframe.org/en/docs/components/container-gtree), [`gpool`](https://goframe.org/en/docs/components/container-gpool), [`gtype`](https://goframe.org/en/docs/components/container-gtype), [`gvar`](https://goframe.org/en/docs/components/container-gvar) | Concurrent-safe data structures and generic variables: array, map, set, list, queue, ring, tree, object reuse pool, concurrent-safe primitive wrappers, and generic variable |
| `encoding/` | [`gjson`](https://goframe.org/en/docs/components/encoding-gjson), [`gyaml`](https://goframe.org/en/docs/components/encoding-gyaml), [`gtoml`](https://goframe.org/en/docs/components/encoding-gtoml), [`gini`](https://goframe.org/en/docs/components/encoding-gini), [`gxml`](https://goframe.org/en/docs/components/encoding-gxml), [`gproperties`](https://goframe.org/en/docs/components/encoding-gproperties), [`gbase64`](https://goframe.org/en/docs/components/encoding-gbase64), [`gbinary`](https://goframe.org/en/docs/components/encoding-gbinary), [`gcharset`](https://goframe.org/en/docs/components/encoding-gcharset), [`gcompress`](https://goframe.org/en/docs/components/encoding-gcompress), [`ghash`](https://goframe.org/en/docs/components/encoding-ghash), [`ghtml`](https://goframe.org/en/docs/components/encoding-ghtml), [`gurl`](https://goframe.org/en/docs/components/encoding-gurl) | Codecs and format conversion: JSON, YAML, TOML, INI, XML, and Properties parsing; Base64, binary, charset conversion, compression, classic hash functions, HTML escaping, and URL encoding |
| `crypto/` | [`gaes`](https://goframe.org/en/docs/components/crypto-gaes), [`gdes`](https://goframe.org/en/docs/components/crypto-gdes), [`grsa`](https://goframe.org/en/docs/components/crypto-grsa), [`gmd5`](https://goframe.org/en/docs/components/crypto-gmd5), [`gsha1`](https://goframe.org/en/docs/components/crypto-gsha1), [`gsha256`](https://goframe.org/en/docs/components/crypto-gsha256), [`gsha512`](https://goframe.org/en/docs/components/crypto-gsha512), [`gcrc32`](https://goframe.org/en/docs/components/crypto-gcrc32) | Encryption and digests: AES and DES symmetric encryption, RSA asymmetric encryption, MD5/SHA1/SHA256/SHA512 digests, and CRC32 checksums |
| `util/` | [`gconv`](https://goframe.org/en/docs/components/util-gconv), [`gvalid`](https://goframe.org/en/docs/components/util-gvalid), [`gmeta`](https://goframe.org/en/docs/components/util-gmeta), [`gtag`](https://goframe.org/en/docs/components/util-gtag), [`gmode`](https://goframe.org/en/docs/components/util-gmode), [`gpage`](https://goframe.org/en/docs/components/util-gpage), [`grand`](https://goframe.org/en/docs/components/util-grand), [`guid`](https://goframe.org/en/docs/components/util-guid), [`gutil`](https://goframe.org/en/docs/components/util-gutil) | General utilities: type conversion, data validation, struct metadata, struct tags, runtime mode (`develop`/`testing`/`staging`/`product`), pagination, random values, unique IDs, and helper functions |
| `text/` | [`gstr`](https://goframe.org/en/docs/components/text-gstr), [`gregex`](https://goframe.org/en/docs/components/text-gregex) | Text processing: string search, replacement, splitting, case conversion, and formatting; cached regular expression helpers |
| `errors/` | [`gerror`](https://goframe.org/en/docs/components/error-gerror), [`gcode`](https://goframe.org/en/docs/components/error-gcode) | Error handling: `gerror` provides stack-aware error wrapping and error code binding; `gcode` defines standard error code interfaces |
| `i18n/` | [`gi18n`](https://goframe.org/en/docs/components/i18n-gi18n) | Internationalization with multi-language resource loading, hot reload, and placeholder translation |
| `debug/` | [`gdebug`](https://goframe.org/en/docs/components/debug-gdebug) | Debugging helpers for caller inspection, filtered stack traces, goroutine IDs, and binary version fingerprints |
| `test/` | [`gtest`](https://goframe.org/en/docs/components/test-gtest) | Unit testing helpers providing isolated `gtest.C` blocks and rich assertions |

### Ecosystem Modules (`contrib/`)

All 29 official ecosystem modules reside under `contrib/` in the main repository and are published as standalone Go modules (`go get github.com/gogf/gf/contrib/<path>/v2`).

| Domain | Modules (Source) | Description & Documentation |
| --- | --- | --- |
| Database Drivers (12) | [`mysql`](https://github.com/gogf/gf/tree/master/contrib/drivers/mysql), [`pgsql`](https://github.com/gogf/gf/tree/master/contrib/drivers/pgsql), [`mssql`](https://github.com/gogf/gf/tree/master/contrib/drivers/mssql), [`oracle`](https://github.com/gogf/gf/tree/master/contrib/drivers/oracle), [`sqlite`](https://github.com/gogf/gf/tree/master/contrib/drivers/sqlite), [`sqlitecgo`](https://github.com/gogf/gf/tree/master/contrib/drivers/sqlitecgo), [`clickhouse`](https://github.com/gogf/gf/tree/master/contrib/drivers/clickhouse), [`dm`](https://github.com/gogf/gf/tree/master/contrib/drivers/dm), [`gaussdb`](https://github.com/gogf/gf/tree/master/contrib/drivers/gaussdb), [`mariadb`](https://github.com/gogf/gf/tree/master/contrib/drivers/mariadb), [`oceanbase`](https://github.com/gogf/gf/tree/master/contrib/drivers/oceanbase), [`tidb`](https://github.com/gogf/gf/tree/master/contrib/drivers/tidb) | Official `gdb` database driver implementations registered via blank import; see [ORM Driver Support & Features](https://goframe.org/en/docs/core/gdb-drivers) |
| Config Adapters (5) | [`apollo`](https://github.com/gogf/gf/tree/master/contrib/config/apollo), [`consul`](https://github.com/gogf/gf/tree/master/contrib/config/consul), [`kubecm`](https://github.com/gogf/gf/tree/master/contrib/config/kubecm), [`nacos`](https://github.com/gogf/gf/tree/master/contrib/config/nacos), [`polaris`](https://github.com/gogf/gf/tree/master/contrib/config/polaris) | Remote configuration source adapters for `gcfg` with watching and hot reload; see [Configuration Center Adapters](https://goframe.org/en/docs/core/gcfg-interface-adapter-contrib) |
| Service Registry (6) | [`consul`](https://github.com/gogf/gf/tree/master/contrib/registry/consul), [`etcd`](https://github.com/gogf/gf/tree/master/contrib/registry/etcd), [`file`](https://github.com/gogf/gf/tree/master/contrib/registry/file), [`nacos`](https://github.com/gogf/gf/tree/master/contrib/registry/nacos), [`polaris`](https://github.com/gogf/gf/tree/master/contrib/registry/polaris), [`zookeeper`](https://github.com/gogf/gf/tree/master/contrib/registry/zookeeper) | Service registration and discovery implementations for `gsvc` (`file` is a local file registry for development/debugging); see [Service Registry Configuration](https://goframe.org/en/docs/micro-service/registry-discovery-components) |
| RPC (1) | [`grpcx`](https://github.com/gogf/gf/tree/master/contrib/rpc/grpcx) | gRPC-based RPC framework integrating service registry, load balancing, interceptors, and tracing; see [Microservice Development](https://goframe.org/en/docs/micro-service) |
| Tracing & Metrics (3) | [`otlpgrpc`](https://github.com/gogf/gf/tree/master/contrib/trace/otlpgrpc), [`otlphttp`](https://github.com/gogf/gf/tree/master/contrib/trace/otlphttp), [`otelmetric`](https://github.com/gogf/gf/tree/master/contrib/metric/otelmetric) | OpenTelemetry exporters for `gtrace` and `gmetric` over gRPC and HTTP; see [OTLP Exporting & Custom Configuration](https://goframe.org/en/docs/obs/tracing-otlp) and [Metrics Exposure & Reporting](https://goframe.org/en/docs/obs/metrics-export) |
| Redis Adapter (1) | [`redis`](https://github.com/gogf/gf/tree/master/contrib/nosql/redis) | Official `gredis` adapter built on `go-redis`, also usable as the backend for `gcache` and `gsession`; see [NoSQL Redis](https://goframe.org/en/docs/components/contrib-nosql-redis) |
| SDK Utilities (1) | [`httpclient`](https://github.com/gogf/gf/tree/master/contrib/sdk/httpclient) | HTTP client wrapper tailored for generated SDKs used with `gf gen ctrl`; see [Controller & SDK Generation - gen ctrl](https://goframe.org/en/docs/cli/gen-ctrl) |

## Related Documentation

## Directory Index

- **[Container](https://goframe.org/en/docs/components/container.md)** (37 docs): Complete overview of all 10 container subpackages in GoFrame (garray, glist, gmap, gpool, gqueue, gring, gset, gtree,…
- **[System](https://goframe.org/en/docs/components/os.md)** (42 docs): Complete overview and navigation index of all 23 sub-packages under GoFrame's os directory, covering file and path…
- **[Text](https://goframe.org/en/docs/components/text.md)** (4 docs): Using the GoFrame framework for text processing, helping developers efficiently build and manage text content in the…
- **[Codec](https://goframe.org/en/docs/components/encoding.md)** (21 docs): Comprehensive overview of all 13 subpackages under GoFrame's encoding module, covering structured format codecs (JSON,…
- **[Database](https://goframe.org/en/docs/components/database.md)** (2 docs): Manage data in the GoFrame framework, implement data storage, query, and analysis through the database component, and…
- **[Network](https://goframe.org/en/docs/components/network.md)** (19 docs): Complete overview and index of all 10 sub-packages under GoFrame's net directory: transport-layer TCP and UDP packages…
- **[Crypto](https://goframe.org/en/docs/components/crypto.md)** (9 docs): Overview of the built-in crypto components in the GoFrame framework, covering symmetric encryption (gaes for AES, gdes…
- **[Utilities](https://goframe.org/en/docs/components/util.md)** (10 docs): Overview and index of all 9 utility sub-packages under GoFrame's util directory: grand (random), guid (unique ID),…
- **[Testing](https://goframe.org/en/docs/components/test.md)** (1 docs): Using the GoFrame framework for unit testing, covering basic concepts and practical methods of testing frameworks. By…
- **[Errors](https://goframe.org/en/docs/components/error.md)** (2 docs): In the GoFrame framework, error management and handling are conducted. By capturing and handling errors appropriately,…
- **[Debugging](https://goframe.org/en/docs/components/debug.md)** (1 docs): Using the GoFrame framework for function debugging. By providing effective debugging tools and methods, it helps…
- **[I18N](https://goframe.org/en/docs/components/i18n.md)** (1 docs): The I18N component is an important module in the GoFrame framework, providing internationalization and localization…
- **[NoSQL Redis](https://goframe.org/en/docs/components/contrib-nosql-redis.md)** (7 docs): Comprehensive overview of the NoSQL Redis client component gredis in the GoFrame framework. Covers community adapter…
- **[Framework Management](https://goframe.org/en/docs/components/frame.md)** (2 docs): This section introduces the framework management components (frame) in GoFrame, covering the facade package g (Object…
