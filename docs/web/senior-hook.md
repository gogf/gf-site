---
title: "HOOK事件回调"
url: "https://goframe.org/docs/web/senior-hook"
markdown_url: "https://goframe.org/docs/web/senior-hook.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "WEB 服务开发"
category: "WEB 服务开发 / 高级特性"
published: "2024-10-21"
updated: "2026-12-18"
description: "详细介绍GoFrame v2框架中ghttp.Server、Domain及RouterGroup提供的HOOK事件回调机制，涵盖HookName强类型参数与完整注册方法签名、请求生命周期四大钩子事件、路由匹配优先级与ExitHook及ExitAll流程控制、接口鉴权与静态文件请求判断技巧、与Middleware中间件在作用域及执行模型上的核心区别，并提供多组基于v2.10.6且可直接编译运行的事件回调完整示例代码。"
keywords: ["GoFrame", "GoFrame框架", "HOOK事件", "事件回调", "HookName", "BindHookHandler", "BindHookHandlerByMap", "RouterGroup.Hook", "HookBeforeServe", "HookAfterServe", "HookBeforeOutput", "HookAfterOutput", "ExitHook", "ExitAll", "ghttp.Server", "路由优先级"]
---

# HOOK事件回调

## 基本介绍

![](https://goframe.org/markdown/25a101c86afb67b0c4f69162657c7853.png)

`ghttp.Server` 提供了事件回调注册功能，类似于其他框架的 `中间件` 功能；相比较于 `中间件`，事件回调的特性更加简单直接，并且作用于 `Server` 级别（含静态文件请求）。

`ghttp.Server` 支持用户对某一事件进行自定义监听处理，按照 `pattern` 方式进行绑定注册（`pattern` 格式与路由注册一致）。**支持多个方法对同一事件进行监听**，`ghttp.Server` 将会按照 `路由优先级` 及 `回调注册顺序` 进行回调方法调用——同一路由规则、同一事件下，先注册的 `HOOK` 回调函数优先执行。

### 注册方法

`Server` 对象事件回调注册方法：

```go
func (s *Server) BindHookHandler(pattern string, hook HookName, handler HandlerFunc)
func (s *Server) BindHookHandlerByMap(pattern string, hookMap map[HookName]HandlerFunc)
```

`Domain` 域名对象事件回调注册方法：

```go
func (d *Domain) BindHookHandler(pattern string, hook HookName, handler HandlerFunc)
func (d *Domain) BindHookHandlerByMap(pattern string, hookMap map[HookName]HandlerFunc)
```

`RouterGroup` 分组路由事件回调注册方法：

```go
func (g *RouterGroup) Hook(pattern string, hook HookName, handler HandlerFunc) *RouterGroup
```

:::note
在 GoFrame v2 中，`hook` 参数的类型为强类型 `ghttp.HookName`（底层类型为 `string`），`BindHookHandlerByMap` 的参数类型为 `map[ghttp.HookName]ghttp.HandlerFunc`，且 `BindHookHandler` 与 `BindHookHandlerByMap` 均无返回值。
:::

### 支持的 `Hook` 事件列表

| 事件常量（`ghttp.HookName`） | 常量值 | 触发时机与典型用途 |
| --- | --- | --- |
| `ghttp.HookBeforeServe` | `"HOOK_BEFORE_SERVE"` | 在进入路由处理器或静态文件服务之前触发，最常用，适用于权限控制、鉴权拦截、参数预处理、跨域处理等 |
| `ghttp.HookAfterServe` | `"HOOK_AFTER_SERVE"` | 在完成路由处理器或静态文件服务执行之后触发 |
| `ghttp.HookBeforeOutput` | `"HOOK_BEFORE_OUTPUT"` | 在向客户端输出响应缓冲区内容之前触发，可用于统一改写响应内容或响应头 |
| `ghttp.HookAfterOutput` | `"HOOK_AFTER_OUTPUT"` | 在向客户端输出响应内容之后触发，可用于审计日志、统计上报等 |

具体调用时机请参考顶部流程图所示。

## 回调优先级

由于事件的绑定同样使用路由规则，因此它的匹配优先级与 [路由管理-路由规则](https://goframe.org/docs/web/router-pattern) 章节介绍的优先级完全一致。

但事件调用时与普通路由注册的机制不同：**同一个路由规则下允许绑定多个事件回调方法**，匹配的事件回调会**按照路由优先级从高到低依次调用**；当多个回调的路由优先级相等时，则按照**事件注册的先后顺序**依次调用。

### 关于全局回调

我们常使用绑定 `/*` 这样的 `HOOK` 路由来实现全局回调处理，这是完全可行的。需要注意的是，路由注册得越精确优先级越高，越模糊优先级越低，`/*` 属于最模糊的路由，因此其执行优先级最低。

为降低不同模块之间的耦合性，所有路由通常不会在同一个地方注册。例如用户模块注册的 `HOOK`（`/user/*`）会先于全局 `HOOK`（`/*`）被调用；若仅依靠注册顺序控制优先级，在模块和路由较多时将很难维护。

### 业务函数调用顺序

建议将同一业务模块的多个处理函数（例如 `A`、`B`、`C`）放到同一个 `HOOK` 回调函数中统一编排调用顺序（`A -> B -> C`）。虽然注册多个相同 `HOOK` 的回调函数在功能上也能实现，但从工程设计角度会降低内聚性，不利于维护。

## `ExitHook` 方法

当路由匹配到多个 `HOOK` 方法时，默认按照路由匹配优先级与注册顺序依次执行全部 `HOOK`。如果在某个 `HOOK` 方法中调用 `r.ExitHook()`，则当前事件的后续 `HOOK` 方法将不再继续执行（但正常的业务路由处理器仍会继续执行），起到类似 `HOOK` 覆盖的作用。

## 接口鉴权控制

事件回调非常常见的应用场景是对接口进行统一鉴权或权限控制：绑定 `ghttp.HookBeforeServe` 事件（例如绑定 `/*` 或指定前缀），在服务执行前进行校验。当鉴权不通过时，需要调用 `r.ExitAll()` 方法彻底退出后续服务执行（包括后续的 `HOOK` 回调与业务路由处理器）。

此外，如果在权限校验的事件回调函数中执行了 `r.Redirect*` 方法，但没有调用 `r.ExitAll()` 退出业务执行，往往会产生 `http: superfluous response.WriteHeader call`（重复写入响应头）告警。因为 `r.Redirect*` 会往响应头写入 `Location` 并提交状态码，而随后的业务处理器又会尝试写入 `Content-Type` 或状态码，从而产生冲突。

## 中间件与事件回调

中间件（`Middleware`）与事件回调（`HOOK`）是 `GoFrame` 框架的两大流程控制特性，两者都可用于控制请求流程，并且都支持绑定路由规则，但区别非常明显：

1. **作用域不同**：中间件侧重于应用/路由级流程控制，仅对匹配的业务路由生效；事件回调侧重于服务级流程控制，属于 `Server` 级别，同时可拦截静态文件请求。
2. **执行模型不同**：中间件采用“洋葱模型”（通过 `r.Middleware.Next()` 在同一函数内包裹前置与后置逻辑）；事件回调采用特定生命周期节点的钩子触发模型。
3. **灵活性不同**：中间件灵活性更高，大多数业务场景推荐优先使用中间件；事件回调结构更简单，适合服务级全局拦截或静态资源钩子场景。

### `Request.URL` 与 `Request.Router`

`Request.Router` 是匹配到的路由对象，包含路由注册信息，一般业务代码中较少直接使用。`Request.URL` 是底层请求的 URL 对象（继承自标准库 `http.Request`），包含请求的完整 URL 信息，特别是 `Request.URL.Path` 表示请求的 URI 路径。

在普通业务路由处理器中，`Request.Router` 一定非空（只有匹配到路由才会执行处理器）；但在事件回调函数中，`Request.Router` 可能为 `nil`（例如请求未匹配到任何业务路由或访问静态文件时）。因此，在事件回调中进行接口鉴权或路径判断时，**应当使用 `r.URL.Path` 获取请求路径，而不是依赖 `r.Router`**。

## 静态文件事件

:::tip
如果服务仅提供 API 接口（静态文件由前置代理如 `nginx` 处理），不开启 `GoFrame` 内置静态文件服务，可忽略本小节。
:::

需要注意的是，事件回调同样能够匹配到符合路由规则的静态文件访问（[静态文件服务](https://goframe.org/docs/web/senior-static-server) 特性在 `GoFrame` 中默认关闭，可通过 `Server` 配置手动开启，详见 [服务配置](https://goframe.org/docs/web/server-config) 章节）。

例如，注册了一个 `/*` 全局事件回调路由时，`/static/js/index.js` 或 `/upload/images/thumb.jpg` 等静态文件访问也会触发该事件回调。

可以在事件回调函数中通过 `r.IsFileRequest()` 判断当前请求是否为静态文件请求；如果业务逻辑不需要对静态文件执行拦截，直接 `return` 忽略即可。

## 事件回调示例

### 示例1，基本使用

```go
package main

import (
	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/net/ghttp"
	"github.com/gogf/gf/v2/os/glog"
)

func main() {
	// 基本事件回调使用
	p := "/:name/info/{uid}"
	s := g.Server()
	s.BindHookHandlerByMap(p, map[ghttp.HookName]ghttp.HandlerFunc{
		ghttp.HookBeforeServe:  func(r *ghttp.Request) { glog.Print(r.Context(), ghttp.HookBeforeServe) },
		ghttp.HookAfterServe:   func(r *ghttp.Request) { glog.Print(r.Context(), ghttp.HookAfterServe) },
		ghttp.HookBeforeOutput: func(r *ghttp.Request) { glog.Print(r.Context(), ghttp.HookBeforeOutput) },
		ghttp.HookAfterOutput:  func(r *ghttp.Request) { glog.Print(r.Context(), ghttp.HookAfterOutput) },
	})
	s.BindHandler(p, func(r *ghttp.Request) {
		r.Response.Write("用户:", r.Get("name"), ", uid:", r.Get("uid"))
	})
	s.SetPort(8199)
	s.Run()
}
```

当访问 [http://127.0.0.1:8199/john/info/10000](http://127.0.0.1:8199/john/info/10000) 时，运行 `WebServer` 的终端会按照生命周期顺序依次打印出 4 个事件名称（`HOOK_BEFORE_SERVE` -> `HOOK_AFTER_SERVE` -> `HOOK_BEFORE_OUTPUT` -> `HOOK_AFTER_OUTPUT`）。

### 示例2，相同事件注册

```go
package main

import (
	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/net/ghttp"
)

// 优先调用的 HOOK
func beforeServeHook1(r *ghttp.Request) {
	r.SetParam("name", "GoFrame")
	r.Response.Writeln("set name")
}

// 随后调用的 HOOK
func beforeServeHook2(r *ghttp.Request) {
	r.SetParam("site", "https://goframe.org")
	r.Response.Writeln("set site")
}

// 允许对同一个路由同一个事件注册多个回调函数，按照注册顺序依次调用。
func main() {
	s := g.Server()
	s.BindHandler("/", func(r *ghttp.Request) {
		r.Response.Writeln(r.Get("name"))
		r.Response.Writeln(r.Get("site"))
	})
	s.BindHookHandler("/", ghttp.HookBeforeServe, beforeServeHook1)
	s.BindHookHandler("/", ghttp.HookBeforeServe, beforeServeHook2)
	s.SetPort(8199)
	s.Run()
}
```

启动后，终端输出的路由表信息如下：

```text
----------|--------|-------|-----------------------|--------------------
| ADDRESS | METHOD | ROUTE |        HANDLER        |    MIDDLEWARE     |
----------|--------|-------|-----------------------|--------------------
| :8199   | ALL    | /     | main.main.func1       |                   |
----------|--------|-------|-----------------------|--------------------
| :8199   | ALL    | /     | main.beforeServeHook2 | HOOK_BEFORE_SERVE |
----------|--------|-------|-----------------------|--------------------
```

:::note
在 GoFrame v2 中，当仅使用默认 `Server` 与默认 `Domain` 时，启动路由表会自动精简为 `ADDRESS`、`METHOD`、`ROUTE`、`HANDLER`、`MIDDLEWARE` 5 列；同时 `GetRoutes()` 会按 `Method|Route|Domain|Type` 去重展示，因此同一路由下的多个同类 `HOOK` 在路由表中仅显示一条记录，但**实际请求处理时所有注册的 `HOOK` 仍会按注册顺序全部执行**。
:::

手动访问 [http://127.0.0.1:8199/](http://127.0.0.1:8199/) 后，页面输出内容为：

```text
set name
set site
GoFrame
https://goframe.org
```

### 示例3，改变业务逻辑

```go
package main

import (
	"fmt"

	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/net/ghttp"
)

func main() {
	s := g.Server()
	// 多事件回调示例，事件1
	pattern1 := "/:name/info"
	s.BindHookHandlerByMap(pattern1, map[ghttp.HookName]ghttp.HandlerFunc{
		ghttp.HookBeforeServe: func(r *ghttp.Request) {
			r.SetParam("uid", 1000)
		},
	})
	s.BindHandler(pattern1, func(r *ghttp.Request) {
		r.Response.Write("用户:", r.Get("name"), ", uid:", r.Get("uid"))
	})

	// 多事件回调示例，事件2
	pattern2 := "/{object}/list/{page}.java"
	s.BindHookHandlerByMap(pattern2, map[ghttp.HookName]ghttp.HandlerFunc{
		ghttp.HookBeforeOutput: func(r *ghttp.Request) {
			r.Response.SetBuffer([]byte(
				fmt.Sprintf("通过事件修改输出内容, object:%s, page:%s", r.Get("object"), r.GetRouter("page").String()),
			))
		},
	})
	s.BindHandler(pattern2, func(r *ghttp.Request) {
		r.Response.Write(r.Router.Uri)
	})
	s.SetPort(8199)
	s.Run()
}
```

通过事件 1 在访问 `/:name/info` 路由时注入了自定义请求参数 `uid`；通过事件 2 改写了匹配路由 `/{object}/list/{page}.java` 时的最终输出缓冲区内容。运行后，可访问以下 URL 查看效果：

- [http://127.0.0.1:8199/user/info](http://127.0.0.1:8199/user/info)
- [http://127.0.0.1:8199/user/list/1.java](http://127.0.0.1:8199/user/list/1.java)
- [http://127.0.0.1:8199/user/list/2.java](http://127.0.0.1:8199/user/list/2.java)

### 示例4，回调执行优先级

```go
package main

import (
	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/net/ghttp"
)

func main() {
	s := g.Server()
	s.BindHandler("/priority/show", func(r *ghttp.Request) {
		r.Response.Writeln("priority service")
	})

	s.BindHookHandlerByMap("/priority/:name", map[ghttp.HookName]ghttp.HandlerFunc{
		ghttp.HookBeforeServe: func(r *ghttp.Request) {
			r.Response.Writeln("/priority/:name")
		},
	})
	s.BindHookHandlerByMap("/priority/*any", map[ghttp.HookName]ghttp.HandlerFunc{
		ghttp.HookBeforeServe: func(r *ghttp.Request) {
			r.Response.Writeln("/priority/*any")
		},
	})
	s.BindHookHandlerByMap("/priority/show", map[ghttp.HookName]ghttp.HandlerFunc{
		ghttp.HookBeforeServe: func(r *ghttp.Request) {
			r.Response.Writeln("/priority/show")
		},
	})
	s.SetPort(8199)
	s.Run()
}
```

在这个示例中，我们注册了 3 个均可匹配 `/priority/show` 的事件回调，用来观察不同路由规则之间的优先级执行顺序。

运行后访问 [http://127.0.0.1:8199/priority/show](http://127.0.0.1:8199/priority/show) ，页面按精确度从高到低依次输出：

```text
/priority/show
/priority/:name
/priority/*any
priority service
```

### 示例5，分组路由 `Hook` 允许跨域请求

在 [路由管理-中间件/拦截器](https://goframe.org/docs/web/router-middleware-intro) 和 [CORS跨域处理](https://goframe.org/docs/web/senior-cors) 章节中已介绍使用内置中间件 `ghttp.MiddlewareCORS` 处理跨域（推荐方式）。

`HOOK` 同样可以实现跨域处理，下面通过 `RouterGroup.Hook` 演示。先看一个未启用跨域的接口：

```go
package main

import (
	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/net/ghttp"
)

func Order(r *ghttp.Request) {
	r.Response.Write("GET")
}

func main() {
	s := g.Server()
	s.Group("/api.v1", func(group *ghttp.RouterGroup) {
		group.GET("/order", Order)
	})
	s.SetPort(8199)
	s.Run()
}
```

接口地址是 [http://localhost:8199/api.v1/order](http://localhost:8199/api.v1/order) ，默认不允许跨域。我们在不同源页面的浏览器开发者工具 `Console` 中执行 `AJAX` 请求：

```javascript
$.get("http://localhost:8199/api.v1/order", function(result){
    console.log(result)
});
```

结果如下：

![](https://goframe.org/markdown/a6db04d4319bfebb80ff75d5d0f64e6a.png)

返回了不允许跨域的错误。接着通过 `group.Hook` 绑定 `ghttp.HookBeforeServe` 事件：

```go
package main

import (
	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/net/ghttp"
)

func Order(r *ghttp.Request) {
	r.Response.Write("GET")
}

func main() {
	s := g.Server()
	s.Group("/api.v1", func(group *ghttp.RouterGroup) {
		group.Hook("/*any", ghttp.HookBeforeServe, func(r *ghttp.Request) {
			r.Response.CORSDefault()
		})
		group.GET("/order", Order)
	})
	s.SetPort(8199)
	s.Run()
}
```

这里为 `/api.v1/*any` 绑定了 `ghttp.HookBeforeServe` 事件回调，在所有 `/api.v1` 下的服务执行之前调用 `r.Response.CORSDefault()` 允许跨域请求。

再次在浏览器控制台执行 `AJAX` 请求，这次便成功了：

![](https://goframe.org/markdown/60e832386a9f7ae79a1022d33cb58db6.png)
