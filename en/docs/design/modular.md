---
title: "Modular Design"
url: "https://goframe.org/en/docs/design/modular"
markdown_url: "https://goframe.org/en/docs/design/modular.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Framework Design"
category: "Framework Design"
published: "2024-11-24"
updated: "2026-12-18"
description: "Explore software modular design principles and the modular architecture evolution of GoFrame v2, covering REP (Reuse/Release Equivalency), CCP (Common Closure), and CRP (Common Reuse) and their tension balance. Learn how GoFrame v2 combines a lightweight core module (github.com/gogf/gf/v2) with 29 independently versioned contrib/ submodules to balance unified maintainability with zero forced heavy dependencies."
keywords: ["Modular Design", "Software Decoupling", "Code Reuse", "GoFrame Framework", "GoFrame v2", "Golang Modules", "go.mod", "contrib Submodules", "REP Principle", "CCP Principle", "CRP Principle", "Module Aggregation", "Dependency Management", "On-Demand Import", "Compiled Language"]
---

# Modular Design

In this chapter, we first review the foundational principles of software modularity and reuse, and then walk through `GoFrame`'s modular architecture and its `v2` evolution so you can understand the philosophy behind its design.

## I. What is a Module

A **module**—also referred to as a **component**—is an encapsulated unit of reusable functionality in a software system. Its granularity varies by architectural layer: at the framework level, a module is the smallest encapsulation unit for a cohesive set of capabilities; in Go source code, a `package` often serves as a module.

## II. Goals of Modularity

The goal of modular design is to maximize **decoupling** and **reuse** across functional logic, ultimately improving development velocity, long-term maintainability, and software quality.

## III. Principles of Module Reuse

### `REP` — Reuse/Release Equivalency Principle

**Reuse/Release Equivalency Principle**: The granule of reuse is the granule of release.

Simply put, if a piece of code is meant to be reused, extract it into a versioned module.

### `CCP` — Common Closure Principle

**Common Closure Principle**: Classes or components that change for the same reasons should be grouped into the same module.

For most production applications, **maintainability** outweighs isolated **reusability**. Keeping code that changes together in one module reduces the overhead of coordinated edits, code reviews, releases, and deployments.

### `CRP` — Common Reuse Principle

**Common Reuse Principle**: Do not force a module to depend on things it does not use.

You have likely encountered a library A that pulls in heavy dependencies B and C even though you only need a small subset of A's features. Following `CRP`, you split A so consumers only bring in what they actually use.

### Tension Between the Three Principles

`REP`, `CCP`, and `CRP` exist in natural **tension**. `REP` and `CCP` are **inclusive (cohesive) principles** that push modules to grow larger, whereas `CRP` is an **exclusive principle** that pushes modules to become smaller. Focusing on `REP` and `CCP` while ignoring `CRP` forces unwanted dependencies and unnecessary releases; focusing on `REP` and `CRP` while ignoring `CCP` fragments the codebase so a single change ripples across `n` separate modules.

![Tension diagram of module reuse principles](https://goframe.org/markdown/bcfbb9253aefc770b284cc0c67ae68b8.png)

Figure 1. Tension Diagram of Competition Between Module Reuse Principles

Effective architecture finds the right balance inside this triangle for the organization's current scale and evolves that position over time.

## IV. Framework Module Design

With these reuse principles in mind, `GoFrame`'s modular strategy becomes straightforward to understand.

### 1. Pain Points of Fragmented Single-Package Dependencies

Following `REP` and `CRP`, the Go ecosystem contains countless standalone single-package repositories. In a nontrivial business application, however, `go.mod` quickly grows into a sprawling list of independent dependencies:

```go
module business

go 1.25.0

require (
	business.com/golang/strings v1.0.0
	business.com/golang/config v1.15.0
	business.com/golang/container v1.1.0
	business.com/golang/encoding v1.2.0
	business.com/golang/files v1.2.1
	business.com/golang/cache v1.7.3
	business.com/framework/utils v1.30.1
	github.com/pkg/errors v0.9.0
	github.com/goorm/orm v1.2.1
	github.com/goredis/redis v1.7.4
	github.com/gokafka/kafka v0.1.0
	github.com/gometrics/metrics v0.3.5
	github.com/gotracing/tracing v0.8.2
	github.com/gohttp/http v1.18.1
	github.com/google/grpc v1.16.1
	github.com/smith/env v1.0.2
	github.com/htbj/command v1.1.1
	github.com/kmlevel1/pool v1.1.4
	github.com/anolog/logging v1.16.2
	github.com/bgses123/session v1.5.1
	github.com/gomytmp/template v1.3.4
	github.com/govalidation/validate v1.19.2
	github.com/yetme1/goi18n v0.10.0
	github.com/convman/convert v1.20.0
	github.com/google/uuid v1.1.2
	// ...
)
```

These illustrative module paths represent typical general-purpose packages used across almost every service. At enterprise scale—with hundreds of Go services—managing such fragmented dependencies creates severe pain points:

- High evaluation cost due to many overlapping packages implementing similar features
- Fragile overall stability and transitive version conflicts caused by excessive dependencies
- Heavy upgrade coordination overhead when critical fixes land across multiple base packages
- Scattered designs that lack a cohesive engineering standard (see [Unified Framework Design](https://goframe.org/en/docs/design/unified))

In practice, foundational modules inevitably continue evolving with bug fixes and enhancements, and the lower a module sits in the dependency graph, the wider its blast radius. Designing a module structure that supports fast, coordinated upgrades is far more pragmatic than hoping foundational libraries never change.

### 2. Core Module Aggregation and `contrib/` Ecosystem Decoupling (`GoFrame v2` Evolution)

`GoFrame` prioritizes **maintainability** (`CCP`) for core foundations, and in `v2` evolved to a two-tier **"lightweight core module + independent `contrib/` submodules"** architecture that achieves both `CCP` and `CRP` simultaneously:

1. **Main Module `github.com/gogf/gf/v2` (following `CCP`)**:
   - Uses the semantic `/v2` Go module path and requires `go 1.25.0` as of `v2.10.6`.
   - Aggregates cohesive, lightweight foundational components and abstract interfaces: `ghttp`, `glog`, `gvalid`, `gcache`, `gsession`, `gcmd`, `gcron`, native generic containers, plus abstract interfaces for `gdb`, `gredis`, `gcfg`, `gsvc`, `gsel`, `gtrace`, and `gmetric`.
   - Keeps direct third-party dependencies minimal—**no heavy database drivers, Redis clients, config-center SDKs, service registries, or gRPC stacks are pulled into the main module**.
2. **Ecosystem Submodules under `contrib/` (following `REP` & `CRP`)**:
   - Separates all heavy third-party integrations into **29 independent `go.mod` submodules** under `contrib/`, released in lockstep with the main module version (e.g., `v2.10.6`), so projects import strictly what they need:

| Category | Submodule Directory | Count | Submodules (`v2.10.6`) |
| --- | --- | --- | --- |
| Database Drivers | `contrib/drivers/*` | 12 | `mysql`, `pgsql`, `mssql`, `sqlite`, `sqlitecgo`, `oracle`, `dm`, `clickhouse`, `mariadb`, `tidb`, `oceanbase`, `gaussdb` |
| Service Registries | `contrib/registry/*` | 6 | `consul`, `etcd`, `file`, `nacos`, `polaris`, `zookeeper` |
| Config Center Adapters | `contrib/config/*` | 5 | `apollo`, `consul`, `kubecm`, `nacos`, `polaris` |
| Observability Exporters | `contrib/trace/*`, `contrib/metric/*` | 3 | `trace/otlpgrpc`, `trace/otlphttp`, `metric/otelmetric` |
| NoSQL Implementations | `contrib/nosql/*` | 1 | `redis` |
| Microservice RPC | `contrib/rpc/*` | 1 | `grpcx` |
| Client SDK Tools | `contrib/sdk/*` | 1 | `httpclient` |

With `GoFrame v2`, the complex `go.mod` from earlier simplifies cleanly into:

```go
module business

go 1.25.0

require (
	github.com/gogf/gf/v2 v2.10.6
	github.com/gogf/gf/contrib/drivers/mysql/v2 v2.10.6
	github.com/gogf/gf/contrib/nosql/redis/v2 v2.10.6
	github.com/gogf/gf/contrib/trace/otlpgrpc/v2 v2.10.6
	// Add other domain-specific external modules (e.g., message queues) on demand
)
```

This **"core aggregation + ecosystem decoupling"** model delivers clear benefits:

- Core general-purpose components are curated in one cohesive module, reducing selection and learning costs
- Heavy third-party drivers and adapters are imported strictly on demand (`CRP`), eliminating unwanted transitive bloat
- The main module and `contrib/` submodules share lockstep version numbers (`CCP`), so upgrades simply align on one target release (e.g., `v2.10.6`)
- Non-framework domain libraries (such as specialized message queues or business SDKs) continue to be imported independently per `REP` and `CRP`

## V. Common FAQs

### 1. Even though modules are loosely coupled and imported selectively, doesn't Go still download the entire framework source tree?

For compiled languages, **source-level download size is unrelated to logical coupling or compiled binary size**. Confusion here usually stems from habits carried over from **interpreted languages**.

![Compiled vs interpreted language dependency handling](https://goframe.org/markdown/7b9d58a737b0340d95454312801c3c0e.png)

- **Compiled languages** (such as C/C++, Go, and Rust): Starting from the `main` package, the compiler analyzes the actual import graph and compiles/links only the packages and symbols actually referenced into the final static binary. Unused packages in the downloaded module cache are not included in the binary.
- **Interpreted languages** (such as PHP, Java, Node.js, and Python): Typically package source files or bytecode of all declared dependencies alongside the application for runtime resolution, making dependency tree size directly affect deployment artifacts. Developers transitioning from PHP/Java to Go should keep this distinction in mind.

### 2. Won't aggregating core modules cause the framework to release too frequently?

`GoFrame` intentionally restricts the main module to **stable, general-purpose core components** managed under `CCP`, excluding fast-changing business-specific packages.

Releases follow a disciplined iteration schedule with thorough validation (aside from urgent hotfixes). In practice, coordinated releases reduce upgrade churn compared to tracking dozens of independent repositories releasing on unsynchronized schedules.

### 3. What qualifies as a general-purpose core module?

1. **Foundational placement**: Sits at the bottom of the dependency graph where stability matters most.
2. **Broad applicability (80/20 rule)**: Used by the vast majority of backend services.
3. **Zero business-specific coupling**: Excludes domain-specific encapsulations such as WeChat official accounts/mini-programs, CMS/CRM, or blockchain SDKs.

:::tip
Drawing the exact line of generality is never absolute; to keep the core lean, `GoFrame` stays conservative and adjusts module boundaries thoughtfully across releases.
:::

Reference module layering:

![Reference for module layering](https://goframe.org/markdown/f48e08aa60bb126bb41953bcbe98b438.png)

Figure 2. Reference for Module Layering

- **Business Implementation Modules**: Application-specific business logic and internal layering.
- **Common Business Modules**: Reusable vertical/domain modules (e.g., WeChat, CMS/CRM, blockchain).
- **Universal Base Modules**: Foundational capabilities extending the standard library (config, validation, cache, ORM, I18N, etc.).
- **Standard Base Modules**: Go's standard library.

### 4. With so many modules in one framework, won't individual modules be lower quality than single-package GitHub projects?

Doing fewer things does not automatically mean doing them better—there is no causal link between repository count and engineering quality.

### 5. Because the framework includes many modules, won't performance suffer?

Module count has no negative correlation with runtime performance. On the contrary, unified architecture eliminates redundant conversions and glue allocations between incompatible libraries, and `GoFrame v2.10` adopts native Go generics across its core containers to further eliminate boxing and reflection overhead.
