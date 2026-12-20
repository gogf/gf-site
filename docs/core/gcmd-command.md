---
title: "命令管理-命令行对象"
url: "https://goframe.org/docs/core/gcmd-command"
markdown_url: "https://goframe.org/docs/core/gcmd-command.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "核心组件"
category: "核心组件 / 命令管理"
published: "2024-10-21"
updated: "2026-12-18"
description: "全面介绍GoFrame框架gcmd组件的Command命令行对象管理方式，详细解析Command与Argument结构体定义、CaseSensitive大小写敏感解析选项、选项默认值自动展示到帮助信息、Func与FuncWithValue回调方法、Run与RunWithSpecificArgs等运行方法族、CommandFromCtx上下文获取、PrintTo自定义帮助输出以及AddCommand与AddObject多层级子命令树管理机制，附带完整可运行代码示例。"
keywords: ["GoFrame", "GoFrame框架", "命令行管理", "gcmd", "Command对象", "Argument结构体", "AddCommand", "AddObject", "CommandFromCtx", "RunWithSpecificArgs", "RunWithError", "Func回调", "FuncWithValue", "帮助信息生成", "PrintTo", "层级命令", "子命令"]
---

# 命令管理-命令行对象

## 基本介绍

大部分场景下，我们通过 `Command` 命令行对象来管理单个或多个命令，并且使用默认的命令行解析规则（无需显式创建 `Parser` 解析器）即可。

详细请参考接口文档：[https://pkg.go.dev/github.com/gogf/gf/v2/os/gcmd#Command](https://pkg.go.dev/github.com/gogf/gf/v2/os/gcmd#Command)

### `Command` 结构体定义

```go
// Command holds the info about an argument that can handle custom logic.
type Command struct {
	Name          string        // Command name(case-sensitive).
	Usage         string        // A brief line description about its usage, eg: gf build main.go [OPTION]
	Brief         string        // A brief info that describes what this command will do.
	Description   string        // A detailed description.
	Arguments     []Argument    // Argument array, configuring how this command act.
	Func          Function      // Custom function.
	FuncWithValue FuncWithValue // Custom function with output parameters that can interact with command caller.
	HelpFunc      Function      // Custom help function.
	Examples      string        // Usage examples.
	Additional    string        // Additional info about this command, which will be appended to the end of help info.
	Strict        bool          // Strict parsing options, which means it returns error if invalid option given.
	CaseSensitive bool          // CaseSensitive parsing options, which means it parses input options in case-sensitive way.
	Config        string        // Config node name, which also retrieves the values from config component along with command line.
	internalCommandAttributes
}

type internalCommandAttributes struct {
	parent   *Command   // Parent command for internal usage.
	commands []*Command // Sub commands of this command.
}
```

其中，`CaseSensitive` 用于控制当前命令在解析选项名称时是否区分大小写（默认 `false` 不区分大小写）；`Strict` 用于控制遇到未声明的选项时是否直接返回错误；父子命令引用 `parent` 与 `commands` 封装在内部嵌入结构体 `internalCommandAttributes` 中管理。

### `Argument` 结构体定义

当需要为命令显式声明位置参数或选项（用于重新精确解析选项、声明无数据选项或自动生成帮助信息）时，可以通过 `Command.Arguments` 配置 `Argument` 切片：

```go
// Argument is the command value that are used by certain command.
type Argument struct {
	Name    string // Option name.
	Short   string // Option short.
	Default string // Option default value.
	Brief   string // Brief info about this Option, which is used in help info.
	IsArg   bool   // IsArg marks this argument taking value from command line argument instead of option.
	Orphan  bool   // Whether this Option having or having no value bound to it.
}
```

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| `Name` | `string` | 选项或位置参数名称。`IsArg` 为 `false` 时对应长选项 `--<Name>`；为 `true` 时作为位置参数名展示在帮助信息的 `ARGUMENT` 栏 |
| `Short` | `string` | 选项缩写名称（如 `"p"` 对应 `-p`），仅对选项（`IsArg: false`）生效 |
| `Default` | `string` | 选项默认值。当选项配置了非空 `Default` 时，自动生成的帮助信息在 `OPTION` 栏的 `Brief` 描述末尾会自动追加 `(default: "...")` |
| `Brief` | `string` | 选项或参数的简要说明，用于自动生成帮助信息 |
| `IsArg` | `bool` | 是否作为位置参数读取。`true` 表示按位置顺序从参数列表取值；`false` 表示作为选项解析 |
| `Orphan` | `bool` | 是否为无数据选项（标志位）。`true` 表示该选项不携带参数值（如 `-y`/`--yes`）；`false` 表示该选项需要携带参数值 |

:::note
1. 当选项（`IsArg: false`）配置了 `Default` 时，自动生成的帮助信息会在 `OPTION` 栏描述后自动追加 `(default: "...")`（位置参数 `IsArg: true` 不会显示该后缀）。
2. 在手动构造 `Command` 对象的模式下，`Argument.Default` 主要用于帮助信息展示，底层 `Parser` 不会自动将其写入选项映射，回调中需通过 `parser.GetOpt("port", "8199")` 传入默认值；若使用结构化参数模式（`NewFromObject`），字段的 `d`/`default` 标签会同时生效于默认值赋值与帮助信息展示。
:::

## 回调方法

`Command` 对象支持 3 个回调方法：

- `Func`：常规命令执行回调，用于实现当前命令的核心业务逻辑。
- `FuncWithValue`：与 `Func` 类似，但支持返回一个 `any` 类型的结果值，常用于命令之间互相调用或需要获取执行结果的场景（配合 `RunWithValue` / `RunWithValueError` / `RunWithSpecificArgs` 使用）。
- `HelpFunc`：自定义帮助信息回调。大多数情况下无需自定义，因为 `Command` 对象能够根据字段配置自动生成结构清晰的帮助信息。

回调类型定义：

```go
// Function is a custom command callback function that is bound to a certain argument.
type Function func(ctx context.Context, parser *Parser) (err error)

// FuncWithValue is similar like Func but with output parameters that can interact with command caller.
type FuncWithValue func(ctx context.Context, parser *Parser) (out any, err error)
```

在回调方法内部，我们可以通过 `parser` 对象获取解析后的参数和选项，通过 `gcmd.CommandFromCtx(ctx)` 获取当前正在执行的 `*Command` 对象，并通过返回 `error` 告知调用方命令是否执行成功。

使用示例：

```go
package main

import (
	"context"

	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/net/ghttp"
	"github.com/gogf/gf/v2/os/gcmd"
	"github.com/gogf/gf/v2/os/gctx"
)

var (
	Main = &gcmd.Command{
		Name:        "main",
		Brief:       "start http server",
		Description: "this is the command entry for starting your http server",
		Arguments: []gcmd.Argument{
			{
				Name:    "port",
				Short:   "p",
				Default: "8199",
				Brief:   "http server listening port",
			},
		},
		Func: func(ctx context.Context, parser *gcmd.Parser) (err error) {
			s := g.Server()
			s.BindHandler("/", func(r *ghttp.Request) {
				r.Response.Write("Hello world")
			})
			s.SetPort(parser.GetOpt("port", 8199).Int())
			s.Run()
			return
		},
	}
)

func main() {
	Main.Run(gctx.New())
}
```

这也是大部分单入口项目的启动命令行对象写法。

## 常用公开方法

### 命令运行方法族

`Command` 提供了多种运行方法，分别适用于直接退出进程、捕获错误、获取返回值以及传入自定义参数列表等场景：

```go
func (c *Command) Run(ctx context.Context)
func (c *Command) RunWithValue(ctx context.Context) (value any)
func (c *Command) RunWithError(ctx context.Context) (err error)
func (c *Command) RunWithValueError(ctx context.Context) (value any, err error)
func (c *Command) RunWithSpecificArgs(ctx context.Context, args []string) (value any, err error)
```

| 方法 | 参数来源 | 返回值 | 错误处理方式 |
| --- | --- | --- | --- |
| `Run` | `os.Args` | 无 | 发生错误时打印错误（或帮助信息）并以退出码 `1` 终止进程 |
| `RunWithValue` | `os.Args` | `value any` | 返回 `FuncWithValue` 的执行结果；发生错误时打印错误并以退出码 `1` 终止进程 |
| `RunWithError` | `os.Args` | `err error` | 将错误直接返回给调用方，不主动退出进程 |
| `RunWithValueError` | `os.Args` | `value any, err error` | 同时返回执行结果与错误给调用方，不主动退出进程 |
| `RunWithSpecificArgs` | 自定义 `args []string` | `value any, err error` | 使用显式传入的 `args`（而非 `os.Args`）运行命令，返回执行结果与错误 |

:::tip
`RunWithSpecificArgs(ctx, args)` 支持在不修改全局 `os.Args` 的前提下以非命令行参数运行命令，非常适合单元测试、交互式 REPL 或程序内直接调度命令。注意 `args` 不能为空，且 `args[0]` 对应程序/根命令名称（与 `os.Args[0]` 规则一致），例如 `[]string{"main", "http", "-p", "8199"}`。
:::

### 从上下文获取命令对象

在命令执行期间，`gcmd` 会自动将当前命中的 `*Command` 存入 `context.Context`（键为 `gcmd.CtxKeyCommand`），可通过 `CommandFromCtx` 读取：

```go
func CommandFromCtx(ctx context.Context) *Command
```

### 帮助信息输出方法

除了响应 `-h`/`--help` 选项自动输出帮助信息外，`Command` 还提供了主动打印帮助信息的方法：

```go
func (c *Command) Print()
func (c *Command) PrintTo(writer io.Writer)
```

- `Print()`：将当前命令自动生成的帮助信息输出到标准输出 `os.Stdout`。
- `PrintTo(writer io.Writer)`：将帮助信息写入自定义 `io.Writer`（如 `*bytes.Buffer`、文件或日志流），便于在业务或测试中捕获帮助文本。

## 帮助信息生成

`Command` 对象虽然可以通过 `HelpFunc` 自定义帮助输出，但在大多数场景下直接使用自动生成的帮助信息即可。`gcmd` 默认内置了 `-h`/`--help` 选项，程序会自动输出规范的帮助文本。

将上面的 `HTTP` 服务示例通过 `go build -o main main.go` 编译后，执行 `./main -h` 查看效果：

```bash
$ ./main -h
USAGE
    main [OPTION]

OPTION
    -p, --port   http server listening port (default: "8199")
    -h, --help   more information about this command

DESCRIPTION
    this is the command entry for starting your http server
```

可以看到，配置了 `Default: "8199"` 的 `port` 选项在 `OPTION` 栏中自动追加显示了 `(default: "8199")`，并且内置的 `-h, --help` 选项也会自动展示。

## 层级命令管理

### 父命令与子命令

一个 `Command` 对象可以添加子级命令；当 `Command` 存在子级命令时，自身即成为父级命令，而子级命令又可以继续挂载下级命令，从而形成树状多层级命令结构。通常一旦成为父级命令，便无需再为其定义 `Func` 回调（执行父命令无子命令参数时会自动打印帮助信息）。

`Command` 提供两种添加子命令的方式：

```go
// AddCommand adds one or more sub-commands to current command.
func (c *Command) AddCommand(commands ...*Command) error

// AddObject adds one or more sub-commands to current command using struct object.
func (c *Command) AddObject(objects ...any) error
```

- `AddCommand`：直接添加一个或多个 `*Command` 子命令对象，内部会校验命令名称非空且同级不重复。
- `AddObject`：将一个或多个结构化命令对象（详见 [命令管理-结构化参数](https://goframe.org/docs/core/gcmd-struct)）通过 `NewFromObject` 转换后作为子命令添加到当前 `Command`（也兼容直接传入 `Command` / `*Command`）。

### 层级命令使用示例

下面演示一个包含 `http`、`grpc` 子命令，以及通过 `RunWithSpecificArgs` 和 `PrintTo` 调用的多命令管理示例：

```go
package main

import (
	"bytes"
	"context"
	"fmt"

	"github.com/gogf/gf/v2/os/gcmd"
	"github.com/gogf/gf/v2/os/gctx"
)

var (
	Main = &gcmd.Command{
		Name:        "main",
		Brief:       "start server",
		Description: "this is the command entry for starting your process",
	}
	Http = &gcmd.Command{
		Name:        "http",
		Brief:       "start http server",
		Description: "this is the command entry for starting your http server",
		FuncWithValue: func(ctx context.Context, parser *gcmd.Parser) (out any, err error) {
			cmd := gcmd.CommandFromCtx(ctx)
			msg := fmt.Sprintf("start %s server", cmd.Name)
			fmt.Println(msg)
			return msg, nil
		},
	}
	Grpc = &gcmd.Command{
		Name:        "grpc",
		Brief:       "start grpc server",
		Description: "this is the command entry for starting your grpc server",
		Func: func(ctx context.Context, parser *gcmd.Parser) (err error) {
			fmt.Println("start grpc server")
			return
		},
	}
)

func main() {
	if err := Main.AddCommand(Http, Grpc); err != nil {
		panic(err)
	}

	// 示例 1：通过 PrintTo 将帮助信息输出到自定义 Buffer
	var buf bytes.Buffer
	Main.PrintTo(&buf)
	fmt.Print(buf.String())

	// 示例 2：通过 RunWithSpecificArgs 以自定义参数运行子命令并获取返回值
	val, err := Main.RunWithSpecificArgs(gctx.New(), []string{"main", "http"})
	if err != nil {
		panic(err)
	}
	fmt.Println("returned value:", val)

	// 实际 CLI 程序中通常直接调用 Main.Run(gctx.New())
}
```

如果将 `main()` 改为直接调用 `Main.Run(gctx.New())`，编译为 `main` 二进制后在终端执行效果如下：

```bash
$ ./main
USAGE
    main COMMAND [OPTION]

COMMAND
    http    start http server
    grpc    start grpc server

DESCRIPTION
    this is the command entry for starting your process
```

执行 `http` 子命令：

```bash
$ ./main http
start http server
```

执行 `grpc` 子命令：

```bash
$ ./main grpc
start grpc server
```
