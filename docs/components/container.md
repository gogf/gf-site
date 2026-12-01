---
title: "数据结构"
url: "https://goframe.org/docs/components/container"
markdown_url: "https://goframe.org/docs/components/container.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "组件列表"
category: "组件列表 / 数据结构"
published: "2024-11-04"
updated: "2024-11-11"
description: "在GoFrame框架中如何创建和管理数据结构。通过容器组件，用户可以高效地组织和优化项目的代码结构。同时，我们提供了详尽的开发指南，帮助开发者更好地理解和使用GoFrame框架的强大功能。"
keywords: ["数据结构", "GoFrame", "GoFrame框架", "容器组件", "网页组件", "开发指南", "项目结构", "代码结构", "编程框架", "技术文档"]
---

# 数据结构

## 目录导航

- **[字典类型-gmap](https://goframe.org/docs/components/container-gmap.md)** (4 篇)：在GoFrame框架中使用gmap字典类型的基本方法和注意事项。gmap模块提供了多种并发安全的map数据结构选项，包括HashMap、TreeMap和ListMap。适用于在Go应用程序中任何涉及并发访问和哈希表操作的场景，并详细描述了…
- **[数组类型-garray](https://goframe.org/docs/components/container-garray.md)** (3 篇)：全面介绍`GoFrame`框架`garray`数组类型模块的功能和用法。`garray`提供并发安全的数组容器，支持普通数组和排序数组，提供数据项唯一性矫正功能。支持`int`/`string`/`interface{}`三种数据类型，普…
- **[集合类型-gset](https://goframe.org/docs/components/container-gset.md)** (4 篇)：GoFrame框架中的集合类型gset，其特点是不重复元素集合，支持任意类型的元素。gset提供了并发安全的选项，是一种高效的集合操作工具，适合在Go语言中应用。v2.10版本新增泛型集合TSet，提供类型安全的集合操作。提供了详细的使用…
- **[链表类型-glist](https://goframe.org/docs/components/container-glist.md)** (3 篇)：GoFrame框架中的glist组件，支持并发安全的双向链表。glist提供了链表的数据结构和并发控制，v2.10版本新增泛型链表TList，提供类型安全的链表操作，适用于需要使用双向链表的场景，从而提高Go语言程序的开发效率和运行性能。
- **[泛型类型-gvar](https://goframe.org/docs/components/container-gvar.md)** (4 篇)：GoFrame框架中的gvar类型，它是一种运行时泛型实现，旨在提高开发便捷性和效率。gvar支持内置数据类型转换，并可作为interface{}的替代类型，其与并发安全特性使其在需要频繁数据转换的场景下表现出色。此外，还介绍了gvar类…
- **[安全类型-gtype](https://goframe.org/docs/components/container-gtype.md)** (3 篇)：GoFrame框架中的安全类型gtype，适用于任何需要并发安全的场景。通过提供对最常用基本数据类型的并发安全支持，gtype具备比互斥锁更高的性能，使用atomic原子操作简化并发控制，方便开发者在复杂场景下进行高效的并发编程。
- **[队列类型-gqueue](https://goframe.org/docs/components/container-gqueue.md)** (3 篇)：GoFrame框架中的动态大小并发安全队列gqueue，其支持固定和动态大小队列的功能，与标准库的channel效率相当。v2.10版本新增泛型队列TQueue，提供类型安全的队列操作。gqueue特别适合于多goroutine之间的数据…
- **[树形类型-gtree](https://goframe.org/docs/components/container-gtree.md)** (3 篇)：该文档介绍了GoFrame框架提供的树形容器组件，包括RedBlackTree、AVLTree和BTree等数据结构。树形容器支持并发安全和有序遍历，适合处理大数据量的存储需求。通过GoFrame框架，开发者可以高效地实现关联数组、排序键…
- **[对象复用-gpool](https://goframe.org/docs/components/container-gpool.md)** (2 篇)：GoFrame框架中的对象复用池gpool的基本功能和使用场景，包括提供对象缓存复用、过期时间、创建和销毁方法的定义。gpool设计与sync.Pool的区别在于对过期时间的支持和GC压力缓解功能的不同，是并发安全的。
- **[并发安全环-gring](https://goframe.org/docs/components/container-gring.md)** (3 篇)：GoFrame框架中的并发安全环gring的基本功能和使用场景，包括环形队列、循环双向链表等特性。gring在底层开发中用于并发锁控制、缓冲区控制等场景，支持固定大小的环形结构，当数据超过容量时新值将覆盖旧值。
