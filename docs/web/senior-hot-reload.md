---
title: "平滑重启特性"
url: "https://goframe.org/docs/web/senior-hot-reload"
markdown_url: "https://goframe.org/docs/web/senior-hot-reload.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "WEB 服务开发"
category: "WEB 服务开发 / 高级特性"
published: "2024-10-21"
updated: "2026-12-18"
description: "全面介绍GoFrame v2框架中WebServer的平滑重启与优雅关闭核心特性。详细说明graceful、gracefulTimeout与gracefulShutdownTimeout配置项及对应设置方法，准确梳理包级函数RestartAllServer、ShutdownAllServer以及Server实例的EnableAdmin与Shutdown方法，完整演示内置管理页面与重启关闭接口、类Unix系统命令行信号（SIGUSR1平滑重启与SIGINT/SIGQUIT/SIGTERM/SIGABRT优雅关闭）、Windows平台完整重启机制（含v2.10.3修复说明），并提供单服务、HTTPS及多服务多端口完整代码示例。"
keywords: ["GoFrame", "GoFrame框架", "平滑重启", "热重启", "Graceful", "SetGraceful", "SetGracefulTimeout", "SetGracefulShutdownTimeout", "RestartAllServer", "ShutdownAllServer", "EnableAdmin", "SIGUSR1", "SIGTERM", "WebServer管理", "优雅关闭", "ghttp"]
---

# 平滑重启特性

## 基本介绍

`平滑重启`（`热重启`）是指 `WebServer` 在重启更新时不中断当前正在处理的已有请求。该特性在版本发布时非常实用：例如正在运行版本 `A` 时，可以将新版本 `B` 的可执行文件替换（或指定新二进制路径），通过平滑重启无缝将新连接过渡到新进程，同时等待旧进程中的存量请求自然执行完毕后再安全退出。

`GoFrame` 框架提供了 `Web 管理页面/接口`、`命令行系统信号`（`*nix` 系统）以及 `Go 代码 API` 三种管理方式，用于执行服务的平滑重启与优雅关闭操作。

## 特性开启与超时配置

默认情况下平滑重启特性是**关闭**的，可通过配置文件或代码方法开启，详见 [服务配置-配置文件模板](https://goframe.org/docs/web/server-config-file-template) 。

### 配置项与对应方法

```go
func (s *Server) SetGraceful(graceful bool)
func (s *Server) GetGraceful() bool
func (s *Server) SetGracefulTimeout(gracefulTimeout int)
func (s *Server) GetGracefulTimeout() int
func (s *Server) SetGracefulShutdownTimeout(gracefulShutdownTimeout int)
func (s *Server) GetGracefulShutdownTimeout() int
```

| 配置项（`config.yaml`） | 对应方法 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `graceful` | `SetGraceful(bool)` | `false` | 是否开启平滑重启特性（**全局生效**，作用于当前进程内的所有 `Server` 实例；`SetGraceful` 自 `v2.7.4` 起提供） |
| `gracefulTimeout` | `SetGracefulTimeout(int)` | `2`（秒） | 平滑重启时，新启动的子进程延迟通知父进程优雅退出的时间（秒） |
| `gracefulShutdownTimeout` | `SetGracefulShutdownTimeout(int)` | `5`（秒） | 配置项中定义的关闭服务前等待存量请求完成的最大存活时间（秒） |

`config.yaml` 配置示例：

```yaml
server:
  address:                 ":8199"
  graceful:                true
  gracefulTimeout:         5
  gracefulShutdownTimeout: 10
```

:::note
在 `GoFrame v2.10.6` 中，底层 `newGracefulServer` 创建优雅关闭实例时同时会将 `s.config.GracefulTimeout` 传入底层 `http.Server.Shutdown` 的超时上下文（`graceful.ServerConfig.GracefulShutdownTimeout`）。因此，如果业务中存在耗时较长的请求（例如 10 秒以上的慢接口），建议将 `gracefulTimeout`（以及 `gracefulShutdownTimeout`）均调大至足以覆盖最长请求耗时，避免存量请求在优雅退出时因超时被提前截断。
:::

:::tip
平滑重启开启后，框架会通过 `gproc` 进程通信机制在本地打开一个随机端口的 `TCP` 监听用于父子进程间交换退出通知消息。
:::

## 注意事项

- **系统差异**：真正的套接字文件描述符（FD）继承式平滑重启仅支持 `*nix` 系统（`Linux`/`macOS`/`FreeBSD` 等）。`Windows` 操作系统不支持父子进程间传递监听套接字句柄，因此在 `Windows` 下执行重启为**完整重启**（先拉起新进程接管并结束旧进程，存量请求无法平滑过渡）。此外，`GoFrame v2.10.3`（#4809）修复了 `Windows` 下通过 Web Admin 访问 `/debug/admin/restart` 时仅关闭旧服务而未成功拉起新进程的问题。
- **运行方式**：测试平滑重启特性时请先使用 `go build` 编译出独立二进制可执行文件再运行，**切勿使用 IDE Run（如 GoLand）或 `go run` 命令**，因为这两种方式会通过额外的父进程托管运行，导致平滑重启时子父进程通信及状态交接失败。
- **操作频率限制**：为避免短时间内重复触发管理操作，调用 `RestartAllServer` 或 `ShutdownAllServer` 时框架内置了 `2000ms`（2 秒）的最小间隔限制，过于频繁调用会返回错误。

## 管理方法

GoFrame v2 中涉及服务重启与关闭的核心函数及方法如下：

```go
// 包级管理函数：作用于当前进程内的所有 Server 实例
func RestartAllServer(ctx context.Context, newExeFilePath string) error
func ShutdownAllServer(ctx context.Context) error

// Server 实例管理方法
func (s *Server) Shutdown() error
func (s *Server) EnableAdmin(pattern ...string)
```

:::warning
GoFrame v2 的 `Server` 实例上**没有** `s.Restart(...)` 方法！重启进程内的 Web 服务请统一使用包级函数 `ghttp.RestartAllServer(ctx, newExeFilePath)`；关闭所有服务可使用 `ghttp.ShutdownAllServer(ctx)`，仅关闭单个指定实例可使用 `s.Shutdown()`。
:::

### `ghttp.RestartAllServer` 与 `ghttp.ShutdownAllServer`

- `ghttp.RestartAllServer(ctx context.Context, newExeFilePath string) error`：重启当前进程内的所有 `Server`（`*nix` 下为平滑重启，`Windows` 下为完整重启）。必须先开启 `graceful`（否则返回 `graceful reload feature is disabled` 错误）。
  - 参数 `newExeFilePath` 用于指定重启后运行的新可执行文件路径；传入空字符串 `""` 时默认使用当前进程自身的可执行文件路径（`gfile.SelfPath()`）。
  - 在 `Windows` 下运行中的 `.exe` 文件无法被直接覆盖替换，此时可将新版本编译为另一个文件名并通过 `newExeFilePath` 指定启动，简化更新流程。
- `ghttp.ShutdownAllServer(ctx context.Context) error`：优雅关闭当前进程内的所有 `Server` 实例（注销服务注册信息并等待存量请求在超时内完成）。

### `EnableAdmin`

`s.EnableAdmin(pattern ...string)` 用于将内置的 `WebServer` 管理控制器注册到指定路由前缀上，默认路由前缀为 `/debug/admin`，会自动注册以下 3 个端点：

| 路由地址（默认前缀） | 功能说明 |
| --- | --- |
| `/debug/admin` | 管理首页，展示当前进程 `Pid`、可执行文件路径及重启/关闭链接 |
| `/debug/admin/restart` | 调用 `ghttp.RestartAllServer` 重启进程内全部 `Server`；支持通过 Query 参数 `?newExeFilePath=...` 指定新的可执行文件路径 |
| `/debug/admin/shutdown` | 延迟 1 秒后调用当前 `r.Server.Shutdown()` 优雅关闭服务（确保响应内容已返回给客户端） |

- 在生产环境中使用 `EnableAdmin` 时，**务必自定义为私密路由地址**（如 `s.EnableAdmin("/internal/secret-admin")`），并配合内网访问限制、中间件鉴权或 [BasicAuth基础认证](https://goframe.org/docs/web/senior-basic-auth) 保护，切勿直接暴露到公网。
- 在多节点集群运维中，通常不会手动打开每个节点的管理页面，而是通过运维脚本统一调用各节点受保护的 `/restart` 或 `/shutdown` 管理接口实现自动化控制。

## 使用示例

### 示例1：基本使用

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
		r.Response.Writeln("哈喽！")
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
	// /sleep 接口耗时 10 秒，将超时时间设置大于 10 秒以确保旧请求完整返回
	s.SetGracefulTimeout(15)
	s.EnableAdmin()
	s.SetPort(8199)
	s.Run()
}
```

请先使用 `go build -o app main.go && ./app` 编译并运行二进制程序，再按以下步骤测试平滑重启：

1. 访问 [http://127.0.0.1:8199/pid](http://127.0.0.1:8199/pid) 查看当前进程的 `PID`：

![](https://goframe.org/markdown/7b28a1e44a96f3410e3e9a6d53a59523.png)

2. 访问 [http://127.0.0.1:8199/sleep](http://127.0.0.1:8199/sleep) ，该请求会执行 10 秒，用于验证重启过程中进行中的请求是否会中断：

![](https://goframe.org/markdown/1f7d22a5a51104abc7ad80b2181e3fc6.png)

3. 立即打开新标签页访问 [http://127.0.0.1:8199/debug/admin](http://127.0.0.1:8199/debug/admin) 查看管理页面：

![](https://goframe.org/markdown/8e54c1d520f7856a88e951e3391e1f3b.png)

4. 点击 `Restart` 链接，在 `*nix` 系统下 `WebServer` 会立即拉起新进程执行平滑重启：

![](https://goframe.org/markdown/67eeff6f5cd3e726e24dfc17a5128db4.png)

终端输出平滑重启相关日志（具体时间戳与 PID 视运行环境而定）：

```text
2026-12-18T14:00:01.102+08:00 [INFO] pid[11511]: http server started listening on [:8199]
2026-12-18T14:00:06.215+08:00 [INFO] 11511: server restarting by web admin
2026-12-18T14:00:06.221+08:00 [INFO] pid[16358]: http server reloaded listening on [:8199]
2026-12-18T14:00:21.224+08:00 [INFO] pid[11511]: server gracefully shutting down by api
2026-12-18T14:00:21.225+08:00 [INFO] pid[11511]: all servers shutdown
```

5. 观察整个过程中正在执行的 `/sleep` 请求并没有中断，等待 10 秒结束后页面完整返回结果；随后再次访问 `/pid`（或重新刷新 `/sleep`），可以看到返回的 `PID` 已变为新进程的 `PID`，说明新请求已由新进程无缝接管，旧进程在存量请求处理完毕后自动退出：

![](https://goframe.org/markdown/e21dfd1e4d9c4cd0a8e4ce042dc5dcaf.png)

### 示例2：HTTPS 支持

```go
package main

import (
	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/net/ghttp"
)

func main() {
	s := g.Server()
	s.BindHandler("/", func(r *ghttp.Request) {
		r.Response.Writeln("哈喽！")
	})
	s.SetGraceful(true)
	s.EnableHTTPS("server.crt", "server.key")
	s.EnableAdmin()
	s.SetPort(8200)
	s.Run()
}
```

`GoFrame` 的平滑重启同样原生支持 `HTTPS` 服务，编译运行后操作如下：

1. 访问 [https://127.0.0.1:8200/debug/admin/restart](https://127.0.0.1:8200/debug/admin/restart) 平滑重启 `HTTPS` 服务；
2. 访问 [https://127.0.0.1:8200/debug/admin/shutdown](https://127.0.0.1:8200/debug/admin/shutdown) 优雅关闭 `HTTPS` 服务。

终端可看到 `https server started listening` -> `https server reloaded listening` -> `all servers shutdown` 的完整过程日志。

### 示例3：多服务及多端口

`GoFrame` 的平滑重启同时支持单进程内多个 `Server` 实例、多端口监听的复杂场景：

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

以上示例同时启动了 `s1`（监听 `8100`、`8200`）与 `s2`（监听 `8300`、`8400`）两个 `WebServer`。编译运行后：

- 访问 [http://127.0.0.1:8100/debug/admin/restart](http://127.0.0.1:8100/debug/admin/restart) 会一次性平滑重启进程内的所有服务（`s1` 与 `s2` 监听的全部 4 个端口）；
- 访问 [http://127.0.0.1:8100/debug/admin/shutdown](http://127.0.0.1:8100/debug/admin/shutdown) 会优雅关闭 `s1` 服务（如需一次性关闭进程内所有服务，可发送 `SIGTERM` 信号或调用 `ghttp.ShutdownAllServer(ctx)`）。

## 命令行信号管理

除 Web 管理页面/接口外，`GoFrame` 在 `*nix` 系统上同样支持通过系统信号（`signal`）直接进行平滑重启与优雅关闭管理。

### 重启服务（仅 `*nix`）

向服务进程发送 `SIGUSR1` 信号（需先开启 `graceful` 配置，否则仅打印告警 `graceful reload feature is disabled`）：

```shell
kill -SIGUSR1 <进程ID>
```

### 优雅关闭服务

底层 `gproc` 监听的系统优雅关闭信号包括 **`SIGINT`、`SIGQUIT`、`SIGTERM`、`SIGABRT`**，例如生产环境最常使用 `SIGTERM`（或终端按 `Ctrl+C` 发送 `SIGINT`）：

```shell
kill -SIGTERM <进程ID>
```

:::warning
- **切勿使用 `SIGKILL`（`kill -9`）关闭服务！** 操作系统内核不允许任何用户态进程捕获或拦截 `SIGKILL`，发送该信号会立即强杀进程，直接中断所有正在处理的请求并跳过优雅清理逻辑。
- `GoFrame` 的 `gproc` 默认**不监听 `SIGHUP` 信号**，请使用 `SIGTERM` 或 `SIGINT` 执行优雅关闭。
:::

## 代码方式管理

在业务代码、定时任务或自定义运维接口中，可以直接调用包级函数或通过 `g.Server(name)` 单例执行重启与关闭操作：

```go
package admin

import (
	"context"

	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/net/ghttp"
)

func RestartAll(ctx context.Context) error {
	// 传空字符串 "" 表示使用当前可执行文件路径；也可传入新的可执行文件绝对路径
	return ghttp.RestartAllServer(ctx, "")
}

func ShutdownAll(ctx context.Context) error {
	// 优雅关闭当前进程内的所有 Server 实例
	return ghttp.ShutdownAllServer(ctx)
}

func ShutdownSingle() error {
	// 仅优雅关闭指定名称的 Server 实例
	return g.Server("s1").Shutdown()
}
```
