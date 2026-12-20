---
title: "Error Code - Extension"
url: "https://goframe.org/en/docs/core/gerror-code-extension"
markdown_url: "https://goframe.org/en/docs/core/gerror-code-extension.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Core Components"
category: "Core Components / Error Handling / 错误处理-错误码特性"
published: "2024-11-24"
updated: "2026-12-18"
description: "Detailed guide to extending error codes in GoFrame gcode using the Detail field for complex business scenarios. Demonstrates defining a BizCode struct with user context, attaching it with gcode.WithCode, extracting Detail in ghttp middleware for logging, and returning the actual error code and message to the client."
keywords: ["GoFrame", "GoFrame Framework", "Error Handling", "Error Code Extension", "gcode", "gerror", "Detail", "WithCode", "Business Logic", "Middleware", "ResponseHandler", "DefaultHandlerResponse", "Custom Extension", "Error Code Definition", "Logging"]
---

# Error Code - Extension

When business requirements call for richer error code information, it is recommended to flexibly use the `Detail` parameter of error codes to extend their capabilities.

Let's look at an example that implements two features:

- Uses a middleware to inspect the execution result of route handlers, extract the error code and error message returned by the handler, and include them in the JSON response sent to the caller.
- When an error occurs, records the current user information associated with that error into logs via the `Detail` extension field.

## Business Error Codes

### Error Code Definition

```go
type BizCode struct {
    User User
    // ...
}

type User struct {
    Id   int
    Name string
    // ...
}
```

### Using Error Codes

In most error code extension scenarios, `gcode.WithCode` is used to attach custom detail data onto an existing error code:

```go
// WithCode creates and returns a new error code based on given Code.
// The code and message is from given `code`, but the detail is from given `detail`.
func WithCode(code Code, detail any) Code
```

Using our custom `BizCode` struct:

```go
code := gcode.WithCode(gcode.CodeNotFound, BizCode{
    User: User{
        Id:   1,
        Name: "John",
    },
})
fmt.Println(code)
// Create an error carrying the extended error code via gerror
err := gerror.NewCode(code, "user not found")
```

This allows injecting scenario-specific extension data into error codes so upper layers can extract and act on it cleanly.

## Customizing Response Middleware

Now we apply this extended error code inside a response middleware: upper-layer logic can inspect `code.Detail()` for extra context while returning the actual error code and message to the client. You can also customize the response payload structure (for example, the `code` field does not have to be an integer).

```go
func ResponseHandler(r *ghttp.Request) {
    r.Middleware.Next()
    // There's custom buffer content, it then exits current handler.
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
            code = gcode.CodeInternalError
        }
        msg = err.Error()
        if detail, ok := code.Detail().(BizCode); ok {
            g.Log().Errorf(r.Context(), `error caused by user "%+v"`, detail.User)
        }
    } else {
        code = gcode.CodeOK
        msg = code.Message()
    }
    r.Response.WriteJson(ghttp.DefaultHandlerResponse{
        Code:    code.Code(),
        Message: msg,
        Data:    res,
    })
}
```

:::tip
The default error log of `GoFrame` `Server` automatically prints `code.Detail()` data.
:::

## Related Documentation

- [Error Code - Interface](https://goframe.org/en/docs/core/gerror-code-interface)
- [Error Code - Example](https://goframe.org/en/docs/core/gerror-code-example)
- [Error Code - Implementation](https://goframe.org/en/docs/core/gerror-code-custom)
- [Error Code - Built-in Codes](https://goframe.org/en/docs/core/gerror-code-builtin)
- [Error Handling - Interface Design](https://goframe.org/en/docs/core/gerror-interface)
