---
title: "Error Code - Implementation"
url: "https://goframe.org/en/docs/core/gerror-code-custom"
markdown_url: "https://goframe.org/en/docs/core/gerror-code-custom.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Core Components"
category: "Core Components / Error Handling / 错误处理-错误码特性"
published: "2024-11-24"
updated: "2024-11-24"
description: "Custom implementation of business error codes in the GoFrame framework. By implementing the gcode.Code interface, complex error codes can be defined; code examples for error handling are provided, showing how to use custom error codes in conjunction with middleware."
keywords: ["GoFrame", "GoFrame framework", "error handling", "error code", "custom error code", "gcode", "business error code", "HttpCode", "middleware", "code example"]
---

# Error Code - Implementation

When the business requires more complex error code definitions, we can customize the implementation of business error codes by simply implementing the `gcode.Code` related interface.

Let's look at an example.

## Custom Error Codes

Define the basic business error code structure and implement the `gcode.code` interface.

```go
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

func (c BizCode) Detail() interface{} {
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

Define business error codes

```go
var (
    CodeNil      = New(200, "OK", "")
    CodeNotFound = New(404, "Not Found", "Resource does not exist")
    CodeInternal = New(500, "Internal Error", "An error occurred internally")
    // ...
)
```

## Usage in Middleware

```go
func ResponseHandler(r *ghttp.Request) {
    r.Middleware.Next()
    // There's custom buffer content, it then exits current handler.
    if r.Response.BufferLength() > 0 {
        return
    }
    var (
        err  = r.GetError()
        res  = r.GetHandlerResponse()
        code = gerror.Code(err)
    )
    if code == gcode.CodeNil && err != nil {
        code = CodeInternal
    } else {
        code = CodeNil
    }
    if bizCode, ok := code.(BizCode); ok {
        r.Response.WriteStatus(bizCode.BizDetail().HttpCode)
    }
    r.Response.WriteJson(g.Map{
        `code`:    gcode.CodeOK.Code(),
        `message`: gcode.CodeOK.Message(),
        `data`:    res,
    })
}
```
