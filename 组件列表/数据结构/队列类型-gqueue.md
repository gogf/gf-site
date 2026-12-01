---
title: "队列类型-gqueue"
url: "https://goframe.org/组件列表/数据结构/队列类型-gqueue"
markdown_url: "https://goframe.org/组件列表/数据结构/队列类型-gqueue.md"
locale: "zh-Hans"
version: "2.3.x"
section: "文档"
category: "文档"
published: "2024-10-31"
updated: "2024-10-31"
description: "基本介绍"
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
