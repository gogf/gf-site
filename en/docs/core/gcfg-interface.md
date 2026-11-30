---
title: "Configuration - Interface"
url: "https://goframe.org/en/docs/core/gcfg-interface"
markdown_url: "https://goframe.org/en/docs/core/gcfg-interface.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Core Components"
category: "Core Components / Configuration / 配置管理-接口化设计"
published: "2024-11-24"
updated: "2024-11-27"
description: "The interface design and high scalability of the gcfg component in the GoFrame framework. Through interface design, users can customize configuration retrieval methods, including the use of etcd, zookeeper, consul, kubernetes configmap, and apollo, meeting diverse configuration management needs. Detailed interface definition and implementation guidance provide you with flexibility in configuration functionality."
keywords: ["GoFrame", "GoFrame framework", "configuration management", "interface design", "high scalability", "configuration retrieval", "etcd", "zookeeper", "consul", "kubernetes", "apollo"]
---

# Configuration - Interface

The `gcfg` component adopts an interface design to achieve high scalability. Through interface design, users can customize configuration retrieval methods, such as `etcd, zookeeper, consul, kubernetes configmap, apollo`, etc.

## Interface Definition

[https://github.com/gogf/gf/blob/master/os/gcfg/gcfg\_adaper.go](https://github.com/gogf/gf/blob/master/os/gcfg/gcfg_adaper.go)

```go
// Adapter is the interface for configuration retrieving.
type Adapter interface {
    // Available checks and returns the configuration service is available.
    // The optional parameter `resource` specifies certain configuration resource.
    //
    // It returns true if configuration file is present in default AdapterFile, or else false.
    // Note that this function does not return error as it just does simply check for backend configuration service.
    Available(ctx context.Context, resource ...string) (ok bool)

    // Get retrieves and returns value by specified `pattern`.
    Get(ctx context.Context, pattern string) (value interface{}, err error)

    // Data retrieves and returns all configuration data as map type.
    // Note that this function may lead lots of memory usage if configuration data is too large,
    // you can implement this function if necessary.
    Data(ctx context.Context) (data map[string]interface{}, err error)
}
```

## Setting Interface Implementation

The configuration object can set the currently used interface implementation through the `SetAdapter` method.

```go
// SetAdapter sets the adapter of current Config object.
func (c *Config) SetAdapter(adapter Adapter)
```

## Retrieving Interface Implementation

The configuration object can retrieve the currently used interface implementation through the `GetAdapter` method.

```go
// GetAdapter returns the adapter of current Config object.
func (c *Config) GetAdapter() Adapter
```

## Documentation

## Directory Index

- [Configuration - AdapterFile](https://goframe.org/en/docs/core/gcfg-interface-adapter-file.md): In the GoFrame framework, configuration management is implemented primarily through AdapterFile for file-based…
- [Configuration - AdapterContent](https://goframe.org/en/docs/core/gcfg-interface-adapter-content.md): Use the AdapterContent interface in the GoFrame framework to manage configurations. Users can generate the…
