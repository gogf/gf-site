---
title: "Frequently Asked Questions (FAQ)"
url: "https://goframe.org/en/docs/faq"
markdown_url: "https://goframe.org/en/docs/faq.md"
locale: "en"
version: "2.10.x(Latest)"
section: "FAQ"
category: "FAQ"
published: "2024-11-24"
updated: "2026-12-18"
description: "Frequently asked questions and practical solutions for developing with GoFrame (v2.10+) and Go. Covers goroutine panic recovery (grpool.AddWithRecover and g.Go), hiding JSON struct fields, Go 1.25 minimum toolchain requirements, contrib database and Redis driver registration, tablewriter v1 compatibility, multi-environment config loading, running gcron alongside HTTP Server, core struct tags (v/p/d/c/in/body/nv/orm/dc), HTTP context cancel errors, and gf CLI installation and zsh alias conflicts."
keywords: ["GoFrame", "GoFrame Framework", "FAQ", "Frequently Asked Questions", "Golang", "Panic Recovery", "grpool", "g.Go", "tablewriter", "contrib drivers", "Go 1.25", "gcron", "struct tag", "gtag", "glog", "context cancel", "GOPROXY", "gf CLI", "zsh alias conflict", "multi-environment config"]
---

# Frequently Asked Questions (FAQ)

Notes:

- Use the search box in the top-right corner of the page to quickly search across all FAQs.
- Community contributions are always welcome—help document tricky pitfalls and their fixes so others can benefit.

## I. Golang Basics

### 1. A panic crashes the process directly without being caught by the framework

`GoFrame` is designed for safety and automatically recovers panics inside framework-managed request and job lifecycles. If a panic crashes the entire process without being recovered, your business logic likely spawned a raw `goroutine` via `go func(){...}()` where the panic occurred. Consider these two guidelines:

- Avoid spawning unbounded raw `goroutine`s inside `HTTP` / `RPC` request handlers; excessive goroutines can grow out of control and degrade Go runtime scheduling performance.
- When asynchronous execution is genuinely needed, use panic-safe goroutine helpers:
  - **Goroutine pool**: Use `grpool.AddWithRecover(ctx context.Context, userFunc grpool.Func, recoverFunc grpool.RecoverFunc) error`, where `grpool.Func` is `func(ctx context.Context)` and `grpool.RecoverFunc` is `func(ctx context.Context, exception error)` (passing `nil` silently swallows the panic). See [Goroutine Pool - grpool](https://goframe.org/en/docs/components/os-grpool).
  - **Lightweight single async task**: Use the facade helper `g.Go(ctx, func(ctx context.Context) { ... }, func(ctx context.Context, exception error) { ... })`, which catches panics automatically and invokes the recovery callback. See [Object Management-g](https://goframe.org/en/docs/components/frame-g).

### 2. Hide specific fields from `json` output

You can shadow fields via struct embedding by leveraging a zero-size `*struct{}` field combined with `omitempty`:

```go
package main

import (
	"encoding/json"
	"testing"
)

type User struct {
	Pwd string `json:"pwd"`
	Age int    `json:"age"`
}

type UserOut struct {
	User
	Pwd *struct{} `json:"pwd,omitempty"` // The json tag name must match the embedded field's json tag name
}

func TestJson(t *testing.T) {
	u := User{Pwd: "123", Age: 1}
	bb := UserOut{User: u}
	b, _ := json.MarshalIndent(bb, "", "    ")
	t.Log(string(b))
}
```

## II. Compatibility and Dependencies

### 1. Compilation fails because the Go version is lower than `1.25`

Starting with `GoFrame v2.10.6`, the main module `go.mod` requires `go 1.25.0`. If your local machine or CI pipeline runs an older Go toolchain, `go mod tidy` or `go build` will fail with an error such as `go: github.com/gogf/gf/v2@v2.10.6 requires go >= 1.25.0` or undefined standard-library/language features.

**Solution**:

- **Recommended**: Upgrade your local and CI Go toolchain to `Go 1.25.0` or newer.
- If you cannot upgrade Go immediately, pin an earlier compatible `GoFrame v2` release in `go.mod` instead of pulling `@latest`.

### 2. Database ORM or Redis reports missing driver / unregistered adapter

For example, database queries fail with `cannot find driver for "mysql"`, or `g.Redis()` fails because no adapter is registered.

**Cause**: To keep the core `github.com/gogf/gf/v2` module lean and decoupled from third-party dependencies, starting from `GoFrame v2.1`, all official database drivers live in separate modules under `contrib/drivers/*`, and the default Redis adapter lives in `contrib/nosql/redis/v2`. They are not bundled in the main module.

**Solution**: Install the required `contrib` module(s) with `go get` and add a **blank import** at the top of your entry file (such as `main.go`):

```bash
# Install the needed database driver (MySQL example)
go get github.com/gogf/gf/contrib/drivers/mysql/v2@latest

# If using Redis, install the Redis adapter module as well
go get github.com/gogf/gf/contrib/nosql/redis/v2@latest
```

```go
package main

import (
	_ "github.com/gogf/gf/contrib/drivers/mysql/v2"
	_ "github.com/gogf/gf/contrib/nosql/redis/v2"

	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/os/gctx"
)

func main() {
	ctx := gctx.New()
	_ = g.DB().PingMaster()
	_, _ = g.Redis().Do(ctx, "PING")
}
```

See [ORM Driver Support and Features](https://goframe.org/en/docs/core/gdb-drivers) for all 12 official database drivers, and [NoSQL Redis](https://goframe.org/en/docs/components/contrib-nosql-redis) for Redis setup details.

### 3. `tablewriter` compatibility error `table.SetHeader undefined` after upgrade (only for `GoFrame < v2.10.0`)

:::warning Version Scope Warning
This compilation error **only applies to legacy `GoFrame < v2.10.0` releases**. Starting from `GoFrame v2.10.0`, the framework migrated to the new `tablewriter v1` API (`v2.10.6` formally requires `github.com/olekukonko/tablewriter v1.1.0` in `go.mod`).

- **If you are on `GoFrame >= v2.10.0`, do NOT downgrade `tablewriter` to `v0.0.5`—doing so will break compilation!**
- **Recommended fix**: Upgrade `GoFrame` directly to the latest `v2.10.x` release (e.g., `v2.10.6`) via `gf up` or `go get -u github.com/gogf/gf/v2@latest && go mod tidy`.
:::

On `GoFrame < v2.10.0`, running `go get -u` may upgrade the indirect dependency `github.com/olekukonko/tablewriter` to `v1.x` (e.g., `v1.0.9`), producing errors like:

```text
net/ghttp/ghttp_server.go:300:9: table.SetHeader undefined (type *tablewriter.Table has no field or method SetHeader)
net/ghttp/ghttp_server.go:301:9: table.SetRowLine undefined (type *tablewriter.Table has no field or method SetRowLine)
net/ghttp/ghttp_server.go:302:9: table.SetBorder undefined (type *tablewriter.Table has no field or method SetBorder)
net/ghttp/ghttp_server.go:303:9: table.SetCenterSeparator undefined (type *tablewriter.Table has no field or method SetCenterSeparator)
```

**Cause**: `GoFrame < v2.10.0` called the `tablewriter v0.0.5` API. Running `go get -u` on `gf` or `contrib` modules upgrades indirect dependencies to incompatible `tablewriter v1.x` versions.

**Solutions**:

1. **Preferred**: Upgrade `GoFrame` to `v2.10.0+` (see [Framework Upgrade - up](https://goframe.org/en/docs/cli/up)).
2. **Workaround ONLY if you must stay on `GoFrame < v2.10.0`**:

```bash
# Linux / macOS: drop indirect requires and re-tidy
go list -m -f '{{if and .Indirect (not .Main)}}{{.Path}}{{end}}' all | xargs -I {} go mod edit -droprequire={} && go mod tidy

# Windows CMD: drop indirect requires and re-tidy
(FOR /F "tokens=*" %G IN ('go list -m -f "{{if and .Indirect (not .Main)}}{{.Path}}{{end}}" all') DO @go mod edit -droprequire=%G) & go mod tidy

# If still unresolved (ONLY for GoFrame < v2.10.0), pin tablewriter back to v0.0.5 in go.mod:
# Before: github.com/olekukonko/tablewriter v1.0.9 // indirect
# After:  github.com/olekukonko/tablewriter v0.0.5 // indirect
# Save go.mod and run: go mod tidy
```

### 4. `client_tracing.go:73:3: undefined: attribute.Any` (legacy `GoFrame v1` only)

:::note Legacy Version Notice
This entry applies only to legacy `GoFrame v1` projects (`v1.16.6` and earlier).
:::

Sample error:

```text
.../pkg/mod/github.com/gogf/gf@v1.16.6/net/ghttp/internal/client/client_tracing.go:73:3: undefined: attribute.Any
.../pkg/mod/github.com/gogf/gf@v1.16.6/net/ghttp/internal/client/client_tracing_tracer.go:150:3: undefined: attribute.Any
.../pkg/mod/github.com/gogf/gf@v1.16.6/net/ghttp/internal/client/client_tracing_tracer.go:151:3: undefined: attribute.Any
```

This occurs because legacy `GoFrame v1` depends on an older `OpenTelemetry` (`otel`) release that conflicts with newer `otel` packages pulled in by other dependencies.

**Solution**: Upgrade to the latest `GoFrame v2` release (which uses stable `otel` packages). If you must remain on `v1`, upgrade to the final `v1` release `v1.16.9`.

### 5. `go mod tidy` fails when using `gf v1.16.2` (legacy `GoFrame v1` only)

Error message: `found (v0.36.0), but does not contain package go.opentelemetry.io/otel/metric/registry`

![](https://goframe.org/markdown/08e4b24634f2819f4e6439c9cf9e08a8.png)

**Solution**: Upgrade the `v1` dependency to `v1.16.9` (or migrate to `GoFrame v2`) and run `go mod tidy` again.

## III. Database Issues

Please refer to: [ORM - FAQ](https://goframe.org/en/docs/core/gdb-faq).

## IV. Usage Issues

### 1. How to load different configuration files for different environments?

Different environments typically include development, testing, staging, and production.

- In distributed or microservice architectures, a dedicated configuration center is usually deployed per environment, eliminating local config-file switching altogether.
- In file-based deployments, avoid committing production secrets to Git and avoid branching on environment names inside business code to load config files. Instead, specify the configuration file or directory dynamically via **command-line options** or **environment variables** (see [Configuration](https://goframe.org/en/docs/core/gcfg)):
  - CLI flag: `./app --gf.gcfg.file=config-prod.toml`
  - Environment variable: `GF_GCFG_FILE=config-prod.toml ./app`
- If your application needs to check the current deployment stage (`develop` / `testing` / `staging` / `product`), use the `gmode` component (`--gf.gmode` / `GF_GMODE`); see [Running Mode-gmode](https://goframe.org/en/docs/components/util-gmode).

### 2. `glog` reports `"ERROR: logging before flag.Parse"`

Google publishes an unrelated logging package also named `glog` (`github.com/golang/glog`). Check your file's `import` block and replace `github.com/golang/glog` with `GoFrame`'s logging package `github.com/gogf/gf/v2/os/glog` (or use `g.Log()`). See [Logging](https://goframe.org/en/docs/core/glog).

### 3. How to use `gcron` and `HTTP Server` together?

In `GoFrame v2`, both `gcron.AddSingleton` and logging functions require `context.Context` as their first argument. Because `g.Server().Run()` blocks until shutdown, **always register cron jobs before calling `g.Server().Run()`**:

```go
package main

import (
	"context"

	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/os/gcron"
	"github.com/gogf/gf/v2/os/gctx"
	"github.com/gogf/gf/v2/os/glog"
)

func main() {
	ctx := gctx.New()

	// Scheduled job 1: runs every 5 seconds in singleton mode (skips if previous run is still active)
	_, err := gcron.AddSingleton(ctx, "*/5 * * * * *", func(ctx context.Context) {
		g.Log().Debug(ctx, "gcron1 running")
	})
	if err != nil {
		g.Log().Fatal(ctx, err)
	}

	// Scheduled job 2: runs every 10 seconds
	_, err = gcron.AddSingleton(ctx, "*/10 * * * * *", func(ctx context.Context) {
		glog.Debug(ctx, "gcron2 running")
	})
	if err != nil {
		g.Log().Fatal(ctx, err)
	}

	// Start HTTP Server (blocking; must be called after registering cron jobs)
	g.Server().Run()
}
```

For more scheduling features (including graceful stop via `gcron.StopGracefully()`), see [Cron Jobs - gcron](https://goframe.org/en/docs/components/os-gcron).

### 4. What `struct tag`s does `GoFrame` support?

`GoFrame` uses struct tags extensively across request parameter binding, type conversion, data validation, `OpenAPIv3` documentation generation, CLI parsing, and database ORM. All standard tag constants are centrally defined in `util/gtag/gtag.go`:

| Tag (Short) | Full Name | Description | Documentation |
| --- | --- | --- | --- |
| `v` | `valid` | Data validation rules tag. | [Struct Validation - Example](https://goframe.org/en/docs/core/gvalid-parameter-type-struct-example) |
| `nv` | `nv` | Skips recursive validation for this struct field (`gtag.NoValidation`; recommended form: `` `nv:""` ``). | [Validation - Skip Validation](https://goframe.org/en/docs/core/gvalid-skip-validation) |
| `p` | `param` | Custom HTTP request parameter name mapping. | [Request - Parameter Binding](https://goframe.org/en/docs/web/request-struct-converting) |
| `d` | `default` | Default value binding for request parameters. | [Request - Default Value](https://goframe.org/en/docs/web/request-default-value) |
| `c` | `gconv` | Target field name mapping for `gconv` struct/map conversions (default lookup priority: `gconv` > `param` > `c` > `p` > `json`). | [Type Conversion - Struct](https://goframe.org/en/docs/core/gconv-struct) |
| `in` | `in` | Specifies parameter location (`header`, `path`, `query`, `cookie`) for request binding and `OpenAPIv3` specs. | [Request - Parameter Binding](https://goframe.org/en/docs/web/request-struct-converting) |
| `body` | `body` | Binds the entire raw HTTP request body to a struct field; currently only `body:"*"` (`gtag.BodyValueAll`) is supported. | [Tag Management - gtag](https://goframe.org/en/docs/components/util-gtag) |
| `orm` | `orm` | ORM tag for table names, column mappings, and model associations. | [Dao/Do/Entity Generating](https://goframe.org/en/docs/cli/gen-dao)<br />[Model Association - With](https://goframe.org/en/docs/core/gdb-chaining-relation-with) |
| `dc` / `des` | `description` | General field description used by ORM, CLI commands, and `OpenAPIv3` docs. | [Tag Management - gtag](https://goframe.org/en/docs/components/util-gtag) |
| `sm` / `sum` | `summary` | Summary metadata commonly used on `g.Meta` and `OpenAPIv3` request structs. | [API Document - OpenAPIv3](https://goframe.org/en/docs/web/api-document-openapiv3) |
| `eg` | `example` | Field example value for `OpenAPIv3` documentation. | [API Document - OpenAPIv3](https://goframe.org/en/docs/web/api-document-openapiv3) |

Additional references:

- All 41 standard tag constants, placeholder expansion, and global enum registry: [Tag Management - gtag](https://goframe.org/en/docs/components/util-gtag) (source: `util/gtag/gtag.go`)
- Structured CLI command parameter tags (`arg`, `brief`, `root`, `ad`, etc.): [Command - Structure](https://goframe.org/en/docs/core/gcmd-struct)
- Complete `OpenAPIv3` specification tags (`path`, `method`, `mime`, `status`, `security`, etc.): [API Document](https://goframe.org/en/docs/web/api-document)

### 5. `HTTP Server` logs `context cancel` errors

Starting from `GoFrame v2.5`, the `HTTP Server`'s `Request` directly inherits the standard library `http.Request` context. When a client (such as a browser or HTTP client) cancels a request or disconnects on timeout, the server context receives `context canceled` (`context.Done()`). While the server itself does not directly emit an error, downstream components such as databases, Redis, or RPC clients detect the canceled context, abort execution immediately, and return `context canceled` up the call stack.

This matches standard Go `net/http` design—once the client disconnects, there is no reason to keep consuming server resources. If a specific endpoint must continue processing even after client disconnection, refer to [Frequent server context cancel errors](https://goframe.org/en/docs/web/faq) (using `ghttp.MiddlewareNeverDoneCtx` or `r.GetNeverDoneCtx()`).

## V. Environment and Tooling

### 1. `go build` / `go get` times out on `Linux` (`connection timed out`)

In network environments that cannot directly reach `proxy.golang.org`, dependency downloads may fail with a timeout (historical example):

```text
go: github.com/gogf/gf@v1.14.6-0.20201214132204-c685876e6f67: Get "https://proxy.golang.org/...":
dial tcp 172.217.160.113:443:
connect: connection timed out
```

**Solution**: Configure an accessible Go module proxy (persisted via `go env -w`):

```bash
go env -w GO111MODULE=on
go env -w GOPROXY=https://goproxy.cn,direct
```

Or export it temporarily in the current shell:

```bash
export GO111MODULE=on
export GOPROXY=https://goproxy.cn,direct
```

See also: [Go Module](https://goframe.org/en/docs/install-go/go-module) and [https://goproxy.cn](https://goproxy.cn).

### 2. `gf` command not found or `zsh` alias conflict on `Linux` / `macOS`

In `GoFrame v2`, troubleshoot `gf` CLI installation issues according to how you installed it:

#### Case A: `gf: command not found` after `go install`

Running `go install github.com/gogf/gf/cmd/gf/v2@latest` installs the binary into `$(go env GOPATH)/bin` (or `$(go env GOBIN)`). If that directory is not in your `PATH`, the shell will report `command not found`.

**Solution**: Add `$(go env GOPATH)/bin` to your shell profile (`~/.bashrc` or `~/.zshrc`) and reload:

```bash
echo 'export PATH="$PATH:$(go env GOPATH)/bin"' >> ~/.zshrc   # Use ~/.bashrc for bash
source ~/.zshrc
```

#### Case B: `command not found` after downloading a precompiled binary

Run `./gf install -y` (using `sudo` if the target system path requires elevated privileges) to install into a writable directory in `$PATH` (such as `/usr/local/bin`), or copy it manually:

```bash
chmod +x ./gf
sudo mv ./gf /usr/local/bin/gf
```

After installation, running `gf -v` in `GoFrame v2` outputs version details similar to:

```text
v2.10.6
Welcome to GoFrame!
Env Detail:
  Go Version: go1.25.0 ...
  GF Version(go.mod): v2.10.6
CLI Detail:
  Installed At: /usr/local/bin/gf
  Built Go Version: go1.25.0
  Built GF Version: v2.10.6
Others Detail:
  Docs: https://goframe.org
```

:::note Legacy v1 Reference
Legacy `GoFrame v1` CLI builds (such as `v1.15.4`) printed `GoFrame CLI Tool v1.15.4, https://goframe.org` and occasionally required manual copying via `cp gf /usr/bin`. For `v2` projects, always use the `cmd/gf/v2` CLI.
:::

#### Case C: `gf` conflicts with `git fetch` alias in `zsh` (`oh-my-zsh`)

The default `oh-my-zsh` `git` plugin defines `alias gf='git fetch'`. If running `gf -v` triggers `git` errors or executes `git fetch`, that alias is shadowing the `gf` binary.

**Solution**: Remove or override the alias at the end of `~/.zshrc` (after `source $ZSH/oh-my-zsh.sh`):

```bash
unalias gf 2>/dev/null
# Or: alias gf=gf
```

Reload your shell with `source ~/.zshrc` (or open a new terminal) and verify with `which gf` and `gf -v`.

### 3. `gf` command not found on `Windows`

- **Option 1 (Recommended)**: Install via `go install github.com/gogf/gf/cmd/gf/v2@latest`, ensure `%GOPATH%\bin` (check via `go env GOPATH`) is added to your Windows `Path` environment variable, reopen the terminal, and verify with `gf -v`.
- **Option 2**: Download `gf_windows_*.exe` from [GitHub Releases](https://github.com/gogf/gf/releases), rename it to `gf.exe`, and place it in a directory included in `Path`.

For full installation instructions, refer to: [CLI Installation - install](https://goframe.org/en/docs/cli/install) and [CLI Tool](https://goframe.org/en/docs/cli).
