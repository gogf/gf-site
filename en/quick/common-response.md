---
title: "Response Structure"
url: "https://goframe.org/en/quick/common-response"
markdown_url: "https://goframe.org/en/quick/common-response.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Quick Start"
category: "Quick Start"
published: "2024-11-24"
updated: "2026-12-18"
description: "Implement a unified JSON response structure for API endpoints in the GoFrame framework using middleware. Covers response struct design, strict route handlers, ResponseMiddleware implementation, a complete runnable example, and the built-in ghttp.MiddlewareHandlerResponse and ghttp.DefaultHandlerResponse ready for production projects."
keywords: ["GoFrame", "GoFrame Framework", "Unified Response Structure", "JSON Format", "API Data Structure", "Route Handler", "ResponseMiddleware", "MiddlewareHandlerResponse", "DefaultHandlerResponse", "ghttp", "Execution Result", "Error Handling", "Example Code", "API Documentation Generation", "Web Server"]
---

# Response Structure

In this chapter, we'll implement a standardized response format for our API endpoints. All responses, whether successful or not, will be returned in a consistent `JSON` format.

## Response Structure

Let's define our standard response structure:

```go
type Response struct {
    Message string `json:"message" dc:"Response message"`
    Data    any    `json:"data"    dc:"Response payload"`
}
```

We've added `json` tags to specify how each field should be serialized in the `JSON` response.

## API Contracts

```go
type HelloReq struct {
    g.Meta `path:"/" method:"get"`
    Name   string `v:"required" json:"name" dc:"User's name"`
    Age    int    `v:"required" json:"age"  dc:"User's age"`
}
type HelloRes struct {
    Content string `json:"content" dc:"Response content"`
}
```

- The `HelloRes` struct defines the shape of our successful response data.
- All fields include `json` tags for proper serialization.

## Handler Implementation

```go
type Hello struct{}

func (Hello) Say(ctx context.Context, req *HelloReq) (res *HelloRes, err error) {
    res = &HelloRes{
        Content: fmt.Sprintf(
            "Hello %s! Your Age is %d",
            req.Name,
            req.Age,
        ),
    }
    return
}
```

Instead of directly writing to the response as in previous examples, we now return a structured response using `HelloRes`.

## Response Middleware

```go
func ResponseMiddleware(r *ghttp.Request) {
    r.Middleware.Next()

    var (
        msg string
        res = r.GetHandlerResponse()
        err = r.GetError()
    )
    if err != nil {
        msg = err.Error()
    } else {
        msg = "OK"
    }
    r.Response.WriteJson(Response{
        Message: msg,
        Data:    res,
    })
}
```

This middleware:

- Gets the handler's response using `r.GetHandlerResponse()` (the `*HelloRes` returned by our handler).
- Checks for errors using `r.GetError()` (the `error` value returned by our handler).
- Wraps everything in our standard `Response` structure and sends it as `JSON`.

## Complete Example

```go title="main.go"
package main

import (
    "context"
    "fmt"

    "github.com/gogf/gf/v2/frame/g"
    "github.com/gogf/gf/v2/net/ghttp"
)

type Response struct {
    Message string `json:"message" dc:"Response message"`
    Data    any    `json:"data"    dc:"Response payload"`
}

type HelloReq struct {
    g.Meta `path:"/" method:"get"`
    Name   string `v:"required" json:"name" dc:"User's name"`
    Age    int    `v:"required" json:"age"  dc:"User's age"`
}
type HelloRes struct {
    Content string `json:"content" dc:"Response content"`
}

type Hello struct{}

func (Hello) Say(ctx context.Context, req *HelloReq) (res *HelloRes, err error) {
    res = &HelloRes{
        Content: fmt.Sprintf(
            "Hello %s! Your Age is %d",
            req.Name,
            req.Age,
        ),
    }
    return
}

func ResponseMiddleware(r *ghttp.Request) {
    r.Middleware.Next()

    var (
        msg string
        res = r.GetHandlerResponse()
        err = r.GetError()
    )
    if err != nil {
        msg = err.Error()
    } else {
        msg = "OK"
    }
    r.Response.WriteJson(Response{
        Message: msg,
        Data:    res,
    })
}

func main() {
    s := g.Server()
    s.Group("/", func(group *ghttp.RouterGroup) {
        group.Middleware(ResponseMiddleware)
        group.Bind(
            new(Hello),
        )
    })
    s.SetPort(8000)
    s.Run()
}
```

## Testing the API

Let's test with valid parameters at http://127.0.0.1:8000/?name=john&age=18:

![img_3.png](https://goframe.org/en/assets/images/img_3-95068b619441aaedcbb89a74335dc5ed.png)

And with missing parameters at http://127.0.0.1:8000/:

![img_5.png](https://goframe.org/en/assets/images/img_5-b3c9d57ba55f7ed62917ba8002b38769.png)

## Looking Ahead

We've successfully implemented a standardized `JSON` response format, which is crucial for maintaining consistency across large APIs.

:::tip Built-in Default Response Middleware
The custom `ResponseMiddleware` above demonstrates the underlying mechanism. In production projects and `gf init` scaffolds, `GoFrame` ships with the ready-to-use built-in middleware `ghttp.MiddlewareHandlerResponse` and default response struct `ghttp.DefaultHandlerResponse`:

```go
type DefaultHandlerResponse struct {
    Code    int    `json:"code"    dc:"Error code"`
    Message string `json:"message" dc:"Error message"`
    Data    any    `json:"data"    dc:"Result data for certain request according API definition"`
}
```

Simply register `group.Middleware(ghttp.MiddlewareHandlerResponse)` to reuse it directly—it automatically extracts error codes via `gerror.Code`, handles non-200 HTTP statuses, and skips wrapping for custom buffer writes or streaming responses. See [Middleware - Built-in Middleware](https://goframe.org/en/docs/web/router-middleware-builtin) for details.
:::

Notice how we've structured everything — from input parameters to response formats — with clear types, descriptions, and validation rules. This structured approach opens up interesting possibilities: could we automatically generate API documentation from these definitions? Indeed we can, and that's exactly what we'll explore in the next chapter.
