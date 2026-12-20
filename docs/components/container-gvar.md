---
title: "泛型类型-gvar"
url: "https://goframe.org/docs/components/container-gvar"
markdown_url: "https://goframe.org/docs/components/container-gvar.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "组件列表"
category: "组件列表 / 数据结构 / 泛型类型-gvar"
published: "2024-10-21"
updated: "2026-12-18"
description: "GoFrame框架中的container/gvar组件提供运行时动态万能变量gvar.Var及切片包装类型gvar.Vars，底层封装any与gconv动态类型转换能力，支持并发安全开关，适用于不固定数据结构或频繁类型转换场景，并明确区分其与Go编译期泛型及v2.10+泛型容器的适用边界。"
keywords: ["GoFrame", "GoFrame框架", "gvar", "gvar.Var", "gvar.Vars", "g.Var", "运行时动态类型", "万能变量", "泛型类型", "运行时泛型", "并发安全", "数据类型转换", "any", "gconv", "开发效率"]
---

# 泛型类型-gvar

![](https://goframe.org/markdown/cd9ed75865d6b5efe704f58156a42fa4.png)

## 基本介绍

`gvar.Var` 是 `GoFrame` 提供的**运行时动态万能变量**（历史上也常称为“运行时泛型”），它底层封装了 `any` 值并内置丰富的动态类型转换能力（基于 `gconv`），以较小的运行时开销提高开发便捷性与研发效率，可作为 `any` 类型的增强替代方案，同时支持并发安全开关。

:::info 与编译期泛型的区别
从 Go 1.18 起 Go 语言已引入原生**编译期泛型**，`GoFrame v2.10+` 也全面提供了编译期类型安全的泛型容器（如 `garray.TArray[T]`、`gmap.KVMap[K, V]`、`glist.TList[T]`、`gset.TSet[T]`、`gqueue.TQueue[T]` 等）。请务必区分两者的定位：
- **`gvar.Var`（运行时动态变量）**：在运行时封装任意类型 `any` 并支持按需动态转换，适合数据格式不固定、异构字段解析或需要频繁跨类型转换的场景（如配置读取、JSON/Redis/数据库动态值读取）。
- **编译期泛型容器（`TArray`、`KVMap` 等）**：在编译期锁定元素类型，零类型断言且无反射开销；只要集合元素类型在编译期确定，**应优先选用编译期泛型容器**。
:::

## 核心类型

`gvar` 包主要导出以下两个核心数据类型：

1. **`gvar.Var`**（别名 `g.Var`）：单个运行时动态万能变量，支持基础类型、时间、切片、`Map`、`Struct` 转换、`JSON` 编解码与类型判断，可通过 `gvar.New(value, safe...)` 或 `g.NewVar(value, safe...)` 创建。
2. **`gvar.Vars`**（`type Vars []*Var`）：`*gvar.Var` 的切片包装类型，内置 16 个批量转换与结构体映射方法（如 `Strings()`、`Ints()`、`Int64s()`、`Bools()`、`Float64s()`、`Interfaces()`、`Scan()` 等）。在框架内部被广泛使用，例如 `gdb.Array` 即为 `gvar.Vars` 的类型别名，`gredis` 的多值返回命令（如 `HMGet`、`LRange`、`SMembers`）也直接返回 `gvar.Vars`。

**使用场景**：

需要使用 `any` 的场景、数据格式不固定的异构数据，或者需要对动态变量进行频繁数据类型转换的场景。更多业务建模选型约束请参阅 [泛型类型-注意事项](https://goframe.org/docs/components/container-gvar-notice)，完整方法列表请参阅 [泛型类型-方法介绍](https://goframe.org/docs/components/container-gvar-funcs)。

**使用方式**：

```go
import "github.com/gogf/gf/v2/container/gvar"
```

**接口文档**：

[https://pkg.go.dev/github.com/gogf/gf/v2/container/gvar](https://pkg.go.dev/github.com/gogf/gf/v2/container/gvar)

## 相关文档

## 目录导航

- [泛型类型-基本使用](https://goframe.org/docs/components/container-gvar-example.md)：在使用GoFrame框架时，利用gvar.Var容器进行泛型类型的基本使用，包括基本类型转换和slice转换。还展示了如何实现JSON格式的数据序列化和反序列化操作，借助GoFrame框架提供的接口，用户能够轻松操作复杂数据结构，实现高效…
- [泛型类型-方法介绍](https://goframe.org/docs/components/container-gvar-funcs.md)：全面梳理GoFrame v2.10.6中container/gvar组件的全部导出类型与方法，涵盖gvar.Var的创建读写与深浅拷贝（Copy/Clone/DeepCopy）、完整数值与切片转换（Int8-64/Uint8-64/Boo…
- [泛型类型-注意事项](https://goframe.org/docs/components/container-gvar-notice.md)：说明使用GoFrame框架中gvar.Var运行时动态万能变量的注意事项。尽管gvar.Var提高了动态数据处理的简便性，但在业务模型中滥用会掩盖真实静态类型、削弱编译期检查，影响长期维护；建议将其用于基础组件或动态异构字段，而确定类型的…
