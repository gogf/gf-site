---
title: "API Document - Custom UI"
url: "https://goframe.org/en/docs/web/api-document-swagger-ui"
markdown_url: "https://goframe.org/en/docs/web/api-document-swagger-ui.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Web Server"
category: "Web Server / API Documentation"
published: "2024-11-24"
updated: "2026-12-18"
description: "A complete guide to customizing the OpenAPI documentation UI in GoFrame, replacing the built-in Redoc v2.5.3 template with SwaggerUI, openapi-ui, or self-hosted internal assets without external CDN dependencies. Covers both SetSwaggerUITemplate and the server.swaggerUITemplate config option, internal HookBeforeServe behavior, and ready-to-use templates."
keywords: ["GoFrame", "GoFrame Framework", "SwaggerUI", "API Documentation", "OpenAPI", "OpenAPIv3", "UI Template", "SetSwaggerUITemplate", "swaggerUITemplate", "swaggerPath", "openapiPath", "Redoc", "openapi-ui", "Custom API Docs", "ghttp"]
---

# API Document - Custom UI

## Introduction

By default, `GoFrame`'s `Server` renders its `OpenAPI` documentation UI using the open-source `Redoc` component. The built-in template pins the external CDN version to `Redoc v2.5.3` and enables `show-object-schema-examples="true"` so object schema examples are shown directly:

```html
<!DOCTYPE html>
<html>
	<head>
	<title>API Reference</title>
	<meta charset="utf-8"/>
	<meta name="viewport" content="width=device-width, initial-scale=1">
	<style>
		body {
			margin:  0;
			padding: 0;
		}
	</style>
	</head>
	<body>
		<redoc spec-url="{SwaggerUIDocUrl}" show-object-schema-examples="true"></redoc>
		<script src="https://cdn.redoc.ly/redoc/v2.5.3/bundles/redoc.standalone.js"> </script>
	</body>
</html>
```

Because `Redoc` does not include an interactive `Try It Out` panel—and because some enterprise intranet environments cannot reach public CDNs—developers often want to switch the UI to `SwaggerUI` or `openapi-ui`, or point the assets to internally hosted resources.

`OpenAPI` itself is simply a standard specification format, so the presentation UI can be swapped freely. In `GoFrame Server`, you can replace the built-in UI template either programmatically with `s.SetSwaggerUITemplate` or via the configuration key `server.swaggerUITemplate`.

## Usage Examples

Below is an example showing how to quickly switch the API documentation UI to `SwaggerUI`. Useful `SwaggerUI` links:

- [https://github.com/swagger-api/swagger-ui](https://github.com/swagger-api/swagger-ui)
- [https://github.com/swagger-api/swagger-ui/blob/master/docs/usage/installation.md](https://github.com/swagger-api/swagger-ui/blob/master/docs/usage/installation.md)

### Option 1: Configure in Code via `SetSwaggerUITemplate`

`main.go`:

```go
package main

import (
	"context"
	"fmt"

	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/net/ghttp"
)

// HelloReq hello request
type HelloReq struct {
	g.Meta `path:"/hello" method:"get"`
	Name   string `v:"required" dc:"Your name"`
}

// HelloRes hello response
type HelloRes struct {
	Reply string `dc:"Reply content"`
}

// Hello Controller
type Hello struct{}

// Say function
func (Hello) Say(ctx context.Context, req *HelloReq) (res *HelloRes, err error) {
	g.Log().Debugf(ctx, `receive say: %+v`, req)
	res = &HelloRes{
		Reply: fmt.Sprintf(`Hi %s`, req.Name),
	}
	return
}

const (
	MySwaggerUITemplate = `
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <meta name="description" content="SwaggerUI"/>
    <title>SwaggerUI</title>
    <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/swagger-ui/5.10.5/swagger-ui.min.css" />
</head>
<body>
<div id="swagger-ui"></div>
<script src="https://cdnjs.cloudflare.com/ajax/libs/swagger-ui/5.10.5/swagger-ui-bundle.js" crossorigin></script>
<script>
    window.onload = () => {
        window.ui = SwaggerUIBundle({
            url:    '{SwaggerUIDocUrl}',
            dom_id: '#swagger-ui',
        });
    };
</script>
</body>
</html>
`
)

func main() {
	s := g.Server()
	s.Use(ghttp.MiddlewareHandlerResponse)
	s.Group("/", func(group *ghttp.RouterGroup) {
		group.Bind(
			new(Hello),
		)
	})
	s.SetSwaggerUITemplate(MySwaggerUITemplate)
	s.Run()
}
```

`config.yaml`:

```yaml
server:
  address:     ":8199"
  openapiPath: "/api.json"
  swaggerPath: "/swagger"
```

### Option 2: Configure in `config.yaml` via `server.swaggerUITemplate`

In addition to `s.SetSwaggerUITemplate`, `ServerConfig` natively supports setting `swaggerUITemplate` in your configuration file (mapped to `ServerConfig.SwaggerUITemplate`), allowing you to swap UI templates or switch CDN URLs without recompiling Go code:

```yaml
server:
  address:     ":8199"
  openapiPath: "/api.json"
  swaggerPath: "/swagger"
  swaggerUITemplate: |
    <!DOCTYPE html>
    <html lang="en">
    <head>
        <meta charset="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <meta name="description" content="SwaggerUI"/>
        <title>SwaggerUI</title>
        <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/swagger-ui/5.10.5/swagger-ui.min.css" />
    </head>
    <body>
    <div id="swagger-ui"></div>
    <script src="https://cdnjs.cloudflare.com/ajax/libs/swagger-ui/5.10.5/swagger-ui-bundle.js" crossorigin></script>
    <script>
        window.onload = () => {
            window.ui = SwaggerUIBundle({
                url:    '{SwaggerUIDocUrl}',
                dom_id: '#swagger-ui',
            });
        };
    </script>
    </body>
    </html>
```

### Runtime Behavior and Startup Output

In the example above, we define a `Hello` endpoint, enable both `openapiPath: "/api.json"` and `swaggerPath: "/swagger"` in `config.yaml`, and replace the built-in `Redoc` UI template via `s.SetSwaggerUITemplate(MySwaggerUITemplate)` (or `server.swaggerUITemplate`).

When the server starts, `ghttp.Server` automatically registers a static path for `swaggerPath` (`s.AddStaticPath(s.config.SwaggerPath, "/goframe/swaggerui")`) together with a `HookBeforeServe` hook (`s.BindHookHandler(s.config.SwaggerPath+"/*", ghttp.HookBeforeServe, s.swaggerUI)`). When `/swagger/` is requested and `openapiPath` is non-empty, `s.swaggerUI` replaces the `{SwaggerUIDocUrl}` placeholder in the template with `openapiPath` (`/api.json`) and writes out the rendered `HTML` page.

After starting the server, the terminal output looks similar to:

```text
2026-01-01 12:00:00.000 [INFO] pid[57888]: http server started listening on [:8199]
2026-01-01 12:00:00.000 [INFO] swagger ui is serving at address: http://127.0.0.1:8199/swagger/
2026-01-01 12:00:00.000 [INFO] openapi specification is serving at address: http://127.0.0.1:8199/api.json

  ADDRESS | METHOD |   ROUTE    |                         HANDLER                         |               MIDDLEWARE
----------|--------|------------|---------------------------------------------------------|------------------------------------------
  :8199   | ALL    | /*         | github.com/gogf/gf/v2/net/ghttp.MiddlewareHandlerResponse | GLOBAL MIDDLEWARE
----------|--------|------------|---------------------------------------------------------|------------------------------------------
  :8199   | ALL    | /api.json  | github.com/gogf/gf/v2/net/ghttp.(*Server).openapiSpec   |
----------|--------|------------|---------------------------------------------------------|------------------------------------------
  :8199   | GET    | /hello     | main.(*Hello).Say                                       |
----------|--------|------------|---------------------------------------------------------|------------------------------------------
  :8199   | ALL    | /swagger/* | github.com/gogf/gf/v2/net/ghttp.(*Server).swaggerUI     | HOOK_BEFORE_SERVE
----------|--------|------------|---------------------------------------------------------|------------------------------------------
```

:::tip
- Keep the `{SwaggerUIDocUrl}` placeholder inside your custom template so the server can automatically substitute the configured `server.openapiPath`;
- Both `openapiPath` and `swaggerPath` must be non-empty for the `s.swaggerUI` hook to render and return the UI template.
:::

Visit [http://127.0.0.1:8199/swagger/](http://127.0.0.1:8199/swagger/) to view the rendered page:

![](https://goframe.org/markdown/c4942cfdd7b4a35c570e4e741619d6c0.png)

Other OpenAPI UI tools (such as `Scalar`, `RapiDoc`, or `Knife4j`) or self-hosted internal assets can be configured in the exact same way.

## Common UI Templates

### `swagger-ui`

```html
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <meta name="description" content="SwaggerUI"/>
    <title>SwaggerUI</title>
    <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/swagger-ui/5.10.5/swagger-ui.min.css" />
</head>
<body>
<div id="swagger-ui"></div>
<script src="https://cdnjs.cloudflare.com/ajax/libs/swagger-ui/5.10.5/swagger-ui-bundle.js" crossorigin></script>
<script>
    window.onload = () => {
        window.ui = SwaggerUIBundle({
            url:    '{SwaggerUIDocUrl}',
            dom_id: '#swagger-ui',
        });
    };
</script>
</body>
</html>
```

### `openapi-ui`

```html
<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <title>openAPI UI</title>
  </head>
  <body>
    <div id="openapi-ui-container" spec-url="{SwaggerUIDocUrl}" theme="light"></div>
    <script src="https://cdn.jsdelivr.net/npm/openapi-ui-dist@latest/lib/openapi-ui.umd.js"></script>
  </body>
</html>
```
