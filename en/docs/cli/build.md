---
title: "Cross-Compiling"
url: "https://goframe.org/en/docs/cli/build"
markdown_url: "https://goframe.org/en/docs/cli/build.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Development Tools"
category: "Development Tools"
published: "2024-11-24"
updated: "2026-12-18"
description: "The gf build command in the GoFrame CLI is a powerful wrapper around go build designed for multi-platform, multi-architecture cross-compilation. It automatically injects built-in variables including Go version, GoFrame version, Git commit, build time, and builtVersion, supports custom varMap entries, automatic resource packing via packSrc/packDst, CGO control, and environment dumping via dumpEnv, and can be configured via CLI flags or the gfcli.build node in hack/config.yaml across platforms including linux/loong64, linux/riscv64, darwin/arm64, and wasip1/wasm."
keywords: ["GoFrame", "GoFrame framework", "cross-compile", "gf build", "compile variables", "built-in variables", "build information", "gbuild", "compilation configuration", "hack/config.yaml", "gfcli.build", "build options", "multi-platform build", "loong64", "riscv64", "resource packing"]
---

# Cross-Compiling

## Usage

The `gf build` command is a powerful wrapper around `go build` designed for cross-compiling `Go` projects across multiple operating systems and architectures. It adds multi-platform builds, configuration file support, automatic pre-build resource packing, and built-in compile-time variable injection.

Run `gf build -h` to view the full help information:

```text
$ gf build -h
USAGE
    gf build [FILE] [OPTION]

ARGUMENT
    FILE    building file path

OPTION
    -n, --name            output binary name
    -v, --version         output binary version
    -a, --arch            output binary architecture, multiple arch separated with ','
    -s, --system          output binary system, multiple os separated with ','
    -o, --output          output binary path, used when building single binary file
    -p, --path            output binary directory path, default is '.'
    -e, --extra           extra custom "go build" options
    -m, --mod             like "-mod" option of "go build", use "-m none" to disable go module
    -c, --cgo             enable or disable cgo feature, it's disabled in default
    -r, --varMap          custom built embedded variable into binary
    -ps, --packSrc        pack one or more folders into one go file before building
    -pd, --packDst        temporary go file path for pack, this go file will be automatically removed after built
    -ew, --exitWhenError  exit building when any error occurs, specially for multiple arch and system buildings. default is false
    -de, --dumpEnv        dump current go build environment before building binary
    -h, --help            more information about this command

EXAMPLE
    gf build main.go
    gf build main.go --ps public,template
    gf build main.go --cgo
    gf build main.go -m none
    gf build main.go -n my-app -a all -s all
    gf build main.go -n my-app -a amd64,386 -s linux -p .
    gf build main.go -n my-app -v 1.0 -a amd64,386 -s linux,windows,darwin -p ./docker/bin

DESCRIPTION
    The "build" command is most commonly used command, which is designed as a powerful wrapper for
    "go build" command for convenience cross-compiling usage.
    It provides much more features for building binary:
    1. Cross-Compiling for many platforms and architectures.
    2. Configuration file support for compiling.
    3. Built-in Variables.

PLATFORMS
    aix       ppc64
    android   386,amd64,arm,arm64
    darwin    amd64,arm64
    dragonfly amd64
    freebsd   386,amd64,arm
    illumos   amd64
    ios       arm64
    js        wasm
    linux     386,amd64,arm,arm64,loong64,mips,mipsle,mips64,mips64le,ppc64,ppc64le,riscv64,s390x
    netbsd    386,amd64,arm
    openbsd   386,amd64,arm,arm64
    plan9     386,amd64,arm
    solaris   amd64
    wasip1    wasm
    windows   386,amd64,arm,arm64
```

### Supported Platforms and Architectures

When `-s`/`--system` or `-a`/`--arch` (including `all`) is specified, `gf build` natively supports all of the following OS/architecture pairs (`linux/loong64` support was added in `GoFrame v2.10.0`):

| OS (`GOOS`) | Supported Architectures (`GOARCH`) |
| --- | --- |
| `aix` | `ppc64` |
| `android` | `386`, `amd64`, `arm`, `arm64` |
| `darwin` | `amd64`, `arm64` |
| `dragonfly` | `amd64` |
| `freebsd` | `386`, `amd64`, `arm` |
| `illumos` | `amd64` |
| `ios` | `arm64` |
| `js` | `wasm` |
| `linux` | `386`, `amd64`, `arm`, `arm64`, `loong64`, `mips`, `mipsle`, `mips64`, `mips64le`, `ppc64`, `ppc64le`, `riscv64`, `s390x` |
| `netbsd` | `386`, `amd64`, `arm` |
| `openbsd` | `386`, `amd64`, `arm`, `arm64` |
| `plan9` | `386`, `amd64`, `arm` |
| `solaris` | `amd64` |
| `wasip1` | `wasm` |
| `windows` | `386`, `amd64`, `arm`, `arm64` |

## Built-in Compile Variables

During compilation, `gf build` automatically injects a set of built-in variables into the binary via `-ldflags`, and you can also embed custom variables using `-r`/`varMap`. These values can be retrieved at runtime through the `gbuild` component.

Default embedded variables (similar to the output of `gf -v`):

| Variable Name | `gbuild.BuildInfo` Field | Description |
| --- | --- | --- |
| `goVersion` | `Golang` | `Go` version used for building |
| `gfVersion` | `GoFrame` | `GoFrame` version used by the project |
| `builtGit` | `Git` | Latest `Git` commit timestamp and hash (when `git` and a repository are present) |
| `builtTime` | `Time` | Timestamp when the binary was built |
| `builtVersion` | `Version` | Build version passed via `-v`/`--version` (empty if not specified) |

Reading build information at runtime:

```go
package main

import (
	"fmt"

	"github.com/gogf/gf/v2/os/gbuild"
)

func main() {
	info := gbuild.Info()
	fmt.Printf("GoFrame: %s, Go: %s, Version: %s, Git: %s, Time: %s\n",
		info.GoFrame, info.Golang, info.Version, info.Git, info.Time,
	)
}
```

:::tip
For full details on accessing compile-time variables at runtime, refer to [Build Information](https://goframe.org/en/docs/components/os-gbuild).
:::

## Compilation Configuration File

`gf build` supports specifying options via both CLI flags and configuration files, prioritizing the `gfcli.build` node in `hack/config.yaml`. For configuration loading rules, refer to [Configuration](https://goframe.org/en/docs/core/gcfg).

Example configuration file for multi-platform builds:

```yaml
gfcli:
  build:
    name:     "gf"
    arch:     "all"
    system:   "all"
    mod:      "none"
    packSrc:  "resource,manifest"
    version:  "v1.0.0"
    path:     "./bin"
    extra:    ""
```

Example with custom `varMap` variables:

```yaml
gfcli:
  build:
    name:     "my-app"
    arch:     "amd64,arm64"
    system:   "linux,darwin"
    cgo:      false
    path:     "./bin"
    varMap:
      env:    "production"
      author: "team"
```

### Parameter Description

Configuration keys share the exact same semantics as their corresponding CLI options:

| Name | Short | Default | Description | Example |
| --- | --- | --- | --- | --- |
| `FILE` | - | `main.go` (if present in cwd) | Entry `Go` file path to compile. | `main.go` |
| `name` | `-n` | Entry `go` filename without extension | Output executable name. Automatically appends `.exe` when targeting `windows`. | `gf` |
| `version` | `-v` | Empty | Build version. Appends a `<version>` subdirectory under `path` (`<path>/<version>`) and injects `builtVersion` into the binary. | `v1.0.0` |
| `arch` | `-a` | Current system architecture | Target architectures, separated by `,`; use `all` to compile for all supported architectures. | `amd64,arm64,loong64` |
| `system` | `-s` | Current system OS | Target operating systems, separated by `,`; use `all` to compile for all supported operating systems. | `linux,darwin,windows` |
| `output` | `-o` | Empty | **Exact output file path for a single binary**. Only for single-binary builds. When set, `path`, `name`, and `version` path assembly are ignored. | `./bin/gf.exe` |
| `path` | `-p` | `.` | **Output directory path** for built binaries. Single-target builds output to `<path>/<name>[.exe]`; cross-builds (with `system` or `arch` set) output to `<path>/<system>_<arch>/<name>[.exe]`. | `./bin` |
| `extra` | `-e` | Empty | Extra custom build flags passed directly to the underlying `go build` command. | `"-trimpath"` |
| `mod` | `-m` | Empty | Same as `go build -mod`. Use `none` to skip passing `-mod`. | `none` |
| `cgo` | `-c` | `false` | Whether to enable `CGO` (`CGO_ENABLED=0` by default; `1` when enabled). Cross-compiling with CGO enabled generally requires platform-specific toolchains. | `true` |
| `varMap` | `-r` | Empty | Custom built-in key-value pairs embedded into the binary, accessible via `gbuild.Get` / `gbuild.Data`. | See `varMap` YAML example above |
| `packSrc` | `-ps` | Empty | Directories to pack before building, separated by `,`. Invokes `gf pack <packSrc> <packDst> --keepPath=true`. | `public,template,manifest` |
| `packDst` | `-pd` | `internal/packed/build_pack_data.go` | Temporary generated `Go` file path for packed resources. If the file did not exist before building, it is automatically deleted after compilation finishes. | `internal/packed/build_pack_data.go` |
| `exitWhenError` | `-ew` | `false` | Stop immediately and exit with status code `1` if any build fails—especially useful for multi-platform batch builds. | `true` |
| `dumpEnv` | `-de` | `false` | Print current `Go` environment variables (via `gf env`) before starting compilation. | `true` |

:::warning Difference Between `path` and `output`
- **Use `path` (`-p`) for multi-platform/multi-architecture builds**: Do not set `output` (`-o`) when building multiple targets.
- When `output` is specified, `gf build` passes `-o <output>` directly to `go build`, bypassing `path`, `name`, and `version`. In a multi-platform build, this causes each target to overwrite the same file—or fails outright if a directory path (such as `./bin`) is passed.
:::

## Usage Examples

### Single-Binary and Common CLI Commands

```bash
# Build main.go for the current OS and architecture into ./main
gf build

# Build a single binary to a specific output file path
gf build main.go -o ./bin/my-app

# Cross-compile for Linux amd64, arm64, and loong64 with a version tag
gf build main.go -n my-app -v v1.0.0 -s linux -a amd64,arm64,loong64 -p ./bin -ew

# Pack static resources and manifests automatically before building, and dump Go env
gf build main.go --ps resource,manifest --de
```

### Multi-Platform Build with Configuration File

Running `gf build` with the `hack/config.yaml` shown above:

```text
$ gf build
2026-01-15 10:35:25.562 start building...
2026-01-15 10:35:25.562 go build -o ./bin/v1.0.0/darwin_amd64/gf main.go
2026-01-15 10:35:27.381 go build -o ./bin/v1.0.0/darwin_arm64/gf main.go
2026-01-15 10:35:29.650 go build -o ./bin/v1.0.0/linux_amd64/gf main.go
2026-01-15 10:35:31.957 go build -o ./bin/v1.0.0/linux_arm64/gf main.go
2026-01-15 10:35:34.824 go build -o ./bin/v1.0.0/linux_loong64/gf main.go
2026-01-15 10:35:37.082 go build -o ./bin/v1.0.0/linux_riscv64/gf main.go
2026-01-15 10:35:40.076 go build -o ./bin/v1.0.0/windows_amd64/gf.exe main.go
2026-01-15 10:35:42.369 go build -o ./bin/v1.0.0/windows_arm64/gf.exe main.go
...
2026-01-15 10:36:25.795 done!
```
