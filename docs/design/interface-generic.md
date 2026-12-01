---
title: "接口化与泛型设计"
url: "https://goframe.org/docs/design/interface-generic"
markdown_url: "https://goframe.org/docs/design/interface-generic.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "框架设计"
category: "框架设计"
published: "2024-10-21"
updated: "2026-02-11"
description: "介绍 GoFrame 框架的接口化与泛型设计理念，核心组件均采用接口化设计，允许使用者自定义实现替换底层接口，实现强大的灵活性和扩展性。通过 Adapter 模式实现组件接口层设计，提供多种默认实现供选择。泛型设计提高参数灵活性、简化使用复杂度，统一使用方式屏蔽底层影响，如 gsession 组件的 Storage 接口设计和数据类型转换。"
keywords: ["GoFrame", "接口化", "泛型设计", "框架组件", "灵活性", "扩展性", "Adapter", "gsession", "Storage实现", "数据类型转换"]
---

# 接口化与泛型设计

## 一、基本介绍

接口化是更高层次的抽象。框架组件的设计尽可能使用了接口化，而不是尽可能提供具体实现。接口化设计的最大的好处，是允许使用者自定义实现，来替换组件底层的接口层，以实现很强的灵活性和扩展性。

## 二、组件接口化

`GoFrame` 框架的核心组件均采用了接口化设计，举个例子，如下图展示了部分组件的接口化实现概览：

![](https://goframe.org/markdown/f7c64eb343963d83adee0800a7774045.png)

大部分的组件，使用了 `Adapter` 作为自身接口层的名字，通过 `SetAdapter` 方法来设置当前的接口实现，通过 `GetAdapter` 方法获取当前组件的接口实现对象。此外，为了提高易用性，组件都会提供一些默认的 `Adapter` 实现，可供使用者选择。拿 `gsession` 组件举例：

![](https://goframe.org/markdown/5b6e3ff29277e5e5bd32707d9a29bf4c.png)

底层接口采用了 `Storage` 进行定义，并提供了 `File/Memory/Redis/RedisHashTable` 四种实现供选择，默认实现为 `File`。

## 三、接口化与泛型

组件的接口化设计可扩展性是很高的，但是在具体落地的时候需要结合泛型来实现更灵活的使用。同样拿 `gsession` 组件举例，参数的返回均采用了泛型，在业务使用时根据需要再转换为对应的数据类型。

### 提高参数灵活性、简化使用复杂度

在不使用泛型的情况下，我们的接口要么提供各种类型的方法、要么使用 `interface{}` 类型返回，使用的复杂度都比较高。统一通过泛型的数据类型返回，使得参数类型更加灵活，极大地降低了使用复杂度。

![](https://goframe.org/markdown/b8a2950b795cf7cb987cbfa7a305ff72.png)

泛型支持转换为各种类型：

![](https://goframe.org/markdown/76fcb2211bfb4d98a88bdb9d1288b574.png)

根据业务场景需要转换为对应的数据类型。类型转换使用了框架统一的类型转换组件，底层会优先使用断言进行类型识别，以保证转换的效率。

![](https://goframe.org/markdown/4605ec6822024dd52fe79ea75d6497d9.png)

### 统一使用方式、屏蔽底层影响

针对于一些复杂类型的接口化场景，接口的底层实现上可能会存在外部存储的情况、更会产生序列化/反序列化操作，可能会改变/丢失数据类型。使用泛型将能够通过统一的使用方式屏蔽底层实现的影响。例如以下示例，无论底层 `Session` 实现如何变化，上层使用均通过泛型的 `Scan` 方法转换为目标对象。

![](https://goframe.org/markdown/de4f942e624d5e30a40f7d9d087c35fc.png)

## 四、注意事项

虽然框架提供了泛型设计，但是并不推荐在业务中广泛使用泛型。业务层的数据结构设计，包括接口和业务模型数据结构，应当是准确的、确定的。
