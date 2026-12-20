---
title: "Configuration"
url: "https://goframe.org/en/docs/core/gcfg"
markdown_url: "https://goframe.org/en/docs/core/gcfg.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Core Components"
category: "Core Components / Configuration"
published: "2024-11-24"
updated: "2026-12-18"
description: "An overview of GoFrame concurrency-safe configuration component gcfg with interface-oriented architecture, built-in file and content adapters, toml/yaml/yml/json/ini/xml/properties support, 12-Factor GetEffective priority override, generic Loader[T] binding and hot reload, WatcherAdapter callbacks, and five official config center adapters (Apollo, Consul, Kubernetes ConfigMap, Nacos, Polaris)."
keywords: ["GoFrame", "GoFrame framework", "gcfg", "configuration management", "file system interface", "configuration file format", "yml", "GetEffective", "Loader", "WatcherAdapter", "environment variables", "command line arguments", "config center", "Apollo", "Consul", "kubecm", "Nacos", "Polaris", "hot reload", "singleton pattern"]
---

# Configuration

## Introduction

`GoFrame`'s configuration management is implemented by the `gcfg` component, whose methods are all concurrency-safe. `gcfg` adopts an interface-oriented design: it provides `AdapterFile` (local file system) by default alongside `AdapterContent` (in-memory string content), and seamlessly supports switching to remote configuration centers.

**Usage:**

```go
import "github.com/gogf/gf/v2/os/gcfg"
```

**Interface Documentation:**

[https://pkg.go.dev/github.com/gogf/gf/v2/os/gcfg](https://pkg.go.dev/github.com/gogf/gf/v2/os/gcfg)

## Features

The `gcfg` component offers the following key features:

- **Interface-oriented design**: Built around `Adapter` and `WatcherAdapter` for high flexibility and extensibility, with built-in file-system and in-memory content implementations
- **Multi-format support**: Natively supports common configuration file formats: `toml/yaml/yml/json/ini/xml/properties`
- **Multi-source retrieval & standard override priority**: Supports falling back to environment variables or command-line flags when config keys are absent (`GetWithEnv` / `GetWithCmd`), and starting from `v2.10.1` provides 12-Factor-compliant `GetEffective` / `MustGetEffective` following the standard override priority **Command-line arguments > Environment variables > Configuration file > Default value** (see [Configuration - Methods](https://goframe.org/en/docs/core/gcfg-funcs))
- **Generic configuration loader `Loader[T]`** (introduced in `v2.10.0`): Provides `Spring Boot` `@ConfigurationProperties`-style strongly-typed struct binding, custom converters, error handling, and live hot reloading (see [Configuration - Loader](https://goframe.org/en/docs/core/gcfg-loader))
- **Change watcher callbacks `WatcherAdapter`** (introduced in `v2.10.0`): Registers concurrency-safe observer callbacks to react in real time to file edits, in-memory updates, or remote config center pushes with typed change metadata (see [Configuration - Watcher Callback](https://goframe.org/en/docs/core/gcfg-watcher))
- **Resource manager integration**: Searches and loads bundled configuration files from the `gres` resource manager with top file priority
- **Automatic hot reload**: Automatically watches local configuration files, refreshes in-memory caches, and recovers watchers after parse errors or atomic file replacements (`v2.10.4`)
- **Hierarchical access & singleton management**: Supports `.`-delimited hierarchical access to nested keys and slice elements, along with convenient `g.Cfg()` / `gcfg.Instance()` singletons

## Official Config Center Adapters

Beyond the built-in local adapters, GoFrame's official `contrib/config` repository provides five remote configuration center and container orchestration adapters, all implementing both `gcfg.Adapter` and `gcfg.WatcherAdapter`:

| Adapter | Go Module Path | Target Platform |
| --- | --- | --- |
| `apollo` | `github.com/gogf/gf/contrib/config/apollo/v2` | Apollo Config Center (supports multi-namespace merging & watching) |
| `consul` | `github.com/gogf/gf/contrib/config/consul/v2` | HashiCorp Consul KV Store |
| `kubecm` | `github.com/gogf/gf/contrib/config/kubecm/v2` | Kubernetes `ConfigMap` (in-cluster & out-of-cluster) |
| `nacos` | `github.com/gogf/gf/contrib/config/nacos/v2` | Alibaba Nacos Config Center |
| `polaris` | `github.com/gogf/gf/contrib/config/polaris/v2` | Tencent Polaris Config Center |

- For installation, top-level `boot` initialization, configuration fields, and hot-reload examples across all five adapters, see [Configuration - Config Center Adapters](https://goframe.org/en/docs/core/gcfg-interface-adapter-contrib).
- For interface extension details, see [Configuration - Interface](https://goframe.org/en/docs/core/gcfg-interface); for an end-to-end microservice walkthrough, see [Service Configuration](https://goframe.org/en/docs/micro-service/config-service).

## Precautions

Although the configuration component supports multiple common data formats, most subsequent examples use `yaml` for illustration. Feel free to use whichever supported format you prefer **without being limited to `yaml`**. For instance, while the standard project template provides `config.yaml` (since a template can only include one default format), you may rename and rewrite it as `config.toml`, `config.yml`, or `config.ini`—**`gcfg` automatically detects and parses the format from the file extension**.

## Related Documentation

## Directory Index

- [Configuration - Object](https://goframe.org/en/docs/core/gcfg-cfg.md): Guide to acquiring and using configuration management objects in GoFrame via g.Cfg() and gcfg.Instance() singletons,…
- [Configuration - File](https://goframe.org/en/docs/core/gcfg-file.md): A comprehensive guide to GoFrame gcfg default file-system adapter AdapterFile supporting TOML, YAML (YML), JSON, INI,…
- [Configuration - Methods](https://goframe.org/en/docs/core/gcfg-funcs.md): Comprehensive reference of GoFrame gcfg package constructors and common methods, including New, NewWithAdapter,…
- **[Configuration - Interface](https://goframe.org/en/docs/core/gcfg-interface.md)** (4 docs): A detailed overview of the interface-oriented architecture of GoFrame gcfg, covering the core Adapter interface (Availa…
- [Configuration - YAML](https://goframe.org/en/docs/core/gcfg-yaml.md): A practical guide to YAML (.yaml / .yml) configuration syntax in the GoFrame framework, parsed via encoding/gyaml.…
- [Configuration - TOML](https://goframe.org/en/docs/core/gcfg-toml.md): The use of TOML format in the GoFrame framework, including its comparison with other file formats, basic syntax,…
- [Configuration - Watcher Callback](https://goframe.org/en/docs/core/gcfg-watcher.md): Comprehensive guide to GoFrame gcfg configuration watcher callbacks, covering the complete WatcherAdapter interface (in…
- [Configuration - Loader](https://goframe.org/en/docs/core/gcfg-loader.md): A detailed guide to GoFrame gcfg generic configuration loader Loader[T] introduced in v2.10.0, providing Spring Boot @C…
