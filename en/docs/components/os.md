---
title: "System"
url: "https://goframe.org/en/docs/components/os"
markdown_url: "https://goframe.org/en/docs/components/os.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Components"
category: "Components / OS & System"
published: "2024-11-24"
updated: "2026-12-18"
description: "Complete overview and navigation index of all 23 sub-packages under GoFrame's os directory, covering file and path utilities (gfile, gspath, gfpool, gfsnotify, gres), process and concurrency control (gctx, gproc, grpool, gmlock, gmutex), time and scheduling (gtime, gtimer, gcron), runtime and reflection (genv, gbuild, gstructs), and core/observability components (gcmd, glog, gcache, gcfg, gview, gsession, gmetric)."
keywords: ["GoFrame", "GoFrame Framework", "System", "os Packages", "gfile", "gspath", "gfpool", "gfsnotify", "gproc", "gctx", "genv", "gbuild", "gstructs", "gsession", "gmetric", "gtime", "gtimer", "gcron", "grpool", "gmlock", "gmutex"]
---

# System

## Introduction

The `os` directory (`github.com/gogf/gf/v2/os`) gathers all `23` system-level sub-packages in `GoFrame`, covering filesystem operations, concurrency and process control, time and scheduling, runtime metadata, core application services, and observability. Several full-featured components (`gcfg`, `glog`, `gcache`, `gcmd`, `gres`, `gview`, `gsession`, `gmetric`) provide quick-start or standalone docs here along with dedicated deep-dive chapters under **Core Components**, **Web Service Development**, and **Service Observability**.

## Complete Component Index

### Files, Paths, and Resources

| Document | Package Path | Description | Dedicated Guide |
| --- | --- | --- | --- |
| [File](https://goframe.org/en/docs/components/os-gfile) | `os/gfile` | Cross-platform file and directory I/O, copy, search, replace, sort, path helpers, and cached reads | — |
| [Search Path](https://goframe.org/en/docs/components/os-gspath) | `os/gspath` | Multi-directory prioritized file lookup, default index files, `gfsnotify`-backed cache sync, and path-traversal protection | — |
| [File Pointer Pool](https://goframe.org/en/docs/components/os-gfpool) | `os/gfpool` | Concurrency-safe `*os.File` handle pool with `TTL` expiration and automatic log-rotation pool recreation via `inode`/`gfsnotify` | — |
| [File Watching](https://goframe.org/en/docs/components/os-gfsnotify) | `os/gfsnotify` | Cross-platform filesystem event watcher supporting recursive directory monitoring and callbacks | — |
| [Resource](https://goframe.org/en/docs/components/os-gres) | `os/gres` | Static asset packaging and in-memory filesystem access working with `gf pack` | [Resource Management](https://goframe.org/en/docs/core/gres) |

### Process, Concurrency, and Context

| Document | Package Path | Description | Dedicated Guide |
| --- | --- | --- | --- |
| [Context](https://goframe.org/en/docs/components/os-gctx) | `os/gctx` | Tracing context creation (`New`/`WithSpan`), startup context (`GetInitCtx`), and cancellation-shielded async propagation (`NeverDone`) | — |
| [Process](https://goframe.org/en/docs/components/os-gproc) | `os/gproc` | Multi-process manager, `Shell` execution, cross-process tracing, unified signal handling, and local-socket IPC | — |
| [Goroutine](https://goframe.org/en/docs/components/os-grpool) | `os/grpool` | High-performance goroutine pool for bounding concurrency with context propagation and panic recovery | — |
| [Memory Lock](https://goframe.org/en/docs/components/os-gmlock) | `os/gmlock` | In-process dynamic read-write mutexes keyed by string with `Try*` and scoped closure helpers | — |
| [Mutex](https://goframe.org/en/docs/components/os-gmutex) | `os/gmutex` | Enhanced mutex and read-write mutex wrappers with safe `LockFunc` / `RLockFunc` helpers | — |

### Time and Scheduling

| Document | Package Path | Description | Dedicated Guide |
| --- | --- | --- | --- |
| [Time](https://goframe.org/en/docs/components/os-gtime) | `os/gtime` | Enhanced time object with flexible parsing/formatting, time-zone management, and SQL/JSON marshaling | — |
| [Timer](https://goframe.org/en/docs/components/os-gtimer) | `os/gtimer` | High-performance hierarchical timing-wheel timer supporting singleton and periodic jobs | — |
| [Cron Job](https://goframe.org/en/docs/components/os-gcron) | `os/gcron` | Cron scheduler supporting 6-field second-level expressions, logging, and dynamic job control | — |

### Runtime Environment, Build, and Reflection

| Document | Package Path | Description | Dedicated Guide |
| --- | --- | --- | --- |
| [Environment](https://goframe.org/en/docs/components/os-genv) | `os/genv` | Typed environment variable retrieval, CLI fallback (`GetWithCmd`), batch set/remove, and slice/map conversion & deduplication | — |
| [Build Information](https://goframe.org/en/docs/components/os-gbuild) | `os/gbuild` | Runtime access to build metadata (version, timestamp, `Git` commit, custom `varMap`) injected by `gf build` | [Cross-Compiling - build](https://goframe.org/en/docs/cli/build) |
| [Object Information](https://goframe.org/en/docs/components/os-gstructs) | `os/gstructs` | Struct reflection and tag inspection helpers with embedded-struct recursion and common tag shortcuts | — |

### Core and Observability Components

| Document | Package Path | Description | Dedicated Guide |
| --- | --- | --- | --- |
| [Command](https://goframe.org/en/docs/components/os-gcmd) | `os/gcmd` | CLI argument parsing, nested command trees, structured input/output, and interactive prompts | [Command Management](https://goframe.org/en/docs/core/gcmd) |
| [Logging](https://goframe.org/en/docs/components/os-glog) | `os/glog` | Leveled logging, async writing, rotation, automatic trace ID injection, and custom handlers | [Logging](https://goframe.org/en/docs/core/glog) |
| [Caching](https://goframe.org/en/docs/components/os-gcache) | `os/gcache` | Pluggable caching interface with built-in in-memory (`LRU`/TTL) and `Redis` adapters | [Caching](https://goframe.org/en/docs/core/gcache) |
| [Configuration](https://goframe.org/en/docs/components/os-gcfg) | `os/gcfg` | Multi-format config files, hot reload, pluggable config-center adapters, and automatic file search | [Configuration](https://goframe.org/en/docs/core/gcfg) |
| [Template Engine](https://goframe.org/en/docs/components/os-gview) | `os/gview` | Enhanced Go template engine with layouts, built-in template functions, `i18n`, and multi-path search | [Template Engine](https://goframe.org/en/docs/core/gview) |
| [Session Management](https://goframe.org/en/docs/components/os-gsession) | `os/gsession` | Concurrency-safe standalone session management with file, memory, and `Redis` storage (also integrated in `ghttp`) | [Session](https://goframe.org/en/docs/web/session) |
| [Metrics](https://goframe.org/en/docs/components/os-gmetric) | `os/gmetric` | Backend-agnostic metrics abstraction supporting sync/async instruments and `OpenTelemetry`/`Prometheus` exporters | [Service Metrics](https://goframe.org/en/docs/obs/metrics) |

## Related Documentation

## Directory Index

- **[Time](https://goframe.org/en/docs/components/os-gtime.md)** (6 docs): The gtime module is a general time management module of the GoFrame framework, which extends the functionality of…
- **[Timer](https://goframe.org/en/docs/components/os-gtimer.md)** (3 docs): Comprehensive overview of gtimer, the concurrency-safe high-performance timer in the GoFrame framework backed by a…
- [Mutex](https://goframe.org/en/docs/components/os-gmutex.md): Detailed guide to GoFrame's os/gmutex package refactored since v2.5.2 to embed standard library sync.Mutex (gmutex.Mute…
- [Memory Lock](https://goframe.org/en/docs/components/os-gmlock.md): Detailed guide to GoFrame's os/gmlock dynamic memory lock package, which manages per-key concurrent-safe read-write…
- [Context](https://goframe.org/en/docs/components/os-gctx.md): Comprehensive guide to GoFrame's os/gctx context management component, covering its exported types (Ctx, StrKey) and…
- [Command](https://goframe.org/en/docs/components/os-gcmd.md): Guide to using GoFrame gcmd, a core command-line management component that provides powerful CLI capabilities. gcmd…
- [Logging](https://goframe.org/en/docs/components/os-glog.md): Implement the log management function through the glog module of the GoFrame framework, helping users master the…
- **[Cron Job](https://goframe.org/en/docs/components/os-gcron.md)** (5 docs): Overview and core API reference for the gcron cron job module in the GoFrame framework, supporting Linux crontab-style…
- [Caching](https://goframe.org/en/docs/components/os-gcache.md): Cache management implemented by the gcache module in the GoFrame framework. gcache provides a concurrency-safe…
- [File](https://goframe.org/en/docs/components/os-gfile.md): Complete guide to the os/gfile file management component in GoFrame. Covers package constants and variables, reading…
- [Resource](https://goframe.org/en/docs/components/os-gres.md): Resource management techniques in the GoFrame framework, discussing the usage of the gres module in detail. By…
- [Configuration](https://goframe.org/en/docs/components/os-gcfg.md): Configuration management implemented by the gcfg module in the GoFrame framework. gcfg supports multi-format…
- [Environment](https://goframe.org/en/docs/components/os-genv.md): Complete guide to GoFrame's os/genv environment variable management component. Documents all exported functions…
- **[File Watching](https://goframe.org/en/docs/components/os-gfsnotify.md)** (4 docs): Use the gfsnotify module in the GoFrame framework to implement the watching of files and directories. gfsnotify can…
- **[Process](https://goframe.org/en/docs/components/os-gproc.md)** (5 docs): Overview of the os/gproc process management component in GoFrame. Covers the Manager multi-process controller, Process…
- [Template Engine](https://goframe.org/en/docs/components/os-gview.md): The template engine component gview in the GoFrame framework is detailed, explaining the functions and usage methods of…
- [Goroutine](https://goframe.org/en/docs/components/os-grpool.md): Detailed guide to GoFrame's os/grpool lightweight goroutine pool package for reusing goroutines, reducing memory…
- [Build Information](https://goframe.org/en/docs/components/os-gbuild.md): Complete guide to GoFrame's os/gbuild build information component, detailing all BuildInfo struct fields (GoFrame,…
- [Object Information](https://goframe.org/en/docs/components/os-gstructs.md): Comprehensive reference for GoFrame's os/gstructs reflection and struct metadata component. Covers Type and Field…
- [Session Management](https://goframe.org/en/docs/components/os-gsession.md): Comprehensive guide to the standalone os/gsession session management component in GoFrame, covering Manager, Session,…
- [Search Path](https://goframe.org/en/docs/components/os-gspath.md): Complete guide to the os/gspath path searching and directory indexing component in GoFrame. Covers singleton management…
- [File Pointer Pool](https://goframe.org/en/docs/components/os-gfpool.md): Complete guide to the os/gfpool file pointer pooling component in GoFrame. Covers global pool functions Open and Get,…
- [Metrics](https://goframe.org/en/docs/components/os-gmetric.md): Overview and navigation bridge for the os/gmetric metrics abstraction component in GoFrame, covering Provider and Meter…
