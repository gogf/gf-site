---
title: "接口文档-自定义UI"
url: "https://goframe.org/docs/web/api-document-swagger-ui"
markdown_url: "https://goframe.org/docs/web/api-document-swagger-ui.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "WEB 服务开发"
category: "WEB 服务开发 / 接口文档"
published: "2024-10-21"
updated: "2026-12-18"
description: "详细介绍在GoFrame框架中自定义OpenAPI接口文档UI的方法，替代默认内置的Redoc v2.5.3模板，支持切换为SwaggerUI、openapi-ui或接入企业内网静态资源以消除外网依赖。同时说明SetSwaggerUITemplate方法与config.yaml中server.swaggerUITemplate配置项的使用方式、内部HookBeforeServe实现原理及常见UI模板。"
keywords: ["GoFrame", "GoFrame框架", "SwaggerUI", "接口文档", "OpenAPI", "OpenAPIv3", "UI模板", "SetSwaggerUITemplate", "swaggerUITemplate", "swaggerPath", "openapiPath", "Redoc", "openapi-ui", "自定义接口文档", "ghttp"]
---

# 接口文档-自定义UI

## 基本介绍

`GoFrame` 的 `Server` 默认自带的 `OpenAPI` 接口文档 UI 基于开源组件 `Redoc`（当前默认内置模板锁定外网 CDN 版本为 `Redoc v2.5.3`，并已启用 `show-object-schema-examples="true"` 展示对象 Schema 示例）：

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

由于 `Redoc` 默认不包含页面在线调试（`Try It Out`）功能，或者企业内网环境无法访问外网 CDN 资源，很多开发者希望将文档 UI 切换为 `SwaggerUI`、`openapi-ui`，或替换为内网托管的静态资源。

`OpenAPI` 只是通用的接口定义规范，展示层的文档 UI 完全可以自由替换。在 `GoFrame Server` 中，只需通过 `s.SetSwaggerUITemplate` 方法或配置文件 `server.swaggerUITemplate` 即可轻松替换内置 UI 模板。

## 使用示例

下面通过代码示例演示如何快速将接口文档 UI 切换为 `SwaggerUI`。`SwaggerUI` 的相关参考链接：

- [https://github.com/swagger-api/swagger-ui](https://github.com/swagger-api/swagger-ui)
- [https://github.com/swagger-api/swagger-ui/blob/master/docs/usage/installation.md](https://github.com/swagger-api/swagger-ui/blob/master/docs/usage/installation.md)

### 方式一：通过代码 `SetSwaggerUITemplate` 设置

`main.go`：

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

`config.yaml`：

```yaml
server:
  address:     ":8199"
  openapiPath: "/api.json"
  swaggerPath: "/swagger"
```

### 方式二：通过配置文件 `server.swaggerUITemplate` 设置

除了调用 `s.SetSwaggerUITemplate` 方法外，`ServerConfig` 也原生支持在配置文件中直接配置 `swaggerUITemplate`（对应结构体字段 `ServerConfig.SwaggerUITemplate`），无需修改 Go 代码即可切换 UI 模板或内网 CDN 地址：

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

### 运行效果与工作原理

上述示例定义了一个 `Hello` 接口，并在 `config.yaml` 中同时启用了 `openapiPath: "/api.json"` 与 `swaggerPath: "/swagger"`，通过 `s.SetSwaggerUITemplate(MySwaggerUITemplate)`（或 `server.swaggerUITemplate` 配置）替换了 `Server` 自带的默认 `Redoc` UI 模板。

在 `Server` 启动时，框架会自动为 `swaggerPath` 注册静态目录映射（`s.AddStaticPath(s.config.SwaggerPath, "/goframe/swaggerui")`）和前置钩子（`s.BindHookHandler(s.config.SwaggerPath+"/*", ghttp.HookBeforeServe, s.swaggerUI)`）。当访问 `/swagger/` 目录页面且 `openapiPath` 非空时，`s.swaggerUI` 钩子会自动将模板中的 `{SwaggerUIDocUrl}` 占位符替换为 `openapiPath`（本例为 `/api.json`）并输出渲染后的 `HTML` 页面。

启动程序后，终端输出类似如下：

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
- 模板中请务必保留 `{SwaggerUIDocUrl}` 占位符，框架会在响应时将其替换为 `server.openapiPath` 配置的地址；
- 必须同时配置非空的 `openapiPath` 和 `swaggerPath`，`s.swaggerUI` 钩子才会渲染并返回模板内容。
:::

访问链接：[http://127.0.0.1:8199/swagger/](http://127.0.0.1:8199/swagger/)

页面展示如下：

![](https://goframe.org/markdown/c4942cfdd7b4a35c570e4e741619d6c0.png)

开发者自定义其他的接口文档 UI（如 `Scalar`、`RapiDoc`、`Knife4j` 等）或者替换为内网静态文件地址的方式类似如此。

## 常见 UI 模板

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
