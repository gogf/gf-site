---
title: "类型转换"
url: "https://goframe.org/docs/core/gconv"
markdown_url: "https://goframe.org/docs/core/gconv.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "核心组件"
category: "核心组件 / 类型转换"
published: "2024-10-21"
updated: "2024-11-11"
description: "GoFrame框架中的gconv包，该包提供了高效的类型转换功能，支持从常用数据类型到指定类型的转换，并可将任意类型转换为struct对象。gconv广泛使用断言，有效提升程序性能，是开发者实现类型转换的理想选择。"
keywords: ["GoFrame", "GoFrame框架", "类型转换", "gconv", "高效转换", "结构体转换", "数据类型", "编程效率", "接口文档", "无缝转换"]
---

# 类型转换

## 基本介绍

`GoFrame` 框架提供了非常强大易用的类型转换包 `gconv`，可以实现将常用数据类型转换为指定的数据类型，对常用基本数据类型之间的无缝转换，同时也支持任意类型到 `struct` 对象的转换。由于 `gconv` 模块内部大量优先使用了断言而非反射，因此执行的效率非常高。

**注意事项：**

`gconv` 包的主要目标是提供简便且高效的类型转换功能，开发者应当注意转换的输入参数以及当前使用的业务场景，部分方法如果转换失败，那么方法并不会返回错误原因，也不会产生 `panic`，而是直接以转换失败后的数值返回。因此，开发者往往需要结合返回值以及当前使用的业务场景来综合判断结果的正确性。

**使用方式：**

```go
import "github.com/gogf/gf/v2/util/gconv"
```

**接口文档**：

[https://pkg.go.dev/github.com/gogf/gf/v2/util/gconv](https://pkg.go.dev/github.com/gogf/gf/v2/util/gconv)

**方法列表：**

方法列表可能滞后于代码，详情请查看接口文档。

## 相关文档

## 目录导航

- [类型转换-基本类型](https://goframe.org/docs/core/gconv-basic.md)：全面介绍 `GoFrame` 框架类型转换组件 `gconv` 的常用基本标量类型与基础切片类型转换功能。涵盖有符号整型、无符号整型、浮点型、布尔型、字符串、字节与字节切片（`Byte`/`Bytes`）、字符与字符切片（`Rune`/`…
- [类型转换-Map转换](https://goframe.org/docs/core/gconv-map.md)：详细讲解 `GoFrame` 框架类型转换组件中的映射系列转换方法，全面覆盖 `Map`、`MapStrStr`、`Maps`/`SliceMap`、`MapToMap` 与 `MapToMaps` 的最新方法签名、适用场景与 `MapO…
- [类型转换-Struct转换](https://goframe.org/docs/core/gconv-struct.md)：详细讲解 `GoFrame` 框架类型转换模块中的结构体转换方法 `Struct` 与 `StructTag`，完整说明最新版本的字段映射与转换规则（包括字符串与字节切片自动反序列化、映射与结构体字段优先级匹配、普通标量输入错误返回行为）…
- [类型转换-Structs转换](https://goframe.org/docs/core/gconv-structs.md)：详细介绍 `GoFrame` 框架类型转换组件 `gconv` 中用于结构体切片批量转换的 `Structs`、`SliceStruct` 与 `StructsTag` 核心方法。系统说明目标指针参数类型要求、自定义参数键名到结构体属性名…
- [类型转换-Scan转换](https://goframe.org/docs/core/gconv-scan.md)：全面介绍 `GoFrame` 框架 `gconv` 组件中的 `Scan` 与 `ScanWithOptions` 自动类型转换方法。涵盖基础数据类型、多级指针、结构体、结构体切片、映射以及映射切片的自动识别与安全赋值转换，完整呈现 `g…
- [类型转换-ScanList转换](https://goframe.org/docs/core/gconv-scan-list.md)：详细介绍 `GoFrame` 框架类型转换组件中的 `gconv.ScanList` 复杂切片关联转换方法。支持将任意内存结构体切片或映射切片按一对一或一对多关联关系绑定到目标复合结构体切片的具名属性或匿名嵌入结构体上，支持等号与冒号两种…
- [类型转换-动态与指针转换](https://goframe.org/docs/core/gconv-dynamic-and-ptr.md)：系统介绍 `GoFrame` 框架类型转换组件 `gconv` 提供的四组高频实用转换能力：依据类型名称字符串或参考值执行动态转换的 `Convert` 与 `ConvertWithRefer` 方法、直接返回基础类型指针的 `Ptr`…
- [类型转换-Converter](https://goframe.org/docs/core/gconv-converter.md)：详细介绍 `GoFrame` 框架新增的 `gconv.Converter` 类型转换接口与 `NewConverter` 独立实例构造方法，完整列出包含基本类型、整数、浮点数、时间、切片与结构体在内的十个子接口方法签名，以及 `Stru…
- [类型转换-自定义类型转换](https://goframe.org/docs/core/gconv-register-converter-func.md)：全面介绍 `GoFrame` 框架 `gconv` 组件的自定义类型转换机制，涵盖特定类型对注册的 `RegisterTypeConverterFunc` 与通用目标类型注册的 `RegisterAnyConverterFunc`（含接口…
- [类型转换-UnmarshalValue](https://goframe.org/docs/core/gconv-unmarshal-value.md)：详细介绍 `GoFrame` 框架 `gconv` 模块的自定义反序列化接口机制。展示官方导出接口 `gconv.IUnmarshalValue` 定义及指针接收者规范，全面解析 `gconv` 自动识别的四大接口（`UnmarshalV…
- [类型转换-性能测试](https://goframe.org/docs/core/gconv-benchmark.md)：展示`GoFrame`框架`gconv`类型转换组件的性能基准测试结果。测试涵盖多种基本类型转换操作，包括`String`、`Int`系列、`Uint`系列、`Float`系列、`Time`、`Bytes`、切片类型等转换的性能表现。每个…
