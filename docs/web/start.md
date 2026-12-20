---
title: "开始使用"
url: "https://goframe.org/docs/web/start"
markdown_url: "https://goframe.org/docs/web/start.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "WEB 服务开发"
category: "WEB 服务开发"
published: "2024-10-21"
updated: "2026-12-18"
description: "GoFrame框架Web服务开发入门指南，详细介绍由ghttp模块实现的强大WebServer核心能力，涵盖Hello World快速启动、默认随机空闲端口说明、静态文件服务、多端口监听、同进程多实例运行、多域名绑定、混合路由规则以及配置管理、平滑重启与HTTPS支持，帮助开发者快速上手构建可靠的HTTP/HTTPS服务。"
keywords: ["GoFrame", "GoFrame框架", "WebServer", "ghttp", "Router", "SetPort", "随机空闲端口", "静态文件服务", "多端口监听", "多实例支持", "域名绑定", "路由特性", "配置管理", "平滑重启", "HTTPS支持"]
---

# 开始使用

:::tip
`GoFrame` 是一款基础设施建设比较完善的模块化框架，`WebServer` 模块是其中比较核心的模块，我们这里将 `Web` 服务开发作为框架入门的选择，便于大家更容易学习和理解。
:::

`GoFrame` 框架提供了非常强大的 `WebServer`，由 `ghttp` 模块实现。实现了丰富完善的相关组件，例如：`Router`、`Cookie`、`Session`、路由注册、配置管理、模板引擎、缓存控制等等，支持热重启、热更新、多域名、多端口、多实例、`HTTPS`、`Rewrite`、`PProf` 等等特性。

接口文档地址：

[https://pkg.go.dev/github.com/gogf/gf/v2/net/ghttp](https://pkg.go.dev/github.com/gogf/gf/v2/net/ghttp)

## 哈喽世界

老规矩，我们先来一个 `Hello World`：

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
	s.SetPort(8000)
	s.Run()
}
```

这便是一个最简单的服务，默认情况下它不支持静态文件处理，只有一个功能：访问 [http://127.0.0.1:8000/](http://127.0.0.1:8000/) 时会返回 `哈喽世界！`。

任何时候，您都可以通过 `g.Server()` 方法获得一个默认的 `Server` 对象。该方法采用 `单例模式` 设计，也就是说，多次调用该方法返回的是同一个 `Server` 对象。随后通过 `s.SetPort(8000)` 指定监听端口，并通过 `Run()` 方法阻塞启动 `Server`。

:::note
在 `GoFrame v2` 中，如果没有通过 `SetPort` / `SetAddr` 或配置文件指定监听地址，`NewConfig()` 默认会将 `Address` 设置为 `":0"`（`ghttp.FreePortAddress`），即监听**随机空闲端口**（启动后可在终端日志中看到实际监听端口，或在代码中通过 `s.GetListenedPort()` 获取）。

仅当显式将 `Address` 置为空字符串 `""`（且未启用 `HTTPS`）时，才会回退到默认的 `:80` 端口。因此日常开发与生产部署中建议显式指定端口或通过配置文件设置 `server.address`。
:::

关于其中的路由注册，我们将会在后续的章节中介绍，我们继续来看看如何创建一个支持静态文件的 `Server`。

## 静态服务

创建并运行一个支持静态文件的 `WebServer`：

```go
package main

import (
	"github.com/gogf/gf/v2/frame/g"
)

func main() {
	s := g.Server()
	s.SetIndexFolder(true)
	s.SetServerRoot("/home/www/")
	s.SetPort(8000)
	s.Run()
}
```

创建了 `Server` 对象之后，我们可以使用 `Set*` 方法来设置 `Server` 的属性，这里的示例中涉及到了三个常用属性设置方法：

1. `SetIndexFolder` 用来设置是否允许列出 `Server` 主目录的文件列表（默认为 `false`）。
2. `SetServerRoot` 用来设置 `Server` 的主目录（类似 `nginx` 中的 `root` 配置，默认为空，设置时会自动开启静态文件服务）。
3. `SetPort` 用来设置监听端口（示例中监听 `8000` 端口，启动后可通过 [http://127.0.0.1:8000/](http://127.0.0.1:8000/) 访问静态目录）。

`Server` 默认情况下没有任何主目录设置，只有设置了主目录（或配置了静态搜索路径），才支持对应目录下的静态文件访问。

## 多端口监听

`Server` 同时支持多端口监听，只需要往 `SetPort` 参数设置多个端口号即可（当然，针对于 `HTTPS` 服务，我们也同样可以通过 `SetHTTPSPort` 来设置绑定并支持多个端口号的监听，`HTTPS` 服务的介绍请参看后续对应章节）。

我们来看一个例子：

```go
package main

import (
	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/net/ghttp"
)

func main() {
	s := g.Server()
	s.BindHandler("/", func(r *ghttp.Request) {
		r.Response.Writeln("go frame!")
	})
	s.SetPort(8100, 8200, 8300)
	s.Run()
}
```

执行以上示例后，我们访问以下 URL 将会得到期望的相同结果：

```text
http://127.0.0.1:8100/
http://127.0.0.1:8200/
http://127.0.0.1:8300/
```

## 多实例支持

`Server` 支持同一进程多实例运行，下面我们来看一个例子：

```go
package main

import (
	"github.com/gogf/gf/v2/frame/g"
)

func main() {
	s1 := g.Server("s1")
	s1.SetPort(8080)
	s1.SetIndexFolder(true)
	s1.SetServerRoot("/home/www/static1")
	s1.Start()

	s2 := g.Server("s2")
	s2.SetPort(8088)
	s2.SetIndexFolder(true)
	s2.SetServerRoot("/home/www/static2")
	s2.Start()

	g.Wait()
}
```

可以看到我们在支持多个 `Server` 的语句中，给 `g.Server` 方法传递了不同的单例名称参数，该参数用于标识不同的 `Server` 实例，因此需要保证唯一性。如果需要获取同一个 `Server` 实例，那么传入同一个名称即可。例如在多个 `goroutine` 中，或者不同的模块中，都可以通过 `g.Server` 获取到同一个 `Server` 实例。

## 域名绑定

`Server` 支持多域名绑定，并且不同的域名可以绑定不同的服务。

我们来看一个简单的例子：

```go
package main

import (
	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/net/ghttp"
)

func Hello1(r *ghttp.Request) {
	r.Response.Write("127.0.0.1: Hello1!")
}

func Hello2(r *ghttp.Request) {
	r.Response.Write("localhost: Hello2!")
}

func main() {
	s := g.Server()
	s.Domain("127.0.0.1").BindHandler("/", Hello1)
	s.Domain("localhost").BindHandler("/", Hello2)
	s.SetPort(8000)
	s.Run()
}
```

我们访问 [http://127.0.0.1:8000/](http://127.0.0.1:8000/) 和 [http://localhost:8000/](http://localhost:8000/) 可以看到输出不同的内容。

此外，`Domain` 方法支持多个域名参数，使用英文 `,` 号分隔，例如：

```go
s.Domain("localhost1,localhost2,localhost3").BindHandler("/", Hello2)
```

这条语句表示将 `Hello2` 方法注册到指定的 3 个域名中（`localhost1~3`），对其他域名不可见。

需要注意的是：`Domain` 方法的参数必须是 **准确的** 域名，**不支持泛域名形式**，例如：`*.goframe.org` 或者 `.goframe.org` 是不支持的，`api.goframe.org` 或者 `goframe.org` 才被认为是正确的域名参数。

## 路由特性

`Server` 提供了非常出色的路由特性，我们先来看一个简单的示例：

```go
package main

import (
	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/net/ghttp"
)

func main() {
	s := g.Server()
	s.BindHandler("/{class}-{course}/:name/*act", func(r *ghttp.Request) {
		r.Response.Writef(
			"%v %v %v %v",
			r.Get("class"),
			r.Get("course"),
			r.Get("name"),
			r.Get("act"),
		)
	})
	s.SetPort(8199)
	s.Run()
}
```

这是一个混合的路由规则示例，用于展示某个班级、某个学科、某个学生及对应的操作。运行后，我们可以通过该地址 [http://127.0.0.1:8199/class3-math/john/score](http://127.0.0.1:8199/class3-math/john/score) 看到测试结果。在页面上可以看到对应的路由规则都被一一解析，业务层可以根据解析的参数进行对应的业务逻辑处理。具体的路由注册管理介绍请查看后续 [路由管理-路由规则](https://goframe.org/docs/web/router-pattern) 章节。

## 配置管理

`GoFrame` 的核心组件均实现了便捷的配置管理特性，仅需通过配置文件的修改即可实现组件的功能配置。大多数的场景中我们推荐使用配置文件来管理组件的配置，`Server` 的配置请查看 [服务配置](https://goframe.org/docs/web/server-config) 章节。

## 平滑重启

`Server` 内置支持平滑重启特性，详细介绍请参考 [平滑重启特性](https://goframe.org/docs/web/senior-hot-reload) 章节。

## HTTPS支持

`Server` 支持 `HTTPS` 服务，并且也同时支持单进程提供 `HTTP&HTTPS` 服务，`HTTPS` 的详细介绍请参考 [HTTPS&TLS](https://goframe.org/docs/web/senior-https) 章节。

## 更多功能特性

更多功能及特性请继续阅读后续章节。
