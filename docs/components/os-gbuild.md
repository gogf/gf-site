---
title: "构建信息-gbuild"
url: "https://goframe.org/docs/components/os-gbuild"
markdown_url: "https://goframe.org/docs/components/os-gbuild.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "组件列表"
category: "组件列表 / 系统相关"
published: "2024-10-21"
updated: "2026-12-18"
description: "详细介绍GoFrame框架os/gbuild构建信息组件的完整API与使用方法，涵盖BuildInfo结构体全部字段（GoFrame、Golang、Git、Time、Version、Data）、内置键名常量（BuiltGit、BuiltTime、BuiltVersion）、核心读取函数Info/Get/Data，以及配合gf build命令行参数与hack/config.yaml配置varMap注入并在程序运行时读取构建元信息的完整实践示例。"
keywords: ["GoFrame", "GoFrame框架", "gbuild", "构建信息", "gf build", "BuildInfo", "BuiltGit", "BuiltTime", "BuiltVersion", "Info", "Get", "Data", "varMap", "编译变量", "内置变量", "ldflags"]
---

# 构建信息-gbuild

## 基本介绍

`gbuild` 组件用于读取通过 `gf build` 命令编译时自动嵌入到二进制程序中的构建元信息与自定义构建变量（如 `GoFrame` 版本、`Go` 版本、`Git` 提交记录、构建时间、程序版本号及自定义 `varMap` 键值）。

其底层原理是：`gf build` 在执行 `go build` 时，会将构建元信息与自定义变量序列化为 `JSON` 并进行 `Base64` 编码，通过 `-ldflags "-X 'github.com/gogf/gf/v2/os/gbuild.builtInVarStr=...'"` 注入到可执行文件中；程序启动时由 `gbuild` 包的 `init()` 自动解码，并同步写入 `GoFrame` 与 `Go` 运行时版本号，供运行时通过统一 API 读取。

**使用方式**：

```go
import "github.com/gogf/gf/v2/os/gbuild"
```

**接口文档**：

[https://pkg.go.dev/github.com/gogf/gf/v2/os/gbuild](https://pkg.go.dev/github.com/gogf/gf/v2/os/gbuild)

:::tip
关于 `gf build` 交叉编译命令与 `hack/config.yaml` 完整配置选项，请参考 [交叉编译-build](https://goframe.org/docs/cli/build)。
:::

## 核心结构体与常量

### `BuildInfo` 结构体

```go
type BuildInfo struct {
	GoFrame string         // 构建使用的 GoFrame 框架版本（内部键 gfVersion）
	Golang  string         // 构建使用的 Go 语言版本（内部键 goVersion）
	Git     string         // 构建时所在 Git 仓库最新提交时间与 Commit Hash（键 BuiltGit）
	Time    string         // 二进制文件的构建时间（键 BuiltTime）
	Version string         // 通过 gf build -v/--version 传入的构建版本号（键 BuiltVersion）
	Data    map[string]any // 包含全部内置变量与自定义 varMap 变量的键值映射
}
```

### 内置键名常量

```go
const (
	BuiltGit     = `builtGit`     // Git 提交信息键名
	BuiltTime    = `builtTime`    // 构建时间键名
	BuiltVersion = `builtVersion` // 构建版本号键名
)
```

## 方法列表

| 方法签名 | 说明 |
| --- | --- |
| `Info() BuildInfo` | 返回当前二进制文件的结构化构建信息 `BuildInfo`（包含 `GoFrame`、`Golang`、`Git`、`Time`、`Version` 及完整 `Data`）。 |
| `Get(name string, def ...any) *gvar.Var` | 按变量名 `name` 读取嵌入的构建变量并返回 `*gvar.Var`；若变量不存在且传入了默认值 `def`，则返回 `gvar.New(def[0])`；若既不存在也未提供默认值，则返回 `nil`。 |
| `Data() map[string]any` | 返回包含全部已解码内置变量与自定义 `varMap` 变量的底层 `map[string]any`。 |

:::note 使用原版 `go build` / `go run` 时的行为
只有通过 `gf build`（或手动通过 `-ldflags` 注入 `github.com/gogf/gf/v2/os/gbuild.builtInVarStr`）构建二进制文件时，`gbuild` 的 `init()` 才会解析并填充构建变量（含 `GoFrame` 与 `Golang` 字段）。如果直接使用 `go run` 或原版 `go build` 运行，`gbuild.Info()` 的字符串字段均为空字符串，`gbuild.Data()` 返回空 `map`，`gbuild.Get(name)`（未传默认值）返回 `nil`。
:::

## 使用示例

### 1. 程序中读取构建信息

`main.go`：

```go
package main

import (
	"fmt"

	"github.com/gogf/gf/v2/os/gbuild"
)

func main() {
	// 1. 获取结构化构建信息
	info := gbuild.Info()
	fmt.Printf("GoFrame : %s\n", info.GoFrame)
	fmt.Printf("Golang  : %s\n", info.Golang)
	fmt.Printf("Git     : %s\n", info.Git)
	fmt.Printf("Time    : %s\n", info.Time)
	fmt.Printf("Version : %s\n", info.Version)

	// 2. 通过内置常量或自定义键名读取变量（支持默认值）
	fmt.Printf("BuiltVersion: %s\n", gbuild.Get(gbuild.BuiltVersion, "dev").String())
	fmt.Printf("BuiltGit    : %s\n", gbuild.Get(gbuild.BuiltGit, "unknown").String())
	fmt.Printf("BuiltTime   : %s\n", gbuild.Get(gbuild.BuiltTime, "unknown").String())
	fmt.Printf("Custom env  : %s\n", gbuild.Get("env", "local").String())
	fmt.Printf("Custom team : %s\n", gbuild.Get("team", "default").String())

	// 3. 获取全部构建变量 map
	fmt.Printf("All Data: %+v\n", gbuild.Data())
}
```

### 2. 使用 `gf build` 注入构建信息与自定义变量

可以通过 `hack/config.yaml` 的 `gfcli.build` 节点配置版本号与自定义 `varMap`：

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

执行构建并运行二进制文件：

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

也可以直接通过命令行参数指定版本号并构建：

```bash
gf build main.go -n my-app -v v1.2.0 -p ./bin
```
