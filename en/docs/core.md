---
title: "Core Components 🔥"
url: "https://goframe.org/en/docs/core"
markdown_url: "https://goframe.org/en/docs/core.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Core Components"
category: "Core Components"
published: "2024-11-24"
updated: "2026-12-18"
description: "Overview of the GoFrame framework core components, covering Object Management (frame/g), Debug Mode, Configuration (gcfg), Logging (glog), Error Handling (gerror/gcode), Command Management (gcmd), Data Validation (gvalid), Type Conversion (gconv), Template Engine (gview), Cache Management (gcache), Resource Management (gres), Database ORM (database/gdb), and I18N Internationalization (i18n/gi18n), together with their shared architecture principles."
keywords: ["GoFrame", "GoFrame Framework", "Core Components", "Object Management", "Debug Mode", "Configuration", "Logging", "Error Handling", "Command Management", "Data Validation", "Type Conversion", "Template Engine", "Cache Management", "Resource Management", "Database ORM", "I18N", "gdb", "gi18n"]
---

# Core Components 🔥

Core components form the foundational building blocks of the `GoFrame` framework, covering everything from object accessors, configuration, logging, and error handling to [Database ORM](https://goframe.org/en/docs/core/gdb) (`database/gdb`) and [I18N Internationalization](https://goframe.org/en/docs/core/gi18n) (`i18n/gi18n`).

## Shared Design Principles

All `GoFrame` core components follow a consistent set of engineering conventions:

1. **Unified Configuration Mapping (`gcfg`)**: Retrieving core singletons via [Objects](https://goframe.org/en/docs/core/g) (the `frame/g` facade; see [Object Management-g](https://goframe.org/en/docs/components/frame-g)) automatically wires them from matching configuration nodes (`database`, `logger`, `viewer`, `server`/`httpserver`, `redis`) with built-in multi-instance and group support.
2. **Interface-Oriented `Adapter` / `Driver` Abstractions**: Components such as configuration (`gcfg.Adapter`), caching (`gcache.Adapter`), database ORM (`gdb.DB` / `gdb.Driver` with decoupled `contrib/drivers/*` modules), and internationalization (`gi18n.Manager`) are built around clean interfaces so backends can be swapped or extended without modifying business code.
3. **End-to-End `context.Context` Propagation**: Core component APIs accept `ctx context.Context` as their first parameter, seamlessly carrying `OpenTelemetry` tracing spans, cancellation/timeout signals, and per-request locale overrides (such as `gi18n.WithLanguage`).
4. **Full Stack Traces and Error Codes (`gerror` / `gcode`)**: Errors returned by core components carry structured error codes and full call stacks via `gerror`, integrating directly with the logging component, [Debug Mode](https://goframe.org/en/docs/core/debugging), and [Running Mode-gmode](https://goframe.org/en/docs/components/util-gmode) for fast diagnostics.

## Component Directory

## Directory Index

- [Objects](https://goframe.org/en/docs/core/g.md): Detailed guide to GoFrame object management via the frame/g facade module. Covers core type aliases built on Go any (Va…
- [Debug Mode](https://goframe.org/en/docs/core/debugging.md): Detailed guide to GoFrame internal debug mode (internal/intlog), explaining how to enable [INTE] diagnostic logs to…
- **[Command](https://goframe.org/en/docs/core/gcmd.md)** (8 docs): Introduces the gcmd command-line management component of the GoFrame framework, providing structured parameter…
- **[Configuration](https://goframe.org/en/docs/core/gcfg.md)** (12 docs): An overview of GoFrame concurrency-safe configuration component gcfg with interface-oriented architecture, built-in…
- **[Logging](https://goframe.org/en/docs/core/glog.md)** (17 docs): An overview of the high-performance glog logging module in the GoFrame framework, covering basic usage, the ILogger…
- **[Error Handling](https://goframe.org/en/docs/core/gerror.md)** (15 docs): The GoFrame framework provides powerful error handling capabilities implemented through the gerror component, with all…
- **[Data Validation](https://goframe.org/en/docs/core/gvalid.md)** (18 docs): Introduction to the GoFrame gvalid data validation component, providing dozens of built-in validation rules, multi-data…
- **[Type Conversion](https://goframe.org/en/docs/core/gconv.md)** (12 docs): The gconv package in the GoFrame framework provides efficient type conversion functionality, supporting conversion from…
- **[Database ORM🔥](https://goframe.org/en/docs/core/gdb.md)** (76 docs): A comprehensive overview of the database ORM component implemented by the gdb module in GoFrame, covering installation…
- **[Caching](https://goframe.org/en/docs/core/gcache.md)** (5 docs): Overview of the gcache module in GoFrame, providing unified cache management with a lazily initialized high-speed…
- **[Template Engine](https://goframe.org/en/docs/core/gview.md)** (10 docs): Comprehensive overview of the GoFrame gview template engine and general view management. Covers singleton retrieval via…
- **[I18N](https://goframe.org/en/docs/core/gi18n.md)** (3 docs): Overview of GoFrame's I18N internationalization component implemented by the gi18n module, featuring multi-format…
- **[Resource](https://goframe.org/en/docs/core/gres.md)** (6 docs): Resource management through the GoFrame framework, which packages any file or directory into a Golang source file for…
