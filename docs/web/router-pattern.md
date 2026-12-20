---
title: "路由管理-路由规则"
url: "https://goframe.org/docs/web/router-pattern"
markdown_url: "https://goframe.org/docs/web/router-pattern.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "WEB 服务开发"
category: "WEB 服务开发 / 路由管理"
published: "2024-10-21"
updated: "2026-12-18"
description: "详细介绍 GoFrame 框架中强大的路由规则与匹配机制，涵盖精准匹配以及命名匹配、模糊匹配和字段匹配三种动态路由规则，说明 BindHandler 对标准处理函数与规范路由函数的支持、r.Router 结构体完整字段输出及 GetRouter/GetRouterMap 参数获取方式，并深入讲解基于深度优先策略的路由优先级控制规则。"
keywords: ["GoFrame", "GoFrame框架", "ghttp", "路由管理", "路由规则", "BindHandler", "Router", "RegRule", "RegNames", "GetRouter", "GetRouterMap", "命名匹配规则", "模糊匹配规则", "字段匹配规则", "路由优先级", "动态路由", "规范路由", "域名路由"]
---

# 路由管理-路由规则

`GoFrame` 框架自建了非常强大的路由功能，提供了比任何同类框架更加出色的路由特性，支持流行的命名匹配规则、模糊匹配规则及字段匹配规则，并提供了优秀的优先级管理机制。

## 一个示例

在真正开启本章的核心内容之前，我们先来看一个简单的动态路由使用示例：

```go
package main

import (
	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/net/ghttp"
)

func main() {
	s := g.Server()
	s.BindHandler("/:name", func(r *ghttp.Request) {
		r.Response.Writeln(r.Router.Uri)
	})
	s.BindHandler("/:name/update", func(r *ghttp.Request) {
		r.Response.Writeln(r.Router.Uri)
	})
	s.BindHandler("/:name/:action", func(r *ghttp.Request) {
		r.Response.Writeln(r.Router.Uri)
	})
	s.BindHandler("/:name/*any", func(r *ghttp.Request) {
		r.Response.Writeln(r.Router.Uri)
	})
	s.BindHandler("/user/list/{field}.html", func(r *ghttp.Request) {
		r.Response.Writeln(r.Router.Uri)
	})
	s.SetPort(8199)
	s.Run()
}
```

以上示例中展示了 `GoFrame` 框架支持的三种动态匹配路由规则，`:name`、`*any`、`{field}` 分别表示 **命名匹配规则**、**模糊匹配规则** 及 **字段匹配规则**。不同的规则中使用 `/` 符号来划分层级，路由检索采用 **深度优先算法**，层级越深的规则优先级也会越高。我们运行以上示例，通过访问几个 `URL` 来看看效果：

```text
URL                                         结果
http://127.0.0.1:8199/user/list/2.html      /user/list/{field}.html
http://127.0.0.1:8199/user/update           /:name/update
http://127.0.0.1:8199/user/info             /:name/:action
http://127.0.0.1:8199/user                  /:name/*any
```

在这个示例中我们也可以看到，由于优先级的限制，路由规则 `/:name` 会被 `/:name/*any` 规则覆盖，将会无法被匹配到，所以在分配路由规则的时候，需要进行统一规划和管理，避免类似情况的产生。

## 注册规则

### 路由注册参数

**最基础的** 路由绑定方法是 `BindHandler` 方法，我们来看一下之前一直使用的 `BindHandler` 的原型：

```go
func (s *Server) BindHandler(pattern string, handler any)
```

#### `pattern` 参数

其中的 `pattern` 为路由注册规则字符串，在其他路由注册方法中也会使用到，参数格式如下：

```text
[HTTPMethod:]路由规则[@域名]
```

其中 `HTTPMethod`（`GET/PUT/POST/DELETE/PATCH/HEAD/CONNECT/OPTIONS/TRACE`）和 `@域名` 为 **非必需参数**。大部分场景下直接给定路由规则参数即可，`BindHandler` 会自动绑定 **所有的** 请求方式；如果给定 `HTTPMethod`，那么路由规则仅会在该请求方式下有效；通过 `@域名` 可以指定生效的域名名称，该路由规则仅会在该域名下生效（多域名路由管理详见 [路由注册-域名路由](https://goframe.org/docs/web/router-registering-domain)）。

:::tip
`BindHandler` 是最原生的路由注册方法，在大部分场景中，我们通常使用 **分组路由** 方式来管理路由，后续章节将会介绍：[路由注册-分组路由](https://goframe.org/docs/web/router-registering-group)。
:::

#### `handler` 参数

其中的 `handler` 参数用于指定路由处理函数。在 `GoFrame v2` 中，`BindHandler` 支持以下两种路由函数签名：

1. **标准路由函数**，接收请求对象 `*ghttp.Request`：

```go
func(r *ghttp.Request) {
	// ...
}
```

2. **规范路由函数**，接收上下文与请求结构体指针，返回业务响应与错误（第一个返回值亦允许为非结构体指针类型 `BizRes`，详见 [路由注册-规范路由](https://goframe.org/docs/web/router-registering-strict-router)）：

```go
func(ctx context.Context, req *BizReq) (res *BizRes, err error) {
	// ...
}
```

我们来看一个例子：

```go
package main

import (
	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/net/ghttp"
)

func main() {
	s := g.Server()
	// 该路由规则仅会在 GET 请求下有效
	s.BindHandler("GET:/{table}/list/{page}.html", func(r *ghttp.Request) {
		r.Response.WriteJson(r.Router)
	})
	// 该路由规则仅会在 GET 请求及 localhost 域名下有效
	s.BindHandler("GET:/order/info/{order_id}@localhost", func(r *ghttp.Request) {
		r.Response.WriteJson(r.Router)
	})
	// 该路由规则仅会在 DELETE 请求下有效
	s.BindHandler("DELETE:/comment/{id}", func(r *ghttp.Request) {
		r.Response.WriteJson(r.Router)
	})
	s.SetPort(8199)
	s.Run()
}
```

其中返回的参数 `r.Router`（`*ghttp.Router`）包含当前匹配的路由规则信息，其结构体定义如下：

```go
type Router struct {
	Uri      string   // URI.
	Method   string   // HTTP method
	Domain   string   // Bound domain.
	RegRule  string   // Parsed regular expression for route matching.
	RegNames []string // Parsed router parameter names.
	Priority int      // Just for reference.
}
```

访问对应接口时，服务端会输出当前匹配的路由规则信息。执行后，我们在终端使用 `curl` 命令进行测试：

```bash
$ curl -XGET http://127.0.0.1:8199/order/list/1.html
{"Uri":"/{table}/list/{page}.html","Method":"GET","Domain":"default","RegRule":"^/([^/]+)/list/([^/]+)\\.html$","RegNames":["table","page"],"Priority":2}

$ curl -XGET http://127.0.0.1:8199/order/info/1
Not Found

$ curl -XGET http://localhost:8199/order/info/1
{"Uri":"/order/info/{order_id}","Method":"GET","Domain":"localhost","RegRule":"^/order/info/([^/]+)$","RegNames":["order_id"],"Priority":2}

$ curl -XDELETE http://127.0.0.1:8199/comment/1000
{"Uri":"/comment/{id}","Method":"DELETE","Domain":"default","RegRule":"^/comment/([^/]+)$","RegNames":["id"],"Priority":1}

$ curl -XGET http://127.0.0.1:8199/comment/1000
Not Found
```

### 精准匹配规则

精准匹配规则即 **未使用任何动态规则** 的规则，如：`user`、`order`、`info` 等等这种 **确定名称** 的规则。在大多数场景下，精准匹配规则会和动态规则一起使用来进行路由注册（例如：`/:name/list`，其中层级 1 `:name` 为命名匹配规则，层级 2 `list` 是精准匹配规则）。

### 动态路由规则

动态路由规则分为三种：**命名匹配规则**、**模糊匹配规则** 和 **字段匹配规则**。动态路由的底层数据结构是由层级 `哈希表` 和 `双向链表` 构建的 `路由树`，层级哈希表便于高效率地层级匹配 `URI`；双向链表用于优先级控制，同一层级的路由规则按照优先级进行排序，优先级高的规则排在链表头。底层的路由规则与请求 `URI` 的匹配计算采用的是正则表达式，并充分使用了缓存机制，执行效率十分高效。

所有匹配到的参数都将会以 `Router` 参数的形式传递给业务层，可以通过 `ghttp.Request` 对象的以下方法获取匹配到的路由参数：

```go
func (r *Request) GetRouter(key string, def ...any) *gvar.Var
func (r *Request) GetRouterMap() map[string]string
```

也可以使用 `ghttp.Request.Get` 方法获取匹配到的路由参数。

#### 命名匹配规则

使用 `:name` 方式进行匹配（`name` 为自定义的匹配名称），对 `URI` 指定层级的参数进行命名匹配（对应正则 `([^/]+)`，该 `URI` 层级必须有值），对应匹配参数会被解析为 `Router` 参数并传递给注册的服务接口使用。

匹配示例 1：

```text
rule: /user/:user

/user/john                match
/user/you                 match
/user/john/profile        no match
/user/                    no match
```

匹配示例 2：

```text
rule: /:name/action

/john/name                no match
/john/action              match
/smith/info               no match
/smith/info/age           no match
/smith/action             match
```

匹配示例 3：

```text
rule: /:name/:action

/john/name                match
/john/info                match
/smith/info               match
/smith/info/age           no match
/smith/action/del         no match
```

#### 模糊匹配规则

使用 `*any` 方式进行匹配（`any` 为自定义的匹配名称），对 `URI` 指定位置之后的参数进行模糊匹配（对应正则 `(.*)`，该 `URI` 层级可以为空），并将匹配参数解析为 `Router` 参数并传递给注册的服务接口使用。

匹配示例 1：

```text
rule: /src/*path

/src/                     match
/src/somefile.go          match
/src/subdir/somefile.go   match
/user/                    no match
/user/john                no match
```

匹配示例 2：

```text
rule: /src/*path/:action

/src/                     no match
/src/somefile.go          match
/src/somefile.go/del      match
/src/subdir/file.go/del   match
```

匹配示例 3：

```text
rule: /src/*path/show

/src/                     no match
/src/somefile.go          no match
/src/somefile.go/del      no match
/src/somefile.go/show     match
/src/subdir/file.go/show  match
/src/show                 match
```

#### 字段匹配规则

使用 `{field}` 方式进行匹配（`field` 为自定义的匹配名称，名称字符支持 `[\w\.\-]+`），可对 `URI` **任意位置** 的参数进行截取匹配（编译后对应正则 `([^/]+)`，该 `URI` 层级必须有值，并且可以在同一层级进行多个字段匹配），并将匹配参数解析为 `Router` 参数并传递给注册的服务接口使用。

匹配示例 1：

```text
rule: /order/list/{page}.php

/order/list/1.php          match
/order/list/666.php        match
/order/list/2.php5         no match
/order/list/1              no match
/order/list                no match
```

匹配示例 2：

```text
rule: /db-{table}/{id}

/db-user/1                     match
/db-user/2                     match
/db/user/1                     no match
/db-order/100                  match
/database-order/100            no match
```

匹配示例 3：

```text
rule: /{obj}-{act}/*param

/user-delete/10                match
/order-update/20               match
/log-list                      match
/log/list/1                    no match
/comment/delete/10             no match
```

### 动态路由示例

```go
package main

import (
	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/net/ghttp"
)

func main() {
	s := g.Server()
	// 一个简单的分页路由示例
	s.BindHandler("/user/list/{page}.html", func(r *ghttp.Request) {
		r.Response.Writeln(r.Get("page"))
	})
	// {xxx} 规则与 :xxx 规则混合使用
	s.BindHandler("/{object}/:attr/{act}.php", func(r *ghttp.Request) {
		r.Response.Writeln(r.Get("object"))
		r.Response.Writeln(r.Get("attr"))
		r.Response.Writeln(r.Get("act"))
	})
	// 多种动态匹配规则混合使用
	s.BindHandler("/{class}-{course}/:name/*act", func(r *ghttp.Request) {
		r.Response.Writeln(r.Get("class"))
		r.Response.Writeln(r.Get("course"))
		r.Response.Writeln(r.Get("name"))
		r.Response.Writeln(r.Get("act"))
	})
	s.SetPort(8199)
	s.Run()
}
```

执行后，我们可以通过 `curl` 命令或者浏览器访问的方式进行测试，以下为测试结果：

```bash
$ curl -XGET http://127.0.0.1:8199/user/list/1.html
1

$ curl -XGET http://127.0.0.1:8199/user/info/save.php
user
info
save

$ curl -XGET http://127.0.0.1:8199/class3-math/john/score
class3
math
john
score
```

## 优先级控制

优先级控制按照 **深度优先策略**，简要计算策略：

1. **层级越深的规则优先级越高**；
2. **同一层级下，精准匹配优先级高于动态匹配**；
3. **同一层级下，动态匹配优先级：字段匹配 > 命名匹配 > 模糊匹配**；

我们来看示例（左边的规则优先级比右边高）：

```text
/:name                   >            /*any
/user/name               >            /user/:action
/:name/info              >            /:name/:action
/:name/:action           >            /:name/*action
/:name/{action}          >            /:name/:action
/src/path/del            >            /src/path
/src/path/del            >            /src/path/:action
/src/path/*any           >            /src/path
```
