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

- [类型转换-基本类型](https://goframe.org/docs/core/gconv-basic.md)：全面介绍`GoFrame`框架`gconv`包的基本类型转换功能。讲解如何使用`gconv`进行整型（`Int`、`Int8`、`Int16`等）、无符号整型（`Uint`系列）、浮点型（`Float32`、`Float64`）、布尔型、…
- [类型转换-Map转换](https://goframe.org/docs/core/gconv-map.md)：使用GoFrame框架中的gconv.Map方法实现类型转换，包括将任意map或struct/*struct类型转换为map[string]interface{}类型。支持属性标签和自定义标签，并可通过MapDeep方法实现递归转换，解析…
- [类型转换-Struct转换](https://goframe.org/docs/core/gconv-struct.md)：使用GoFrame的gconv模块进行结构体转换，包括从各种数据类型到结构体的映射、自动创建对象、递归转换以及映射规则等实用功能，帮助开发者提升编码效率和项目维护能力。
- [类型转换-Structs转换](https://goframe.org/docs/core/gconv-structs.md)：GoFrame框架中的类型转换方法，主要聚焦于使用Structs方法实现对struct数组的转换。Structs方法与Struct方法类似，并在其基础上扩展了对struct数组的支持。文中还提供了具体的代码示例，演示了如何在实际应用中使用…
- [类型转换-Scan转换](https://goframe.org/docs/core/gconv-scan.md)：了解如何使用GoFrame框架中强大的Scan方法实现任意参数到struct、struct数组、map、map数组的自动识别转换。本文介绍Scan方法的定义及其在Go语言中的应用，同时提供多个编程示例帮助快速理解和掌握此功能，为开发者提供…
- [类型转换-Converter](https://goframe.org/docs/core/gconv-converter.md)：详细介绍`GoFrame`框架`v2.9`版本新增的`gconv.Converter`类型转换接口，提供更严谨、更灵活的类型转换机制。支持创建转换对象实现严格的类型检查和错误处理，转换失败时返回错误而非零值。包含整数、浮点数、时间、结构体…
- [类型转换-自定义类型转换](https://goframe.org/docs/core/gconv-register-converter-func.md)：全面介绍`GoFrame`框架`gconv`组件的自定义类型转换功能。讲解两种注册机制：`RegisterTypeConverterFunc`用于注册特定类型间的转换函数，支持结构体转换和别名类型转换；`RegisterAnyConver…
- [类型转换-UnmarshalValue](https://goframe.org/docs/core/gconv-unmarshal-value.md)：使用GoFrame框架中的gconv模块实现类型转换，尤其是通过UnmarshalValue接口实现自定义转换。详细探讨了反射特性在复杂类型转换中的应用及其性能影响，并提供了多个代码示例，包括自定义结构体转换和TCP数据解包，帮助开发者优…
- [类型转换-性能测试](https://goframe.org/docs/core/gconv-benchmark.md)：展示`GoFrame`框架`gconv`类型转换组件的性能基准测试结果。测试涵盖多种基本类型转换操作，包括`String`、`Int`系列、`Uint`系列、`Float`系列、`Time`、`Bytes`、切片类型等转换的性能表现。每个…
