---
title: "Using Middleware"
url: "https://goframe.org/en/quick/middleware"
markdown_url: "https://goframe.org/en/quick/middleware.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Quick Start"
category: "Quick Start"
published: "2024-11-24"
updated: "2026-12-18"
description: "Use middleware in the GoFrame framework to intercept requests and responses, applying custom logic via pre-middleware and post-middleware. The example demonstrates how to define an error-handling middleware and bind it to a route group, enabling flexible and powerful request error handling and unified response formatting."
keywords: ["GoFrame", "Middleware", "Web Server", "ErrorHandler", "Request Interception", "Pre-middleware", "Post-middleware", "Custom Error Handling", "GoFrame Framework", "Request Flow Control"]
---

# Using Middleware

To answer the question left open in the previous chapter—how to capture returned error objects and perform custom error handling—let's first introduce the middleware feature of `Web Server` and then solve that problem directly.

## Introduction to Middleware

Middleware follows an interceptor pattern in `Web Server`, allowing you to intercept incoming requests and outgoing responses to execute custom processing logic before and after route handlers.

A middleware function is defined just like a regular route handler, except that it uses the `Middleware` property on the `Request` parameter to control the request execution flow.

There are two types of middleware: **Pre-middleware** and **Post-middleware**. Pre-middleware executes before the route handler is invoked, while post-middleware executes after it.

```go
func Middleware(r *ghttp.Request) {
    // Pre-middleware logic
    r.Middleware.Next()
    // Post-middleware logic
}
```
After completing its pre-processing logic, the middleware calls `r.Middleware.Next()` to proceed to the next step in the chain. If it returns early without calling `r.Middleware.Next()`, subsequent execution in the chain is aborted (which is useful, for example, in request authentication).

## Using Middleware

Let's make a small update to the program from the previous chapter by adding middleware:
```go title="main.go"
package main

import (
    "context"

    "github.com/gogf/gf/v2/frame/g"
    "github.com/gogf/gf/v2/net/ghttp"
)

type HelloReq struct {
    g.Meta `path:"/" method:"get"`
    Name   string `v:"required" dc:"Name"`
    Age    int    `v:"required" dc:"Age"`
}
type HelloRes struct{}

type Hello struct{}

func (Hello) Say(ctx context.Context, req *HelloReq) (res *HelloRes, err error) {
    r := g.RequestFromCtx(ctx)
    r.Response.Writef(
        "Hello %s! Your Age is %d",
        req.Name,
        req.Age,
    )
    return
}

func ErrorHandler(r *ghttp.Request) {
    // Execute the route handler
    r.Middleware.Next()
    // Check if an error occurred
    if err := r.GetError(); err != nil {
        r.Response.Write("error occurs: ", err.Error())
        return
    }
}

func main() {
    s := g.Server()
    s.Group("/", func(group *ghttp.RouterGroup) {
        group.Middleware(ErrorHandler)
        group.Bind(
            new(Hello),
        )
    })
    s.SetPort(8000)
    s.Run()
}
```
- We define an error-handling middleware `ErrorHandler`. Inside it, we first invoke `r.Middleware.Next()` to execute the route handler flow, then check whether any error occurred via `r.GetError()`. If an error is present, we directly write out the error message.
- During route registration, we use `group.Middleware(ErrorHandler)` to bind this error-handling middleware to all routes registered within the route group.

## Execution Result

After starting the server, the terminal outputs:

```text
2024-11-06 22:30:06.927 [INFO] pid[35434]: http server started listening on [:8000]
2024-11-06 22:30:06.927 [INFO] {905637567a67051830833b2189796dda} openapi specification is disabled

  ADDRESS | METHOD | ROUTE |      HANDLER      |    MIDDLEWARE      
----------|--------|-------|-------------------|--------------------
  :8000   | GET    | /     | main.(*Hello).Say | main.ErrorHandler  
----------|--------|-------|-------------------|--------------------
```
Notice that the `MIDDLEWARE` column now displays `main.ErrorHandler`, indicating the middleware bound to this route.

When we visit http://127.0.0.1:8000/?name=john&age=18, the page outputs the expected result:

![img.png](https://goframe.org/en/assets/images/img-0c2fc34c17e9ca5ab24ca490b332cc85.png)

Now let's try an invalid parameter request at http://127.0.0.1:8000/. As shown below, the page also outputs the error message:

![img_4.png](https://goframe.org/en/assets/images/img_4-c5e48f95cc3ef344f366af9225b6078d.png)

## Learning Summary

We used middleware to handle request errors in a customized way, capturing validation errors and returning custom error messages. As you can see, middleware is extremely flexible and powerful—and certainly not limited to handling validation errors.

Imagine a project with many API endpoints that all follow a fixed output format, such as `json`. Can we use middleware to unify both error handling and the returned response data structure across all endpoints? The answer is definitely yes—we will introduce this in the next chapter.
