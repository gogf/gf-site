---
title: "路由注册-函数注册"
url: "https://goframe.org/docs/web/router-registering-callback"
markdown_url: "https://goframe.org/docs/web/router-registering-callback.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "WEB 服务开发"
category: "WEB 服务开发 / 路由管理 / 路由管理-路由注册"
published: "2024-10-21"
updated: "2024-11-11"
description: "在GoFrame框架中进行路由注册，主要探讨了函数注册方法的灵活性。通过实例展示了如何利用包方法和对象方法进行路由函数的注册，以及如何确保并发安全。示例包括生成简单的“Hello World”和计算总访问量的方法，实现了通过并发安全类型gtype.Int的使用来维护访问计数。"
keywords: ["GoFrame", "GoFrame框架", "路由注册", "函数注册", "对象方法", "包方法", "ghttp", "实例化方法", "并发安全", "框架示例"]
---

# 路由注册-函数注册

## 函数注册

**函数注册** 方式是最简单且最灵活的的路由注册方式，注册的路由 `handler` 可以是一个实例化 **对象的方法地址**，也可以是一个 **包方法地址**。相关方法：

```go
func (s *Server) BindHandler(pattern string, handler interface{})
```

## 使用示例

### `Hello World`

我们来看一个简单的示例：

```go
package main

import (
    "github.com/gogf/gf/v2/frame/g"
    "github.com/gogf/gf/v2/net/ghttp"
)

func main() {
    s := g.Server()
    s.BindHandler("/", func(r *ghttp.Request) {
        r.Response.Write("哈喽世界！")
    })
    s.SetPort(8199)
    s.Run()
}
```

执行后，我们访问 [http://127.0.0.1:8199](http://127.0.0.1:8199) 可以看到我们熟悉的内容。

### 包方法注册

注册的路由函数 `handler` 参数可以是一个包方法，例如：

```go
package main

import (
    "github.com/gogf/gf/v2/container/gtype"
    "github.com/gogf/gf/v2/frame/g"
    "github.com/gogf/gf/v2/net/ghttp"
)

var (
    total = gtype.NewInt()
)

func Total(r *ghttp.Request) {
    r.Response.Write("total:", total.Add(1))
}

func main() {
    s := g.Server()
    s.BindHandler("/total", Total)
    s.SetPort(8199)
    s.Run()
}
```

在该示例中，我们通过包方法的形式来注册路由。该方法返回总共访问的次数，由于涉及到并发安全，因此 `total` 变量使用了 `gtype.Int` 并发安全类型。执行后，当我们不停访问 [http://127.0.0.1:8199/total](http://127.0.0.1:8199/total) 时，可以看到返回的数值不停递增。

### 对象方法注册

注册的路由函数 `handler` 参数可以是一个对象的方法，例如：

```go
package main

import (
    "github.com/gogf/gf/v2/container/gtype"
    "github.com/gogf/gf/v2/frame/g"
    "github.com/gogf/gf/v2/net/ghttp"
)

type Controller struct {
    total *gtype.Int
}

func (c *Controller) Total(r *ghttp.Request) {
    r.Response.Write("total:", c.total.Add(1))
}

func main() {
    s := g.Server()
    c := &Controller{
        total: gtype.NewInt(),
    }
    s.BindHandler("/total", c.Total)
    s.SetPort(8199)
    s.Run()
}
```

该示例与示例1的实现的效果一致，但我们使用了对象来封装业务逻辑所需的变量，使用路由函数注册来灵活注册对应的对象方法。
