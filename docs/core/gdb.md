---
title: "数据库ORM🔥"
url: "https://goframe.org/docs/core/gdb"
markdown_url: "https://goframe.org/docs/core/gdb.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "核心组件"
category: "核心组件 / 数据库ORM"
published: "2024-10-21"
updated: "2024-11-14"
description: "在GoFrame框架中使用gdb模块实现数据库的ORM功能，强调了连接池设计、预处理SQL参数以及自动识别Map/Struct的特点。GoFrame ORM组件支持事务嵌套、接口化设计，并兼容主流数据库驱动，具备强大的配置管理和调试特性。"
keywords: ["GoFrame", "GoFrame框架", "数据库ORM", "gdb模块", "数据库驱动", "链接池", "预处理", "自动化", "可观测性", "DAO设计"]
---

# 数据库ORM🔥

## 驱动引入🔥

为了将数据库驱动与框架主库解耦，从 `v2.1` 版本开始，所有的数据库驱动都需要通过社区包手动引入。

数据库驱动的安装和引入请参考： [https://github.com/gogf/gf/tree/master/contrib/drivers](https://github.com/gogf/gf/tree/master/contrib/drivers)

## 基本介绍

`GoFrame` 框架的 `ORM` 功能由 `gdb` 模块实现，用于常用关系型数据库的 `ORM` 操作。
:::tip
`gdb` 数据库引擎底层采用了 **链接池设计**，当链接不再使用时会自动关闭，因此链接对象不用的时候不需要显式使用 `Close` 方法关闭数据库连接。
:::
:::note
注意：为提高数据库操作安全性，在 `ORM` 操作中不建议直接将参数拼接成 `SQL` 字符串执行，建议使用预处理的方式（充分使用 `?` 占位符）来传递 `SQL` 参数。 `gdb` 的底层实现中均采用的是预处理的方式处理开发者传递的参数，以充分保证数据库操作安全性。
:::
**接口文档：**

[https://pkg.go.dev/github.com/gogf/gf/v2/database/gdb](https://pkg.go.dev/github.com/gogf/gf/v2/database/gdb)

## 组件特性

`GoFrame ORM` 组件具有以下显著特点：

1. 全自动化支持嵌套事务。
2. 面向接口化设计、易使用易扩展。
3. 内置支持主流数据库类型驱动，并易于扩展。
4. 强大的配置管理，使用框架统一的配置组件。
5. 支持单例模式获取配置同一分组数据库对象。
6. 支持原生SQL方法操作、ORM链式操作两种方式。
7. 支持 `OpenTelemetry` 可观测性：链路跟踪、日志记录、指标上报。
8. 通过 `Scan` 方法自动识别 `Map/Struct` 接收查询结果，自动化查询结果初始化、结构体类型转换。
9. 通过返回结果 `nil` 识别为空，无需 `sql.ErrNoRows` 识别查询数据为空的情况。
10. 全自动化的结构体属性-字段映射，无需显示定义结构体标签维护属性-字段映射关系。
11. 自动化的给定 `Map/Struct/Slice` 参数类型中的字段识别、过滤，大大提高查询条件输入、结果接收。
12. 完美支持 `GoFrame` 框架层面的 `DAO` 设计，全自动化 `Model/DAO` 代码生成，极大提高开发效率。
13. 支持调试模式、日志输出、 `DryRun`、自定义 `Handler`、自动类型类型转换、自定义接口转换等等高级特性。
14. 支持查询缓存、软删除、自动化时间更新、模型关联、数据库集群配置（软件主从模式）等等实用特性。

## 组件关联

![](https://goframe.org/markdown/cf10ab2ff4d4b341190d5e5a47692061.png)

`GoFrame ORM Dependencies`

## `g.DB` 与 `gdb.New`、 `gdb.Instance`

获取数据库操作对象有三种方式，一种是使用 `g.DB` 方法（推荐），一种是使用原生 `gdb.New` 方法，还有一种是使用包原生单例方法 `gdb.Instance`，而第一种是推荐的使用方式。这三种方式的区别如下：

1. `g.DB` 对象管理方式获取的是单例对象，整合了配置文件的管理功能，支持配置文件热更新。
2. `gdb.New` 是根据给定的数据库节点配置创建一个新的数据库对象(非单例)，无法使用配置文件。
3. `gdb.Instance` 是包原生单例管理方法，需要结合配置方法一起使用，通过分组名称(非必需)获取对应配置的数据库单例对象。
:::tip
有这么多对象获取方式原因在于 `GoFrame` 是一个模块化设计的框架，每个模块皆可单独使用。
:::
### `New` 创建数据库对象

```go
db, err := gdb.New(gdb.ConfigNode{
    Link: "mysql:root:12345678@tcp(127.0.0.1:3306)/test",
})
```

### 获取数据库对象单例

```go
// 获取默认配置的数据库对象(配置名称为"default")
db := g.DB()

// 获取配置分组名称为"user"的数据库对象
db := g.DB("user")

// 使用原生单例管理方法获取数据库对象单例
db, err := gdb.Instance()
db, err := gdb.Instance("user")
```

## 相关文档

## 目录导航

- **[ORM使用配置](https://goframe.org/docs/core/gdb-config.md)** (3 篇)：在GoFrame框架中进行ORM配置，为开发者提供详细的数据库配置指南，帮助用户更好地使用GoFrame进行数据存储管理。
- **[ORM链式操作(🔥重点🔥)](https://goframe.org/docs/core/gdb-chaining.md)** (32 篇)：GoFrame框架中gdb的链式操作方式，这是一种灵活且官方推荐的数据库操作方式。通过db.Model或tx.Model方法，可以基于数据表返回链式操作对象*Model，支持多种数据库操作，如Replace、Save、InsertGetI…
- [ORM方法操作(原生)](https://goframe.org/docs/core/gdb-funcs.md)：使用GoFrame框架进行原生SQL的ORM方法操作。详细讲解了通过方法操作来执行复杂SQL的方法，包括数据库查询、数据插入、更新、删除和批量操作的具体用法，同时提供了具体的代码示例。
- **[ORM事务处理](https://goframe.org/docs/core/gdb-transaction.md)** (7 篇)：使用GoFrame框架的ORM组件进行事务操作非常简便且安全，有两种方式：常规操作和闭包操作。常规操作通过Begin开启事务，返回一个事务接口gdb.TX，而闭包操作通过Transaction方法封装事务逻辑，并自动管理事务的关闭，支持嵌…
- **[ORM结果处理](https://goframe.org/docs/core/gdb-result.md)** (3 篇)：使用GoFrame框架中提供的功能进行ORM结果的处理，详细讲解了数据库结果的检索与转换过程，帮助开发者更高效地进行数据操作与管理，提升Web应用的开发效率。
- [ORM时区处理](https://goframe.org/docs/core/gdb-timezone.md)：在GoFrame框架中处理ORM操作中的时区问题，特别是使用MySQL数据库时的时区转换。我们讲解了如何通过设置loc参数来控制time.Time对象在提交到数据库时的时区处理，并提供了相关代码示例和配置建议，帮助开发者在处理数据库操作时…
- [ORM模型生成](https://goframe.org/docs/core/gdb-model-generating.md)：GoFrame框架提供了简单的ORM数据表模型自动生成功能，通过gf gen dao/model命令实现，适用于开发者快速生成数据库模型。具体使用方法可参考相关开发工具章节，优化开发效率。
- **[ORM分库分表](https://goframe.org/docs/core/gdb-sharding.md)** (3 篇)：GoFrame ORM分库分表功能提供了灵活高效的数据分片解决方案，支持自定义分库分表规则，轻松实现数据库水平扩展，解决大规模数据存储和高并发访问问题。
- **[ORM高级特性](https://goframe.org/docs/core/gdb-senior.md)** (11 篇)：GoFrame框架的ORM高级特性，主要包括数据库管理和操作的高级功能。这些特性能帮助开发者更高效地处理数据建模、优化查询性能以及简化数据操作流程，进而提高使用GoFrame框架进行开发的效率和质量。
- **[ORM接口开发](https://goframe.org/docs/core/gdb-interface.md)** (3 篇)：GoFrame框架中gdb模块的ORM接口开发，通过灵活的接口设计，开发者可以方便地自定义数据库操作实现。DB接口作为核心接口，提供了数据库连接创建、查询与执行等方法，而Driver接口则允许用户定义自己的驱动实现。详细的接口文档和方法说…
- [ORM上下文变量](https://goframe.org/docs/core/gdb-context.md)：在GoFrame框架中如何通过ORM支持自定义的上下文变量，以实现异步IO控制、链路跟踪、嵌套事务等功能。通过使用Ctx方法，开发者可以轻松传递自定义上下文变量，实现更复杂的请求控制和跟踪。文章提供了请求超时控制和模型上下文操作的具体示例…
- **[ORM最佳实践](https://goframe.org/docs/core/gdb-practice.md)** (4 篇)：使用GoFrame框架进行数据库操作的最佳实践。GoFrame提供了强大而灵活的数据库组件，支持各种复杂业务项目中的数据库操作。本文档中包含多个最佳实践案例，供开发者参考和学习，帮助您更高效地实现数据库操作。
- [ORM常见问题](https://goframe.org/docs/core/gdb-faq.md)：在使用GoFrame框架进行ORM操作时可能遇到的几种常见问题及其解决方案，包括数据库连接池过期导致的连接错误、update和insert操作不生效、无法找到数据库驱动、查询条件带有WHERE 0=1的问题以及MySQL表情存储乱码问题等…
