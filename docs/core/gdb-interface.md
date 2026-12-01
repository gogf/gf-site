---
title: "ORM接口开发"
url: "https://goframe.org/docs/core/gdb-interface"
markdown_url: "https://goframe.org/docs/core/gdb-interface.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "核心组件"
category: "核心组件 / 数据库ORM / ORM接口开发"
published: "2024-10-21"
updated: "2024-11-11"
description: "GoFrame框架中gdb模块的ORM接口开发，通过灵活的接口设计，开发者可以方便地自定义数据库操作实现。DB接口作为核心接口，提供了数据库连接创建、查询与执行等方法，而Driver接口则允许用户定义自己的驱动实现。详细的接口文档和方法说明将帮助您快速上手并进行二次开发。"
keywords: ["GoFrame", "GoFrame框架", "ORM接口", "gdb模块", "数据库操作", "接口设计", "Open方法", "Driver接口", "自定义实现", "SQL提交"]
---

# ORM接口开发

`gdb` 模块使用了非常灵活且扩展性强的接口设计，接口设计允许开发者可以非常方便地自定义实现和替换接口定义中的任何方法。

## `DB` 接口

接口文档： [https://pkg.go.dev/github.com/gogf/gf/v2/database/gdb#DB](https://pkg.go.dev/github.com/gogf/gf/v2/database/gdb#DB)

`DB` 接口是数据库操作的核心接口，也是我们通过 `ORM` 操作数据库时最常用的接口，这里主要对接口的几个重要方法做说明：

1. `Open` 方法用于创建特定的数据库连接对象，返回的是标准库的 `*sql.DB` 通用数据库对象。
2. `Do*` 系列方法的第一个参数 `link` 为 `Link` 接口对象，该对象在 `master-slave` 模式下可能是一个主节点对象，也可能是从节点对象，因此如果在继承的驱动对象实现中使用该 `link` 参数时，注意当前的运行模式。 `slave` 节点在大部分的数据库主从模式中往往是不可写的。
3. `HandleSqlBeforeCommit` 方法将会在每一条 `SQL` 提交给数据库服务端执行时被调用做一些提交前的回调处理。
4. 其他接口方法详见接口文档或者源码文件。

## `DB` 接口关系

![](https://goframe.org/markdown/1f5e48cc947e21dbed2745f69254935a.png)

`GoFrame ORM Relations`

## `Driver` 接口

接口文档： [https://pkg.go.dev/github.com/gogf/gf/v2/database/gdb#Driver](https://pkg.go.dev/github.com/gogf/gf/v2/database/gdb#Driver)

开发者自定义的驱动需要实现以下接口：

```go
// Driver is the interface for integrating sql drivers into package gdb.
type Driver interface {
    // New creates and returns a database object for specified database server.
    New(core *Core, node *ConfigNode) (DB, error)
}
```

其中的 `New` 方法用于根据 `Core` 数据库基础对象以及 `ConfigNode` 配置对象创建驱动对应的数据库操作对象，需要注意的是，返回的数据库对象需要实现 `DB` 接口。而数据库基础对象 `Core` 已经实现了 `DB` 接口，因此开发者只需要”继承” `Core` 对象，然后根据需要覆盖对应的接口实现方法即可。

## 相关文档

## 目录导航

- [ORM接口开发-回调处理](https://goframe.org/docs/core/gdb-interface-callback.md)：在使用GoFrame框架进行ORM接口开发时，通过自定义回调处理来对SQL语句进行日志记录或鉴权。通过实现并覆盖DoQuery、DoExec等接口方法，开发者可以注入自定义逻辑到默认实现中。示例中展示了如何自定义MySQL驱动以记录执行的…
- [ORM接口开发-驱动开发](https://goframe.org/docs/core/gdb-interface-driver.md)：在GoFrame框架中进行ORM接口开发，特别是数据库驱动的开发和注册。通过实现gdb模块的接口，可以新增GoFrame默认不支持的第三方数据库驱动或对已有支持的驱动进行定制化修改，实现上层业务操作的一致性。本文档提供了详细的步骤和示例代…
