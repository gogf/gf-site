---
title: "并发安全环-gring"
url: "https://goframe.org/docs/components/container-gring"
markdown_url: "https://goframe.org/docs/components/container-gring.md"
locale: "zh-Hans"
version: "2.7.x"
section: "文档"
category: "文档"
published: "2024-11-13"
updated: "2024-11-13"
description: "GoFrame框架中并发安全环结构gring的使用方法。该数据结构适用于需要固定大小的场景，如并发锁控制和缓冲区控制。文章提供了Gring的基本介绍，使用场景和方式，并给出了相关接口文档和链接。"
keywords: ["GoFrame", "GoFrame框架", "并发安全", "环结构", "ring", "循环双向链表", "缓冲区控制", "并发锁", "gring", "链式操作"]
---

# 并发安全环-gring

## 基本介绍

支持并发安全开关的环结构，循环双向链表。

**使用场景**：

`ring` 这种数据结构在底层开发中用得比较多一些，如：并发锁控制、缓冲区控制。 `ring` 的特点在于，其必须有固定的大小，当不停地往 `ring` 中追加写数据时，如果数据大小超过容量大小，新值将会将旧值覆盖。

**使用方式**：

```go
import "github.com/gogf/gf/v2/container/gring"
```

**接口文档**：

[https://pkg.go.dev/github.com/gogf/gf/v2/container/gring](https://pkg.go.dev/github.com/gogf/gf/v2/container/gring)

> `gring` 支持链式操作。

## 相关文档

## 目录导航

- [并发安全环-基本使用](https://goframe.org/docs/components/container-gring-example.md)：使用GoFrame框架中的gring包来模拟约瑟夫问题，这是一个著名的数学和程序设计问题。通过环形数据结构来管理玩家的生存状态，演示报数淘汰的过程。示例代码详细展示了如何在Go环境中实现并发和非并发安全的环形缓冲机制，为了解决类似问题提供…
- [并发安全环-方法介绍](https://goframe.org/docs/components/container-gring-funcs.md)：GoFrame框架中并发安全环的数据结构的多种方法，并提供了详细的说明和代码示例。通过这些方法，用户能够创建和操作环形结构，实现对元素的安全读写、遍历及操作。这些功能在并发环境中尤其重要，便于开发者高效管理数据。
