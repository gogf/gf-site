---
title: "日志组件-堆栈打印"
url: "https://goframe.org/docs/core/glog-stack"
markdown_url: "https://goframe.org/docs/core/glog-stack.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "核心组件"
category: "核心组件 / 日志组件"
published: "2024-10-21"
updated: "2026-12-18"
description: "详细介绍 `GoFrame` 框架 `glog` 日志组件的堆栈打印功能。明确指出仅 `Error*`、`Critical*`、`Panic*`、`Fatal*` 四个错误级别日志方法会在 `StStatus == 1` 时自动触发调用栈输出（`Notice*` 与 `Warning*` 不会打印堆栈），全面讲解 `SetStack`、`SetStackSkip`、`SetStackFilter` 与链式方法 `Stack`、`StackWithFilter`、`Skip`，说明默认 `brief` 模式自动过滤框架栈帧的机制，并结合 `gerror` 展示多层包装错误堆栈去重与避免重复输出调用栈的最佳实践。"
keywords: ["GoFrame", "GoFrame框架", "日志组件", "堆栈打印", "glog", "GetStack", "PrintStack", "SetStack", "SetStackSkip", "SetStackFilter", "Stack", "StackWithFilter", "brief模式", "gerror", "错误日志", "堆栈去重", "调试"]
---

# 日志组件-堆栈打印

`glog` 日志组件支持 `Stack` 堆栈打印特性，可在错误日志发生时自动打印当前调用堆栈，也支持手动获取或打印堆栈信息，极大地方便线上问题排查与调试。

## 自动触发范围

在默认开启堆栈功能（`StStatus == 1`）时，不同日志级别的堆栈触发行为如下：

| 日志方法 | 是否自动打印堆栈 | 底层调用 |
| --- | --- | --- |
| `Error` / `Errorf` | 是 | `printErr` |
| `Critical` / `Criticalf` | 是 | `printErr` |
| `Panic` / `Panicf` | 是 | `printErr` |
| `Fatal` / `Fatalf` | 是 | `printErr` |
| `Print` / `Printf`、`Debug` / `Debugf`、`Info` / `Infof`、`Notice` / `Noticef`、`Warning` / `Warningf` | **否** | `printStd` |

:::note 注意
`Notice*` 与 `Warning*` 属于常规/警告级别日志，内部调用的是 `printStd`，**不会**自动触发堆栈打印；只有 `Error*`、`Critical*`、`Panic*`、`Fatal*` 才会根据 `StStatus` 配置自动附加堆栈信息。
:::

## 堆栈控制方法与过滤机制

### 常用配置与链式方法

| 方法签名 | 归属 | 说明 |
| --- | --- | --- |
| `SetStack(enabled bool)` | `glog` 包方法 / `*glog.Logger` | 开启（`StStatus = 1`，默认）或关闭（`StStatus = 0`）错误日志自动堆栈打印 |
| `SetStackSkip(skip int)` | `*glog.Logger` | 设置堆栈跳过的调用层数偏移量（`StSkip`，默认 `0`），常用于二次封装日志函数时跳过封装层 |
| `SetStackFilter(filter string)` | `*glog.Logger` | 设置堆栈过滤路径关键字（`StFilter`，默认 `""`），文件路径包含该字符串的栈帧将被过滤 |
| `Stack(enabled bool, skip ...int) *Logger` | `glog` 包方法 / `*glog.Logger` | 链式方法，为当次日志输出临时开启/关闭堆栈打印，可选指定 `skip` 偏移量 |
| `StackWithFilter(filter string) *Logger` | `glog` 包方法 / `*glog.Logger` | 链式方法，为当次日志输出开启堆栈并附加自定义路径过滤器 |
| `Skip(skip int) *Logger` | `glog` 包方法 / `*glog.Logger` | 链式方法，为当次日志输出设置堆栈（及行号）跳过层数 |
| `PrintStack(ctx context.Context, skip ...int)` | `glog` 包方法 / `*glog.Logger` | 主动打印当前调用堆栈，可选指定额外跳过层数 `skip` |
| `GetStack(skip ...int) string` | `glog` 包方法 / `*glog.Logger` | 主动获取当前调用堆栈字符串，可选指定额外跳过层数 `skip` |

在配置文件中也可以通过 `stStatus`（默认 `1`）、`stSkip`（默认 `0`）、`stFilter`（默认 `""`）统一配置，详见 [日志组件-配置管理](https://goframe.org/docs/core/glog-config)。

### 默认 `brief` 堆栈过滤模式

`glog` 生成堆栈时会自动过滤自身内部路径（`/os/glog/glog`）以及通过 `SetStackFilter` / `stFilter` 配置的自定义过滤关键字。

此外，`GoFrame` 默认开启 **`brief`（简洁）堆栈模式**，会自动过滤掉所有 `GoFrame` 框架内部代码栈帧（`github.com/gogf/gf/v2`），只保留业务侧调用链路，让日志更加简洁直观。如果调试时需要查看包含框架内部调用在内的完整堆栈，可通过命令行参数或环境变量切换为 `detail` 模式：

```bash
# 方式 1：命令行参数
./app --gf.gerror.stack.mode=detail

# 方式 2：环境变量
export GF_GERROR_STACK_MODE=detail
./app
```

## 使用示例

### 示例1，通过 `Error` 方法自动触发

```go
package main

import (
	"context"

	"github.com/gogf/gf/v2/os/glog"
)

func Test(ctx context.Context) {
	glog.Warning(ctx, "This is warning!")
	glog.Error(ctx, "This is error!")
}

func main() {
	ctx := context.TODO()
	Test(ctx)
}
```

打印出的结果如下（可以看到 `Warning` 不会输出堆栈，`Error` 会自动输出堆栈）：

```text
2026-07-02T15:08:54.998+08:00 [WARN] This is warning!
2026-07-02T15:08:54.998+08:00 [ERRO] This is error!
Stack:
1.  main.Test
    /path/to/demo/main.go:11
2.  main.main
    /path/to/demo/main.go:16
```

### 示例2，通过 `PrintStack` / `GetStack` 主动打印与获取

```go
package main

import (
	"context"
	"fmt"

	"github.com/gogf/gf/v2/os/glog"
)

func main() {
	ctx := context.TODO()
	glog.PrintStack(ctx)
	glog.New().PrintStack(ctx)

	fmt.Println(glog.GetStack())
	fmt.Println(glog.New().GetStack())
}
```

执行后，输出结果为：

```text
2026-07-02T22:20:28.070+08:00 Stack:
1.  main.main
    /path/to/demo/main.go:12

2026-07-02T22:20:28.070+08:00 Stack:
1.  main.main
    /path/to/demo/main.go:13

1.  main.main
    /path/to/demo/main.go:15

1.  main.main
    /path/to/demo/main.go:16
```

### 示例3，打印 `gerror.Error` 与堆栈去重

`glog` 与 `gerror` 组件配合良好：

- 标准 `error` 不携带堆栈信息，使用 `glog.Error(ctx, err)` 时会由 `glog` 自动补全当前打印处的调用栈；
- `gerror` 错误本身在创建及多层 `gerror.Wrap` 包装时已记录完整调用链，并且在格式化输出（`%+v`）时会自动对多层包装中重复的栈帧进行**去重**（外层错误仅保留新增的独有栈帧，不会重复列出内层已有的调用链）；
- 使用 `Errorf(ctx, "%+v", err)` 打印已携带堆栈的 `gerror` 时，推荐配合链式调用 `Stack(false)`（或全局关闭 `SetStack(false)`），避免 `glog` 在末尾再重复追加一段 `Stack:` 信息。

```go
package main

import (
	"context"
	"errors"

	"github.com/gogf/gf/v2/errors/gerror"
	"github.com/gogf/gf/v2/os/glog"
)

func MakeError() error {
	return errors.New("connection closed with normal error")
}

func MakeGError() error {
	return gerror.New("connection closed with gerror")
}

func WrapGError() error {
	err := MakeGError()
	return gerror.Wrap(err, "query database failed")
}

func TestGError(ctx context.Context) {
	err1 := MakeError()
	err2 := WrapGError()
	// 标准 error 不带堆栈，由 glog.Error 自动打印调用栈
	glog.Error(ctx, err1)
	// gerror 已携带去重后的完整错误堆栈，配合 Stack(false) 避免重复输出 glog 的 Stack
	glog.Stack(false).Errorf(ctx, "%+v", err2)
}

func main() {
	ctx := context.TODO()
	TestGError(ctx)
}
```

执行后，终端输出：

```text
2026-07-02T22:23:11.467+08:00 [ERRO] connection closed with normal error
Stack:
1.  main.TestGError
    /path/to/demo/main.go:28
2.  main.main
    /path/to/demo/main.go:35

2026-07-02T22:23:11.467+08:00 [ERRO] query database failed: connection closed with gerror
1. query database failed
   1).  main.WrapGError
        /path/to/demo/main.go:21
2. connection closed with gerror
   1).  main.MakeGError
        /path/to/demo/main.go:16
   2).  main.WrapGError
        /path/to/demo/main.go:20
   3).  main.TestGError
        /path/to/demo/main.go:26
   4).  main.main
        /path/to/demo/main.go:35
```

可以看到，在 `err2` 的输出中，外层错误 `1. query database failed` 经过 `gerror` 自动去重后仅保留了 `main.WrapGError`（第 `21` 行）这一独有栈帧，而不再重复列出已在内层错误中出现的 `main.TestGError` 和 `main.main`；同时借助 `Stack(false)` 避免了 `glog` 追加重复的 `Stack:` 段落。更多关于 `gerror` 错误堆栈的说明请参考章节：[错误处理-堆栈特性](https://goframe.org/docs/core/gerror-stack)。

### 示例4，自定义跳过层数与堆栈过滤

在业务中如果对 `glog` 进行了二次封装，可以通过 `SetStackSkip` / `SetStackFilter` 或链式方法 `Stack` / `StackWithFilter` 控制输出堆栈：

```go
package main

import (
	"context"

	"github.com/gogf/gf/v2/os/glog"
)

func logWrapper(ctx context.Context, msg string) {
	// 跳过当前封装函数 1 层栈帧，使堆栈直接定位到真实业务调用点
	glog.Stack(true, 1).Error(ctx, msg)
}

func main() {
	ctx := context.TODO()

	// 1. 跳过封装层打印堆栈
	logWrapper(ctx, "wrapped error")

	// 2. 过滤包含指定路径关键字的栈帧
	glog.StackWithFilter("internal/helper").Error(ctx, "filtered stack error")

	// 3. 永久关闭某个 Logger 的自动堆栈打印
	logger := glog.New()
	logger.SetStack(false)
	logger.Error(ctx, "error without stack")
}
```
