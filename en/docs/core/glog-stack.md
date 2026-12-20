---
title: "Logging - Stack Printing"
url: "https://goframe.org/en/docs/core/glog-stack"
markdown_url: "https://goframe.org/en/docs/core/glog-stack.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Core Components"
category: "Core Components / Logging"
published: "2024-11-24"
updated: "2026-12-18"
description: "A detailed guide to stack trace printing in the GoFrame glog component. Clarifies that only Error*, Critical*, Panic*, and Fatal* automatically print stacks when StStatus == 1 (Notice* and Warning* do not), covers SetStack, SetStackSkip, SetStackFilter, and chaining methods Stack, StackWithFilter, and Skip, explains the default brief mode that filters GoFrame framework frames, and demonstrates gerror multi-layer stack deduplication and avoiding duplicate stacks."
keywords: ["GoFrame", "GoFrame framework", "logging component", "stack printing", "glog", "GetStack", "PrintStack", "SetStack", "SetStackSkip", "SetStackFilter", "Stack", "StackWithFilter", "brief mode", "gerror", "error log", "stack deduplication", "debugging"]
---

# Logging - Stack Printing

The `glog` logging component supports automatic stack trace printing on error logs as well as manual stack retrieval and output, making debugging and incident troubleshooting much easier.

## Automatic Trigger Scope

When the stack feature is enabled (`StStatus == 1`, which is the default), each log level behaves as follows:

| Logging Methods | Automatic Stack Printing | Internal Method |
| --- | --- | --- |
| `Error` / `Errorf` | Yes | `printErr` |
| `Critical` / `Criticalf` | Yes | `printErr` |
| `Panic` / `Panicf` | Yes | `printErr` |
| `Fatal` / `Fatalf` | Yes | `printErr` |
| `Print` / `Printf`, `Debug` / `Debugf`, `Info` / `Infof`, `Notice` / `Noticef`, `Warning` / `Warningf` | **No** | `printStd` |

:::note Note
`Notice*` and `Warning*` invoke `printStd` internally and do **not** automatically print call stacks. Only `Error*`, `Critical*`, `Panic*`, and `Fatal*` attach call stacks automatically when `StStatus == 1`.
:::

## Stack Control Methods and Filtering

### Configuration and Chaining APIs

| Method Signature | Scope | Description |
| --- | --- | --- |
| `SetStack(enabled bool)` | `glog` package / `*glog.Logger` | Enables (`StStatus = 1`, default) or disables (`StStatus = 0`) automatic stack printing on error-level logs |
| `SetStackSkip(skip int)` | `*glog.Logger` | Sets the stack frame skip offset (`StSkip`, default `0`), useful when wrapping `glog` in helper functions |
| `SetStackFilter(filter string)` | `*glog.Logger` | Sets a file path substring filter (`StFilter`, default `""`); frames whose file path contains this substring are excluded |
| `Stack(enabled bool, skip ...int) *Logger` | `glog` package / `*glog.Logger` | Chaining method that enables or disables stack printing (with optional `skip`) for the current log call |
| `StackWithFilter(filter string) *Logger` | `glog` package / `*glog.Logger` | Chaining method that enables stack printing with a custom path filter for the current log call |
| `Skip(skip int) *Logger` | `glog` package / `*glog.Logger` | Chaining method that sets the stack (and caller line number) skip count for the current log call |
| `PrintStack(ctx context.Context, skip ...int)` | `glog` package / `*glog.Logger` | Manually prints the current call stack with an optional additional `skip` offset |
| `GetStack(skip ...int) string` | `glog` package / `*glog.Logger` | Manually retrieves the current call stack as a string with an optional additional `skip` offset |

These options can also be configured via `stStatus` (default `1`), `stSkip` (default `0`), and `stFilter` (default `""`) in configuration files; see [Logging - Configuration](https://goframe.org/en/docs/core/glog-config).

### Default `brief` Stack Filtering Mode

When collecting a stack trace, `glog` always filters out its own internal source path (`/os/glog/glog`) as well as any custom substring configured via `SetStackFilter` / `stFilter`.

In addition, `GoFrame` defaults to **`brief` stack mode**, which automatically filters out internal `GoFrame` framework stack frames (`github.com/gogf/gf/v2`) so stack traces stay clean and focused on application code. If you need full stack traces including internal framework frames during debugging, switch to `detail` mode via command-line flag or environment variable:

```bash
# Option 1: Command-line flag
./app --gf.gerror.stack.mode=detail

# Option 2: Environment variable
export GF_GERROR_STACK_MODE=detail
./app
```

## Usage Examples

### Example 1: Triggered Automatically by `Error`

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

Output (notice that `Warning` does not print a stack, while `Error` automatically prints the call stack):

```text
2026-07-02T15:08:54.998+08:00 [WARN] This is warning!
2026-07-02T15:08:54.998+08:00 [ERRO] This is error!
Stack:
1.  main.Test
    /path/to/demo/main.go:11
2.  main.main
    /path/to/demo/main.go:16
```

### Example 2: Printing and Retrieving Stacks with `PrintStack` / `GetStack`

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

Output:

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

### Example 3: Printing `gerror.Error` and Stack Deduplication

`glog` integrates cleanly with `gerror`:

- Standard `error` values do not carry stack traces, so calling `glog.Error(ctx, err)` lets `glog` append the call stack at the log call site;
- `gerror` captures stack traces on creation and across `gerror.Wrap` layers, and automatically **deduplicates** overlapping stack frames when formatted with `%+v` (outer wrapped errors only retain their unique frames rather than repeating frames already shown in inner errors);
- When formatting a `gerror` with `%+v`, pair it with `glog.Stack(false)` (or disable automatic stack printing via `SetStack(false)`) so `glog` does not append a redundant second `Stack:` section at the end.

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
	// Standard error carries no stack; glog.Error automatically prints the call stack
	glog.Error(ctx, err1)
	// gerror already includes a deduplicated full stack; use Stack(false) to avoid a duplicate glog Stack section
	glog.Stack(false).Errorf(ctx, "%+v", err2)
}

func main() {
	ctx := context.TODO()
	TestGError(ctx)
}
```

Output:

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

Notice that in `err2`'s output, the outer error `1. query database failed` retains only its unique frame (`main.WrapGError` at line `21`) after `gerror` deduplication—without repeating `main.TestGError` and `main.main` already listed under the inner error—and `Stack(false)` prevents `glog` from printing an extra redundant `Stack:` block. For more details on `gerror` stacks, see [Error Handling - Stack Feature](https://goframe.org/en/docs/core/gerror-stack).

### Example 4: Custom Stack Skip and Path Filtering

When wrapping `glog` in custom helper functions, you can use `SetStackSkip`, `SetStackFilter`, or chaining methods `Stack` and `StackWithFilter` to control stack frames:

```go
package main

import (
	"context"

	"github.com/gogf/gf/v2/os/glog"
)

func logWrapper(ctx context.Context, msg string) {
	// Skip 1 frame for the wrapper itself so the stack points directly to the caller
	glog.Stack(true, 1).Error(ctx, msg)
}

func main() {
	ctx := context.TODO()

	// 1. Skip wrapper frame when printing stack
	logWrapper(ctx, "wrapped error")

	// 2. Filter out frames whose file path contains the given substring
	glog.StackWithFilter("internal/helper").Error(ctx, "filtered stack error")

	// 3. Permanently disable automatic stack printing on a Logger instance
	logger := glog.New()
	logger.SetStack(false)
	logger.Error(ctx, "error without stack")
}
```
