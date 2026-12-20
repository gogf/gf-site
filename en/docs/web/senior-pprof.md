---
title: "PProf Performance Analysis"
url: "https://goframe.org/en/docs/web/senior-pprof"
markdown_url: "https://goframe.org/en/docs/web/senior-pprof.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Web Server"
category: "Web Server / Advanced Features"
published: "2024-11-24"
updated: "2026-12-18"
description: "A complete guide to enabling and using PProf performance profiling in GoFrame web servers. Covers Server.EnablePProf, domain-scoped Domain.EnablePProf, YAML configuration options pprofEnabled and pprofPattern, accurate StartPProfServer(address, pattern...) signature and non-blocking usage, built-in PProf profiles, go tool pprof CPU/heap/goroutine analysis, and production security best practices."
keywords: ["GoFrame", "GoFrame Framework", "PProf", "Performance Analysis", "EnablePProf", "Domain.EnablePProf", "StartPProfServer", "pprofEnabled", "pprofPattern", "go tool pprof", "CPU Profiling", "Heap Profiling", "Goroutine Profiling", "Flame Graph", "Graphviz", "ghttp"]
---

# PProf Performance Analysis

## Introduction

`GoFrame`'s `Web Server` integrates Go's standard `pprof` profiling endpoints out of the box. You can enable profiling via code or configuration files and customize its route prefix (defaulting to `/debug/pprof` when omitted).

Core methods:

```go
// Enable PProf on the server's default domain (default prefix: /debug/pprof)
func (s *Server) EnablePProf(pattern ...string)

// Enable PProf only on specific domain(s) (default prefix: /debug/pprof)
func (d *Domain) EnablePProf(pattern ...string)

// Start an independent non-blocking PProf server (named "pprof-server", default prefix: /debug/pprof)
func StartPProfServer(address string, pattern ...string) (s *Server, err error)
```

## Enabling `PProf`

:::warning
Enabling `PProf`—especially with `mutex`/`block` profiling or during active CPU sampling—incurs some runtime overhead. Furthermore, `PProf` endpoints expose sensitive runtime stacks and command-line arguments. In production, always restrict access by binding to loopback (`127.0.0.1`), using an internal domain, or protecting endpoints with [BasicAuth Authentication](https://goframe.org/en/docs/web/senior-basic-auth); never expose `/debug/pprof` directly to the public internet.
:::

### 1. Enabling via `Server.EnablePProf`

Call `s.EnablePProf()` directly on your server (optionally passing a custom prefix such as `s.EnablePProf("/internal/pprof")`):

```go
package main

import (
	"runtime"

	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/net/ghttp"
)

func main() {
	runtime.SetMutexProfileFraction(1) // (Optional) Enable mutex contention profiling
	runtime.SetBlockProfileRate(1)     // (Optional) Enable blocking operation profiling

	s := g.Server()
	s.EnablePProf()
	s.BindHandler("/", func(r *ghttp.Request) {
		r.Response.Writeln("Hello World!")
	})
	s.SetPort(8199)
	s.Run()
}
```

Calling `s.EnablePProf()` registers the following 5 routes by default:

```text
/debug/pprof/*action
/debug/pprof/cmdline
/debug/pprof/profile
/debug/pprof/symbol
/debug/pprof/trace
```

`/debug/pprof/*action` serves the HTML index page and runtime profiles (`heap`, `goroutine`, `block`, `mutex`, etc.), while the remaining routes map to standard `net/http/pprof` endpoints for `go tool pprof`.

### 2. Domain-Scoped Activation via `Domain.EnablePProf`

To restrict `PProf` to an internal operations domain rather than exposing it on public domains, use `Domain.EnablePProf(pattern ...string)`:

```go
package main

import (
	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/net/ghttp"
)

func main() {
	s := g.Server()
	s.Domain("pprof.internal").EnablePProf("/debug/pprof")
	s.BindHandler("/", func(r *ghttp.Request) {
		r.Response.Writeln("Hello World!")
	})
	s.SetPort(8199)
	s.Run()
}
```

### 3. Enabling via Configuration File

`ServerConfig` provides `PProfEnabled` and `PProfPattern`, allowing environment-based toggling directly in `config.yaml`:

```yaml
server:
  address:      ":8199"
  pprofEnabled: true
  pprofPattern: "/debug/pprof" # Optional; defaults to "/debug/pprof" when empty
```

### 4. Starting a Standalone Server via `StartPProfServer`

For long-running processes without an HTTP server (such as cron workers, queue consumers, or `gRPC` services)—or to isolate `PProf` on a separate internal port—call the package-level function `ghttp.StartPProfServer`:

```go
func StartPProfServer(address string, pattern ...string) (s *Server, err error)
```

:::note
The first parameter of `StartPProfServer` is an `address string` (such as `":8199"` or `"127.0.0.1:8299"`), NOT an integer port. Internally it calls the **non-blocking** `s.Start()`, so **do NOT wrap it in `go`**—call it directly and inspect the returned `err`. In standalone processes without another blocking loop, call `g.Wait()` (or run your main service loop) to keep the process alive.
:::

**Example 1: Standalone Non-HTTP Process**

```go
package main

import (
	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/net/ghttp"
)

func main() {
	if _, err := ghttp.StartPProfServer("127.0.0.1:8199"); err != nil {
		panic(err)
	}
	// Start other long-running services (cron jobs, gRPC server, etc.) or block with g.Wait()
	g.Wait()
}
```

**Example 2: Isolated PProf Port Alongside an HTTP Server (Recommended for Production)**

Bind the business server on `:8199` and isolate the `PProf Server` on the loopback address `127.0.0.1:8299`:

```go
package main

import (
	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/net/ghttp"
)

func main() {
	// Start an isolated PProf server bound only to loopback so it is not exposed on the business port
	if _, err := ghttp.StartPProfServer("127.0.0.1:8299"); err != nil {
		panic(err)
	}

	s := g.Server()
	s.BindHandler("/", func(r *ghttp.Request) {
		r.Response.Writeln("Hello World!")
	})
	s.SetPort(8199)
	s.Run()
}
```

## Common `PProf` Profiles

| Profile | Description |
| --- | --- |
| `heap` | Sampling of live heap memory allocations for monitoring memory usage and investigating leaks |
| `allocs` | Sampling of all past memory allocations since process startup |
| `threadcreate` | Stack traces that led to the creation of new OS threads |
| `goroutine` | Stack traces of all active `goroutines` |
| `block` | Stack traces where `goroutines` blocked waiting on synchronization primitives (channels, locks, etc.); disabled by default—enable with `runtime.SetBlockProfileRate` |
| `mutex` | Stack traces of holders of contended mutexes; disabled by default—enable with `runtime.SetMutexProfileFraction` |

## `PProf` Web Pages

For quick inspection, visit `/debug/pprof` directly in your browser:

1. `pprof` index page

![](https://goframe.org/markdown/0c6356506eecaa796495070aab32fcb6.png)

2. Heap usage

![](https://goframe.org/markdown/990043747df320652c2ab0944f259f73.png)

3. Active `goroutine` details

![](https://goframe.org/markdown/4aad1989545e9fe67cf46de3b06686aa.png)

## Profiling Collection & Analysis🔥

:::tip
The screenshots below come from a sample project and are provided for reference.
:::

For in-depth bottleneck analysis, use the `go tool pprof` CLI to collect profiles and open the interactive web UI:

```bash
go tool pprof -http :8080 "http://127.0.0.1:8199/debug/pprof/profile"
```

You can also download a profile snapshot first and analyze it offline:

```bash
curl "http://127.0.0.1:8199/debug/pprof/profile" > pprof.profile
go tool pprof -http :8080 pprof.profile
```

CPU profiling collects samples for `30` seconds by default (customizable via `?seconds=60`; ensure representative traffic hits the server during collection). Once complete, explore the report via the web UI or CLI commands such as `top10` and `web`. For more details, refer to the official Go blog: [go.dev/blog/pprof](https://go.dev/blog/pprof).

### CPU Profiling

```bash
$ go tool pprof -http :8080 "http://127.0.0.1:8199/debug/pprof/profile"
Serving web UI on http://localhost:8080
```

:::tip
Rendering call graphs requires `Graphviz`: install it via `sudo apt-get install graphviz` on `Ubuntu`/`Debian`, or `brew install graphviz` on `macOS`.
:::

The browser opens automatically to display the CPU call graph:

![](https://goframe.org/markdown/56387af30ed4e111df652c5918f36313.png)

You can also switch to the Flame Graph view for a clearer breakdown of hot paths:

![](https://goframe.org/markdown/69a078ee228fa5ae63e91ea8bd45b6db.png)

### Memory Profiling

```bash
$ go tool pprof -http :8080 "http://127.0.0.1:8199/debug/pprof/heap"
Serving web UI on http://localhost:8080
```

Call graph view:

![](https://goframe.org/markdown/3740981520744e6a3831ba5f2c811e23.png)

Flame Graph view for allocation hotspots:

![](https://goframe.org/markdown/8f5ef1007b9eaddab88adadfff9f6101.png)

### `goroutine` Profiling

```bash
$ go tool pprof -http :8080 "http://127.0.0.1:8199/debug/pprof/goroutine"
Serving web UI on http://localhost:8080
```

Graph view (Flame Graph is also available):

![](https://goframe.org/markdown/adbc81d2a903ede5454eeb85c2ca5743.png)
