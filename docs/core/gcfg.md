---
title: "配置管理"
url: "https://goframe.org/docs/core/gcfg"
markdown_url: "https://goframe.org/docs/core/gcfg.md"
locale: "zh-Hans"
version: "2.9.x"
section: "文档"
category: "文档"
published: "2026-01-27"
updated: "2026-01-27"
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

- [配置管理-配置对象](https://goframe.org/docs/core/gcfg-cfg.md)：使用GoFrame框架进行配置管理，使用单例模式获取配置对象。通过g.Cfg()和gcfg.Instance方法，可以方便地读取全局配置，如数据库连接信息和模板引擎目录配置。支持通过文件后缀名自动检索和缓存配置文件，提升开发效率。
- [配置管理-文件配置](https://goframe.org/docs/core/gcfg-file.md)：GoFrame框架中的gcfg组件，该组件支持多种配置文件格式如JSON、XML、YAML等，并提供灵活的目录配置和层级访问功能。它采用接口化设计，允许通过设置环境变量和命令行参数来动态修改配置项。独特的缓存机制和自动检测更新功能确保配置…
- [配置管理-常用方法](https://goframe.org/docs/core/gcfg-funcs.md)：GoFrame框架中的配置管理常用方法，包括如何从环境变量及命令行获取配置数据，Data方法用于获取和组装配置数据，以及配置适配器的使用。通过示例代码，帮助开发者更好地掌握配置管理相关的技术要点。
- **[配置管理-接口化设计](https://goframe.org/docs/core/gcfg-interface.md)** (3 篇)：GoFrame框架中gcfg组件的接口化设计及其高扩展性。通过接口化设计，用户可以自定义配置获取方式，包括使用etcd、zookeeper、consul、kubernetes configmap和apollo等，满足多样化的配置管理需求。…
- [配置管理-YAML格式](https://goframe.org/docs/core/gcfg-yaml.md)：在GoFrame框架中使用YAML格式进行配置管理。YAML是一种便于人类读写的数据串行化格式，支持对象、数组和纯量等数据结构。文章还提供了YAML与JavaScript之间的转换示例，帮助读者更好地理解YAML格式的应用和实现。
- [配置管理-TOML格式](https://goframe.org/docs/core/gcfg-toml.md)：TOML格式在GoFrame框架中的使用，包括其与其他文件格式的比较、基础语法、数值与BOOL值处理、日期时间、数组、表格、表格数组等内容，帮助用户更好地理解和应用TOML配置管理。
- [配置管理-配置监听回调](https://goframe.org/docs/core/gcfg-watcher.md)：WatcherAdapter 是 gcfg 包中的一个接口，用于实现配置文件变化监听功能。当配置文件被修改、创建、删除或权限发生变化时，注册的观察者会收到通知。
