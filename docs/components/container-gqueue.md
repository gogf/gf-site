---
title: "队列类型-gqueue"
url: "https://goframe.org/docs/components/container-gqueue"
markdown_url: "https://goframe.org/docs/components/container-gqueue.md"
locale: "zh-Hans"
version: "2.7.x"
section: "文档"
category: "文档"
published: "2024-11-13"
updated: "2024-11-13"
description: "GoFrame框架中的动态大小并发安全队列gqueue，其支持固定和动态大小队列的功能，与标准库的channel效率相当。gqueue特别适合于多goroutine之间的数据通信，并为开发者提供了简便且强大的并发处理能力。"
keywords: ["GoFrame", "GoFrame框架", "gqueue", "队列", "并发安全", "动态队列", "固定队列", "goroutine", "数据通信", "Go语言"]
---

# 队列类型-gqueue

## 基本介绍

动态大小的并发安全队列。同时， `gqueue` 也支持固定队列大小，固定队列大小时队列效率和标准库的 `channel` 无异。

**使用场景**：

该队列是并发安全的，常用于多 `goroutine` 数据通信且支持动态队列大小的场景。

**使用方式**：

```go
import "github.com/gogf/gf/v2/container/gqueue"
```

**接口文档**：

[https://pkg.go.dev/github.com/gogf/gf/v2/container/gqueue](https://pkg.go.dev/github.com/gogf/gf/v2/container/gqueue)

## 相关文档

## 目录导航

- [队列类型-基本使用](https://goframe.org/docs/components/container-gqueue-example.md)：使用GoFrame框架中的gqueue组件进行基本的队列操作，包括元素的入队和出队、队列长度的获取以及队列的关闭。详细演示了通过Push和Pop方法管理队列元素，并展示了队列与glist链表的关系，确保在GoFrame框架下高效构建并发安…
- [队列类型-性能测试](https://goframe.org/docs/components/container-gqueue-benchmark.md)：在GoFrame框架中gqueue与标准库channel的性能测试。通过基准测试展示了gqueue在动态存储和弹性容量上的优势，相对于channel的固定内存分配和容量限制，gqueue在创建效率和灵活性表现更佳。
