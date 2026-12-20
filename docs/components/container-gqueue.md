---
title: "队列类型-gqueue"
url: "https://goframe.org/docs/components/container-gqueue"
markdown_url: "https://goframe.org/docs/components/container-gqueue.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "组件列表"
category: "组件列表 / 数据结构 / 队列类型-gqueue"
published: "2024-10-21"
updated: "2026-12-18"
description: "GoFrame框架中的动态/定长并发安全队列组件gqueue，支持无限容量的动态队列与基于channel的高性能静态定长队列，适用于多goroutine间的FIFO数据通信。v2.10起提供编译期类型安全的泛型队列TQueue[T]及导出通道C，帮助开发者构建高效可靠的并发程序。"
keywords: ["GoFrame", "GoFrame框架", "gqueue", "队列", "并发安全", "动态队列", "固定队列", "定长队列", "goroutine", "数据通信", "Go语言", "泛型队列", "TQueue", "NewTQueue", "FIFO", "channel"]
---

# 队列类型-gqueue

## 基本介绍

`gqueue` 提供并发安全的先进先出（`FIFO`）队列，同时支持**动态无限容量**和**静态固定容量**两种模式。当指定固定队列容量时，其底层直接使用带缓冲的 `channel`，读写性能与标准库 `channel` 相当。

**使用场景**：

该队列是并发安全的，常用于多 `goroutine` 之间的数据通信，尤其是需要动态队列大小或结合 `select` 进行多路复用读取的场景。

**使用方式**：

```go
import "github.com/gogf/gf/v2/container/gqueue"
```

**接口文档**：

[https://pkg.go.dev/github.com/gogf/gf/v2/container/gqueue](https://pkg.go.dev/github.com/gogf/gf/v2/container/gqueue)

## 泛型队列与工作模式

从 `v2.10` 版本开始，`gqueue` 提供了编译期类型安全的泛型队列 `TQueue[T]`，原有的 `Queue` 类型在底层已封装为 `*TQueue[any]` 以保持向后兼容。

- **构造函数**：`NewTQueue[T any](limit ...int) *TQueue[T]`（传统类型为 `New(limit ...int) *Queue`），通过可选参数 `limit` 切换两种工作模式：
  - **动态无限容量模式**（默认，不传 `limit` 或 `limit <= 0`）：底层由并发安全双向链表 `glist.TList[T]` 与带缓冲通道 `C`（默认缓冲区大小为 `10000`）配合异步同步协程实现。写入数据不会因队列满而阻塞，创建开销极小且支持容量动态增长。
  - **静态定长模式**（传入 `limit > 0`）：底层直接使用容量为 `limit` 的标准库带缓冲通道 `make(chan T, limit)`，无额外异步同步开销，性能与标准库 `channel` 相当；当队列写满时继续 `Push` 会阻塞，直到有消费者读取元素。
- **导出通道字段 `C chan T`**：`TQueue[T]`（以及 `Queue`）直接导出了用于数据读取的底层通道字段 `C`，消费端除了调用 `Pop()` 阻塞读取外，还可直接通过 `<-q.C`、`for v := range q.C` 或配合 `select` 实现超时控制、多路复用及队列关闭检测。
- **选型建议**：推荐在新项目中优先使用泛型队列 `TQueue[T]`，在编译期即可获得严格的类型安全保障，避免运行时类型断言开销与错误。

## 相关文档

## 目录导航

- [队列类型-基本使用](https://goframe.org/docs/components/container-gqueue-example.md)：详细介绍GoFrame框架中gqueue队列组件的基本使用，包含v2.10新增泛型队列TQueue[T]的基本入队出队、生产者-消费者模式及关闭检测，以及传统Queue类型的Queue.Pop、Queue.C、队列长度获取与队列关闭示例，…
- [队列类型-性能测试](https://goframe.org/docs/components/container-gqueue-benchmark.md)：在GoFrame框架中gqueue与标准库channel的性能测试。通过基准测试展示了gqueue在动态存储和弹性容量上的优势，相对于channel的固定内存分配和容量限制，gqueue在创建效率和灵活性表现更佳。
