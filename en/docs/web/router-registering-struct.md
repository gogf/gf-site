---
title: "Registration - Object"
url: "https://goframe.org/en/docs/web/router-registering-struct"
markdown_url: "https://goframe.org/en/docs/web/router-registering-struct.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Web Server"
category: "Web Server / Routing / 路由管理-路由注册"
published: "2024-11-24"
updated: "2026-12-18"
description: "Object registration binds routes through an instantiated controller object that stays resident in memory across requests. Based on GoFrame v2 source code, this guide covers the exact signatures and usage of BindObject, BindObjectMethod, and BindObjectRest, explains dual support for standard and strict-route methods with registration validation errors, and details built-in route variables, URI naming conventions, RESTful mapping, and Init/Shut lifecycle callbacks."
keywords: ["route registering", "object registering", "GoFrame", "GoFrame framework", "ghttp", "BindObject", "BindObjectMethod", "BindObjectRest", "RESTful", "route variables", "naming conventions", "SetNameToUriType", "UriTypeDefault", "constructor method", "destructor method", "Init", "Shut", "strict routing"]
---

# Registration - Object

## Introduction

**Object Registering** uses an instantiated object to execute route registration. Every subsequent request is handled by this same object, which **remains in memory without being released**.

**Related Methods**:

```go
func (s *Server) BindObject(pattern string, object any, method ...string)
func (s *Server) BindObjectMethod(pattern string, object any, method string)
func (s *Server) BindObjectRest(pattern string, object any)
```

:::tip
`*ghttp.Domain` also provides `BindObject`, `BindObjectMethod`, and `BindObjectRest` for domain-scoped route isolation; see [Registration - Domain Routing](https://goframe.org/en/docs/web/router-registering-domain). In production applications, group routing combined with strict-route controllers is generally recommended; see [Registration - Group Routing](https://goframe.org/en/docs/web/router-registering-group) and [Standard Router](https://goframe.org/en/docs/web/router-registering-strict-router).
:::

**Preliminary Convention**: Methods to be registered as routes must be **exported (public) methods** (starting with an uppercase letter) and match one of the following two **method signatures**:

1. **Standard handler method**:

```go
func(r *ghttp.Request)
```

2. **Strict-route method** (supported in GoFrame v2):

```go
func(ctx context.Context, req *BizReq) (res *BizRes, err error)
```

> The special lifecycle callback methods `Init` and `Shut` must always use the fixed signature `func(r *ghttp.Request)`.

If an exported business method does not match either signature above, the framework logs a clear fatal error via `s.Logger().Fatalf` during route registration and exits, for example:

```text
invalid handler: main.(*Controller).InvalidMethod defined as "func()", but "func(*ghttp.Request)" or "func(context.Context, *BizReq)(*BizRes, error)" is required
```

## Object Registering - `BindObject`

We can register an object using the `BindObject` method.

```go
package main

import (
	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/net/ghttp"
)

type Controller struct{}

func (c *Controller) Index(r *ghttp.Request) {
	r.Response.Write("index")
}

func (c *Controller) Show(r *ghttp.Request) {
	r.Response.Write("show")
}

func main() {
	s := g.Server()
	c := new(Controller)
	s.BindObject("/object", c)
	s.SetPort(8199)
	s.Run()
}
```

As shown, an object instance is created at route registration time (before the `Server` starts), and regardless of how many requests arrive afterward, the `Server` dispatches them to the corresponding methods on that instance. After running this example, the terminal outputs the following route table:

```text
  SERVER  | DOMAIN  | ADDRESS | METHOD |     ROUTE     |         HANDLER          | MIDDLEWARE
----------|---------|---------|--------|---------------|--------------------------|------------
  default | default | :8199   | ALL    | /object       | main.(*Controller).Index |
----------|---------|---------|--------|---------------|--------------------------|------------
  default | default | :8199   | ALL    | /object/index | main.(*Controller).Index |
----------|---------|---------|--------|---------------|--------------------------|------------
  default | default | :8199   | ALL    | /object/show  | main.(*Controller).Show  |
----------|---------|---------|--------|---------------|--------------------------|------------
```

You can then visit [http://127.0.0.1:8199/object/show](http://127.0.0.1:8199/object/show) to see the result.

:::tip
The `Index` method on a controller is special: when the registered route pattern is `/object`, an HTTP request to `/object` automatically maps to the controller's `Index` method, meaning `/object` and `/object/index` invoke the same handler.

Note: This extra route without the `/index` suffix is not generated when the route pattern contains built-in variables (such as `{.struct}` or `{.method}`), or when `Index` is defined as a two-parameter strict-route method.
:::

### Registering Strict-Route Object Methods

`BindObject`, `BindObjectMethod`, and `BindObjectRest` all support controller objects containing strict-route methods `func(context.Context, *BizReq) (*BizRes, error)`. When `path`, `method`, or `domain` is specified via `g.Meta` on the request struct, the framework automatically registers the route according to `g.Meta`:

```go
package main

import (
	"context"

	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/net/ghttp"
)

type HelloReq struct {
	g.Meta `path:"/hello" method:"get"`
	Name   string `v:"required"`
}

type HelloRes struct {
	Reply string `json:"reply"`
}

type Controller struct{}

func (c *Controller) Hello(ctx context.Context, req *HelloReq) (res *HelloRes, err error) {
	return &HelloRes{Reply: "Hello " + req.Name}, nil
}

func main() {
	s := g.Server()
	s.Use(ghttp.MiddlewareHandlerResponse)
	s.BindObject("/", new(Controller))
	s.SetPort(8199)
	s.Run()
}
```

### Built-In Route Variables

When using `BindObject` for object registration, two built-in variables can be used in the route pattern: `{.struct}` and `{.method}`. The former represents the current **object (struct) name**, and the latter represents the currently registered **method name**. Let's look at an example:

```go
package main

import (
	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/net/ghttp"
)

type Order struct{}

func (o *Order) List(r *ghttp.Request) {
	r.Response.Write("list")
}

func main() {
	s := g.Server()
	o := new(Order)
	s.BindObject("/{.struct}-{.method}", o)
	s.SetPort(8199)
	s.Run()
}
```

After execution, the terminal outputs the route table as follows:

```text
  SERVER  | DOMAIN  | ADDRESS | METHOD |    ROUTE    |      HANDLER       | MIDDLEWARE
----------|---------|---------|--------|-------------|--------------------|------------
  default | default | :8199   | ALL    | /order-list | main.(*Order).List |
----------|---------|---------|--------|-------------|--------------------|------------
```

Visiting [http://127.0.0.1:8199/order-list](http://127.0.0.1:8199/order-list) outputs `list`. If you do not use built-in variables in the route pattern, the method name is appended to the end of the specified pattern by default.

### Naming Conventions

When registering routes through objects, route paths can be automatically generated from the object and method names. By default, when a method name contains multiple **words** (split by uppercase letters), the router automatically joins them with hyphens `-`, so the route path uses `-` between words.

For example, if the method name is `UserName`, the generated route segment is `user-name`; if the method name is `ShowListItems`, the generated segment is `show-list-items`, and so on.

Additionally, we can use `Server.SetNameToUriType` to configure how object and method names are converted into URI paths. There are `4` supported modes corresponding to `4` constants:

```go
const (
	UriTypeDefault  = 0 // (default) all lowercase, words joined by '-'
	UriTypeFullName = 1 // no conversion, build URI using the original name
	UriTypeAllLower = 2 // lowercase only, no separator between words
	UriTypeCamel    = 3 // camelCase naming
)
```

:::note
Call `SetNameToUriType` before registering object routes; calling it after routes have already been registered does not retroactively affect them, and the default rule will have been used.
:::

Let's look at an example:

```go
package main

import (
	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/net/ghttp"
)

type User struct{}

func (u *User) ShowList(r *ghttp.Request) {
	r.Response.Write("list")
}

func main() {
	u := new(User)
	s1 := g.Server("UriTypeDefault")
	s2 := g.Server("UriTypeFullName")
	s3 := g.Server("UriTypeAllLower")
	s4 := g.Server("UriTypeCamel")

	s1.SetNameToUriType(ghttp.UriTypeDefault)
	s2.SetNameToUriType(ghttp.UriTypeFullName)
	s3.SetNameToUriType(ghttp.UriTypeAllLower)
	s4.SetNameToUriType(ghttp.UriTypeCamel)

	s1.BindObject("/{.struct}/{.method}", u)
	s2.BindObject("/{.struct}/{.method}", u)
	s3.BindObject("/{.struct}/{.method}", u)
	s4.BindObject("/{.struct}/{.method}", u)

	s1.SetPort(8100)
	s2.SetPort(8200)
	s3.SetPort(8300)
	s4.SetPort(8400)

	s1.Start()
	s2.Start()
	s3.Start()
	s4.Start()

	g.Wait()
}
```

To compare all four modes side by side, this example uses a `multi-Server` setup where each `Server` runs on a different port with a different naming mode.

After execution, the terminal outputs the route tables as follows:

```text
      SERVER     | DOMAIN  | ADDRESS | METHOD |      ROUTE      |        HANDLER        | MIDDLEWARE
-----------------|---------|---------|--------|-----------------|-----------------------|-------------
  UriTypeDefault | default | :8100   | ALL    | /user/show-list | main.(*User).ShowList |
-----------------|---------|---------|--------|-----------------|-----------------------|-------------

      SERVER      | DOMAIN  | ADDRESS | METHOD |     ROUTE      |        HANDLER        | MIDDLEWARE
------------------|---------|---------|--------|----------------|-----------------------|-------------
  UriTypeFullName | default | :8200   | ALL    | /User/ShowList | main.(*User).ShowList |
------------------|---------|---------|--------|----------------|-----------------------|-------------

      SERVER      | DOMAIN  | ADDRESS | METHOD |     ROUTE      |        HANDLER        | MIDDLEWARE
------------------|---------|---------|--------|----------------|-----------------------|-------------
  UriTypeAllLower | default | :8300   | ALL    | /user/showlist | main.(*User).ShowList |
------------------|---------|---------|--------|----------------|-----------------------|-------------

     SERVER    | DOMAIN  | ADDRESS | METHOD |     ROUTE      |        HANDLER        | MIDDLEWARE
---------------|---------|---------|--------|----------------|-----------------------|-------------
  UriTypeCamel | default | :8400   | ALL    | /user/showList | main.(*User).ShowList |
---------------|---------|---------|--------|----------------|-----------------------|-------------
```

You can visit the following `URLs` to verify each naming convention:

```text
http://127.0.0.1:8100/user/show-list
http://127.0.0.1:8200/User/ShowList
http://127.0.0.1:8300/user/showlist
http://127.0.0.1:8400/user/showList
```

### Selective Object Method Registration

If a controller defines several exported methods but you only want to expose a subset of them, pass the **optional third parameter** to `BindObject`. It accepts **multiple** comma-separated method names (`,`), and **method names are case-sensitive**.

Example usage:

```go
package main

import (
	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/net/ghttp"
)

type Controller struct{}

func (c *Controller) Index(r *ghttp.Request) {
	r.Response.Write("index")
}

func (c *Controller) Show(r *ghttp.Request) {
	r.Response.Write("show")
}

func main() {
	s := g.Server()
	c := new(Controller)
	s.BindObject("/object", c, "Show")
	s.SetPort(8199)
	s.Run()
}
```

After execution, the terminal outputs the route table as:

```text
  SERVER  | DOMAIN  | ADDRESS | METHOD |    ROUTE     |         HANDLER         | MIDDLEWARE
----------|---------|---------|--------|--------------|-------------------------|------------
  default | default | :8199   | ALL    | /object/show | main.(*Controller).Show |
----------|---------|---------|--------|--------------|-------------------------|------------
```

## Binding Route Methods - `BindObjectMethod`

We can bind a specific route pattern directly to a single method on an object (**method names are case-sensitive**) using `BindObjectMethod`.

:::tip
The difference between `BindObjectMethod` and `BindObject` is that `BindObjectMethod` binds a specific method of the object directly to the given route pattern without automatically appending the method name, and its third `method` parameter accepts only one method name. In contrast, `BindObject` generates routes from object method names according to the naming rules, and its optional third `method` parameter can specify multiple comma-separated method names.
:::

Here is an example:

```go
package main

import (
	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/net/ghttp"
)

type Controller struct{}

func (c *Controller) Index(r *ghttp.Request) {
	r.Response.Write("index")
}

func (c *Controller) Show(r *ghttp.Request) {
	r.Response.Write("show")
}

func main() {
	s := g.Server()
	c := new(Controller)
	s.BindObjectMethod("/show", c, "Show")
	s.SetPort(8199)
	s.Run()
}
```

After execution, the terminal outputs the route table as follows:

```text
  SERVER  | DOMAIN  | ADDRESS | METHOD | ROUTE |         HANDLER         | MIDDLEWARE
----------|---------|---------|--------|-------|-------------------------|------------
  default | default | :8199   | ALL    | /show | main.(*Controller).Show |
----------|---------|---------|--------|-------|-------------------------|------------
```

## `RESTful` Object Registering - `BindObjectRest`

Controllers designed with the `RESTful` approach are typically used for `API` services. **In this mode, the `HTTP` Method maps to the corresponding method name in the controller**. For example, `POST` maps to the controller's `Post` method (an exported method starting with an uppercase letter), `DELETE` maps to `Delete`, and so on. Other methods not named after an `HTTP Method`, even if exported, are not automatically registered and remain inaccessible. If the controller does not define a method matching the incoming `HTTP Method`, the server returns `HTTP Status 404`.

:::warning
`GoFrame`'s `RESTful` object registration is a strict `REST` routing convention: the controller object represents a `REST` resource, and its `HTTP Method`-named methods represent operations on that resource. If you are unfamiliar with strict `REST` design or prefer more flexible routing, you can skip this section.
:::

We can complete `REST` object registration using `BindObjectRest`, as shown below:

```go
package main

import (
	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/net/ghttp"
)

type Controller struct{}

// RESTful - GET
func (c *Controller) Get(r *ghttp.Request) {
	r.Response.Write("GET")
}

// RESTful - POST
func (c *Controller) Post(r *ghttp.Request) {
	r.Response.Write("POST")
}

// RESTful - DELETE
func (c *Controller) Delete(r *ghttp.Request) {
	r.Response.Write("DELETE")
}

// This method does not match any HTTP method name and will not be registered
func (c *Controller) Hello(r *ghttp.Request) {
	r.Response.Write("Hello")
}

func main() {
	s := g.Server()
	c := new(Controller)
	s.BindObjectRest("/object", c)
	s.SetPort(8199)
	s.Run()
}
```

Upon execution, the terminal outputs the route table as follows:

```text
  SERVER  | DOMAIN  | ADDRESS | METHOD |  ROUTE  |          HANDLER          | MIDDLEWARE
----------|---------|---------|--------|---------|---------------------------|------------
  default | default | :8199   | DELETE | /object | main.(*Controller).Delete |
----------|---------|---------|--------|---------|---------------------------|------------
  default | default | :8199   | GET    | /object | main.(*Controller).Get    |
----------|---------|---------|--------|---------|---------------------------|------------
  default | default | :8199   | POST   | /object | main.(*Controller).Post   |
----------|---------|---------|--------|---------|---------------------------|------------
```

## Constructor Method `Init` and Destructor Method `Shut`

The `Init` and `Shut` methods on a controller object are special lifecycle callbacks automatically invoked by the `Server` during each `HTTP` request (similar to constructor and destructor hooks). They are never registered as externally accessible routes, and both must have the signature `func(r *ghttp.Request)`.

1. `Init` Callback Method

An initialization method called before the target handler method runs when a request arrives.

Method definition:

```go
// "Constructor" object method
func (c *Controller) Init(r *ghttp.Request) {

}
```

2. `Shut` Callback Method

Automatically called by the `Server` after the request handler finishes, useful for cleanup logic.

Method definition:

```go
// "Destructor" object method
func (c *Controller) Shut(r *ghttp.Request) {

}
```

Let's look at an example:

```go
package main

import (
	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/net/ghttp"
)

type Controller struct{}

func (c *Controller) Init(r *ghttp.Request) {
	r.Response.Writeln("Init")
}

func (c *Controller) Shut(r *ghttp.Request) {
	r.Response.Writeln("Shut")
}

func (c *Controller) Hello(r *ghttp.Request) {
	r.Response.Writeln("Hello")
}

func main() {
	s := g.Server()
	c := new(Controller)
	s.BindObject("/object", c)
	s.SetPort(8199)
	s.Run()
}
```

After execution, the terminal outputs the route table as follows:

```text
  SERVER  | DOMAIN  | ADDRESS | METHOD |     ROUTE     |         HANDLER          | MIDDLEWARE
----------|---------|---------|--------|---------------|--------------------------|------------
  default | default | :8199   | ALL    | /object/hello | main.(*Controller).Hello |
----------|---------|---------|--------|---------------|--------------------------|------------
```

As shown, `Init` and `Shut` are not registered as route endpoints, and accessing [http://127.0.0.1:8199/object/hello](http://127.0.0.1:8199/object/hello) produces:

```text
Init
Hello
Shut
```
