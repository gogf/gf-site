---
title: "数据结构"
url: "https://goframe.org/docs/components/container"
markdown_url: "https://goframe.org/docs/components/container.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "组件列表"
category: "组件列表 / 数据结构"
published: "2024-11-04"
updated: "2026-12-18"
description: "全面概览GoFrame框架container数据结构模块下的全部10个子包（garray、glist、gmap、gpool、gqueue、gring、gset、gtree、gtype、gvar），提供适用场景、并发安全safe开关约定、v2.10+编译期泛型类型名与约束对照表、NilChecker支持范围、运行时动态变量gvar.Var与编译期泛型容器的选型指南以及gring废弃替代建议。"
keywords: ["数据结构", "GoFrame", "GoFrame框架", "容器组件", "container", "garray", "glist", "gmap", "gpool", "gqueue", "gring", "gset", "gtree", "gtype", "gvar", "泛型容器", "NilChecker", "并发安全"]
---

# 数据结构

## 概览

`GoFrame` 的 `container` 模块提供了 10 个开箱即用的基础数据结构与并发容器子包，覆盖数组、字典、链表、集合、树、队列、对象池、并发安全原子类型与通用动态变量。

从 **`v2.10`** 起，大部分容器均已新增编译期**泛型类型**，与传统非泛型类型共存并共享底层实现。推荐在新项目中优先使用泛型容器，以获得编译期类型检查、零类型断言与更好的 IDE 补全体验。

## 10 个子包全景对比

| 子包 | 文档入口 | 传统类型 | `v2.10+` 泛型类型与约束 | 并发安全约定 | `NilChecker` 支持 | 典型适用场景 |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `garray` | [数组类型-garray](https://goframe.org/docs/components/container-garray) | `Array`、`IntArray`、`StrArray`、`Sorted*Array` | `TArray[T comparable]`<br />`SortedTArray[T comparable]` | 可选 `safe ...bool`（默认 `false`） | 不支持（提供 `FilterNil`） | 动态切片操作、自动排序列表、去重、栈/双端出栈、随机抽样 |
| `gmap` | [字典类型-gmap](https://goframe.org/docs/components/container-gmap) | `Map`/`AnyAnyMap`、`StrAnyMap`、`IntIntMap`、`ListMap`、`TreeMap` 等 | `KVMap[K comparable, V any]`<br />`ListKVMap[K comparable, V any]`<br />`TreeKVMap[K comparable, V any]` | 可选 `safe ...bool`（默认 `false`） | **支持**（`KVMap` / `ListKVMap` / `TreeKVMap`） | 高频 KV 存取、按插入顺序遍历（`ListKVMap`）、按键排序遍历（`TreeKVMap`） |
| `glist` | [链表类型-glist](https://goframe.org/docs/components/container-glist) | `List`、`Element` | `TList[T any]`<br />`TElement[T any]` | 可选 `safe ...bool`（默认 `false`） | 不支持 | 频繁首尾或中间节点插入/删除的双向链表、LRU 底层结构 |
| `gset` | [集合类型-gset](https://goframe.org/docs/components/container-gset) | `Set`、`IntSet`、`StrSet` | `TSet[T comparable]` | 可选 `safe ...bool`（默认 `false`） | **支持**（`TSet`） | 去重集合、交集/并集/差集/子集运算 |
| `gtype` | [安全类型-gtype](https://goframe.org/docs/components/container-gtype) | `Bool`、`Int`/`Int32`/`Int64`、`Uint*`、`Float*`、`Byte`/`Bytes`、`String`、`Any`/`Interface` | 无（按基础类型提供原子封装） | **始终并发安全**（基于 `sync/atomic`） | 不适用 | 并发计数器、状态开关、无锁原子配置引用替换 |
| `gvar` | [泛型类型-gvar](https://goframe.org/docs/components/container-gvar) | `Var`、`Vars` | 无（运行时动态类型容器） | 可选 `safe ...bool`（默认 `false`） | 不适用 | 配置值、查询字段、弱类型 JSON/HTTP 参数的动态读取与类型转换 |
| `gtree` | [树形类型-gtree](https://goframe.org/docs/components/container-gtree) | `RedBlackTree`、`AVLTree`、`BTree` | `RedBlackKVTree[K comparable, V any]`<br />`AVLKVTree[K comparable, V any]`<br />`BKVTree[K comparable, V any]` | 可选 `safe ...bool`（默认 `false`） | **支持**（全部三种泛型树） | 有序键值存储、范围/上下界查找（`Floor`/`Ceiling`）、红黑树原子 `PopLeft`/`PopRight` 优先级队列 |
| `gpool` | [对象复用-gpool](https://goframe.org/docs/components/container-gpool) | `Pool`、`NewFunc`、`ExpireFunc` | `TPool[T any]`<br />`TPoolNewFunc[T any]`<br />`TPoolExpireFunc[T any]` | **始终并发安全** | 不支持 | 带 TTL 过期回收与自定义创建/销毁回调的连接池、客户端/缓冲区复用 |
| `gqueue` | [队列类型-gqueue](https://goframe.org/docs/components/container-gqueue) | `Queue` | `TQueue[T any]` | **始终并发安全** | 不支持 | 生产者-消费者 FIFO 队列，支持无界动态扩容与有界高性能静态缓冲 |
| `gring` | [并发安全环-gring](https://goframe.org/docs/components/container-gring) | `Ring`（**Deprecated**） | `TRing[T any]`（包已标记 **Deprecated**） | 可选 `safe ...bool`（默认 `false`） | 不支持 | 环形缓冲/循环链表（已废弃，不推荐新项目使用） |

:::warning `gring` 包已标记 `Deprecated`
`container/gring` 在源码中已标记为 `Deprecated`（废弃），保留仅用于存量项目兼容。新项目如需环形或队列能力，请优先选用标准库 `container/ring`、双向链表 `glist.TList[T]` 或并发队列 `gqueue.TQueue[T]`。
:::

## 核心设计与选型要点

### 1. 并发安全开关 `safe ...bool` 约定

- `garray`、`gmap`、`glist`、`gset`、`gtree`、`gvar`、`gring` 均遵循统一的并发安全开关约定：构造函数最后一个可选参数为 `safe ...bool`，**默认值为 `false`**（无锁，单协程场景零额外开销）；传入 `true` 后启用内部读写锁或原子包装实现并发安全。开关在初始化时确定，创建后不可动态更改。
- `gtype`、`gpool`、`gqueue` 为天生面向并发场景设计的组件，**始终并发安全**，无需传入 `safe` 参数。

### 2. 编译期泛型容器 vs 运行时动态变量 `gvar.Var`

文档中 `gvar` 历史上被称为“泛型类型（运行时动态泛型）”，与 Go 1.18+ 引入、GoFrame `v2.10+` 提供的**编译期泛型容器**定位完全不同，选型时建议按以下原则区分：

- **选择编译期泛型容器（`TArray`、`KVMap`、`TList`、`TSet`、`*KVTree`、`TPool`、`TQueue`）**：
  - 数据元素或键值类型在编译期已知。
  - 追求强类型约束、消除 `any` 装箱与运行时类型断言、获得更优性能与 IDE 静态检查。
- **选择运行时动态变量（`gvar.Var`）**：
  - 数据来源本身类型动态或不固定（例如配置项、数据库动态查询结果、外部 JSON/表单字段）。
  - 需要便捷调用 `.Int()`、`.String()`、`.Bool()`、`.Time()`、`.Struct(&dst)` 等丰富的链式类型转换能力。

### 3. 泛型容器中的 `typed nil` 与 `NilChecker`

在支持键值或集合判空的泛型容器（`gmap.KVMap`、`gmap.ListKVMap`、`gmap.TreeKVMap`、`gset.TSet`、`gtree.RedBlackKVTree`、`gtree.AVLKVTree`、`gtree.BKVTree`）中，默认通过 `empty.IsNil` 自动识别 `typed nil`，避免将空指针等无效值误写入缓存；同时支持通过 `New*WithChecker*` 构造函数或 `SetNilChecker` 方法注册强类型判定函数，以消除热路径反射开销或实现业务级无效对象过滤。

完整导出符号矩阵与各容器触发边界，请参阅专题文档：[泛型容器-NilChecker与typed nil](https://goframe.org/docs/components/container-generic-nil-checker)。

## 组件列表

## 目录导航

- **[字典类型-gmap](https://goframe.org/docs/components/container-gmap.md)** (4 篇)：介绍GoFrame框架中gmap字典类型容器的设计与选型指南，涵盖传统HashMap（AnyAnyMap）、ListMap、TreeMap以及v2.10+泛型映射KVMap[K comparable, V any]、ListKVMap与T…
- **[数组类型-garray](https://goframe.org/docs/components/container-garray.md)** (3 篇)：全面介绍GoFrame框架garray数组类型模块的功能与选型指南。garray提供并发安全开关控制的普通数组与排序数组，支持数据项唯一性矫正与丰富的切片操作方法。除传统的Array、IntArray、StrArray及Sorted*Ar…
- **[集合类型-gset](https://goframe.org/docs/components/container-gset.md)** (4 篇)：介绍GoFrame框架中的集合类型gset，提供不可重复元素集合及可选并发安全开关。涵盖传统内置集合Set、IntSet、StrSet以及v2.10+泛型集合TSet[T comparable]，同时说明NewTSetFrom、NewTS…
- **[链表类型-glist](https://goframe.org/docs/components/container-glist.md)** (4 篇)：介绍GoFrame框架container/glist并发安全双向链表组件，包含传统List/Element与v2.10+新增的原生泛型链表TList[T]及节点类型TElement[T]，明确说明泛型构造函数glist.NewT与glis…
- **[泛型类型-gvar](https://goframe.org/docs/components/container-gvar.md)** (4 篇)：GoFrame框架中的container/gvar组件提供运行时动态万能变量gvar.Var及切片包装类型gvar.Vars，底层封装any与gconv动态类型转换能力，支持并发安全开关，适用于不固定数据结构或频繁类型转换场景，并明确区分…
- **[安全类型-gtype](https://goframe.org/docs/components/container-gtype.md)** (4 篇)：GoFrame框架中的并发安全基本类型组件gtype，基于sync/atomic原子操作实现，提供Any、Interface、Bool、Byte、Bytes、Float32、Float64、Int、Int32、Int64、String、U…
- **[队列类型-gqueue](https://goframe.org/docs/components/container-gqueue.md)** (3 篇)：GoFrame框架中的动态/定长并发安全队列组件gqueue，支持无限容量的动态队列与基于channel的高性能静态定长队列，适用于多goroutine间的FIFO数据通信。v2.10起提供编译期类型安全的泛型队列TQueue[T]及导出…
- **[树形类型-gtree](https://goframe.org/docs/components/container-gtree.md)** (3 篇)：全面介绍GoFrame框架gtree树形容器组件，涵盖传统非泛型与v2.10+编译期泛型树形数据结构：红黑树（RedBlackTree/RedBlackKVTree）、高度平衡树（AVLTree/AVLKVTree）及B树（BTree/B…
- **[对象复用-gpool](https://goframe.org/docs/components/container-gpool.md)** (3 篇)：详细介绍GoFrame框架并发安全对象复用池container/gpool的核心特性、使用场景、v2.10+泛型对象池TPool[T]及导出函数类型与常用方法，完整说明ttl等于0、小于0与大于0三种过期语义，并对比gpool与标准库sy…
- **[并发安全环-gring](https://goframe.org/docs/components/container-gring.md)** (3 篇)：介绍GoFrame框架container/gring并发安全环组件的特性、使用场景与v2.10+泛型类型TRing[T]。需特别注意：整个gring包及传统类型Ring与构造函数New在源码中均已标记为Deprecated不再维护，文档同…
- [泛型容器-NilChecker与typed nil](https://goframe.org/docs/components/container-generic-nil-checker.md)：深入解析GoFrame v2.10+泛型容器（gmap、gset、gtree）中的typed nil默认识别机制与NilChecker自定义空值判定器，详述empty.IsNil默认反射回退行为、自定义NilChecker消除反射开销与实…
