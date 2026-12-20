---
title: "HTTPClient - Cookie"
url: "https://goframe.org/en/docs/web/http-client-cookie"
markdown_url: "https://goframe.org/en/docs/web/http-client-cookie.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Web Server"
category: "Web Server / HTTPClient"
published: "2024-11-24"
updated: "2026-12-18"
description: "A complete guide to customizing and managing Cookies with GoFrame's gclient HTTP client, including in-place SetCookie and SetCookieMap, chainable Cookie for per-request overrides, and SetBrowserMode for automatically storing and sending server-issued Cookies. Includes runnable server and client examples with proper response closing."
keywords: ["HTTPClient", "gclient", "Custom Cookie", "GoFrame", "GoFrame Framework", "SetCookie", "SetCookieMap", "Cookie", "SetBrowserMode", "Browser Mode", "HTTP Client", "ghttp", "CookieJar", "Session Persistence", "Server"]
---

# HTTPClient - Cookie

## Introduction

When sending requests with the `HTTP` client (`gclient`), you can customize the `Cookie` headers sent to the server, or enable browser mode to automatically store and send back server-issued `Cookie`s across subsequent requests.

Related methods:

```go
// Sets a single Cookie pair on the current client instance (in place)
func (c *Client) SetCookie(key, value string) *Client

// Sets multiple Cookie pairs on the current client instance (in place)
func (c *Client) SetCookieMap(m map[string]string) *Client

// Chainable method: clones the client and sets Cookie items for the chained request
func (c *Client) Cookie(m map[string]string) *Client

// Enables browser mode: automatically saves server Set-Cookie headers and sends them on subsequent requests
func (c *Client) SetBrowserMode(enabled bool) *Client
```

:::tip
- `SetCookie` and `SetCookieMap` mutate the current `Client` instance in place;
- `Cookie` is a chainable method that first calls `Clone()`, applying cookies only to the chained request—ideal when sharing a base client across concurrent requests;
- `SetBrowserMode(true)` initializes a standard library `cookiejar.Jar` on the client, making it easy to maintain login sessions or `Session Cookie`s returned by the server.
:::

## Usage Examples

Below is a simple server and client example demonstrating how to customize and manage `Cookie`s.

### Server

```go
package main

import (
	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/net/ghttp"
)

func main() {
	s := g.Server()
	s.BindHandler("/", func(r *ghttp.Request) {
		r.Response.Write(r.Cookie.Map())
	})
	s.SetPort(8199)
	s.Run()
}
```

For demonstration purposes, the server simply returns all received `Cookie` parameters back to the client.

### Client

#### 1. Using the `SetCookie` Method

```go
package main

import (
	"fmt"

	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/os/gctx"
)

func main() {
	c := g.Client()
	c.SetCookie("name", "john")
	c.SetCookie("score", "100")
	r, err := c.Get(gctx.New(), "http://127.0.0.1:8199/")
	if err != nil {
		panic(err)
	}
	defer r.Close()
	fmt.Println(r.ReadAllString())
}
```

Create an `HTTP` client using `g.Client()` and set custom `Cookie` parameters `name` and `score` via `c.SetCookie`.

#### 2. Using the `SetCookieMap` Method

`SetCookieMap` lets you set multiple `Cookie` key-value pairs in one call:

```go
package main

import (
	"fmt"

	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/os/gctx"
)

func main() {
	c := g.Client()
	c.SetCookieMap(g.MapStrStr{
		"name":  "john",
		"score": "100",
	})
	r, err := c.Get(gctx.New(), "http://127.0.0.1:8199/")
	if err != nil {
		panic(err)
	}
	defer r.Close()
	fmt.Println(r.ReadAllString())
}
```

#### 3. Using the Chainable `Cookie` Method

To attach `Cookie`s for a single request chain without mutating the original client instance, use the chainable `Cookie` method:

```go
package main

import (
	"fmt"

	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/os/gctx"
)

func main() {
	r, err := g.Client().Cookie(g.MapStrStr{
		"name":  "john",
		"score": "100",
	}).Get(gctx.New(), "http://127.0.0.1:8199/")
	if err != nil {
		panic(err)
	}
	defer r.Close()
	fmt.Println(r.ReadAllString())
}
```

#### 4. Using `SetBrowserMode` to Automatically Persist Server Cookies

When you want the client to automatically save `Set-Cookie` headers returned by the server and include them on subsequent requests, enable browser mode:

```go
package main

import (
	"fmt"

	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/os/gctx"
)

func main() {
	ctx := gctx.New()
	c := g.Client().SetBrowserMode(true)

	// First request (e.g., login): Set-Cookie headers returned by the server are saved in the CookieJar
	r1, err := c.Post(ctx, "http://127.0.0.1:8199/login", g.Map{
		"username": "john",
		"password": "secret",
	})
	if err != nil {
		panic(err)
	}
	r1.Close()

	// Subsequent requests automatically carry the stored Cookies
	r2, err := c.Get(ctx, "http://127.0.0.1:8199/")
	if err != nil {
		panic(err)
	}
	defer r2.Close()
	fmt.Println(r2.ReadAllString())
}
```

### Execution Result

After running the `SetCookie`, `SetCookieMap`, or `Cookie` client example above, the terminal prints the server response:

```text
map[name:john score:100]
```

As shown, the server has received the custom `Cookie` parameters sent by the client.
