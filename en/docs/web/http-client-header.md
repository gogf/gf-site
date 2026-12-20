---
title: "HTTPClient - Header"
url: "https://goframe.org/en/docs/web/http-client-header"
markdown_url: "https://goframe.org/en/docs/web/http-client-header.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Web Server"
category: "Web Server / HTTPClient"
published: "2024-11-24"
updated: "2026-12-18"
description: "A complete guide to customizing HTTP request headers with GoFrame's gclient HTTP client, covering in-place methods SetHeader, SetHeaderMap, SetHeaderRaw, and SetAgent for User-Agent, as well as chainable methods Header and HeaderRaw. Includes runnable server and client examples with proper response closing."
keywords: ["HTTPClient", "gclient", "Custom Header", "GoFrame", "GoFrame Framework", "SetHeader", "SetHeaderMap", "SetHeaderRaw", "SetAgent", "Header", "HeaderRaw", "User-Agent", "Span-Id", "Trace-Id", "HTTP Request", "Client"]
---

# HTTPClient - Header

## Introduction

When sending requests with the `HTTP` client (`gclient`), you can customize the `Header` fields sent to the server either by mutating the client instance in place or by using chainable methods scoped to a single request.

Related methods:

```go
// Sets a single HTTP header on the current client instance (in place)
func (c *Client) SetHeader(key, value string) *Client

// Sets multiple HTTP headers from a map on the current client instance (in place)
func (c *Client) SetHeaderMap(m map[string]string) *Client

// Sets HTTP headers from a raw multi-line header string on the current client instance (in place)
func (c *Client) SetHeaderRaw(headers string) *Client

// Shortcut to set the User-Agent header on the current client instance (in place)
func (c *Client) SetAgent(agent string) *Client

// Chainable method: clones the client and sets HTTP headers from a map for the chained request
func (c *Client) Header(m map[string]string) *Client

// Chainable method: clones the client and sets HTTP headers from a raw string for the chained request
func (c *Client) HeaderRaw(headers string) *Client
```

:::tip
- `SetHeader`, `SetHeaderMap`, `SetHeaderRaw`, and `SetAgent` modify the current `Client` instance in place;
- `Header` and `HeaderRaw` are chainable methods that first call `Clone()`, applying headers only to the chained request without affecting the original client;
- If you set the `Host` header, `gclient` automatically applies it to `req.Host`.
:::

## Usage Examples

Below is an example where the client sends custom `Span-Id` and `Trace-Id` headers to the server.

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
		r.Response.Writef(
			"Span-Id:%s,Trace-Id:%s",
			r.Header.Get("Span-Id"),
			r.Header.Get("Trace-Id"),
		)
	})
	s.SetPort(8199)
	s.Run()
}
```

For demonstration purposes, the server simply echoes back the received `Span-Id` and `Trace-Id` headers to the client.

### Client

#### 1. Using `SetHeader` and `SetAgent`

```go
package main

import (
	"fmt"

	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/os/gctx"
)

func main() {
	c := g.Client()
	c.SetAgent("MyCustomAgent/1.0")
	c.SetHeader("Span-Id", "0.0.1")
	c.SetHeader("Trace-Id", "NBC56410N97LJ016FQA")
	r, err := c.Get(gctx.New(), "http://127.0.0.1:8199/")
	if err != nil {
		panic(err)
	}
	defer r.Close()
	fmt.Println(r.ReadAllString())
}
```

Create an `HTTP` client using `g.Client()`, set `User-Agent` with `c.SetAgent`, and attach custom headers with `c.SetHeader`.

#### 2. Using `SetHeaderRaw`

`SetHeaderRaw` lets you configure multiple headers conveniently using a raw multi-line `Key: Value` string:

```go
package main

import (
	"fmt"

	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/os/gctx"
)

func main() {
	c := g.Client()
	c.SetHeaderRaw(`
		Referer: https://localhost
		Span-Id: 0.0.1
		Trace-Id: NBC56410N97LJ016FQA
		User-Agent: MyTestClient
	`)
	r, err := c.Get(gctx.New(), "http://127.0.0.1:8199/")
	if err != nil {
		panic(err)
	}
	defer r.Close()
	fmt.Println(r.ReadAllString())
}
```

#### 3. Using Chainable `Header` / `HeaderRaw`

When reusing a client instance and attaching headers for a single request only, use the chainable `Header` or `HeaderRaw` methods:

```go
package main

import (
	"fmt"

	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/os/gctx"
)

func main() {
	ctx := gctx.New()
	c := g.Client()

	// Chainable Header setting via map
	r, err := c.Header(g.MapStrStr{
		"Span-Id":  "0.0.1",
		"Trace-Id": "NBC56410N97LJ016FQA",
	}).Get(ctx, "http://127.0.0.1:8199/")
	if err != nil {
		panic(err)
	}
	defer r.Close()
	fmt.Println(r.ReadAllString())
}
```

### Execution Result

After executing the client code, the terminal prints the server response:

```text
Span-Id:0.0.1,Trace-Id:NBC56410N97LJ016FQA
```
