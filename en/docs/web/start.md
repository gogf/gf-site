---
title: "Getting Started"
url: "https://goframe.org/en/docs/web/start"
markdown_url: "https://goframe.org/en/docs/web/start.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Web Server"
category: "Web Server"
published: "2024-11-24"
updated: "2026-12-18"
description: "A getting started guide to GoFrame Web service development powered by the ghttp module. Covers Hello World setup, default random free port behavior, static file serving, multi-port listening, multi-instance servers in a single process, multi-domain binding, hybrid route patterns, configuration management, graceful restart, and HTTPS support."
keywords: ["GoFrame", "GoFrame Framework", "WebServer", "ghttp", "Router", "SetPort", "Random Free Port", "Static File Service", "Multiple Port Listening", "Multi-instance Support", "Domain Binding", "Routing Features", "Configuration Management", "Graceful Restart", "HTTPS Support"]
---

# Getting Started

:::tip
`GoFrame` is a modular framework with well-developed infrastructure, where the `WebServer` module is one of the core modules. We choose `Web` service development as the entry point to the framework to make it easier for everyone to learn and understand.
:::

The `GoFrame` framework provides a very powerful `WebServer`, implemented by the `ghttp` module. It includes a rich and comprehensive set of components such as `Router`, `Cookie`, `Session`, route registration, configuration management, template engine, cache control, etc., supporting features like hot restart, hot update, multi-domain, multi-port, multi-instance, `HTTPS`, `Rewrite`, `PProf`, and more.

API Documentation:

[https://pkg.go.dev/github.com/gogf/gf/v2/net/ghttp](https://pkg.go.dev/github.com/gogf/gf/v2/net/ghttp)

## Hello World

As usual, let's start with a `Hello World`:

```go
package main

import (
	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/net/ghttp"
)

func main() {
	s := g.Server()
	s.BindHandler("/", func(r *ghttp.Request) {
		r.Response.Write("Hello World!")
	})
	s.SetPort(8000)
	s.Run()
}
```

This is the simplest service. By default, it does not support static file processing and has only one endpoint: visiting [http://127.0.0.1:8000/](http://127.0.0.1:8000/) returns `Hello World!`.

At any time, you can obtain a default `Server` object through the `g.Server()` method, which uses the `singleton pattern`—calling it multiple times returns the same `Server` instance. Then call `s.SetPort(8000)` to bind the listening port and `Run()` to start the `Server`.

:::note
In `GoFrame v2`, if no listening address is specified via `SetPort` / `SetAddr` or a configuration file, `NewConfig()` sets `Address` to `":0"` (`ghttp.FreePortAddress`) by default, meaning the server binds to a **random free port** (the actual port is printed in startup logs and can be retrieved via `s.GetListenedPort()`).

It falls back to port `:80` only when `Address` is explicitly set to an empty string `""` (and `HTTPS` is not enabled). Therefore, in both local development and production, it is recommended to specify a port explicitly or configure `server.address` in your configuration file.
:::

Route registration will be introduced in subsequent chapters. Next, let's see how to create a `Server` that serves static files.

## Static Service

Create and run a `WebServer` that serves static files:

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

After creating the `Server` object, we can use `Set*` methods to configure its properties. This example uses three common methods:

1. `SetIndexFolder` controls whether directory file listings are allowed for the `Server` root directory (default is `false`).
2. `SetServerRoot` sets the `Server` static root directory (similar to `root` in `nginx`, empty by default; setting it automatically enables static file serving).
3. `SetPort` sets the listening port (port `8000` in this example, accessible via [http://127.0.0.1:8000/](http://127.0.0.1:8000/)).

`Server` has no root directory configured by default. Static file access is enabled only after setting a root directory (or adding static search paths).

## Multiple Port Listening

`Server` supports listening on multiple ports simultaneously by passing multiple port numbers to `SetPort` (for `HTTPS`, you can similarly use `SetHTTPSPort` to bind multiple ports; see the subsequent `HTTPS` chapter for details).

Let's look at an example:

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

After running this example, visiting any of the following URLs produces the same response:

```text
http://127.0.0.1:8100/
http://127.0.0.1:8200/
http://127.0.0.1:8300/
```

## Multi-instance Support

`Server` supports running multiple instances in the same process. Let's look at an example:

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

Here, different singleton names are passed to `g.Server` to identify distinct `Server` instances, so each name should be unique. Passing the same name returns the same `Server` instance across different `goroutines` or modules.

## Domain Binding

`Server` supports multi-domain binding, allowing different domains to bind to different services.

Let's look at a simple example:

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

Visiting [http://127.0.0.1:8000/](http://127.0.0.1:8000/) and [http://localhost:8000/](http://localhost:8000/) will display different outputs.

Additionally, the `Domain` method accepts multiple domain names separated by commas `,`, for example:

```go
s.Domain("localhost1,localhost2,localhost3").BindHandler("/", Hello2)
```

This registers `Hello2` to the specified 3 domains (`localhost1~3`), leaving it invisible to other domains.

Note that the parameters of `Domain` must be **exact** domain names and do **not support wildcards**—for example, `*.goframe.org` and `.goframe.org` are not supported, whereas `api.goframe.org` and `goframe.org` are valid domain parameters.

## Routing Features

`Server` provides powerful routing capabilities. Let's look at a simple example:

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

This example demonstrates a hybrid routing rule representing a class, course, student, and action. After starting the server, visit [http://127.0.0.1:8199/class3-math/john/score](http://127.0.0.1:8199/class3-math/john/score) to see each route parameter parsed and displayed. For detailed route registration rules, see [Router - Route Patterns](https://goframe.org/en/docs/web/router-pattern).

## Configuration Management

`GoFrame`'s core components provide convenient configuration management, allowing you to configure behavior simply by editing configuration files. In most scenarios, managing component settings via configuration files is recommended; see [Configuration](https://goframe.org/en/docs/web/server-config) for `Server` configuration details.

## Graceful Restart

`Server` provides built-in graceful restart support. See [Graceful Restart](https://goframe.org/en/docs/web/senior-hot-reload) for details.

## HTTPS Support

`Server` supports `HTTPS` and can serve both `HTTP` and `HTTPS` within a single process. See [HTTPS & TLS](https://goframe.org/en/docs/web/senior-https) for details.

## More Features

Please continue reading the following chapters for more features and capabilities.
