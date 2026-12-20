---
title: "API Documentation"
url: "https://goframe.org/en/quick/api-doc"
markdown_url: "https://goframe.org/en/quick/api-doc.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Quick Start"
category: "Quick Start"
published: "2024-11-24"
updated: "2026-12-18"
description: "Generate standards-compliant API documentation effortlessly with the GoFrame framework. This guide explains how to enrich API structs with g.Meta tags to automatically generate OpenAPIv3 specs and Swagger UI, and shows how to configure CommonResponse and CommonResponseDataField so generated docs accurately include your unified response wrapper."
keywords: ["GoFrame", "GoFrame Framework", "API Documentation Generation", "OpenAPIv3", "Swagger UI", "CommonResponse", "CommonResponseDataField", "GetOpenApi", "Automated API Documentation", "API Data Structure", "g.Meta", "SetOpenApiPath", "SetSwaggerPath", "GoFrame Tutorial", "Web Development", "API Docs"]
---

# API Documentation

Generating API documentation with `GoFrame` is straightforward. Let's enhance our API definitions from the previous sections to create more comprehensive documentation.

## Enhanced API Definitions

```go
type HelloReq struct {
    g.Meta `path:"/" method:"get" tags:"Test" summary:"Hello world test case"`
    Name   string `v:"required" json:"name" dc:"User's name"`
    Age    int    `v:"required" json:"age"  dc:"User's age"`
}
type HelloRes struct {
    Content string `json:"content" dc:"Response content"`
}
```

We've added two important tags to the `g.Meta` field:

- `tags`: Categorizes the API into logical groups
- `summary`: Provides a brief description of the API endpoint

:::info
These tags are standard fields in the `OpenAPIv3` specification. For a complete guide on API documentation generation and available tags, refer to [API Documentation - OpenAPIv3](https://goframe.org/en/docs/web/api-document-openapiv3).
:::

## Complete Implementation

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
    g.Meta `path:"/" method:"get" tags:"Test" summary:"Hello world test case"`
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
    s.SetOpenApiPath("/api.json")
    s.SetSwaggerPath("/swagger")
    s.SetPort(8000)
    s.Run()
}
```

Key additions in this example:

- `s.SetOpenApiPath("/api.json")` enables `OpenAPIv3` documentation generation at `/api.json`.
- `s.SetSwaggerPath("/swagger")` enables the built-in `Swagger UI` at `/swagger` (the UI can be customized — see the development manual for details).

:::tip Including the Common Response Wrapper in OpenAPI Docs
In the example above, `ResponseMiddleware` wraps `*HelloRes` inside the outer `Response{Message, Data}` struct at runtime. By default, however, the generated `OpenAPIv3` / `Swagger` response schema only displays `HelloRes` without the outer `message` and `data` wrapper fields.

To reflect your unified response envelope in the generated API documentation, configure `CommonResponse` and `CommonResponseDataField` on `s.GetOpenApi().Config` before calling `s.Run()`:

```go
openapi := s.GetOpenApi()
openapi.Config.CommonResponse = Response{}
openapi.Config.CommonResponseDataField = "Data"
```

`CommonResponse` defines the outer response struct, and `CommonResponseDataField` specifies the Go struct field name (`"Data"` here) to be substituted with each endpoint's business response struct (`HelloRes`). If you use the built-in `ghttp.MiddlewareHandlerResponse`, set `CommonResponse` to `ghttp.DefaultHandlerResponse{}`. For multi-status response schemas, see [API Documentation - Extendable Response](https://goframe.org/en/docs/web/api-document-extendable-response).
:::

### Understanding `OpenAPIv3`

`OpenAPIv3` is the industry standard for API documentation. It defines APIs in a machine-readable format (typically `JSON`) that can be consumed by various documentation tools like `Swagger UI`, `Postman`, and `Apifox`.

### Understanding `Swagger`

`Swagger` is a popular tool for visualizing and interacting with APIs. It supports multiple documentation formats, with `OpenAPIv3` being the most common.

To use the built-in `Swagger UI` in this example, we need both `OpenAPIv3` and `Swagger UI` enabled via the `SetOpenApiPath` and `SetSwaggerPath` methods respectively.

## Running the Application

### Console Output

When you run the application, you'll see:

```text
2024-10-28 21:56:42.747 [INFO] pid[87280]: http server started listening on [:8000]
2024-10-28 21:56:42.747 [INFO] {d84db2976ea202187ba40f5d0657e4d7} swagger ui is serving at address: http://127.0.0.1:8000/swagger/
2024-10-28 21:56:42.747 [INFO] {d84db2976ea202187ba40f5d0657e4d7} openapi specification is serving at address: http://127.0.0.1:8000/api.json

  ADDRESS | METHOD |   ROUTE    |                        HANDLER                        |       MIDDLEWARE       
----------|--------|------------|-------------------------------------------------------|------------------------
  :8000   | GET    | /          | main.(*Hello).Say                                     | main.ResponseMiddleware
----------|--------|------------|-------------------------------------------------------|------------------------
  :8000   | ALL    | /api.json  | github.com/gogf/gf/v2/net/ghttp.(*Server).openapiSpec |                        
----------|--------|------------|-------------------------------------------------------|------------------------
  :8000   | ALL    | /swagger/* | github.com/gogf/gf/v2/net/ghttp.(*Server).swaggerUI   | HOOK_BEFORE_SERVE      
----------|--------|------------|-------------------------------------------------------|------------------------
```

Notable changes in the output:

- A link to the `Swagger UI` at `http://127.0.0.1:8000/swagger/`
- A link to the `OpenAPI` specification at `http://127.0.0.1:8000/api.json`
- Two additional routes for `Swagger` and `OpenAPI` endpoints. The `Swagger` route uses the Server's `HOOK` feature, which provides more flexible request interception than middleware. The `HOOK_BEFORE_SERVE` point used here is one of several predefined hook points (see the Web Server chapter in our manual for more details).

### Exploring the `Swagger UI`

Visit http://127.0.0.1:8000/swagger/ to see your API documentation:

![alt text](https://goframe.org/en/assets/images/QQ_1730124029804-1835ad61671d5cffe9307bcde763ff02.png)

The UI shows:

- Our single API endpoint under the `Test` category with its description `Hello world test case`
- Detailed input/output structures including parameter types, validation rules (like required fields), and descriptions

## Key Takeaways

We've learned two important concepts:

1. Structured API definitions make APIs more maintainable, which is crucial for complex projects with many endpoints.
2. `GoFrame`'s automatic documentation generation creates standard `OpenAPIv3` docs and `Swagger UI` with minimal effort—and works cleanly with `CommonResponse` and `CommonResponseDataField` to document unified response wrappers—significantly reducing maintenance overhead and improving team collaboration.
