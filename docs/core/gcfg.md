---
title: "配置管理"
url: "https://goframe.org/docs/core/gcfg"
markdown_url: "https://goframe.org/docs/core/gcfg.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "核心组件"
category: "核心组件 / 配置管理"
published: "2024-10-21"
updated: "2024-11-11"
description: "GoFrame框架的配置管理组件gcfg，该组件支持并发安全操作，提供文件系统接口实现，支持多种配置文件格式如yaml、toml、json等，并允许在配置项缺失时读取环境变量或命令行参数，具有自动检测配置文件热更新、单例管理等特性。"
keywords: ["GoFrame", "GoFrame框架", "gcfg", "配置管理", "文件系统接口", "配置文件格式", "环境变量", "命令行参数", "热更新特性", "单例管理模式"]
---

# 配置管理

## 基本介绍

`GoFrame` 的配置管理由 `gcfg` 组件实现， `gcfg` 组件的所有方法是并发安全的。 `gcfg` 组件采用接口化设计，默认提供的是基于文件系统的接口实现。

**使用方式**：

```go
import "github.com/gogf/gf/v2/os/gcfg"
```

**接口文档**：

[https://pkg.go.dev/github.com/gogf/gf/v2/os/gcfg](https://pkg.go.dev/github.com/gogf/gf/v2/os/gcfg)

## 组件特性

`gcfg` 组件具有以下显著特性：

- 接口化设计，很高的灵活性及扩展性，默认提供文件系统接口实现
- 支持多种常见配置文件格式： `yaml/toml/json/xml/ini/properties`
- 支持配置项不存在时读取指定环境变量或命令行参数
- 支持检索读取资源管理组件中的配置文件
- 支持配置文件自动检测热更新特性
- 支持层级访问配置项
- 支持单例管理模式

## 注意事项

框架配置组件支持多种常用的数据格式，但在后续的示例代码中均使用 `yaml` 数据格式来做演示说明。在使用中，请随意使用习惯的数据格式 **不用局限于官网示例使用的 `yaml` 数据格式**。例如，在业务项目模板中提供的是 `config.yaml` 配置文件模板（因为默认模板只能提供一种啊），您也可以直接修改为 `config.toml` 或者 `config.ini` 等支持的数据格式， **配置组件也能自动根据文件名后缀识别读取**。

## 相关文档

## 目录导航

- [配置管理-配置对象](https://goframe.org/docs/core/gcfg-cfg.md)：介绍`GoFrame`框架中配置管理对象的获取和使用方法，通过`g.Cfg()`和`gcfg.Instance()`方法以单例模式获取全局配置对象。讲解配置文件的层级访问方式、自动检索特性，以及如何根据单例名称自动检索对应配置文件，支持多…
- [配置管理-文件配置](https://goframe.org/docs/core/gcfg-file.md)：详细介绍`GoFrame`框架中`gcfg`组件的文件配置功能，支持`JSON`、`XML`、`YAML`、`TOML`、`INI`、`PROPERTIES`等多种配置格式。讲解默认配置文件机制、配置目录管理、自动检索特性及缓存策略，支持…
- [配置管理-常用方法](https://goframe.org/docs/core/gcfg-funcs.md)：介绍`GoFrame`框架`gcfg`组件中的常用配置读取方法，包括`GetWithEnv`、`GetWithCmd`、`MustGetWithCmd`和`Data`方法的使用方式和特点。通过代码示例详细讲解如何从环境变量、命令行参数及配…
- **[配置管理-接口化设计](https://goframe.org/docs/core/gcfg-interface.md)** (3 篇)：详细介绍`GoFrame`框架`gcfg`组件的接口化设计架构，通过`Adapter`接口定义实现高度可扩展的配置管理系统。支持自定义对接多种配置数据源，如`etcd`、`zookeeper`、`consul`、`kubernetes…
- [配置管理-YAML格式](https://goframe.org/docs/core/gcfg-yaml.md)：在GoFrame框架中使用YAML格式进行配置管理。YAML是一种便于人类读写的数据串行化格式，支持对象、数组和纯量等数据结构。文章还提供了YAML与JavaScript之间的转换示例，帮助读者更好地理解YAML格式的应用和实现。
- [配置管理-TOML格式](https://goframe.org/docs/core/gcfg-toml.md)：TOML格式在GoFrame框架中的使用，包括其与其他文件格式的比较、基础语法、数值与BOOL值处理、日期时间、数组、表格、表格数组等内容，帮助用户更好地理解和应用TOML配置管理。
- [配置管理-配置监听回调](https://goframe.org/docs/core/gcfg-watcher.md)：介绍`GoFrame`框架`gcfg`组件中的配置监听功能`WatcherAdapter`接口，支持监听配置文件的修改、创建、删除等变化事件。详细讲解观察者模式的使用方法、接口定义、适配器支持情况，以及通过`context`获取文件操作详…
- [配置管理-Loader加载器](https://goframe.org/docs/core/gcfg-loader.md)：GoFrame框架的Loader配置加载器，提供类似Spring Boot @ConfigurationProperties的功能，支持自动配置绑定、配置监听和更新。使用Go泛型实现类型安全的配置管理，支持自定义转换器和回调处理，是管理应…
