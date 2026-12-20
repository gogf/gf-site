---
title: "Go Module"
url: "https://goframe.org/en/docs/install-go/go-module"
markdown_url: "https://goframe.org/en/docs/install-go/go-module.md"
locale: "en"
version: "2.10.x(Latest)"
section: "References"
category: "References / 准备开发环境"
published: "2024-11-24"
updated: "2026-12-18"
description: "Comprehensive guide to using Go Modules with GoFrame, covering go.mod and go.sum fundamentals, Go 1.25+ version requirements, public GOPROXY configuration, and step-by-step workflows for installing GoFrame v2.10.6 via both GoLand IDE and the command line to streamline dependency management."
keywords: ["Go Module", "GoFrame", "GoFrame framework", "package management", "dependency management", "go.mod", "go.sum", "GoLand", "GOPROXY", "GO111MODULE", "go get", "go mod init", "go mod tidy", "Go 1.25", "v2.10.6", "Golang"]
---

# Go Module

`Go Module` is the official dependency and package management system introduced in `Go 1.11` (and enabled by default since `Go 1.16`), serving a role similar to `composer` in `PHP` or `npm` in `Node.js`.

This chapter introduces the most commonly used commands and settings for `Go Module`. For comprehensive details, refer to the official Go Modules Reference: [https://go.dev/ref/mod](https://go.dev/ref/mod) and the official Wiki: [https://go.dev/wiki/Modules](https://go.dev/wiki/Modules).

:::tip
`GoFrame v2.10.5+` (latest release `v2.10.6`) requires **`Go >= 1.25.0`** (as declared by `go 1.25.0` in the framework's `go.mod`). Please ensure your local `go version` meets this minimum requirement before getting started.
:::

## About `go.mod`

`go.mod` is the dependency definition file of a `Go` project. It mainly declares three things:

1. **Module path (`module`)**: Every project should define a module path so packages within the project can import one another cleanly.
2. **Minimum `Go` language version (`go`)**: For example `go 1.25.0`, which governs compiler language semantics and dependency compatibility checks.
3. **Third-party module dependencies (`require`)**: When running `go get`, `go mod tidy`, or building the project, the `Go` toolchain resolves these dependencies, generates the `go.sum` checksum file, and downloads the required packages automatically.

In the root directory of a new `hello` project, running `go mod init hello` (or creating a project in `GoLand IDE`) generates an initial `go.mod` file:

```go
module hello

go 1.25.0
```

Here, `hello` is the module name of the current project. By default it matches the directory name, or it can be set to a repository path (for example `github.com/your-org/hello`).

## About `GOPROXY`

`GOPROXY` is an environment variable used to configure module proxy servers that accelerate downloading public dependencies or connect to private enterprise module proxies.

See the official `Go` documentation for details: [https://go.dev/wiki/Modules#are-there-always-on-module-repositories-and-enterprise-proxies](https://go.dev/wiki/Modules#are-there-always-on-module-repositories-and-enterprise-proxies).

Common public `GOPROXY` mirrors include:

- [`https://goproxy.cn`](https://goproxy.cn)
- [`https://goproxy.io`](https://goproxy.io)
- [`https://mirrors.aliyun.com/goproxy/`](https://developer.aliyun.com/mirror/goproxy)

## Using `go.mod`

### Using `GoLand IDE`

1. Verify that `Go Modules` integration is enabled in `GoLand` and configure `GOPROXY` if needed:

   ![GoLand Go Modules Settings](https://goframe.org/markdown/f3f9552ca0703fb4e88ae2958b58815c.png)

   If you need a mirror proxy (for example in mainland China), configure `GOPROXY` with the `,direct` fallback suffix so uncached or private repositories fall back to direct retrieval:

   ```bash
   GOPROXY=https://goproxy.cn,direct
   ```

   If your local environment already has direct access to `proxy.golang.org` or uses a corporate proxy, you can keep the default or adjust it accordingly.

2. Manually edit `go.mod` as follows:

   ```go
   module hello

   go 1.25.0

   require github.com/gogf/gf/v2 latest
   ```

   Specifying `latest` resolves the latest stable release of `github.com/gogf/gf/v2`. The `IDE` will automatically fetch the framework source, update `go.mod`, and generate `go.sum`. The `go.sum` file records cryptographic checksums for all dependencies and should normally be committed to version control alongside `go.mod`.

3. `go.mod` is then automatically updated to:

   ```go
   module hello

   go 1.25.0

   require github.com/gogf/gf/v2 v2.10.6
   ```

   Here, `v2.10.6` is the latest `GoFrame` version resolved by `Go Module`.

### Using the Command Line

1. Open `Terminal` and run the following commands in the project root directory:

   ```bash
   # GO111MODULE=on is enabled by default in Go 1.16+; kept here only for legacy compatibility and can usually be omitted
   go env -w GO111MODULE=on
   go env -w GOPROXY=https://goproxy.cn,direct
   go get -v github.com/gogf/gf/v2@latest
   ```

   Using `go env -w` is the recommended way to persist `Go` environment variables (see [goproxy.cn usage](https://goproxy.cn/#usage) for additional setup options). The `go get -v github.com/gogf/gf/v2@latest` command downloads the latest stable release of `GoFrame`. After importing packages in your source code, run `go mod tidy` to keep dependencies clean.

   :::note
   In modern `Go` releases (`Go 1.16+`), `GO111MODULE` defaults to `on`, so you do not need to set it manually; ensuring `GOPROXY` is properly configured is sufficient.
   :::

2. `go.mod` is automatically updated to:

   ```go
   module hello

   go 1.25.0

   require github.com/gogf/gf/v2 v2.10.6
   ```

   A corresponding `go.sum` checksum file is also generated or updated in the project root directory.
