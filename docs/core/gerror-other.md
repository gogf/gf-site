---
title: "错误处理-其他特性"
url: "https://goframe.org/docs/core/gerror-other"
markdown_url: "https://goframe.org/docs/core/gerror-other.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "核心组件"
category: "核心组件 / 错误处理"
published: "2024-10-21"
updated: "2026-12-18"
description: "详细介绍 `GoFrame` 框架 `gerror` 组件的多项高级特性，涵盖使用 `NewWithOption` 与包含 `Args` 参数字段的 `Option` 结构体自定义错误对象创建、通过 `fmt` 格式化符号（`%v`、`%+v` 等）打印层级错误与堆栈信息、`glog` 日志组件对错误堆栈的天然打印支持、`*gerror.Error` 实现的 `MarshalJSON` 安全序列化能力、通过环境变量与启动参数配置简略或详细堆栈模式，以及相关已废弃接口与配置项的替代迁移说明。"
keywords: ["GoFrame", "GoFrame框架", "错误处理", "gerror", "NewWithOption", "Option", "fmt格式化", "日志输出", "glog", "JSON序列化", "MarshalJSON", "堆栈打印", "堆栈模式", "GF_GERROR_STACK_MODE", "代码调用链", "环境变量", "废弃API"]
---

# 错误处理-其他特性

## `NewWithOption` 自定义错误创建

- 说明：用于按自定义配置创建错误对象，属于相对底层的创建方式，框架内部经常使用该方法。可通过 `Option` 灵活控制是否记录堆栈、是否携带错误码、是否包裹下层错误以及是否传入格式化参数。
- 格式：

    ```go
    // NewWithOption creates and returns a custom error with Option.
    // It is the senior usage for creating error, which is often used internally in framework.
    func NewWithOption(option Option) error
    ```

  其中，`Option` 结构体的完整定义如下（源码位于 `errors/gerror/gerror_api_option.go`）：

    ```go
    // Option is option for creating error.
    type Option struct {
        Error error      // Wrapped error if any.
        Stack bool       // Whether recording stack information into error.
        Text  string     // Error text, which is created by New* functions.
        Args  []any      // Error arguments for formatted error text.
        Code  gcode.Code // Error code if necessary.
    }
    ```

- 字段说明：

| 字段名 | 类型 | 说明 |
| --- | --- | --- |
| `Error` | `error` | 可选，需要包裹的下层原始错误对象。 |
| `Stack` | `bool` | 是否记录当前调用位置的堆栈信息，默认为 `false`（不记录堆栈）。 |
| `Text` | `string` | 当前层级的错误文本或格式化模板。 |
| `Args` | `[]any` | 可选，用于格式化 `Text` 模板的参数列表（`len(Args) > 0` 时通过 `fmt.Sprintf` 格式化）。 |
| `Code` | `gcode.Code` | 可选，关联的业务或系统错误码。 |

- 示例：

    ```go
    package main

    import (
        "fmt"

        "github.com/gogf/gf/v2/errors/gcode"
        "github.com/gogf/gf/v2/errors/gerror"
    )

    func main() {
        err := gerror.NewWithOption(gerror.Option{
            Stack: true,
            Text:  "feature %q is disabled in storage %s",
            Args:  []any{"encryption", "local"},
            Code:  gcode.CodeNotSupported,
        })
        fmt.Println(err.Error())
        fmt.Println(gerror.Code(err))
    }
    ```

    执行后，输出示例：

    ```text
    feature "encryption" is disabled in storage local
    59:Not Supported
    ```

:::note
原 `gerror.NewOption` 方法已废弃（`Deprecated`），请统一使用 `gerror.NewWithOption` 替代。
:::

## `fmt` 格式化

通过前面示例我们可以看到，通过 `%+v` 的打印格式可以打印出完整的堆栈信息，当然 `*gerror.Error` 对象实现了 `fmt.Formatter` 接口，支持多种 `fmt` 格式：

| 格式符 | 输出内容 |
| --- | --- |
| `%v`, `%s` | 打印所有的层级错误信息，构成完整的字符串返回，多个层级使用 `: ` 拼接。 |
| `%-v`, `%-s` | 打印当前层级的错误信息，返回字符串（若当前层级 `text` 为空，则回退输出 `err.Error()`）。 |
| `%+s` | 打印完整的堆栈信息列表。 |
| `%+v` | 打印所有的层级错误信息字符串，以及完整的堆栈信息，等同于 `%s\n%+s`。 |

使用示例：

```go
package main

import (
    "errors"
    "fmt"

    "github.com/gogf/gf/v2/errors/gerror"
)

func main() {
    var err error
    err = errors.New("sql error")
    err = gerror.Wrap(err, "adding failed")
    err = gerror.Wrap(err, "api calling failed")
    fmt.Printf(" %%s: %s\n", err)
    fmt.Printf("%%-s: %-s\n", err)
    fmt.Println("%+s: ")
    fmt.Printf("%+s\n", err)
}
```

执行后，输出示例：

```text
 %s: api calling failed: adding failed: sql error
%-s: api calling failed
%+s:
1. api calling failed
   1).  main.main
        /path/to/main.go:14
2. adding failed
   1).  main.main
        /path/to/main.go:13
3. sql error
```

## 日志组件支持

`glog` 日志组件天然支持对 `gerror` 错误堆栈的打印，这种支持不是强耦合性的，而是通过 `fmt` 格式化打印接口实现的。

使用示例：

```go
package main

import (
    "context"
    "errors"

    "github.com/gogf/gf/v2/errors/gerror"
    "github.com/gogf/gf/v2/frame/g"
)

func main() {
    var (
        ctx = context.Background()
        err error
    )
    err = errors.New("sql error")
    err = gerror.Wrap(err, "adding failed")
    err = gerror.Wrap(err, "api calling failed")
    g.Log().Printf(ctx, "%+v", err)
}
```

执行后，输出示例：

```text
2026-01-15T15:22:26.793+08:00 api calling failed: adding failed: sql error
1. api calling failed
   1).  main.main
        /path/to/main.go:18
2. adding failed
   1).  main.main
        /path/to/main.go:17
3. sql error
```

## JSON 序列化支持

`*gerror.Error` 实现了 `Go` 标准库的 `json.Marshaler` 接口（源码位于 `errors/gerror/gerror_error_json.go`）：

```go
// MarshalJSON implements the interface json.Marshaler for Error.
// It serializes the error using its string representation.
func (err *Error) MarshalJSON() ([]byte, error) {
    return json.Marshal(err.Error())
}
```

特性说明：

1. 直接使用标准库 `encoding/json` 或 `GoFrame` 的 `gjson` 对 `*gerror.Error`（或包含 `error` 字段的结构体、Map）进行 JSON 序列化时，会自动输出 `err.Error()` 对应的 JSON 字符串，而不会因为结构体内部字段未导出而序列化为空对象 `{}`。
2. 底层通过 `json.Marshal(err.Error())` 执行标准 JSON 字符串转义（自 `v2.9.4` 起修复了错误文本包含双引号 `"` 等特殊字符导致序列化失败的问题），即使错误消息中含有引号、反斜杠或换行符，也能安全输出合法的 JSON 字符串。

使用示例：

```go
package main

import (
    "encoding/json"
    "fmt"

    "github.com/gogf/gf/v2/errors/gerror"
)

func main() {
    err1 := gerror.Wrap(gerror.New("sql error"), "query failed")
    b1, _ := json.Marshal(err1)
    fmt.Println(string(b1))

    // 错误文本包含双引号等特殊字符时，能够自动安全转义
    err2 := gerror.New(`invalid field "name"`)
    b2, _ := json.Marshal(err2)
    fmt.Println(string(b2))
}
```

执行后，输出示例：

```text
"query failed: sql error"
"invalid field \"name\""
```

## 堆栈打印模式

该特性从框架 `v2.6.0` 版本开始提供。

错误组件在打印堆栈信息时，支持使用者通过环境变量（`GF_GERROR_STACK_MODE`）或者命令行启动参数（`--gf.gerror.stack.mode`）指定堆栈打印信息模式：

| 堆栈模式 | 是否默认 | 说明 |
| --- | --- | --- |
| `brief` | 是 | **简略模式**。错误堆栈打印时，不会打印 `GoFrame` 框架内部的调用堆栈。 |
| `detail` | 否 | **详情模式**。错误堆栈打印时，会打印完整的框架组件代码调用链路。 |

配置方式示例：

```bash
# 方式一：通过环境变量开启详情模式
export GF_GERROR_STACK_MODE=detail

# 方式二：通过命令行参数开启详情模式
./main --gf.gerror.stack.mode=detail
```

**在详情模式（`detail`）下，将会打印错误对象中完整的框架堆栈信息。** 比如，在以下错误堆栈示例中可以看到，大部分框架堆栈信息对于业务错误定位来说并没有太大意义，作为开发者通常更关心自身业务代码层面的堆栈信息：

```text
2022-10-08 21:07:00.751 [ERRO] {328d1204e2191c179a09086890c857b8} request done, cost: 3 ms, code: -1, message: "", detail: <nil>, error: GetParams failed: {ResourceId:tdxxxx-a2c378bd Component: Version:0}: rpc error: code = NotFound desc = cluster.khaos.tencent.com "tdxxxx-a2c378bd" not found
1. GetParams failed: {ResourceId:tdxxxx-a2c378bd Component: Version:0}
   1).  github.com/khaos/eros/app/khaos-oss/internal/logic/params.(*sParams).doGetParamsJson
        /root/workspace/khaos/eros/app/khaos-oss/internal/logic/params/params.go:66
   2).  github.com/khaos/eros/app/khaos-oss/internal/logic/params.(*sParams).GetParams
        /root/workspace/khaos/eros/app/khaos-oss/internal/logic/params/params.go:36
   3).  github.com/khaos/eros/app/khaos-oss/internal/controller.(*cParams).GetOne
        /root/workspace/khaos/eros/app/khaos-oss/internal/controller/params.go:21
   4).  github.com/gogf/gf/v2/net/ghttp.(*middleware).callHandlerFunc.func1
        /root/go/pkg/mod/github.com/gogf/gf/v2@v2.1.4/net/ghttp/ghttp_request_middleware.go:152
   5).  github.com/gogf/gf/v2/net/ghttp.niceCallFunc
        /root/go/pkg/mod/github.com/gogf/gf/v2@v2.1.4/net/ghttp/ghttp_func.go:55
   6).  github.com/gogf/gf/v2/net/ghttp.(*middleware).callHandlerFunc
        /root/go/pkg/mod/github.com/gogf/gf/v2@v2.1.4/net/ghttp/ghttp_request_middleware.go:129
   7).  github.com/gogf/gf/v2/net/ghttp.(*middleware).Next.func1
        /root/go/pkg/mod/github.com/gogf/gf/v2@v2.1.4/net/ghttp/ghttp_request_middleware.go:75
   8).  github.com/gogf/gf/v2/util/gutil.TryCatch
        /root/go/pkg/mod/github.com/gogf/gf/v2@v2.1.4/util/gutil/gutil.go:56
   9).  github.com/gogf/gf/v2/net/ghttp.(*middleware).Next
        /root/go/pkg/mod/github.com/gogf/gf/v2@v2.1.4/net/ghttp/ghttp_request_middleware.go:49
   10). github.com/khaos/eros/app/khaos-oss/internal/logic/middleware.(*sMiddleware).CheckLimit
        /root/workspace/khaos/eros/app/khaos-oss/internal/logic/middleware/middleware.go:27
   11). github.com/gogf/gf/v2/net/ghttp.(*middleware).Next.func1.5
        /root/go/pkg/mod/github.com/gogf/gf/v2@v2.1.4/net/ghttp/ghttp_request_middleware.go:96
   12). github.com/gogf/gf/v2/net/ghttp.niceCallFunc
        /root/go/pkg/mod/github.com/gogf/gf/v2@v2.1.4/net/ghttp/ghttp_func.go:55
   13). github.com/gogf/gf/v2/net/ghttp.(*middleware).Next.func1
        /root/go/pkg/mod/github.com/gogf/gf/v2@v2.1.4/net/ghttp/ghttp_request_middleware.go:95
   14). github.com/gogf/gf/v2/util/gutil.TryCatch
        /root/go/pkg/mod/github.com/gogf/gf/v2@v2.1.4/util/gutil/gutil.go:56
   15). github.com/gogf/gf/v2/net/ghttp.(*middleware).Next
        /root/go/pkg/mod/github.com/gogf/gf/v2@v2.1.4/net/ghttp/ghttp_request_middleware.go:49
   16). github.com/khaos/eros/utility/server.MiddlewareCommonResponse
        /root/workspace/khaos/eros/utility/server/server_common.go:14
   17). github.com/gogf/gf/v2/net/ghttp.(*middleware).Next.func1.5
        /root/go/pkg/mod/github.com/gogf/gf/v2@v2.1.4/net/ghttp/ghttp_request_middleware.go:96
   18). github.com/gogf/gf/v2/net/ghttp.niceCallFunc
        /root/go/pkg/mod/github.com/gogf/gf/v2@v2.1.4/net/ghttp/ghttp_func.go:55
   19). github.com/gogf/gf/v2/net/ghttp.(*middleware).Next.func1
        /root/go/pkg/mod/github.com/gogf/gf/v2@v2.1.4/net/ghttp/ghttp_request_middleware.go:95
   20). github.com/gogf/gf/v2/util/gutil.TryCatch
        /root/go/pkg/mod/github.com/gogf/gf/v2@v2.1.4/util/gutil/gutil.go:56
   21). github.com/gogf/gf/v2/net/ghttp.(*middleware).Next
        /root/go/pkg/mod/github.com/gogf/gf/v2@v2.1.4/net/ghttp/ghttp_request_middleware.go:49
   22). github.com/khaos/eros/utility/server.MiddlewareLogging
        /root/workspace/khaos/eros/utility/server/server.go:46
   23). github.com/gogf/gf/v2/net/ghttp.(*middleware).Next.func1.5
        /root/go/pkg/mod/github.com/gogf/gf/v2@v2.1.4/net/ghttp/ghttp_request_middleware.go:96
   24). github.com/gogf/gf/v2/net/ghttp.niceCallFunc
        /root/go/pkg/mod/github.com/gogf/gf/v2@v2.1.4/net/ghttp/ghttp_func.go:55
   25). github.com/gogf/gf/v2/net/ghttp.(*middleware).Next.func1
        /root/go/pkg/mod/github.com/gogf/gf/v2@v2.1.4/net/ghttp/ghttp_request_middleware.go:95
   26). github.com/gogf/gf/v2/util/gutil.TryCatch
        /root/go/pkg/mod/github.com/gogf/gf/v2@v2.1.4/util/gutil/gutil.go:56
   27). github.com/gogf/gf/v2/net/ghttp.(*middleware).Next
        /root/go/pkg/mod/github.com/gogf/gf/v2@v2.1.4/net/ghttp/ghttp_request_middleware.go:49
   28). github.com/gogf/gf/v2/net/ghttp.MiddlewareCORS
        /root/go/pkg/mod/github.com/gogf/gf/v2@v2.1.4/net/ghttp/ghttp_middleware_cors.go:12
   29). github.com/gogf/gf/v2/net/ghttp.(*middleware).Next.func1.5
        /root/go/pkg/mod/github.com/gogf/gf/v2@v2.1.4/net/ghttp/ghttp_request_middleware.go:96
   30). github.com/gogf/gf/v2/net/ghttp.niceCallFunc
        /root/go/pkg/mod/github.com/gogf/gf/v2@v2.1.4/net/ghttp/ghttp_func.go:55
2. rpc error: code = NotFound desc = cluster.khaos.tencent.com "tdxxxx-a2c378bd" not found
```

而**在简略模式（`brief`）下，堆栈信息中将不会打印框架的堆栈信息**。例如：

```text
2022-10-08 21:07:00.751 [ERRO] {328d1204e2191c179a09086890c857b8} request done, cost: 3 ms, code: -1, message: "", detail: <nil>, error: GetParams failed: {ResourceId:tdxxxx-a2c378bd Component: Version:0}: rpc error: code = NotFound desc = cluster.khaos.tencent.com "tdxxxx-a2c378bd" not found
1. GetParams failed: {ResourceId:tdxxxx-a2c378bd Component: Version:0}
   1).  github.com/khaos/eros/app/khaos-oss/internal/logic/params.(*sParams).doGetParamsJson
        /root/workspace/khaos/eros/app/khaos-oss/internal/logic/params/params.go:66
   2).  github.com/khaos/eros/app/khaos-oss/internal/logic/params.(*sParams).GetParams
        /root/workspace/khaos/eros/app/khaos-oss/internal/logic/params/params.go:36
   3).  github.com/khaos/eros/app/khaos-oss/internal/controller.(*cParams).GetOne
        /root/workspace/khaos/eros/app/khaos-oss/internal/controller/params.go:21
2. rpc error: code = NotFound desc = cluster.khaos.tencent.com "tdxxxx-a2c378bd" not found
```

## 已废弃的 API 与配置项

以下旧版 `gerror` API 和堆栈配置项在源码中已标注为 `Deprecated`（为保持向后兼容仍暂时保留），新代码请迁移至对应的推荐替代方案：

| 已废弃项 | 推荐替代方案 | 说明 |
| --- | --- | --- |
| `gerror.NewOption(option Option) error` | `gerror.NewWithOption(option Option) error` | 底层直接转调 `NewWithOption`，请统一使用 `NewWithOption`。 |
| `gerror.HasError(err, target error) bool` | `gerror.Is(err, target error) bool` | 早期早于 `Go` 标准库 `errors.Is` 设计，现底层直接调用 `errors.Is`，请统一使用 `gerror.Is` 或标准库 `errors.Is`。 |
| 环境变量 `GF_GERROR_BRIEF` / 参数 `--gf.gerror.brief` | 环境变量 `GF_GERROR_STACK_MODE` / 参数 `--gf.gerror.stack.mode` | 旧版仅用于控制简略堆栈开关（且 `v2.6.0+` 默认即为 `brief` 模式），请改用 `GF_GERROR_STACK_MODE` 或 `--gf.gerror.stack.mode`（可选值为 `brief` 或 `detail`）。 |
