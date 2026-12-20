---
title: "Standard Routing"
url: "https://goframe.org/en/quick/strict-router"
markdown_url: "https://goframe.org/en/quick/strict-router.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Quick Start"
category: "Quick Start"
published: "2024-11-24"
updated: "2026-12-18"
description: "Use standard routing in the GoFrame framework to simplify route registration and focus on business logic. Standardize route registration by defining request and response data structures, and manage routes with an object-oriented approach to improve code maintainability. Includes complete example code and execution results for practical project adoption."
keywords: ["GoFrame", "GoFrame framework", "standard routing", "route registration", "data structure", "route object management", "Go language", "web server", "HTTP methods", "route handlers"]
---

# Standard Routing

To simplify route registration, eliminate tedious parameter-handling boilerplate, and let developers focus on business logic itself, the `GoFrame` framework provides a standardized route registration mechanism. To make its purpose self-explanatory, we call it **Standard Routing**.

## Data Structure Definition

In standard routing, we still define a request data structure to receive client-submitted parameters, while also defining a response struct. This prepares for future extensibility of return values and enables automatic standardized API documentation generation.
```go
type HelloReq struct {
    g.Meta `path:"/" method:"get"`
    Name   string `v:"required" dc:"Name"`
    Age    int    `v:"required" dc:"Age"`
}
type HelloRes struct {}
```
Brief overview:
- In the request struct, we embed a `g.Meta` field with struct tags. `g.Meta` is a **metadata object** used to attach tag-based metadata definitions to a struct. In this example:
  - `path`: Specifies the registered route path.
  - `method`: Specifies the bound `HTTP Method`.
- Two new struct tags are also introduced on the fields:
  - `v`: Specifies validation rules (short for `valid`) for automatic parameter validation. Here, `v:"required"` marks the parameter as mandatory—if the client omits it, server-side validation fails.
  - `dc`: Specifies the parameter description (short for `description`), documenting the meaning of the field.

:::info
The corresponding chapters of the development manual provide a complete reference for all supported tags and the validation component. Here, you only need to understand their general purpose.
:::

## Route Object Management

To manage route registration more effectively—especially when there are many API endpoints—manually configuring each route and handler pair one by one becomes overly tedious. Instead, we encapsulate route handlers inside objects to streamline route management. Let's define a route object as follows:

```go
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
```

- We define a `Hello` struct to encapsulate route handlers; all exported (public) methods defined on it are automatically registered as route handlers.
- Notice that the signature of `Say` is much closer to a normal business logic function than the raw `func(*ghttp.Request)` handler signature.
- Inside the `Say` route handler method, we retrieve the original `*ghttp.Request` object from `ctx` via `g.RequestFromCtx` to write custom response content.

## Complete Example Code

Let's update our previous `Web Server` program as follows:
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

func main() {
    s := g.Server()
    s.Group("/", func(group *ghttp.RouterGroup) {
        group.Bind(
            new(Hello),
        )
    })
    s.SetPort(8000)
    s.Run()
}
```
In this example:
- `s.Group` registers a group of routes so that every route registered inside its callback automatically inherits the group prefix `/`.
- `group.Bind` registers a route object by inspecting all of its exported methods, reading their input and output struct definitions, and registering the corresponding routes.

## Execution Result

After running the server, visiting http://127.0.0.1:8000/?name=john&age=18 produces the expected output:

![img.png](https://goframe.org/en/assets/images/img-0c2fc34c17e9ca5ab24ca490b332cc85.png)

Now let's try an invalid parameter request at http://127.0.0.1:8000/. Why does the page display nothing at all?
**This is because parameter validation failed, so execution never entered our route handler and was returned directly by `Server`.**

## Learning Summary

In this chapter, we learned how to use standardized route registration, but we still lack unified control over response handling—especially when errors occur.

So how can we capture validation failure errors and customize the response output? We will explore this further in the next chapter.
