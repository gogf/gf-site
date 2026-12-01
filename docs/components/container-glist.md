---
title: "链表类型-glist"
url: "https://goframe.org/docs/components/container-glist"
markdown_url: "https://goframe.org/docs/components/container-glist.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "组件列表"
category: "组件列表 / 数据结构 / 链表类型-glist"
published: "2024-10-21"
updated: "2026-01-27"
description: "GoFrame框架中的glist组件，支持并发安全的双向链表。glist提供了链表的数据结构和并发控制，v2.10版本新增泛型链表TList，提供类型安全的链表操作，适用于需要使用双向链表的场景，从而提高Go语言程序的开发效率和运行性能。"
keywords: ["GoFrame", "GoFrame框架", "链表", "双向链表", "并发安全", "glist", "组件", "Go语言", "编程", "数据结构", "泛型链表", "TList"]
---

# 链表类型-glist

## 基本介绍

带并发安全开关的双向列表。

**使用场景**：

双向链表。

**使用方式：**

```go
import "github.com/gogf/gf/v2/container/glist"
```

**接口文档**：

[https://pkg.go.dev/github.com/gogf/gf/v2/container/glist](https://pkg.go.dev/github.com/gogf/gf/v2/container/glist)

**泛型支持**：

从 `v2.10` 版本开始，`glist` 提供了泛型链表类型：
- `TList[T]`：泛型双向链表，提供类型安全的链表操作
- 支持高效的首尾插入、删除操作
- 推荐在新项目中使用泛型链表，享受编译时类型检查带来的安全性

## 相关文档

## 目录导航

- [链表类型-基本使用](https://goframe.org/docs/components/container-glist-example.md)：使用GoFrame框架中的glist容器进行链表操作，包括基本使用、链表遍历、元素入栈与出栈、插入与移动操作、串联与移除操作以及JSON序列化反序列化。v2.10版本新增泛型链表TList，提供类型安全的链表操作。示例代码展示了在非并发安…
- [链表类型-性能测试](https://goframe.org/docs/components/container-glist-benchmark.md)：在GoFrame框架下，链表(container/glist)的性能测试结果。通过一系列基准测试，包括PushBack、PushFront、Len、PopFront和PopBack，评估了链表操作的效率和性能，以帮助开发者优化代码性能。
