---
title: "Graceful Restart"
url: "https://goframe.org/en/docs/web/senior-hot-reload"
markdown_url: "https://goframe.org/en/docs/web/senior-hot-reload.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Web Server"
category: "Web Server / Advanced Features"
published: "2024-11-24"
updated: "2026-12-18"
description: "A complete guide to graceful restart and graceful shutdown for GoFrame v2 HTTP servers. Covers graceful, gracefulTimeout, and gracefulShutdownTimeout configuration and setters, accurate package-level functions RestartAllServer and ShutdownAllServer alongside Server.EnableAdmin and Server.Shutdown, /debug/admin endpoints (/restart and /shutdown), Unix signals (SIGUSR1 for restart; SIGINT/SIGQUIT/SIGTERM/SIGABRT for graceful shutdown), Windows restart behavior (including the v2.10.3 fix), and multi-server examples."
keywords: ["GoFrame", "GoFrame Framework", "Graceful Restart", "Hot Reload", "Graceful", "SetGraceful", "SetGracefulTimeout", "SetGracefulShutdownTimeout", "RestartAllServer", "ShutdownAllServer", "EnableAdmin", "SIGUSR1", "SIGTERM", "Server Management", "Graceful Shutdown", "ghttp"]
---

# Graceful Restart

## Introduction

`Graceful restart` (`hot reload`) allows a `WebServer` to restart and switch to an updated binary without interrupting in-flight requests. During deployment, while version `A` is running, you can replace the executable with version `B` (or pass a new executable path) and trigger a graceful restart so new connections are seamlessly served by the new process while existing requests finish cleanly on the old process before it exits.

`GoFrame` supports managing server restarts and graceful shutdowns via `Web admin pages/APIs`, `OS signals` (`*nix` systems), and `Go APIs`.

## Enabling the Feature & Timeout Configuration

Graceful restart is **disabled** by default. You can enable it via configuration files or Go methods; see [Configuration - File Template](https://goframe.org/en/docs/web/server-config-file-template).

### Configuration Options & Methods

```go
func (s *Server) SetGraceful(graceful bool)
func (s *Server) GetGraceful() bool
func (s *Server) SetGracefulTimeout(gracefulTimeout int)
func (s *Server) GetGracefulTimeout() int
func (s *Server) SetGracefulShutdownTimeout(gracefulShutdownTimeout int)
func (s *Server) GetGracefulShutdownTimeout() int
```

| `config.yaml` Key | Method | Default | Description |
| --- | --- | --- | --- |
| `graceful` | `SetGraceful(bool)` | `false` | Enables graceful reload (**process-wide** across all `Server` instances; `SetGraceful` was added in `v2.7.4`) |
| `gracefulTimeout` | `SetGracefulTimeout(int)` | `2` (seconds) | Delay (in seconds) before the newly spawned child process notifies the parent process to shut down gracefully |
| `gracefulShutdownTimeout` | `SetGracefulShutdownTimeout(int)` | `5` (seconds) | Configured maximum survival time (in seconds) before stopping the server |

`config.yaml` example:

```yaml
server:
  address:                 ":8199"
  graceful:                true
  gracefulTimeout:         5
  gracefulShutdownTimeout: 10
```

:::note
In `GoFrame v2.10.6`, `newGracefulServer` also passes `s.config.GracefulTimeout` as the underlying `http.Server.Shutdown` timeout (`graceful.ServerConfig.GracefulShutdownTimeout`). Therefore, if your service handles long-running requests (for example, endpoints taking over 10 seconds), increase `gracefulTimeout` (as well as `gracefulShutdownTimeout`) to exceed your longest request duration so in-flight requests are not cut off early.
:::

:::tip
When graceful restart is enabled, GoFrame uses `gproc` IPC and binds a random local TCP port to exchange exit notifications between parent and child processes.
:::

## Important Notes

- **Platform Differences**: True socket file-descriptor (FD) inheritance for zero-downtime graceful reload is only supported on `*nix` systems (`Linux`, `macOS`, `FreeBSD`, etc.). Because `Windows` does not support passing listening socket FDs from a parent process, restarting on `Windows` performs a **full restart** (spawning the new process to take over and stopping the old process; in-flight requests are not seamlessly transferred). Note that `GoFrame v2.10.3` (#4809) fixed a bug where triggering `/debug/admin/restart` via Web Admin on `Windows` only shut down the server without spawning the new process.
- **How to Run**: Always compile a standalone binary (`go build`) before testing graceful restart. **Do NOT use IDE Run (such as GoLand) or `go run`**, because they launch your program under a wrapper parent process that interferes with parent/child IPC and reload handoff.
- **Action Rate Limit**: To prevent rapid duplicate triggers, `RestartAllServer` and `ShutdownAllServer` enforce a minimum interval of `2000ms` (2 seconds) between management operations.

## Management Methods

The core GoFrame v2 functions and methods for restarting and shutting down servers are:

```go
// Package-level management functions (operate on all Server instances in the current process)
func RestartAllServer(ctx context.Context, newExeFilePath string) error
func ShutdownAllServer(ctx context.Context) error

// Server instance methods
func (s *Server) Shutdown() error
func (s *Server) EnableAdmin(pattern ...string)
```

:::warning
`ghttp.Server` in GoFrame v2 does **NOT** have a `s.Restart(...)` method. Use the package-level function `ghttp.RestartAllServer(ctx, newExeFilePath)` to restart servers in the process, `ghttp.ShutdownAllServer(ctx)` to gracefully shut down all servers, or `s.Shutdown()` to gracefully shut down a single `Server` instance.
:::

### `ghttp.RestartAllServer` and `ghttp.ShutdownAllServer`

- `ghttp.RestartAllServer(ctx context.Context, newExeFilePath string) error`: Restarts all `Server` instances in the current process (graceful reload on `*nix`, full restart on `Windows`). Requires `graceful` to be enabled (otherwise returns `graceful reload feature is disabled`).
  - `newExeFilePath` optionally specifies the path to a new executable binary; pass `""` to reuse the current process executable (`gfile.SelfPath()`).
  - On `Windows`, a running `.exe` cannot be overwritten in place; compiling the new version to a separate file path and passing it via `newExeFilePath` simplifies upgrades.
- `ghttp.ShutdownAllServer(ctx context.Context) error`: Gracefully shuts down all `Server` instances in the current process (deregistering services and waiting for active requests within the timeout).

### `EnableAdmin`

`s.EnableAdmin(pattern ...string)` registers the built-in admin controller at the specified route prefix (defaulting to `/debug/admin`), exposing three endpoints:

| Route (Default Prefix) | Description |
| --- | --- |
| `/debug/admin` | Admin index page showing the current `Pid`, executable file path, and Restart/Shutdown links |
| `/debug/admin/restart` | Calls `ghttp.RestartAllServer` to restart all servers in the process; accepts an optional `?newExeFilePath=...` query parameter |
| `/debug/admin/shutdown` | Calls `r.Server.Shutdown()` after a 1-second delay so the HTTP response finishes sending to the client |

- In production, **always customize the admin route to a private path** (e.g., `s.EnableAdmin("/internal/secret-admin")`) and protect it with internal network restrictions, middleware, or [BasicAuth Authentication](https://goframe.org/en/docs/web/senior-basic-auth). Never expose it directly to the public internet.
- In multi-node deployments, operations scripts typically call the protected `/restart` or `/shutdown` endpoints programmatically rather than clicking links manually on each node.

## Usage Examples

### Example 1: Basic Usage

```go
package main

import (
	"time"

	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/net/ghttp"
	"github.com/gogf/gf/v2/os/gproc"
)

func main() {
	s := g.Server()
	s.BindHandler("/", func(r *ghttp.Request) {
		r.Response.Writeln("Hello!")
	})
	s.BindHandler("/pid", func(r *ghttp.Request) {
		r.Response.Writeln(gproc.Pid())
	})
	s.BindHandler("/sleep", func(r *ghttp.Request) {
		r.Response.Writeln(gproc.Pid())
		time.Sleep(10 * time.Second)
		r.Response.Writeln(gproc.Pid())
	})
	s.SetGraceful(true)
	// /sleep takes 10s; set GracefulTimeout > 10s so in-flight requests finish cleanly
	s.SetGracefulTimeout(15)
	s.EnableAdmin()
	s.SetPort(8199)
	s.Run()
}
```

Compile and run the binary with `go build -o app main.go && ./app`, then test graceful restart with the following steps:

1. Visit [http://127.0.0.1:8199/pid](http://127.0.0.1:8199/pid) to view the current process `PID`:

![](https://goframe.org/markdown/7b28a1e44a96f3410e3e9a6d53a59523.png)

2. Visit [http://127.0.0.1:8199/sleep](http://127.0.0.1:8199/sleep), which takes 10 seconds to complete, to verify that in-flight requests are not dropped during reload:

![](https://goframe.org/markdown/1f7d22a5a51104abc7ad80b2181e3fc6.png)

3. Immediately open another tab and visit [http://127.0.0.1:8199/debug/admin](http://127.0.0.1:8199/debug/admin):

![](https://goframe.org/markdown/8e54c1d520f7856a88e951e3391e1f3b.png)

4. Click the `Restart` link; on `*nix` systems, the server spawns the new process immediately for graceful reload:

![](https://goframe.org/markdown/67eeff6f5cd3e726e24dfc17a5128db4.png)

The terminal logs the reload lifecycle (exact timestamps and PIDs vary by run):

```text
2026-12-18T14:00:01.102+08:00 [INFO] pid[11511]: http server started listening on [:8199]
2026-12-18T14:00:06.215+08:00 [INFO] 11511: server restarting by web admin
2026-12-18T14:00:06.221+08:00 [INFO] pid[16358]: http server reloaded listening on [:8199]
2026-12-18T14:00:21.224+08:00 [INFO] pid[11511]: server gracefully shutting down by api
2026-12-18T14:00:21.225+08:00 [INFO] pid[11511]: all servers shutdown
```

5. The in-flight `/sleep` request completes cleanly after 10 seconds without interruption. Subsequent requests to `/pid` (or refreshing `/sleep`) now display the new process `PID`, confirming that new traffic has seamlessly transitioned to the new process while the old process exited gracefully:

![](https://goframe.org/markdown/e21dfd1e4d9c4cd0a8e4ce042dc5dcaf.png)

### Example 2: HTTPS Support

```go
package main

import (
	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/net/ghttp"
)

func main() {
	s := g.Server()
	s.BindHandler("/", func(r *ghttp.Request) {
		r.Response.Writeln("Hello!")
	})
	s.SetGraceful(true)
	s.EnableHTTPS("server.crt", "server.key")
	s.EnableAdmin()
	s.SetPort(8200)
	s.Run()
}
```

Graceful restart works seamlessly with `HTTPS` servers as well. After building and running the binary:

1. Visit [https://127.0.0.1:8200/debug/admin/restart](https://127.0.0.1:8200/debug/admin/restart) to gracefully reload the `HTTPS` server;
2. Visit [https://127.0.0.1:8200/debug/admin/shutdown](https://127.0.0.1:8200/debug/admin/shutdown) to gracefully shut down the `HTTPS` server.

The terminal displays the full lifecycle logs (`https server started listening` -> `https server reloaded listening` -> `all servers shutdown`).

### Example 3: Multi-Service and Multi-Port

`GoFrame`'s graceful restart also supports multiple `Server` instances and multiple listening ports within the same process:

```go
package main

import (
	"github.com/gogf/gf/v2/frame/g"
)

func main() {
	s1 := g.Server("s1")
	s1.SetGraceful(true)
	s1.EnableAdmin()
	s1.SetPort(8100, 8200)
	if err := s1.Start(); err != nil {
		panic(err)
	}

	s2 := g.Server("s2")
	s2.SetGraceful(true)
	s2.EnableAdmin()
	s2.SetPort(8300, 8400)
	if err := s2.Start(); err != nil {
		panic(err)
	}

	g.Wait()
}
```

This example launches two servers, `s1` (ports `8100`, `8200`) and `s2` (ports `8300`, `8400`). After building and running:

- Visiting [http://127.0.0.1:8100/debug/admin/restart](http://127.0.0.1:8100/debug/admin/restart) gracefully restarts all servers in the process (all 4 ports across `s1` and `s2`);
- Visiting [http://127.0.0.1:8100/debug/admin/shutdown](http://127.0.0.1:8100/debug/admin/shutdown) gracefully shuts down `s1` (to shut down every server in the process at once, send `SIGTERM` or call `ghttp.ShutdownAllServer(ctx)`).

## Command-Line Signal Management

In addition to web endpoints, `*nix` deployments can control servers directly with OS signals.

### Restart Service (`*nix` Only)

Send `SIGUSR1` to the server process (`graceful` must be enabled; otherwise GoFrame logs `graceful reload feature is disabled`):

```shell
kill -SIGUSR1 <PID>
```

### Graceful Shutdown

The underlying `gproc` package listens for **`SIGINT`, `SIGQUIT`, `SIGTERM`, and `SIGABRT`** for graceful shutdown. In production, `SIGTERM` is typically used (or `Ctrl+C` for `SIGINT` in an interactive terminal):

```shell
kill -SIGTERM <PID>
```

:::warning
- **Never use `SIGKILL` (`kill -9`) for graceful shutdown!** The operating system kernel does not allow any process to catch or handle `SIGKILL`; it immediately terminates the process, dropping all in-flight requests and skipping cleanup.
- `GoFrame`'s `gproc` does **NOT** listen for `SIGHUP` by default; use `SIGTERM` or `SIGINT` for graceful shutdown.
:::

## Programmatic Management

From application code, scheduled jobs, or custom admin endpoints, call the package-level functions or retrieve a `Server` singleton via `g.Server(name)`:

```go
package admin

import (
	"context"

	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/net/ghttp"
)

func RestartAll(ctx context.Context) error {
	// Pass "" to reuse the current binary path, or provide an absolute path to a new executable
	return ghttp.RestartAllServer(ctx, "")
}

func ShutdownAll(ctx context.Context) error {
	// Gracefully shut down all Server instances in the current process
	return ghttp.ShutdownAllServer(ctx)
}

func ShutdownSingle() error {
	// Gracefully shut down only the named Server instance
	return g.Server("s1").Shutdown()
}
```
