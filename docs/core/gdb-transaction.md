---
title: "ORM事务处理"
url: "https://goframe.org/docs/core/gdb-transaction"
markdown_url: "https://goframe.org/docs/core/gdb-transaction.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "核心组件"
category: "核心组件 / 数据库ORM / ORM事务处理"
published: "2024-10-21"
updated: "2024-11-08"
description: "使用GoFrame框架的ORM组件进行事务操作非常简便且安全，有两种方式：常规操作和闭包操作。常规操作通过Begin开启事务，返回一个事务接口gdb.TX，而闭包操作通过Transaction方法封装事务逻辑，并自动管理事务的关闭，支持嵌套事务，推荐使用闭包操作以确保事务安全。"
keywords: ["GoFrame", "GoFrame框架", "ORM事务", "事务处理", "闭包操作", "事务安全", "嵌套事务", "数据库", "事务接口", "Go开发"]
---

# ORM事务处理

使用 `GoFrame ORM` 组件进行事务操作非常简便、安全，可以通过两种操作方式来实现。

1. 常规操作：通过 `Begin` 开启事务之后会返回一个事务操作接口 `gdb.TX`，随后可以使用该接口进行如之前章节介绍的方法操作和链式操作。常规操作容易漏掉关闭事务，有一定的事务操作安全风险。
2. 闭包操作：通过 `Transaction` 闭包方法的形式来操作事务，所有的事务逻辑在闭包中实现，闭包结束后自动关闭事务保障事务操作安全。并且闭包操作支持非常便捷的 **嵌套事务**，嵌套事务在业务操作中透明无感知。
:::tip
我们推荐事务操作均统一采用 `Transaction` 闭包方式实现。
:::
接口文档： [https://pkg.go.dev/github.com/gogf/gf/v2/database/gdb#TX](https://pkg.go.dev/github.com/gogf/gf/v2/database/gdb#TX)

## 目录导航

- [ORM事务处理-常规操作](https://goframe.org/docs/core/gdb-transaction-basic.md)：在GoFrame框架中进行ORM事务处理的基础操作，包括如何使用Begin、Commit和Rollback方法来开启、提交和回滚事务。同时特别提示事务操作后需要及时关闭事务以避免资源泄露，建议使用Transaction闭包方法实现安全事务…
- [ORM事务处理-闭包操作](https://goframe.org/docs/core/gdb-transaction-closure.md)：在GoFrame框架中使用闭包操作进行ORM事务处理的优点，包括减少冗余代码、降低操作风险和简化嵌套事务，实现自动提交和回滚功能，并介绍了上下文参数在嵌套事务管理中的作用，确保事务处理的安全性和简便性。
- [ORM事务处理-嵌套事务](https://goframe.org/docs/core/gdb-transaction-nested.md)：使用GoFrame框架中的ORM功能来处理嵌套事务的问题。文章详细讲解了嵌套事务的基本原理、方法以及日志信息，同时给出了常规操作和闭包操作的示例，并指出可能出现的问题。最后提供了嵌套事务在工程中的参考示例，帮助开发者理解在实际项目中如何应…
- [ORM事务处理-事务传播](https://goframe.org/docs/core/gdb-transaction-propagation.md)：GoFrame ORM事务传播功能提供了灵活的事务管理机制，支持多种事务传播行为，满足复杂业务场景下的事务处理需求。
- [ORM事务处理-隔离级别](https://goframe.org/docs/core/gdb-transaction-isolation-level.md)：GoFrame ORM 事务隔离级别详解，包括基本概念、不同隔离级别的特点、优势与应用场景，以及在 GoFrame 中使用事务隔离级别的代码示例和实际应用案例。
- [ORM事务处理-只读模式](https://goframe.org/docs/core/gdb-transaction-readonly.md)：GoFrame ORM 事务只读模式详解，包括基本概念、优势、应用场景以及代码示例，帮助开发者提高数据库操作的安全性和性能。
