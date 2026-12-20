---
title: "Build Information"
url: "https://goframe.org/en/docs/components/os-gbuild"
markdown_url: "https://goframe.org/en/docs/components/os-gbuild.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Components"
category: "Components / OS & System"
published: "2024-11-24"
updated: "2026-12-18"
description: "Complete guide to GoFrame's os/gbuild build information component, detailing all BuildInfo struct fields (GoFrame, Golang, Git, Time, Version, Data), built-in key constants (BuiltGit, BuiltTime, BuiltVersion), core API functions (Info, Get, Data), and end-to-end examples of injecting and reading build metadata and custom varMap values using gf build and hack/config.yaml."
keywords: ["GoFrame", "GoFrame Framework", "gbuild", "Build Information", "gf build", "BuildInfo", "BuiltGit", "BuiltTime", "BuiltVersion", "Info", "Get", "Data", "varMap", "Build Variables", "Built-in Variables", "ldflags"]
---

# Build Information

## Introduction

The `gbuild` component reads build metadata and custom build-time variables embedded into a compiled binary by the `gf build` command—including the `GoFrame` version, `Go` toolchain version, latest `Git` commit, build timestamp, binary version, and custom `varMap` key-value pairs.

Under the hood, `gf build` serializes built-in and custom variables to `JSON`, encodes them with `Base64`, and injects the payload via `-ldflags "-X 'github.com/gogf/gf/v2/os/gbuild.builtInVarStr=...'"`. During package `init()`, `gbuild` decodes this payload and automatically populates `GoFrame` (`gf.VERSION`) and `Go` (`runtime.Version()`) metadata for runtime inspection.

**Usage**:

```go
import "github.com/gogf/gf/v2/os/gbuild"
```

**API Documentation**:

[https://pkg.go.dev/github.com/gogf/gf/v2/os/gbuild](https://pkg.go.dev/github.com/gogf/gf/v2/os/gbuild)

:::tip
For full `gf build` cross-compilation flags and `hack/config.yaml` options, refer to [Cross-Compiling - build](https://goframe.org/en/docs/cli/build).
:::

## Core Struct and Constants

### `BuildInfo` Struct

```go
type BuildInfo struct {
	GoFrame string         // GoFrame version used for the build (internal key: gfVersion).
	Golang  string         // Go version used for the build (internal key: goVersion).
	Git     string         // Latest Git commit datetime and hash (key: BuiltGit).
	Time    string         // Build timestamp (key: BuiltTime).
	Version string         // Build version passed via gf build -v/--version (key: BuiltVersion).
	Data    map[string]any // Map containing all built-in and custom varMap key-value pairs.
}
```

### Built-in Key Constants

```go
const (
	BuiltGit     = `builtGit`     // Key for Git commit info.
	BuiltTime    = `builtTime`    // Key for build timestamp.
	BuiltVersion = `builtVersion` // Key for build version.
)
```

## Method Reference

| Signature | Description |
| --- | --- |
| `Info() BuildInfo` | Returns structured build metadata for the current binary (`GoFrame`, `Golang`, `Git`, `Time`, `Version`, and `Data`). |
| `Get(name string, def ...any) *gvar.Var` | Retrieves an embedded build variable by `name` as `*gvar.Var`. Returns `gvar.New(def[0])` if `name` is absent and `def` is provided, or `nil` otherwise. |
| `Data() map[string]any` | Returns the underlying `map[string]any` containing all decoded built-in and custom build variables. |

:::note Behavior Under Plain `go build` / `go run`
`gbuild` only decodes and populates build metadata (including `GoFrame` and `Golang`) when `github.com/gogf/gf/v2/os/gbuild.builtInVarStr` is injected—such as when compiling with `gf build`. When running via plain `go run` or `go build`, string fields of `gbuild.Info()` are empty, `gbuild.Data()` returns an empty map, and `gbuild.Get(name)` without a default returns `nil`.
:::

## Usage Example

### 1. Reading Build Information at Runtime

`main.go`:

```go
package main

import (
	"fmt"

	"github.com/gogf/gf/v2/os/gbuild"
)

func main() {
	// 1. Retrieve structured build metadata.
	info := gbuild.Info()
	fmt.Printf("GoFrame : %s\n", info.GoFrame)
	fmt.Printf("Golang  : %s\n", info.Golang)
	fmt.Printf("Git     : %s\n", info.Git)
	fmt.Printf("Time    : %s\n", info.Time)
	fmt.Printf("Version : %s\n", info.Version)

	// 2. Read individual variables by built-in constant or custom key (with optional default).
	fmt.Printf("BuiltVersion: %s\n", gbuild.Get(gbuild.BuiltVersion, "dev").String())
	fmt.Printf("BuiltGit    : %s\n", gbuild.Get(gbuild.BuiltGit, "unknown").String())
	fmt.Printf("BuiltTime   : %s\n", gbuild.Get(gbuild.BuiltTime, "unknown").String())
	fmt.Printf("Custom env  : %s\n", gbuild.Get("env", "local").String())
	fmt.Printf("Custom team : %s\n", gbuild.Get("team", "default").String())

	// 3. Inspect all embedded build variables.
	fmt.Printf("All Data: %+v\n", gbuild.Data())
}
```

### 2. Injecting Build Info and Custom Variables with `gf build`

Configure the version and custom `varMap` under `gfcli.build` in `hack/config.yaml`:

```yaml
gfcli:
  build:
    name:    "my-app"
    version: "v1.2.0"
    path:    "./bin"
    varMap:
      env:   "production"
      team:  "platform"
```

Build and run the compiled binary:

```bash
$ gf build main.go
$ ./bin/v1.2.0/my-app
GoFrame : v2.10.6
Golang  : go1.24.0
Git     : 2026-05-18 10:20:30 8f3a1c2d9e4b5a6c7d8e9f0a1b2c3d4e5f6a7b8c
Time    : 2026-05-18 10:25:00
Version : v1.2.0
BuiltVersion: v1.2.0
BuiltGit    : 2026-05-18 10:20:30 8f3a1c2d9e4b5a6c7d8e9f0a1b2c3d4e5f6a7b8c
BuiltTime   : 2026-05-18 10:25:00
Custom env  : production
Custom team : platform
All Data: map[builtGit:... builtTime:2026-05-18 10:25:00 builtVersion:v1.2.0 env:production gfVersion:v2.10.6 goVersion:go1.24.0 team:platform]
```

You can also pass the version directly via command-line flags:

```bash
gf build main.go -n my-app -v v1.2.0 -p ./bin
```
