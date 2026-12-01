---
title: "ORM使用配置"
url: "https://goframe.org/docs/core/gdb-config"
markdown_url: "https://goframe.org/docs/core/gdb-config.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "核心组件"
category: "核心组件 / 数据库ORM / ORM使用配置"
published: "2024-11-01"
updated: "2024-11-11"
description: "在GoFrame框架中进行ORM配置，为开发者提供详细的数据库配置指南，帮助用户更好地使用GoFrame进行数据存储管理。"
keywords: ["GoFrame", "GoFrame框架", "ORM配置", "数据库配置", "gdb", "配置指南", "ORM使用", "GoFrame数据库", "GoFrame ORM", "数据存储"]
---

# ORM使用配置

## 目录导航

- [ORM使用配置-配置文件](https://goframe.org/docs/core/gdb-config-file.md)：使用GoFrame框架的配置组件来管理数据库配置，包括推荐使用的yaml格式配置文件。通过g对象轻松获取数据库操作的单例对象，支持多种数据格式下的配置和简化的连接配置方式，实现集群模式与日志输出功能。
- [ORM使用配置-配置方法](https://goframe.org/docs/core/gdb-config-funcs.md)：在GoFrame框架中配置管理gdb数据库模块。主要涵盖了数据结构设计、配置特点、以及具体的配置方法。通过配置ConfigNode和ConfigGroup，开发者可以灵活地管理多节点数据库集群，实现高效的负载均衡和读写分离。此外，还提供了…
- [ORM使用配置-常见问题](https://goframe.org/docs/core/gdb-config-faq.md)：在GoFrame框架中实现数据库账号密码在配置文件中的加密，避免敏感信息泄露。用户可以通过自定义Driver的方式，在连接数据库时对加密的字段进行解密处理。以mysql为例，代码示例展示了如何包裹mysql driver并覆盖其Open方…
