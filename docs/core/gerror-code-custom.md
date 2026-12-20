---
title: "错误处理-错误码实现"
url: "https://goframe.org/docs/core/gerror-code-custom"
markdown_url: "https://goframe.org/docs/core/gerror-code-custom.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "核心组件"
category: "核心组件 / 错误处理 / 错误处理-错误码特性"
published: "2024-10-21"
updated: "2026-12-18"
description: "详细讲解在 `GoFrame` 框架中如何根据复杂业务场景自定义实现错误码体系。通过实现 `gcode.Code` 接口定义包含整型码、提示消息与扩展详情（如字符串业务错误码和对应 HTTP 状态码）的自定义错误码结构体 `BizCode`，并提供完整可靠的 `ghttp` 响应处理中间件 `ResponseHandler` 代码示例，演示如何正确区分正常响应、业务自定义错误码、未编码普通错误与框架内置错误码并输出规范的 HTTP 状态码和 JSON 响应体。"
keywords: ["GoFrame", "GoFrame框架", "错误处理", "错误码", "自定义错误码", "gcode", "gcode.Code", "业务错误码", "BizCode", "HttpCode", "中间件", "ResponseHandler", "ghttp", "gerror", "代码示例"]
---

# 错误处理-错误码实现

当业务需要更复杂的错误码定义时，我们可以自定义实现业务的错误码，只需要实现 `gcode.Code` 接口即可。

我们来看个完整的例子。

## 自定义错误码

定义基础的业务错误码结构体，实现 `gcode.Code` 接口：

```go
import "github.com/gogf/gf/v2/errors/gcode"

type BizCode struct {
    code    int
    message string
    detail  BizCodeDetail
}

type BizCodeDetail struct {
    Code     string
    HttpCode int
}

func (c BizCode) BizDetail() BizCodeDetail {
    return c.detail
}

func (c BizCode) Code() int {
    return c.code
}

func (c BizCode) Message() string {
    return c.message
}

func (c BizCode) Detail() any {
    return c.detail
}

func New(httpCode int, code string, message string) gcode.Code {
    return BizCode{
        code:    0,
        message: message,
        detail: BizCodeDetail{
            Code:     code,
            HttpCode: httpCode,
        },
    }
}
```

定义业务错误码：

```go
var (
    CodeNil      = New(200, "OK", "")
    CodeNotFound = New(404, "Not Found", "Resource does not exist")
    CodeInternal = New(500, "Internal Error", "An error occurred internally")
    // ...
)
```

## 使用到中间件

在 `ghttp` 响应处理中间件中，通过 `gerror.Code(err)` 提取错误码，结合错误是否发生以及类型断言判断是否属于自定义 `BizCode`，从而动态设置 HTTP 状态码并返回对应的响应内容：

```go
import (
    "github.com/gogf/gf/v2/errors/gcode"
    "github.com/gogf/gf/v2/errors/gerror"
    "github.com/gogf/gf/v2/frame/g"
    "github.com/gogf/gf/v2/net/ghttp"
)

func ResponseHandler(r *ghttp.Request) {
    r.Middleware.Next()
    // 如果响应缓冲区中已有自定义输出内容，则直接返回。
    if r.Response.BufferLength() > 0 {
        return
    }
    var (
        msg  string
        err  = r.GetError()
        res  = r.GetHandlerResponse()
        code = gerror.Code(err)
    )
    if err != nil {
        if code == gcode.CodeNil {
            code = CodeInternal
        }
        msg = err.Error()
    } else {
        code = CodeNil
        msg = code.Message()
    }
    var respCode any = code.Code()
    if bizCode, ok := code.(BizCode); ok {
        r.Response.WriteStatus(bizCode.BizDetail().HttpCode)
        respCode = bizCode.BizDetail().Code
    }
    r.Response.WriteJson(g.Map{
        "code":    respCode,
        "message": msg,
        "data":    res,
    })
}
```

:::tip 说明
- 当业务处理器返回 `gerror.NewCode(CodeNotFound)` 或 `gerror.NewCode(CodeNotFound, "user not found")` 时，`err != nil` 且 `code` 为 `CodeNotFound`，中间件会写入 HTTP `404` 状态码，并在 JSON 响应体中返回 `code: "Not Found"` 与对应的 `message`。
- 当业务处理器返回未携带错误码的普通错误（如 `gerror.New("unexpected error")`）时，`gerror.Code(err)` 返回 `gcode.CodeNil`，中间件会将其兜底映射为 `CodeInternal`（HTTP `500`）。
- 当业务处理器返回框架内置错误码（如 `gcode.CodeValidationFailed`）时，未命中 `BizCode` 断言，响应体中的 `code` 会自动回退为整型 `code.Code()`。
:::
