---
title: "通用编解码-gjson"
url: "https://goframe.org/docs/components/encoding-gjson"
markdown_url: "https://goframe.org/docs/components/encoding-gjson.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "组件列表"
category: "组件列表 / 编码解码 / 通用编解码-gjson"
published: "2024-10-21"
updated: "2024-11-11"
description: "GoFrame框架中的gjson模块，它提供了强大的数据编码和解析功能，支持多种数据格式的相互转换，包括JSON、XML、INI、YAML、TOML等。gjson模块特别适合需要进行数据层级检索和动态创建或修改数据对象的场景，同时它还支持运行时的数据修改功能，是构建网站时的理想选择。"
keywords: ["GoFrame", "GoFrame框架", "gjson", "数据编码", "数据解析", "数据格式转换", "JSON", "XML", "动态创建", "数据层级检索"]
---

# 通用编解码-gjson

`gjson` 模块实现了强大的数据编码/解析功能，支持数据层级检索、动态创建修改 `Json` 对象，并支持常见数据格式的解析和转换等特点。

特点：

1. 支持数据层级检索；
2. 支持运行时数据修改；
3. 支持动态创建层级数据结构，并转换为支持的数据格式；
4. 支持 `JSON`、 `XML`、 `INI`、 `YAML/YML`、 `TOML`、 `PROPERTIES`、 `Struct` 数据格式相互转换；
:::info
需要注意 `gjson` 包支持多种数据格式的读取、写入和转换，不仅仅针对 `json` 格式。
:::
## **使用方式**：

```go
import "github.com/gogf/gf/v2/encoding/gjson"
```

**接口文档**：

[https://pkg.go.dev/github.com/gogf/gf/v2/encoding/gjson](https://pkg.go.dev/github.com/gogf/gf/v2/encoding/gjson)

## 相关文档

## 目录导航

- [通用编解码-对象创建](https://goframe.org/docs/components/encoding-gjson-creation.md)：详细介绍如何在 GoFrame 框架中使用 encoding/gjson 模块创建和加载 Json 对象。涵盖 New、NewWithTag、NewWithOptions 等内存创建方式，以及推荐使用的 LoadPath、LoadWith…
- [通用编解码-层级访问](https://goframe.org/docs/components/encoding-gjson-nested-visiting.md)：详细介绍在 GoFrame 框架中使用 gjson 进行数据层级访问的完整用法，包括基于默认分隔符与自定义分隔符检索未知数据结构、通过 SetViolenceCheck 处理键名自带分隔符的冲突场景，以及切片下标访问的非负整数边界约束与…
- [通用编解码-Struct转换](https://goframe.org/docs/components/encoding-gjson-struct-converting.md)：介绍如何在 GoFrame 框架中使用 gjson 的 Scan 方法将 Json 对象或其子节点内容转换为目标结构体或结构体切片。详细说明 Scan 方法签名、自动区分单对象与切片映射的机制、可选字段映射参数 mapping，以及整对象…
- [通用编解码-动态创建修改](https://goframe.org/docs/components/encoding-gjson-dynamic-creating-and-editing.md)：详细介绍在 GoFrame 框架中使用 gjson 动态创建、修改和删除层级数据结构的完整方法。通过 runnable 示例展示 Set/MustSet 动态构建对象与数组、Append/MustAppend 追加切片元素，并重点辨析…
- [通用编解码-数据格式转换](https://goframe.org/docs/components/encoding-gjson-format-converting.md)：详细介绍在 GoFrame 框架中使用 gjson 进行多数据格式相互转换的方法与示例，支持 JSON、XML、YAML/YML、TOML、INI、Properties 以及 Struct 之间的灵活互转。涵盖各类 To* 与…
- [通用编解码-方法介绍](https://goframe.org/docs/components/encoding-gjson-funcs.md)：全面介绍 GoFrame 框架 encoding/gjson 模块的所有公开类型、常量、函数及 Json 对象方法，涵盖 Options 与 ContentType 定义、New*/Load* 对象创建（含 LoadPath、LoadWi…
- [通用编解码-FAQ](https://goframe.org/docs/components/encoding-gjson-faq.md)：在使用GoFrame框架处理JSON数据时可能遇到的大数字精度丢失问题，并提供了具体的解决方案示例代码。通过调整gjson选项，可以避免精度丢失，确保数据的准确性。同时，文中还提供了相关链接供进一步参考。
