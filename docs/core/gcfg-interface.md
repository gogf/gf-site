---
title: "配置管理-接口化设计"
url: "https://goframe.org/docs/core/gcfg-interface"
markdown_url: "https://goframe.org/docs/core/gcfg-interface.md"
locale: "zh-Hans"
version: "2.7.x"
section: "文档"
category: "文档"
published: "2024-11-13"
updated: "2024-11-13"
description: "GoFrame框架中gcfg组件的接口化设计及其高扩展性。通过接口化设计，用户可以自定义配置获取方式，包括使用etcd、zookeeper、consul、kubernetes configmap和apollo等，满足多样化的配置管理需求。详细的接口定义和实现设置指导为您提供配置功能的灵活性。"
keywords: ["GoFrame", "GoFrame框架", "配置管理", "接口化设计", "高扩展性", "配置获取方式", "etcd", "zookeeper", "consul", "kubernetes", "apollo"]
---

# 配置管理-接口化设计

`gcfg` 组件采用了接口化设计，以实现高扩展性。通过接口化设计的方式，使用者可以自定义对接的配置获取方式，例如 `etcd, zookeeper, consul, kubernetes configmap, apollo` 等等。

## 接口定义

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

## 设置接口实现

配置对象可以通过 `SetAdapter` 方法设置当前使用的接口实现。

```go
// SetAdapter sets the adapter of current Config object.
func (c *Config) SetAdapter(adapter Adapter)
```

## 获取接口实现

配置对象可以通过 `GetAdapter` 方法获取当前使用的接口实现。

```go
// GetAdapter returns the adapter of current Config object.
func (c *Config) GetAdapter() Adapter
```

## 相关文档

## 目录导航

- [配置管理-AdapterFile](https://goframe.org/docs/core/gcfg-interface-adapter-file.md)：GoFrame框架中配置管理的实现，主要通过AdapterFile进行基于文件的配置加载和读取。用户可以通过g.Cfg单例对象便捷地使用配置管理，亦可通过gcfg.NewWithAdapter方法创建配置管理对象。示例代码展示了如何在Go…
- [配置管理-AdapterContent](https://goframe.org/docs/core/gcfg-interface-adapter-content.md)：使用GoFrame框架中的AdapterContent接口来管理配置。用户可以通过给定具体的配置内容生成相应的Adapter接口对象，支持多种格式。通过示例代码展示了如何使用g.Cfg单例对象进行基于文件的配置管理。
