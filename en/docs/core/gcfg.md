---
title: "Configuration"
url: "https://goframe.org/en/docs/core/gcfg"
markdown_url: "https://goframe.org/en/docs/core/gcfg.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Core Components"
category: "Core Components / Configuration"
published: "2024-11-24"
updated: "2024-11-27"
description: "The configuration management component gcfg of the GoFrame framework, which supports concurrent safe operations, provides a file system interface implementation, supports various configuration file formats such as yaml, toml, json, etc., and allows reading environment variables or command line arguments when configuration items are missing, with features such as automatic detection of configuration file hot updates and singleton management."
keywords: ["GoFrame", "GoFrame Framework", "gcfg", "Configuration Management", "File System Interface", "Configuration File Format", "Environment Variables", "Command Line Arguments", "Hot Update Feature", "Singleton Management Model"]
---

# Configuration

## Introduction

`GoFrame`'s configuration management is implemented by the `gcfg` component, and all methods of the `gcfg` component are concurrent safe. The `gcfg` component adopts an interface-based design and provides a file system-based interface implementation by default.

**Usage:**

```go
import "github.com/gogf/gf/v2/os/gcfg"
```

**Interface Documentation:**

[https://pkg.go.dev/github.com/gogf/gf/v2/os/gcfg](https://pkg.go.dev/github.com/gogf/gf/v2/os/gcfg)

## Features

The `gcfg` component has the following notable features:

- Interface-based design, providing high flexibility and extensibility, with a default file system interface implementation
- Supports various common configuration file formats: `yaml/toml/json/xml/ini/properties`
- Supports reading specified environment variables or command line arguments when configuration items do not exist
- Supports retrieval and reading of configuration files from the resource management component
- Supports automatic detection of hot update features for configuration files
- Supports hierarchical access to configuration items
- Supports a singleton management model

## Precautions

The framework's configuration component supports a variety of common data formats, but the subsequent example code will be demonstrated using the `yaml` data format. In use, feel free to use the data format of your choice **without being restricted to the `yaml` data format used in the official examples**. For example, if the business project template provides a `config.yaml` configuration file template (because the default template can only provide one), you can also directly modify it to `config.toml` or `config.ini` and other supported data formats, **the configuration component can also automatically recognize and read based on the file name suffix**.

## Documentation

## Directory Index

- [Configuration - Object](https://goframe.org/en/docs/core/gcfg-cfg.md): Use the GoFrame framework for configuration management, acquiring configuration objects through the singleton pattern.…
- [Configuration - File](https://goframe.org/en/docs/core/gcfg-file.md): The gcfg component in the GoFrame framework supports multiple configuration file formats such as JSON, XML, YAML, etc.,…
- [Configuration - Methods](https://goframe.org/en/docs/core/gcfg-funcs.md): Common methods in configuration management using the GoFrame framework, including how to obtain configuration data from…
- **[Configuration - Interface](https://goframe.org/en/docs/core/gcfg-interface.md)** (3 docs): The interface design and high scalability of the gcfg component in the GoFrame framework. Through interface design,…
- [Configuration - YAML](https://goframe.org/en/docs/core/gcfg-yaml.md): Configuration management using YAML format in the GoFrame framework. YAML is a data serialization format that is easy…
- [Configuration - TOML](https://goframe.org/en/docs/core/gcfg-toml.md): The use of TOML format in the GoFrame framework, including its comparison with other file formats, basic syntax,…
- [Configuration - Watcher Callback](https://goframe.org/en/docs/core/gcfg-watcher.md): WatcherAdapter is an interface in the gcfg package for implementing configuration file change monitoring functionality.…
- [Configuration - Loader](https://goframe.org/en/docs/core/gcfg-loader.md): The Loader configuration loader of the GoFrame framework provides functionality similar to Spring Boot's @Configuration…
