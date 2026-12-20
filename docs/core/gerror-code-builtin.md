---
title: "错误处理-内置错误码"
url: "https://goframe.org/docs/core/gerror-code-builtin"
markdown_url: "https://goframe.org/docs/core/gerror-code-builtin.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "核心组件"
category: "核心组件 / 错误处理 / 错误处理-错误码特性"
published: "2024-10-21"
updated: "2026-12-18"
description: "完整列出 `GoFrame` 框架 `gcode` 组件中预定义的全部 22 个内置错误码（覆盖从 `CodeNil` 到 `CodeBusinessValidationFailed` 的所有常见系统与业务状态），详述每个内置错误码对应的整型编号、默认提示消息与使用语义，并提供结合 `NewCode` 和 `WithCode` 扩展详情的代码示例，同时明确框架编码规范：小于 `1000` 的整型错误码由框架内部预留，业务自定义错误码请统一定义为 `>= 1000` 以避免冲突。"
keywords: ["GoFrame", "GoFrame框架", "错误处理", "内置错误码", "错误码定义", "业务错误码", "gcode", "框架预留", "错误码使用", "整型错误码", "CodeNil", "CodeOK", "CodeInternalError", "CodeValidationFailed", "CodeInvalidParameter", "CodeNotFound", "CodeBusinessValidationFailed"]
---

# 错误处理-内置错误码

## 预留编码规范

:::warning
如果业务使用整型错误码，`< 1000` 的错误码均由 `GoFrame` 框架内部预留，业务自定义错误码请定义为 `>= 1000`（例如从 `1000` 或 `10000` 开始分段编号），以避免与框架内置错误码发生冲突。
:::

## 内置错误码列表

`gcode` 组件预定义了 22 个常见错误码（源码位于 [errors/gcode/gcode.go](https://github.com/gogf/gf/blob/master/errors/gcode/gcode.go)），所有内置错误码的 `Detail()` 默认均为 `nil`，开发者可直接引用使用：

| 错误码常量 | 整型值 (`Code()`) | 默认消息 (`Message()`) | 语义说明 |
| --- | --- | --- | --- |
| `gcode.CodeNil` | `-1` | `""` | 未指定错误码 |
| `gcode.CodeOK` | `0` | `"OK"` | 操作成功 |
| `gcode.CodeInternalError` | `50` | `"Internal Error"` | 内部错误 |
| `gcode.CodeValidationFailed` | `51` | `"Validation Failed"` | 数据校验失败 |
| `gcode.CodeDbOperationError` | `52` | `"Database Operation Error"` | 数据库操作错误 |
| `gcode.CodeInvalidParameter` | `53` | `"Invalid Parameter"` | 当前操作传入的参数无效 |
| `gcode.CodeMissingParameter` | `54` | `"Missing Parameter"` | 当前操作缺少必要参数 |
| `gcode.CodeInvalidOperation` | `55` | `"Invalid Operation"` | 无效操作，当前方法不能以该方式调用 |
| `gcode.CodeInvalidConfiguration` | `56` | `"Invalid Configuration"` | 当前操作的配置无效 |
| `gcode.CodeMissingConfiguration` | `57` | `"Missing Configuration"` | 当前操作缺少配置项 |
| `gcode.CodeNotImplemented` | `58` | `"Not Implemented"` | 操作尚未实现 |
| `gcode.CodeNotSupported` | `59` | `"Not Supported"` | 操作暂不支持 |
| `gcode.CodeOperationFailed` | `60` | `"Operation Failed"` | 操作执行失败 |
| `gcode.CodeNotAuthorized` | `61` | `"Not Authorized"` | 未授权访问 |
| `gcode.CodeSecurityReason` | `62` | `"Security Reason"` | 安全原因限制 |
| `gcode.CodeServerBusy` | `63` | `"Server Is Busy"` | 服务器繁忙，请稍后重试 |
| `gcode.CodeUnknown` | `64` | `"Unknown Error"` | 未知错误 |
| `gcode.CodeNotFound` | `65` | `"Not Found"` | 资源不存在 |
| `gcode.CodeInvalidRequest` | `66` | `"Invalid Request"` | 无效请求 |
| `gcode.CodeNecessaryPackageNotImport` | `67` | `"Necessary Package Not Import"` | 缺少必要的依赖包导入（如未导入数据库驱动包） |
| `gcode.CodeInternalPanic` | `68` | `"Internal Panic"` | 内部发生 `panic` 异常 |
| `gcode.CodeBusinessValidationFailed` | `300` | `"Business Validation Failed"` | 业务校验失败 |

## 使用示例

```go
package main

import (
    "fmt"

    "github.com/gogf/gf/v2/errors/gcode"
    "github.com/gogf/gf/v2/errors/gerror"
)

func main() {
    // 直接使用内置错误码创建错误
    err1 := gerror.NewCode(gcode.CodeNotFound, "user does not exist")
    fmt.Println(err1.Error())
    fmt.Println(gerror.Code(err1))

    // 基于内置错误码附加扩展 Detail 信息，不修改全局内置错误码
    codeWithDetail := gcode.WithCode(gcode.CodeInvalidParameter, map[string]any{
        "field": "age",
    })
    err2 := gerror.NewCode(codeWithDetail, "age must be greater than 0")
    fmt.Println(gerror.Code(err2).Code(), gerror.Code(err2).Message(), gerror.Code(err2).Detail())
}
```

执行后，输出示例：

```text
user does not exist
65:Not Found
53 Invalid Parameter map[field:age]
```
