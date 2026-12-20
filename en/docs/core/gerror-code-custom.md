---
title: "Error Code - Implementation"
url: "https://goframe.org/en/docs/core/gerror-code-custom"
markdown_url: "https://goframe.org/en/docs/core/gerror-code-custom.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Core Components"
category: "Core Components / Error Handling / 错误处理-错误码特性"
published: "2024-11-24"
updated: "2026-12-18"
description: "Detailed guide to implementing custom business error codes in GoFrame by satisfying the gcode.Code interface with a custom BizCode struct containing string business codes and HTTP status codes. Includes a complete, corrected ghttp ResponseHandler middleware example showing how to map custom error codes and error messages to HTTP status codes and JSON responses."
keywords: ["GoFrame", "GoFrame framework", "error handling", "error code", "custom error code", "gcode", "gcode.Code", "business error code", "BizCode", "HttpCode", "middleware", "ResponseHandler", "ghttp", "gerror", "code example"]
---

# Error Code - Implementation

When an application requires more complex error code definitions, we can create a custom business error code type simply by implementing the `gcode.Code` interface.

Let's look at a complete example.

## Custom Error Codes

Define the business error code struct and implement the `gcode.Code` interface:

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

Define business error codes:

```go
var (
    CodeNil      = New(200, "OK", "")
    CodeNotFound = New(404, "Not Found", "Resource does not exist")
    CodeInternal = New(500, "Internal Error", "An error occurred internally")
    // ...
)
```

## Usage in Middleware

In a `ghttp` response handler middleware, extract the error code via `gerror.Code(err)`, check whether an error occurred, and type-assert to `BizCode` to write the appropriate HTTP status code and JSON response body:

```go
import (
    "github.com/gogf/gf/v2/errors/gcode"
    "github.com/gogf/gf/v2/errors/gerror"
    "github.com/gogf/gf/v2/frame/g"
    "github.com/gogf/gf/v2/net/ghttp"
)

func ResponseHandler(r *ghttp.Request) {
    r.Middleware.Next()
    // If there is already custom buffer content, exit the current handler directly.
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

:::tip Notes
- When a handler returns `gerror.NewCode(CodeNotFound)` or `gerror.NewCode(CodeNotFound, "user not found")`, `err != nil` and `code` is `CodeNotFound`. The middleware writes HTTP status `404` and returns `code: "Not Found"` with the corresponding `message` in the JSON body.
- When a handler returns a plain error without an error code (e.g., `gerror.New("unexpected error")`), `gerror.Code(err)` returns `gcode.CodeNil`, and the middleware falls back to `CodeInternal` (HTTP `500`).
- When a handler returns a built-in framework code (e.g., `gcode.CodeValidationFailed`), the `BizCode` type assertion is false, so `code` in the JSON body automatically falls back to the integer `code.Code()`.
:::
