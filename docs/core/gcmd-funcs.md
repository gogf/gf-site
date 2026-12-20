---
title: "命令管理-基础方法"
url: "https://goframe.org/docs/core/gcmd-funcs"
markdown_url: "https://goframe.org/docs/core/gcmd-funcs.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "核心组件"
category: "核心组件 / 命令管理"
published: "2024-10-21"
updated: "2026-12-18"
description: "全面介绍GoFrame框架gcmd组件提供的常用包级基础方法与导出上下文键常量，涵盖Init自定义命令行数据初始化、GetArg与GetArgAll位置参数获取、GetOpt与GetOptAll选项读取、GetOptWithEnv命令行选项与环境变量联合回退读取、BuildOptions命令行选项字符串拼接，以及CtxKey系列上下文键的典型使用方式与完整代码示例。"
keywords: ["GoFrame", "GoFrame框架", "命令管理", "gcmd组件", "基础方法", "Init", "GetArg", "GetArgAll", "GetOpt", "GetOptAll", "GetOptWithEnv", "BuildOptions", "CtxKeyParser", "CtxKeyCommand", "CtxKeyArgumentsIndex", "环境变量", "命令行解析"]
---

# 命令管理-基础方法

`gcmd` 组件提供了常用的包级基础方法，可以按照默认解析规则直接获取命令行参数与选项，同时提供了选项拼接辅助函数及上下文键常量。

## 常用方法

更多组件方法请参考接口文档：[https://pkg.go.dev/github.com/gogf/gf/v2/os/gcmd](https://pkg.go.dev/github.com/gogf/gf/v2/os/gcmd)

```go
func Init(args ...string)

func GetArg(index int, def ...string) *gvar.Var
func GetArgAll() []string

func GetOpt(name string, def ...string) *gvar.Var
func GetOptAll() map[string]string
func GetOptWithEnv(key string, def ...any) *gvar.Var

func BuildOptions(m map[string]string, prefix ...string) string
```

## 导出上下文键常量

`gcmd` 导出了以下 `gctx.StrKey` 上下文键常量，用于在命令执行链路中通过 `context.Context` 传递解析器、命令对象与参数索引：

```go
const (
	CtxKeyParser         gctx.StrKey = `CtxKeyParser`
	CtxKeyCommand        gctx.StrKey = `CtxKeyCommand`
	CtxKeyArgumentsIndex gctx.StrKey = `CtxKeyArgumentsIndex`
)
```

| 常量 | 类型 | 说明 |
| --- | --- | --- |
| `CtxKeyParser` | `gctx.StrKey` | 存储当前命令执行上下文中的 `*gcmd.Parser` 实例，建议配合 `gcmd.ParserFromCtx(ctx)` 读取 |
| `CtxKeyCommand` | `gctx.StrKey` | 存储当前命中的 `*gcmd.Command` 实例，在命令运行时自动注入，建议配合 `gcmd.CommandFromCtx(ctx)` 读取 |
| `CtxKeyArgumentsIndex` | `gctx.StrKey` | 存储子命令匹配后剩余位置参数的起始索引（`int`），供结构化命令按顺序提取 `arg:"true"` 位置参数 |

## `Init` 自定义命令行

默认情况下，`gcmd` 组件会自动从 `os.Args` 解析获取参数及选项数据。我们可以通过 `Init` 方法自定义命令行数据（常用于单元测试或模拟命令行输入）：

```go
package main

import (
	"fmt"

	"github.com/gogf/gf/v2/os/gcmd"
)

func main() {
	gcmd.Init("gf", "build", "main.go", "-o=gf.exe", "-y")
	fmt.Printf("%#v\n", gcmd.GetArgAll())
}
```

输出：

```text
[]string{"gf", "build", "main.go"}
```

## `GetArg` 参数获取

位置参数获取可以通过以下两个方法：

1. `GetArg`：获取默认解析的指定索引位置的命令行参数。索引从 `0` 开始，通常业务参数从索引 `1` 开始（索引 `0` 为程序名称）。参数不存在且未指定默认值时返回 `nil`。
2. `GetArgAll`：获取所有解析后的命令行位置参数切片。

使用示例：

```go
package main

import (
	"fmt"

	"github.com/gogf/gf/v2/os/gcmd"
)

func main() {
	gcmd.Init("gf", "build", "main.go", "-o=gf.exe", "-y")
	fmt.Printf(
		`Arg[0]: "%v", Arg[1]: "%v", Arg[2]: "%v", Arg[3]: "%v"`+"\n",
		gcmd.GetArg(0), gcmd.GetArg(1), gcmd.GetArg(2), gcmd.GetArg(3),
	)
	fmt.Printf("Arg[3] with default: %v\n", gcmd.GetArg(3, "default"))
	fmt.Printf("%#v\n", gcmd.GetArgAll())
}
```

输出：

```text
Arg[0]: "gf", Arg[1]: "build", Arg[2]: "main.go", Arg[3]: ""
Arg[3] with default: default
[]string{"gf", "build", "main.go"}
```

## `GetOpt` 选项获取

选项获取可以通过以下两个方法：

1. `GetOpt`：按名称获取默认解析的命令行选项，与位置顺序无关。当指定选项不存在且未提供默认值时返回 `nil`。判断无数据选项是否存在时，应通过 `gcmd.GetOpt(name) != nil` 判断。
2. `GetOptAll`：获取所有解析后的选项 `map[string]string`。

使用示例：

```go
package main

import (
	"fmt"

	"github.com/gogf/gf/v2/os/gcmd"
)

func main() {
	gcmd.Init("gf", "build", "main.go", "-o=gf.exe", "-y")
	fmt.Printf(
		`Opt["o"]: "%v", Opt["y"]: "%v", Opt["d"]: "%v"`+"\n",
		gcmd.GetOpt("o"), gcmd.GetOpt("y"), gcmd.GetOpt("d", "default value"),
	)
	fmt.Println("Opt y exists:", gcmd.GetOpt("y") != nil)
	fmt.Printf("%#v\n", gcmd.GetOptAll())
}
```

输出（`map` 输出顺序可能不同）：

```text
Opt["o"]: "gf.exe", Opt["y"]: "", Opt["d"]: "default value"
Opt y exists: true
map[string]string{"o":"gf.exe", "y":""}
```

## `GetOptWithEnv` 特性

```go
func GetOptWithEnv(key string, def ...any) *gvar.Var
```

该方法用于优先获取命令行中指定的选项数值，如果该选项不存在，则自动回退从环境变量中读取；两者均不存在时返回传入的默认值 `def`（未提供默认值则返回 `nil`）。例如 `gcmd.GetOptWithEnv("gf.debug")` 会优先读取命令行中的 `gf.debug` 选项，不存在时读取 `GF_DEBUG` 环境变量。

名称自动转换规则如下：

- **命令行选项**：转换为小写，并将 `_` 替换为 `.`（例如 `gf.debug`）。
- **环境变量**：转换为大写，并将 `.` 替换为 `_`（例如 `GF_DEBUG`）。

使用示例：

```go
package main

import (
	"fmt"

	"github.com/gogf/gf/v2/os/gcmd"
	"github.com/gogf/gf/v2/os/genv"
)

func main() {
	fmt.Printf("Opt[gf.test]:%s\n", gcmd.GetOptWithEnv("gf.test"))
	_ = genv.Set("GF_TEST", "YES")
	fmt.Printf("Opt[gf.test]:%s\n", gcmd.GetOptWithEnv("gf.test"))
}
```

输出：

```text
Opt[gf.test]:
Opt[gf.test]:YES
```

## `BuildOptions` 拼接命令行选项字符串

```go
func BuildOptions(m map[string]string, prefix ...string) string
```

`BuildOptions` 用于将选项 `map[string]string` 拼接为以空格分隔的命令行选项字符串，常用于动态构造子进程命令行参数：

- `prefix` 为可选的选项前缀，默认值为 `"-"`（可自定义传入 `"--"` 等前缀）。
- 若某个选项的值不为空字符串，则拼接为 `<prefix><key>=<value>`；若值为空字符串，则仅拼接 `<prefix><key>`。

使用示例：

```go
package main

import (
	"fmt"

	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/os/gcmd"
)

func main() {
	// 默认前缀 "-"
	fmt.Println(gcmd.BuildOptions(g.MapStrStr{
		"n": "john",
	}))
	// 自定义前缀 "--"
	fmt.Println(gcmd.BuildOptions(g.MapStrStr{
		"name": "john",
	}, "--"))
	// 空值选项（无数据选项）
	fmt.Println(gcmd.BuildOptions(g.MapStrStr{
		"yes": "",
	}, "--"))
}
```

输出：

```text
-n=john
--name=john
--yes
```
