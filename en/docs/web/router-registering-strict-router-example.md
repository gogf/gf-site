---
title: "Standard Router - Example"
url: "https://goframe.org/en/docs/web/router-registering-strict-router-example"
markdown_url: "https://goframe.org/en/docs/web/router-registering-strict-router-example.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Web Server"
category: "Web Server / Routing / 路由管理-路由注册 / 路由注册-规范路由"
published: "2024-11-24"
updated: "2026-12-18"
description: "Walkthrough of setting up and running a complete Hello service with GoFrame's Standard Router, covering config.yaml configuration, request/response struct definitions, Group.Bind registration, automatic OpenAPIv3 and SwaggerUI generation, and a source-level analysis of MiddlewareHandlerResponse including custom output skipping, streaming Content-Type detection, and unified error code formatting."
keywords: ["GoFrame", "GoFrame Framework", "Standard Router", "Strict Routing", "Router", "API Documentation", "SwaggerUI", "Redoc", "OpenAPIv3", "MiddlewareHandlerResponse", "DefaultHandlerResponse", "g.Meta", "Group.Bind", "Streaming Response", "Middleware", "Web Framework", "API Testing", "Go Language"]
---

# Standard Router - Example

## Configuration File

Here we use a `YAML` configuration file: `config.yaml`

```yaml
server:
  address:     ":8199"
  openapiPath: "/api.json"
  swaggerPath: "/swagger"
```

## Sample Code

Let's start with a simple `Hello` example:

```go
package main

import (
	"context"
	"fmt"

	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/net/ghttp"
)

type HelloReq struct {
	g.Meta `path:"/hello" method:"get"`
	Name   string `v:"required" dc:"Your name"`
}
type HelloRes struct {
	Reply string `dc:"Reply content"`
}

type Hello struct{}

func (Hello) Say(ctx context.Context, req *HelloReq) (res *HelloRes, err error) {
	g.Log().Debugf(ctx, `receive say: %+v`, req)
	res = &HelloRes{
		Reply: fmt.Sprintf(`Hi %s`, req.Name),
	}
	return
}

func main() {
	s := g.Server()
	s.Use(ghttp.MiddlewareHandlerResponse)
	s.Group("/", func(group *ghttp.RouterGroup) {
		group.Bind(
			new(Hello),
		)
	})
	s.Run()
}
```

:::tip
In addition to `path` and `method`, `g.Meta` also supports the `domain` tag to bind an endpoint to a specific domain. See [Registration - Domain Routing](https://goframe.org/en/docs/web/router-registering-domain) for multi-domain routing.
:::

Copy this code and run it. The terminal will output the following information:

```text
2021-11-19 23:31:35.277 25580: http server started listening on [:8199]

  SERVER  | DOMAIN  | ADDRESS | METHOD |   ROUTE    |                          HANDLER                          |    MIDDLEWARE
----------|---------|---------|--------|------------|-----------------------------------------------------------|--------------------
  default | default | :8199   | ALL    | /*         | github.com/gogf/gf/v2/net/ghttp.MiddlewareHandlerResponse | GLOBAL MIDDLEWARE
----------|---------|---------|--------|------------|-----------------------------------------------------------|--------------------
  default | default | :8199   | ALL    | /api.json  | github.com/gogf/gf/v2/net/ghttp.(*Server).openapiSpec-fm  |
----------|---------|---------|--------|------------|-----------------------------------------------------------|--------------------
  default | default | :8199   | GET    | /hello     | main.(*Hello).Say                                         |
----------|---------|---------|--------|------------|-----------------------------------------------------------|--------------------
  default | default | :8199   | ALL    | /swagger/* | github.com/gogf/gf/v2/net/ghttp.(*Server).swaggerUI-fm    | HOOK_BEFORE_SERVE
----------|---------|---------|--------|------------|-----------------------------------------------------------|--------------------
```

As you can see, in addition to our business route, the `Server` automatically registered two extra routes: `/api.json` and `/swagger/*`. The former serves auto-generated `OpenAPIv3` API documentation, and the latter serves a built-in `SwaggerUI` page for viewing API specs. Both features are disabled by default and can be enabled via `openapiPath` and `swaggerPath` in the configuration file.

## API Documentation

The API documentation is generated in the `OpenAPIv3` specification format and can be viewed with compatible UI tools at: [http://127.0.0.1:8199/api.json](http://127.0.0.1:8199/api.json)

:::tip
Because `OpenAPIv3` is a standardized API specification protocol, you can build rich tooling around it—such as custom documentation UIs, client SDK generation, and schema conversions.
:::

## SwaggerUI

Let's view the `SwaggerUI` page at: [http://127.0.0.1:8199/swagger/](http://127.0.0.1:8199/swagger/)

![](https://goframe.org/markdown/f6deafda84d2d6c88d147f9b4869876f.png)

There is only our single route and its request/response structs here. In a real project, adding rich struct tags and OpenAPI configuration makes the documentation much more comprehensive.

Let's test the API endpoint:

![](https://goframe.org/markdown/9c5c2e6539f653a9f8774916521bd009.png)

The endpoint returns a `JSON` payload in a fixed envelope format where `data` holds our handler's returned result.

:::tip
Note: The default built-in `SwaggerUI` page is rendered with `Redoc` and does not include interactive API testing. If you need interactive testing, you can customize `SwaggerUI` (see [API Document - Custom UI](https://goframe.org/en/docs/web/api-document-swagger-ui)), or import `api.json` into third-party tools such as `Apifox`:
:::

![](https://goframe.org/markdown/fe95116df6dfa97448b5a9bcacde87ca.png)

## Return Middleware

Wait—what about the built-in middleware `ghttp.MiddlewareHandlerResponse` we registered on the server? Let's inspect its complete implementation in `net/ghttp/ghttp_middleware_handler_response.go`:

```go
// DefaultHandlerResponse is the default implementation of HandlerResponse.
type DefaultHandlerResponse struct {
	Code    int    `json:"code"    dc:"Error code"`
	Message string `json:"message" dc:"Error message"`
	Data    any    `json:"data"    dc:"Result data for certain request according API definition"`
}

var (
	// streamContentType is the content types for stream response.
	streamContentType = []string{contentTypeEventStream, contentTypeOctetStream, contentTypeMixedReplace}
)

// MiddlewareHandlerResponse is the default middleware handling handler response object and its error.
func MiddlewareHandlerResponse(r *Request) {
	r.Middleware.Next()

	// There's custom buffer content, it then exits current handler.
	if r.Response.BufferLength() > 0 || r.Response.BytesWritten() > 0 {
		return
	}

	// It does not output common response content if it is stream response.
	mediaType, _, _ := mime.ParseMediaType(r.Response.Header().Get(HeaderContentType))
	for _, ct := range streamContentType {
		if mediaType == ct {
			return
		}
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
	} else {
		if r.Response.Status > 0 && r.Response.Status != http.StatusOK {
			switch r.Response.Status {
			case http.StatusNotFound:
				code = gcode.CodeNotFound
			case http.StatusForbidden:
				code = gcode.CodeNotAuthorized
			default:
				code = gcode.CodeUnknown
			}
			// It creates an error as it can be retrieved by other middlewares.
			err = gerror.NewCode(code, msg)
			r.SetError(err)
		} else {
			code = gcode.CodeOK
		}
		msg = code.Message()
	}

	r.Response.WriteJson(DefaultHandlerResponse{
		Code:    code.Code(),
		Message: msg,
		Data:    res,
	})
}
```

When you do not supply a custom response-formatting middleware, `MiddlewareHandlerResponse` automatically handles the following:

1. **Skip when custom content has already been written**: If the handler already wrote data into the response buffer (`r.Response.BufferLength() > 0`) or flushed bytes directly to the underlying writer (`r.Response.BytesWritten() > 0`), it exits immediately without wrapping the response in `JSON`.
2. **Skip for streaming responses**: Parses the response `Content-Type` header via `mime.ParseMediaType` and skips generic `JSON` wrapping for streaming media types (`text/event-stream`, `application/octet-stream`, and `multipart/x-mixed-replace`).
3. **Unified response and error code envelope**:
   - When an error exists (`r.GetError() != nil`), defaults to `gcode.CodeInternalError` if no error code is set and uses `err.Error()` as `message`;
   - When there is no business error but the HTTP status code is non-`200` (e.g., `404` or `403`), maps it to the corresponding `gcode`, stores it via `r.SetError(err)` so upstream middlewares can inspect it, and sets `message` from `code.Message()`;
   - For successful requests, returns `gcode.CodeOK` (`0`), `code.Message()`, and the handler's return value `res` serialized as `DefaultHandlerResponse`.

For more details on `MiddlewareHandlerResponse` and other built-in middlewares (including recommended ordering), refer to [Middleware - Built-in Middleware](https://goframe.org/en/docs/web/router-middleware-builtin).
