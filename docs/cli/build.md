---
title: "交叉编译-build"
url: "https://goframe.org/docs/cli/build"
markdown_url: "https://goframe.org/docs/cli/build.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "开发工具"
category: "开发工具"
published: "2024-10-21"
updated: "2026-12-18"
description: "GoFrame CLI 工具提供的 gf build 命令是 go build 的强大封装，专为多平台多架构交叉编译而设计。该命令支持在编译时自动嵌入 Go 版本、GoFrame 版本、Git Commit、编译时间以及编译版本号 builtVersion 等内置变量，并支持自定义 varMap、自动资源打包 packSrc/packDst、CGO 控制与环境打印 dumpEnv，可通过命令行选项或 hack/config.yaml 中的 gfcli.build 节点灵活配置，完整支持包括 linux/loong64、linux/riscv64、darwin/arm64、wasip1/wasm 在内的多种操作系统与架构。"
keywords: ["GoFrame", "GoFrame框架", "交叉编译", "gf build", "编译变量", "内置变量", "构建信息", "gbuild", "编译配置", "hack/config.yaml", "gfcli.build", "编译选项", "多平台编译", "loong64", "riscv64", "资源打包"]
---

# 交叉编译-build

## 使用方式

`gf build` 命令是 `go build` 的强大封装，专为多平台、多架构的交叉编译场景设计，提供跨平台构建、配置文件支持、编译前自动资源打包以及内置编译变量注入等能力。

查看完整命令帮助信息：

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

### 支持的平台与架构

当指定 `-s`/`--system` 或 `-a`/`--arch`（含 `all`）时，`gf build` 内置支持以下全部目标操作系统与架构组合（其中 `linux/loong64` 龙芯架构自 `GoFrame v2.10.0` 新增支持）：

| 操作系统（`GOOS`） | 支持架构（`GOARCH`） |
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

## 内置编译变量

`gf build` 命令在编译时会自动通过 `-ldflags` 向二进制文件注入一组内置编译变量，开发者也可以通过 `-r`/`varMap` 注入自定义变量。运行时可通过 `gbuild` 组件读取这些信息。

默认嵌入的变量包括（也可通过 `gf -v` 查看类似输出）：

| 变量名 | `gbuild.BuildInfo` 字段 | 说明 |
| --- | --- | --- |
| `goVersion` | `Golang` | 编译使用的 `Go` 版本 |
| `gfVersion` | `GoFrame` | 当前项目使用的 `GoFrame` 版本 |
| `builtGit` | `Git` | 当前 `Git` 仓库最近一次提交时间与 `Commit Hash`（若存在 `git` 环境及仓库） |
| `builtTime` | `Time` | 二进制文件的编译时间 |
| `builtVersion` | `Version` | 通过 `-v`/`--version` 传入的编译版本号（未指定时为空） |

运行时读取示例：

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
更多内置变量读取方法与说明请参考 [构建信息-gbuild](https://goframe.org/docs/components/os-gbuild)。
:::

## 编译配置文件

`gf build` 支持从命令行参数和配置文件两种方式指定编译选项，配置文件默认优先读取 `hack/config.yaml` 中的 `gfcli.build` 节点。配置管理细节请参考 [配置管理](https://goframe.org/docs/core/gcfg)。

以下是一个多平台编译的配置文件示例：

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

如需注入自定义内置变量，可配置 `varMap`：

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

### 参数说明

配置选项与命令行同名参数含义一致。各选项及对应短选项说明如下：

| 名称 | 短选项 | 默认值 | 含义 | 示例 |
| --- | --- | --- | --- | --- |
| `FILE` | - | `main.go`（当前目录存在时） | 待编译的程序入口 `Go` 文件路径。 | `main.go` |
| `name` | `-n` | 与入口 `go` 文件同名 | 生成的可执行文件名称。目标系统为 `windows` 时会自动追加 `.exe` 后缀。 | `gf` |
| `version` | `-v` | 空 | 编译版本号。指定后一方面会在输出目录 `path` 下追加一层版本子目录（`<path>/<version>`），另一方面会注入内置变量 `builtVersion`。 | `v1.0.0` |
| `arch` | `-a` | 当前系统架构 | 目标编译架构，多个使用 `,` 分隔，`all` 表示编译所有支持的架构。 | `amd64,arm64,loong64` |
| `system` | `-s` | 当前系统平台 | 目标编译操作系统，多个使用 `,` 分隔，`all` 表示编译所有支持的平台。 | `linux,darwin,windows` |
| `output` | `-o` | 空 | **单个可执行文件的完整输出文件路径**，仅用于单文件编译场景。指定 `output` 后，`path`、`name` 与 `version` 路径拼接规则将全部失效。 | `./bin/gf.exe` |
| `path` | `-p` | `.` | 编译可执行文件存放的**输出目录路径**。单平台编译输出为 `<path>/<name>[.exe]`；指定 `system` 或 `arch` 交叉编译时输出为 `<path>/<system>_<arch>/<name>[.exe]`。 | `./bin` |
| `extra` | `-e` | 空 | 额外自定义的编译参数，会直接传递给底层 `go build` 命令。 | `"-trimpath"` |
| `mod` | `-m` | 空 | 同 `go build -mod` 编译选项，设为 `none` 时不传递 `-mod` 参数。 | `none` |
| `cgo` | `-c` | `false` | 是否开启 `CGO`（默认设置 `CGO_ENABLED=0`，开启时设为 `1`）。开启后交叉编译通常需要配置对应平台的交叉编译工具链。 | `true` |
| `varMap` | `-r` | 空 | 自定义内置变量键值对，编译后可在程序中通过 `gbuild.Get` / `gbuild.Data` 获取。 | 见上方 `varMap` 配置示例 |
| `packSrc` | `-ps` | 空 | 编译前需要自动打包的目录列表，多个使用 `,` 分隔，底层调用 `gf pack <packSrc> <packDst> --keepPath=true`。 | `public,template,manifest` |
| `packDst` | `-pd` | `internal/packed/build_pack_data.go` | 自动打包生成的临时 `Go` 文件路径。若编译前该文件不存在，编译完成后工具会自动将其删除。 | `internal/packed/build_pack_data.go` |
| `exitWhenError` | `-ew` | `false` | 编译发生错误时是否立即中断后续构建并退出（退出码为 `1`），常用于多平台批量编译场景。 | `true` |
| `dumpEnv` | `-de` | `false` | 编译前调用 `gf env` 在终端打印当前 `Go` 环境变量信息，便于排查交叉编译环境问题。 | `true` |

:::warning `path` 与 `output` 的区别
- **多平台/多架构交叉编译请使用 `path`（`-p`）**：不要在多平台编译配置中设置 `output`（`-o`）。
- 当指定 `output` 时，源码会直接执行 `go build -o <output>`，导致 `path`、`name`、`version` 全部失效：多平台编译会反复覆盖同一个目标文件，若传入目录路径（如 `./bin`）还会直接导致编译报错。
:::

## 使用示例

### 单文件编译与常用命令

```bash
# 使用当前系统与架构编译 main.go，输出到当前目录 ./main
gf build

# 编译单个可执行文件并指定输出路径
gf build main.go -o ./bin/my-app

# 编译 Linux amd64、arm64 与龙芯 loong64 三个架构，并指定版本号
gf build main.go -n my-app -v v1.0.0 -s linux -a amd64,arm64,loong64 -p ./bin -ew

# 编译前自动打包静态资源与配置目录，并打印编译环境变量
gf build main.go --ps resource,manifest --de
```

### 结合配置文件多平台编译

基于上述 `hack/config.yaml` 配置执行 `gf build`：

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
