---
title: "Error Handling - Other Features"
url: "https://goframe.org/en/docs/core/gerror-other"
markdown_url: "https://goframe.org/en/docs/core/gerror-other.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Core Components"
category: "Core Components / Error Handling"
published: "2024-11-24"
updated: "2026-12-18"
description: "Detailed guide to advanced features of the GoFrame gerror component, including creating custom error objects with NewWithOption and the Option struct (including Args), printing stack traces with fmt format specifiers (%v, %+v, etc.), native glog logging support, JSON serialization via MarshalJSON, configuring brief or detail stack printing modes via GF_GERROR_STACK_MODE, and migration notes for deprecated APIs and options."
keywords: ["GoFrame", "GoFrame Framework", "Error Handling", "gerror", "NewWithOption", "Option", "fmt formatting", "Log Output", "glog", "JSON Serialization", "MarshalJSON", "Stack Printing", "Stack Mode", "GF_GERROR_STACK_MODE", "Code Call Chain", "Environment Variable", "Deprecated API"]
---

# Error Handling - Other Features

## `NewWithOption` Custom Error Creation

- Description: Used for creating custom-configured error objects. This is a lower-level constructor often used internally within the framework. Via `Option`, you can flexibly control whether to record stack traces, attach an error code, wrap an underlying error, or supply format arguments.
- Format:

    ```go
    // NewWithOption creates and returns a custom error with Option.
    // It is the senior usage for creating error, which is often used internally in framework.
    func NewWithOption(option Option) error
    ```

  The complete definition of `Option` is as follows (source: `errors/gerror/gerror_api_option.go`):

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

- Field Reference:

| Field | Type | Description |
| --- | --- | --- |
| `Error` | `error` | Optional underlying error to wrap. |
| `Stack` | `bool` | Whether to capture caller stack information; defaults to `false` (no stack recorded). |
| `Text` | `string` | Error message text or format template for the current level. |
| `Args` | `[]any` | Optional arguments used to format `Text` via `fmt.Sprintf` when `len(Args) > 0`. |
| `Code` | `gcode.Code` | Optional error code to associate with the error. |

- Example:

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

    Execution output example:

    ```text
    feature "encryption" is disabled in storage local
    59:Not Supported
    ```

:::note
The legacy `gerror.NewOption` function is deprecated (`Deprecated`). Use `gerror.NewWithOption` instead.
:::

## `fmt` Formatting

As shown in previous examples, using the `%+v` format specifier prints complete stack information. `*gerror.Error` implements the `fmt.Formatter` interface and supports multiple `fmt` format verbs:

| Format Specifier | Output Content |
| --- | --- |
| `%v`, `%s` | Prints all hierarchical error messages joined by `: `. |
| `%-v`, `%-s` | Prints the current level error message as a string (falls back to `err.Error()` if the current level `text` is empty). |
| `%+s` | Prints the complete stack trace list. |
| `%+v` | Prints all hierarchical error messages followed by the complete stack trace list, equivalent to `%s\n%+s`. |

Usage example:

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

Execution output example:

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

## Log Component Support

The `glog` logging component naturally supports stack printing for `gerror` errors. This support is loosely coupled and works via Go's standard `fmt.Formatter` interface.

Usage example:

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

Execution output example:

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

## JSON Serialization Support

`*gerror.Error` implements the Go standard library `json.Marshaler` interface (source: `errors/gerror/gerror_error_json.go`):

```go
// MarshalJSON implements the interface json.Marshaler for Error.
// It serializes the error using its string representation.
func (err *Error) MarshalJSON() ([]byte, error) {
    return json.Marshal(err.Error())
}
```

Key behaviors:

1. When serializing a `*gerror.Error` (or a struct/map containing an `error` field) with `encoding/json` or GoFrame's `gjson`, it automatically marshals as the JSON string returned by `err.Error()`, instead of marshaling as an empty object `{}` due to unexported struct fields.
2. Under the hood, it delegates to `json.Marshal(err.Error())` for proper JSON string escaping (fixed in `v2.9.4` for error texts containing double quotes `"` or other special characters), ensuring valid JSON output even when error messages contain quotes, backslashes, or newlines.

Usage example:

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

    // Error text containing double quotes and special characters is safely escaped
    err2 := gerror.New(`invalid field "name"`)
    b2, _ := json.Marshal(err2)
    fmt.Println(string(b2))
}
```

Execution output example:

```text
"query failed: sql error"
"invalid field \"name\""
```

## Stack Printing Mode

This feature is provided starting from version `v2.6.0` of the framework.

When printing stack information, the error component allows users to specify the stack printing mode via an environment variable (`GF_GERROR_STACK_MODE`) or a command-line option (`--gf.gerror.stack.mode`):

| Stack Mode | Default | Description |
| --- | --- | --- |
| `brief` | Yes | **Brief Mode**. Framework-internal call stacks from `GoFrame` packages are filtered out when printing error stacks. |
| `detail` | No | **Detailed Mode**. Prints the complete call chain including `GoFrame` framework component stacks. |

Configuration examples:

```bash
# Option 1: Enable detail mode via environment variable
export GF_GERROR_STACK_MODE=detail

# Option 2: Enable detail mode via command-line flag
./main --gf.gerror.stack.mode=detail
```

**In detailed mode (`detail`), the complete framework stack information is printed in the error object.** As shown in the following example, most framework-internal frames are usually unnecessary when diagnosing business errors, as developers primarily focus on stack frames in their own application code:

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

While **in brief mode (`brief`), framework stack frames are omitted from the printed stack trace**. For example:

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

## Deprecated APIs and Configurations

The following legacy `gerror` APIs and stack options are marked `Deprecated` in the source code (retained only for backward compatibility). New code should migrate to the recommended replacements:

| Deprecated Item | Recommended Replacement | Notes |
| --- | --- | --- |
| `gerror.NewOption(option Option) error` | `gerror.NewWithOption(option Option) error` | Simply delegates to `NewWithOption`; use `NewWithOption` instead. |
| `gerror.HasError(err, target error) bool` | `gerror.Is(err, target error) bool` | Introduced before Go stdlib `errors.Is`; now delegates directly to `errors.Is`. Use `gerror.Is` or stdlib `errors.Is` instead. |
| Env `GF_GERROR_BRIEF` / Flag `--gf.gerror.brief` | Env `GF_GERROR_STACK_MODE` / Flag `--gf.gerror.stack.mode` | Legacy brief stack switch (`brief` is already the default since `v2.6.0`). Use `GF_GERROR_STACK_MODE` or `--gf.gerror.stack.mode` with `brief` or `detail`. |
