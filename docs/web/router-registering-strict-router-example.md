---
title: "规范路由-基本示例"
url: "https://goframe.org/docs/web/router-registering-strict-router-example"
markdown_url: "https://goframe.org/docs/web/router-registering-strict-router-example.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "WEB 服务开发"
category: "WEB 服务开发 / 路由管理 / 路由管理-路由注册 / 路由注册-规范路由"
published: "2024-10-21"
updated: "2026-12-18"
description: "通过一个完整可运行的 Hello 服务示例演示 GoFrame 框架规范路由的核心使用流程，全面涵盖 config.yaml 配置文件设置、请求与响应结构体定义、Group.Bind 统一路由注册、OpenAPIv3 接口文档与 SwaggerUI 页面自动生成，并结合最新源码详细剖析内置返回中间件 MiddlewareHandlerResponse 对已有自定义输出跳过、流式响应自动放行以及统一错误码封装的处理逻辑。"
keywords: ["GoFrame", "GoFrame框架", "规范路由", "路由注册", "接口文档", "SwaggerUI", "Redoc", "OpenAPIv3", "MiddlewareHandlerResponse", "DefaultHandlerResponse", "g.Meta", "Group.Bind", "流式响应", "中间件", "Web框架", "API测试", "Go语言"]
---

# 规范路由-基本示例

## 配置文件

这里使用 `YAML` 配置文件：`config.yaml`

```yaml
server:
  address:     ":8199"
  openapiPath: "/api.json"
  swaggerPath: "/swagger"
```

## 示例代码

我们从一个简单的 `Hello` 例子开始：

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
`g.Meta` 除 `path`、`method` 外，还支持 `domain` 标签用于将接口绑定到指定域名。多域名场景详见 [路由注册-域名路由](https://goframe.org/docs/web/router-registering-domain)。
:::

拷贝这段代码，我们运行起来试试，终端输出信息如下：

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

可以看到，除了我们的业务路由之外，`Server` 自动帮我们注册了两个路由：`/api.json` 和 `/swagger/*`。前者是自动生成的基于标准的 `OpenAPIv3` 协议的接口文档，后者是自动生成的 `SwaggerUI` 页面，方便开发者查看和调试。这两个功能默认是关闭的，开发者可以通过前面示例中的 `openapiPath` 和 `swaggerPath` 两个配置项开启。

## 接口文档

接口文档通过 `OpenAPIv3` 协议生成，一般来说需要结合相应的 `UI` 工具查看，地址：[http://127.0.0.1:8199/api.json](http://127.0.0.1:8199/api.json)

:::tip
由于 `OpenAPIv3` 协议是规范的接口定义协议，因此开发者根据协议内容可以做很多事，例如：自定义 UI 展示、Client 代码生成、协议转换等等。
:::

## SwaggerUI

我们来看看这个 `SwaggerUI` 页面：[http://127.0.0.1:8199/swagger/](http://127.0.0.1:8199/swagger/)

![](https://goframe.org/markdown/f6deafda84d2d6c88d147f9b4869876f.png)

这里只有一个我们的路由地址以及对应的输入输出结构体。当然，这只是个简单的示例，你可以在真实的项目中通过一些配置使得页面更加丰富多彩。

我们接着在这个页面上做下接口测试吧：

![](https://goframe.org/markdown/9c5c2e6539f653a9f8774916521bd009.png)

嗯，接口返回了一个固定数据格式的 `JSON` 内容，但是能看到其中的 `data` 为我们需要的返回结果。

:::tip
提示：默认内置的 `SwaggerUI` 页面基于 `Redoc` 渲染，不提供在线接口测试功能。如果对此有要求的同学可以自定义 `SwaggerUI`（参考 [接口文档-自定义UI](https://goframe.org/docs/web/api-document-swagger-ui)），也可以导入接口文件 `api.json` 到第三方工具（例如 `apifox`）进行测试：
:::

![](https://goframe.org/markdown/fe95116df6dfa97448b5a9bcacde87ca.png)

## 返回中间件

等等，似乎漏掉了什么东西？是的，我们这里使用了一个 `Server` 组件提供的内置中间件 `ghttp.MiddlewareHandlerResponse`，它是拿来做什么的呢？我们来看看它在 `net/ghttp/ghttp_middleware_handler_response.go` 中的完整定义：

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

可以看到，在我们没有提供自定义的返回数据格式处理中间件时，`MiddlewareHandlerResponse` 会自动完成以下处理：

1. **自定义输出跳过**：当业务接口已经向响应缓冲区写入内容（`r.Response.BufferLength() > 0`）或已直接向底层写入响应字节（`r.Response.BytesWritten() > 0`）时，直接返回，不再重复封装 `JSON`。
2. **流式响应跳过**：自动解析响应头 `Content-Type` 的媒体类型，若为 `text/event-stream`（SSE）、`application/octet-stream` 或 `multipart/x-mixed-replace` 等流式响应，直接跳过通用 `JSON` 包装。
3. **统一响应与错误码封装**：
   - 若存在业务错误（`r.GetError() != nil`），未携带错误码时默认使用 `gcode.CodeInternalError`，并以 `err.Error()` 作为返回 `message`；
   - 若无业务错误但响应状态码非 `200`（如 `404` / `403`），自动映射为对应的 `gcode` 错误码并通过 `r.SetError(err)` 记录，以便前置中间件感知错误；
   - 正常请求返回 `gcode.CodeOK`（`0`）、`code.Message()` 与业务结果 `res`，并序列化为 `DefaultHandlerResponse` 的统一 `JSON` 格式输出。

更多关于 `MiddlewareHandlerResponse` 及其他内置中间件的说明与组合顺序，请参考 [中间件/拦截器-内置中间件](https://goframe.org/docs/web/router-middleware-builtin)。
