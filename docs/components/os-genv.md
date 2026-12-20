---
title: "环境变量-genv"
url: "https://goframe.org/docs/components/os-genv"
markdown_url: "https://goframe.org/docs/components/os-genv.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "组件列表"
category: "组件列表 / 系统相关"
published: "2024-10-21"
updated: "2026-12-18"
description: "全面介绍GoFrame框架os/genv环境变量管理组件的全部公开方法，涵盖环境变量读取与命令行回退（All、Map、Get、GetWithCmd、Contains）、设置与删除（Set、SetMap、MustSet、Remove、MustRemove），以及切片与字典格式互转与去重工具（Build、MapFromEnv、MapToEnv、Filter），并详细说明GetWithCmd的命名转换规则与可运行代码示例。"
keywords: ["GoFrame", "GoFrame框架", "genv", "环境变量管理", "Get", "GetWithCmd", "Set", "SetMap", "MustSet", "Remove", "MustRemove", "Contains", "All", "Map", "Build", "MapFromEnv", "MapToEnv", "Filter"]
---

# 环境变量-genv

## 基本介绍

`genv` 是 `GoFrame` 框架提供的系统环境变量管理组件，在标准库 `os` 环境变量操作的基础上封装了 `*gvar.Var` 动态类型读取、命令行参数自动回退、批量设置/删除、出错即 `panic` 的 `Must*` 变体，以及 `[]string` 与 `map[string]string` 之间的格式转换与去重方法。

**使用方式**：

```go
import "github.com/gogf/gf/v2/os/genv"
```

**接口文档**：

[https://pkg.go.dev/github.com/gogf/gf/v2/os/genv](https://pkg.go.dev/github.com/gogf/gf/v2/os/genv)

## 方法列表

| 方法签名 | 说明 |
| --- | --- |
| `All() []string` | 返回当前进程的所有环境变量切片，每项格式为 `"key=value"`（底层调用 `os.Environ()`）。 |
| `Map() map[string]string` | 以 `map[string]string` 形式返回当前进程的所有环境变量（内部调用 `MapFromEnv(os.Environ())`）。 |
| `Get(key string, def ...any) *gvar.Var` | 获取名为 `key` 的环境变量并包装为 `*gvar.Var`（使用 `os.LookupEnv` 判断是否存在）；若不存在且传入 `def` 则返回 `gvar.New(def[0])`，否则返回 `nil`。 |
| `GetWithCmd(key string, def ...any) *gvar.Var` | 优先按规则从环境变量读取，若为空再从命令行选项读取；均为空时返回 `def[0]` 或 `nil`。 |
| `Contains(key string) bool` | 检查名为 `key` 的环境变量是否存在（底层调用 `os.LookupEnv`）。 |
| `Set(key, value string) error` | 设置环境变量 `key` 的值为 `value`，失败时返回包装后的错误。 |
| `SetMap(m map[string]string) error` | 使用 `map[string]string` 批量设置多个环境变量。 |
| `MustSet(key, value string)` | 同 `Set`，如果发生错误则直接 `panic`。 |
| `Remove(key ...string) error` | 删除一个或多个环境变量（底层调用 `os.Unsetenv`）。 |
| `MustRemove(key ...string)` | 同 `Remove`，如果发生错误则直接 `panic`。 |
| `Build(m map[string]string) []string` | 将 `map[string]string` 构建为 `"key=value"` 格式的字符串切片（预分配容量）。 |
| `MapFromEnv(envs []string) map[string]string` | 将 `"key=value"` 格式的环境变量切片转换为 `map[string]string`（按首个 `=` 切分，保留值中的 `=`，忽略不含 `=` 的项；重复键以靠后项为准）。 |
| `MapToEnv(m map[string]string) []string` | 将 `map[string]string` 转换为 `"key=value"` 格式的环境变量切片。 |
| `Filter(envs []string) []string` | 对环境变量切片按 `key` 去重（内部调用 `MapToEnv(MapFromEnv(envs))`），存在重复键时保留最后一次出现的值。 |

## 方法详解

### `Get` 与 `GetWithCmd`

```go
func Get(key string, def ...any) *gvar.Var
func GetWithCmd(key string, def ...any) *gvar.Var
```

- `Get` 使用 `os.LookupEnv` 检查环境变量是否存在，因此当某环境变量已设置但值为空字符串 `""` 时，仍会返回包装了 `""` 的 `*gvar.Var` 而不会回退到默认值 `def`。
- `GetWithCmd` 专门用于框架级参数读取：当环境变量不存在（或为空字符串）时，自动回退从命令行选项读取，两者遵循统一的命名转换规则：
  - **环境变量**：名称转换为**大写**，其中的 `.` 字符转换为 `_` 字符，例如 `GF_DEBUG`、`GF_GCFG_PATH`。
  - **命令行选项**：名称转换为**小写**，其中的 `_` 字符转换为 `.` 字符，例如 `gf.debug`、`gf.gcfg.path`。
  - 例如调用 `genv.GetWithCmd("gf.debug")` 时，会优先读取 `GF_DEBUG` 环境变量，若为空则读取命令行选项 `--gf.debug`。

### `Set`、`SetMap` 与 `MustSet`

```go
func Set(key, value string) error
func SetMap(m map[string]string) error
func MustSet(key, value string)
```

`Set` 与 `SetMap` 分别用于单个和批量写入当前进程的环境变量；`MustSet` 在写入失败时直接 `panic`，适合程序启动初始化或命令行脚本场景。

### `Remove`、`MustRemove` 与 `Contains`

```go
func Contains(key string) bool
func Remove(key ...string) error
func MustRemove(key ...string)
```

`Contains` 判断指定键是否已存在于环境变量中；`Remove` 支持一次传入多个键进行删除，`MustRemove` 在删除出错时直接 `panic`。

### `All`、`Map`、`Build`、`MapFromEnv`、`MapToEnv` 与 `Filter`

```go
func All() []string
func Map() map[string]string
func Build(m map[string]string) []string
func MapFromEnv(envs []string) map[string]string
func MapToEnv(m map[string]string) []string
func Filter(envs []string) []string
```

这组方法用于环境变量切片（`[]string`，如 `os.Environ()` 或子进程 `exec.Cmd.Env`）与 `map[string]string` 之间的互转和去重：

- `MapFromEnv` 按第一个 `=` 切分（`strings.Cut`），例如 `"DSN=user:pass@tcp(127.0.0.1:3306)/db?charset=utf8"` 可以完整保留值中的 `=`，同时跳过不含 `=` 的无效项。
- `Filter` 常用于向子进程追加自定义环境变量后去除重复键（保留靠后的覆盖值），`gproc.Process.Start` 内部即使用 `genv.Filter` 清洗子进程环境变量。

## 使用示例

```go
package main

import (
	"fmt"

	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/os/genv"
)

func main() {
	// 1. 批量设置与单个读取
	if err := genv.SetMap(g.MapStrStr{
		"APPID":     "order",
		"THREAD":    "16",
		"ENDPOINTS": "127.0.0.1:6379",
	}); err != nil {
		panic(err)
	}
	genv.MustSet("GF_DEBUG", "true")

	fmt.Println("APPID:", genv.Get("APPID").String())
	fmt.Println("THREAD:", genv.Get("THREAD").Int())
	fmt.Println("TIMEOUT (default):", genv.Get("TIMEOUT", 30).Int())
	fmt.Println("Contains APPID:", genv.Contains("APPID"))
	fmt.Println("GetWithCmd gf.debug:", genv.GetWithCmd("gf.debug").Bool())

	// 2. 切片与 Map 互转及去重
	rawEnvs := []string{"ENV=dev", "DSN=a=1&b=2", "ENV=prod", "invalid-item"}
	envMap := genv.MapFromEnv(rawEnvs)
	fmt.Println("MapFromEnv:", envMap)
	fmt.Println("MapToEnv:", genv.MapToEnv(envMap))
	fmt.Println("Filter:", genv.Filter(rawEnvs))
	fmt.Println("Build:", genv.Build(map[string]string{"K1": "V1", "K2": "V2"}))

	// 3. 删除环境变量
	genv.MustRemove("APPID", "THREAD", "ENDPOINTS", "GF_DEBUG")
	fmt.Println("Contains APPID after remove:", genv.Contains("APPID"))
}
```
