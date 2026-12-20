---
title: "数据校验-校验结果"
url: "https://goframe.org/docs/core/gvalid-result-handling"
markdown_url: "https://goframe.org/docs/core/gvalid-result-handling.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "核心组件"
category: "核心组件 / 数据校验"
published: "2024-10-21"
updated: "2026-12-18"
description: "详细介绍 `GoFrame` 框架数据校验组件 `gvalid` 的校验结果对象与错误处理机制，完整解析 `gvalid.Error` 接口定义的全部导出方法（包括错误码获取、当前错误、错误字符串、首条错误项、首条出错规则、首条错误对象、错误列表与层级错误映射等）。重点说明错误码方法在普通数据校验失败（`gcode.CodeValidationFailed`）与内部异常（`gcode.CodeInternalError`）时的返回差异，并演示通过 `gerror.Current` 便捷提取第一条校验错误信息。"
keywords: ["GoFrame", "GoFrame框架", "gvalid", "数据校验", "校验结果", "Error接口", "gvalid.Error", "CodeValidationFailed", "CodeInternalError", "FirstError", "FirstItem", "FirstRule", "gerror.Current", "顺序性校验", "错误信息"]
---

# 数据校验-校验结果

## 基本介绍

校验结果为一个 `error` 错误对象，内部使用 `gvalid.Error` 接口实现。当数据规则校验成功时，校验方法返回的结果为 `nil`；当数据规则校验失败时，返回的对象内部包含结构化的层级 `map`，记录出错的字段、规则名及对应错误信息，便于接收端准确定位错误规则。相关接口定义如下：[https://pkg.go.dev/github.com/gogf/gf/v2/util/gvalid](https://pkg.go.dev/github.com/gogf/gf/v2/util/gvalid)

```go
type Error interface {
	Code() gcode.Code
	Current() error
	Error() string
	FirstItem() (key string, messages map[string]error)
	FirstRule() (rule string, err error)
	FirstError() (err error)
	Items() (items []map[string]map[string]error)
	Map() map[string]error
	Maps() map[string]map[string]error
	String() string
	Strings() (errs []string)
}
```

可以结合后续的示例理解这个数据结构。我们可以通过 `Maps()` 方法获得原始错误信息数据结构 `map`；在大多数业务场景中，也可以通过 `Error` 接口的其他方法方便地获取所需的错误信息。

:::tip
大多数情况下，我们不关心具体出错的校验规则，可以直接使用 `Error()` / `String()` 返回所有错误信息，或使用 `FirstError()` / `Current()` 获取第一条校验错误。需要注意的是，大部分方法获取错误信息时的排列顺序取决于是否采用顺序性校验。
:::

**方法详细说明：**

| 方法 | 说明 |
| --- | --- |
| `Code` | 常用方法。实现 `gerror` 的 `Code` 接口：普通数据校验失败时返回 `gcode.CodeValidationFailed`；当校验器遇到规则名非法（`InvalidRules`）、未传递有效校验数据（`InvalidParams`）或结构体反射异常（`InvalidObject`）等内部错误时，返回 `gcode.CodeInternalError`（若底层错误对象为空指针则返回 `gcode.CodeNil`）。 |
| `Error` | 常用方法。实现标准库的 `error.Error` 接口，获取由所有校验错误拼接而成的错误字符串，内部逻辑同 `String` 方法。 |
| `Current` | 常用方法。实现 `gerror` 的 `Current` 接口，为 `FirstError` 的别名，用于获取校验错误中的第一条错误对象。 |
| `Items` | 在顺序性校验中按照校验规则顺序返回校验错误切片。其顺序性只有在顺序校验时有效，否则返回的结果是随机的。 |
| `Map` | 返回 `FirstItem` 中的出错子规则及对应错误信息 `map`。 |
| `Maps` | 返回所有的出错键名、对应的出错规则及错误信息（`map[string]map[string]error`）。 |
| `String` | 返回所有的错误信息并拼接为一条字符串，多条错误信息之间以 `; ` 连接。其顺序性只有使用顺序校验规则时有效，否则返回的结果是随机的。 |
| `Strings` | 返回所有错误信息组成的 `[]string` 切片。其顺序性只有使用顺序校验规则时有效，否则返回的结果是随机的。 |
| `FirstItem` | 在存在多个键名/属性校验错误时，获取第一个出错的键名及其对应的出错规则和错误信息。其顺序性只有使用顺序校验规则时有效，否则返回的结果是随机的。 |
| `FirstRule` | 返回 `FirstItem` 中的第一条出错规则名及对应错误对象。其顺序性只有使用顺序校验规则时有效，否则返回的结果是随机的。 |
| `FirstError` | 返回 `FirstRule` 中的第一条规则错误对象（`Current()` 即其别名）。其顺序性只有使用顺序校验规则时有效，否则返回的结果是随机的。 |

## `gerror.Current` 支持

可以看到，`gvalid.Error` 实现了 `Current() error` 接口（内部直接调用 `FirstError()`），因此可以通过 `gerror.Current` 方法便捷地获取第一条校验错误，在接口参数校验失败时返回单条可读提示非常方便。示例：

```go
package main

import (
	"github.com/gogf/gf/v2/errors/gerror"
	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/os/gctx"
	"github.com/gogf/gf/v2/util/gvalid"
)

func main() {
	type User struct {
		Name string `v:"required#请输入用户姓名"`
		Type int    `v:"required|min:1#|请选择用户类型"`
	}
	var (
		err  error
		ctx  = gctx.New()
		user = User{}
	)
	if err = g.Validator().Data(user).Run(ctx); err != nil {
		g.Dump(err.(gvalid.Error).Maps())
		g.Dump(gerror.Current(err))
	}
}
```

这里使用了 `gerror.Current(err)` 来获取第一条校验错误信息。执行后，终端输出：

```text
{
    "Name": {
        "required": "请输入用户姓名",
    },
    "Type": {
        "min": "请选择用户类型",
    },
}
"请输入用户姓名"
```

:::warning
需要注意的是，数据校验时存在 **顺序性校验** 和 **非顺序性校验**，这会对获取第一条错误信息的结果顺序产生影响。关于顺序与非顺序性校验，请参考后续章节介绍。
:::
