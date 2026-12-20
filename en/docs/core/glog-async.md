---
title: "Logging - Asynchronous Output"
url: "https://goframe.org/en/docs/core/glog-async"
markdown_url: "https://goframe.org/en/docs/core/glog-async.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Core Components"
category: "Core Components / Logging"
published: "2024-11-24"
updated: "2026-12-18"
description: "Learn how to use asynchronous logging in the GoFrame glog component, backed by a single-worker grpool to reduce resource usage while preserving async log order. Covers global setup via SetAsync/SetFlags, per-call control via the Async chaining method, and the synchronous flush guarantee for Fatal/Fatalf introduced in v2.10.5 to prevent losing fatal logs before process exit."
keywords: ["GoFrame", "GoFrame framework", "logging component", "asynchronous output", "glog", "goroutine", "grpool", "SetAsync", "SetFlags", "F_ASYNC", "Async", "Fatal", "Fatalf", "chaining operations", "log optimization", "resource usage"]
---

# Logging - Asynchronous Output

For log output without strict immediacy requirements, you can output logs asynchronously. Asynchronous output allows logging calls to return immediately, improving runtime throughput. `glog` supports asynchronous logging and internally uses a single-worker `goroutine` pool (`grpool.New(1)`) to manage asynchronous log tasks, reducing resource usage while preserving the ordering of asynchronous log entries.

Asynchronous output can be enabled through the logger's `SetAsync` / `SetFlags` (setting the `glog.F_ASYNC` flag) methods, or per call through the chaining `Async` method. Note that when asynchronous output is enabled on the logger object, all subsequent log outputs **except `Fatal` / `Fatalf`** will be asynchronous; when using the `Async` chaining method, it only applies to the current log call (`Fatal` / `Fatalf` still force synchronous output).

:::warning
If both synchronous and asynchronous printing are used for the same log file, the log entries in the file may become disordered. Avoid mixing synchronous and asynchronous writes to the same file whenever possible.
:::

## `SetAsync`

Let's look at an example of enabling asynchronous printing using `SetAsync`:

```go
package main

import (
	"context"

	"github.com/gogf/gf/v2/frame/g"
)

func main() {
	ctx := context.TODO()
	g.Log().SetAsync(true)
	for i := 0; i < 10; i++ {
		g.Log().Print(ctx, "async log", i)
	}
}
```

After execution, nothing is printed to the terminal because logging is asynchronous and the process exits before the queued async log tasks run. We can update the example as follows:

```go
package main

import (
	"context"
	"time"

	"github.com/gogf/gf/v2/frame/g"
)

func main() {
	ctx := context.TODO()
	g.Log().SetAsync(true)
	for i := 0; i < 10; i++ {
		g.Log().Print(ctx, "async log", i)
	}
	time.Sleep(time.Second)
}
```

After execution, the terminal output is:

```text
2026-01-05T15:44:21.399+08:00 async log 0
2026-01-05T15:44:21.399+08:00 async log 1
2026-01-05T15:44:21.399+08:00 async log 2
2026-01-05T15:44:21.399+08:00 async log 3
2026-01-05T15:44:21.399+08:00 async log 4
2026-01-05T15:44:21.399+08:00 async log 5
2026-01-05T15:44:21.399+08:00 async log 6
2026-01-05T15:44:21.399+08:00 async log 7
2026-01-05T15:44:21.399+08:00 async log 8
2026-01-05T15:44:21.399+08:00 async log 9
```

## `Async` Chaining Operation

Using the chaining method `Async(enabled ...bool)` applies only to the current call (defaults to `true` when no argument is passed; pass `false` to force synchronous output for a single call on an async logger):

```go
package main

import (
	"context"
	"time"

	"github.com/gogf/gf/v2/frame/g"
)

func main() {
	ctx := context.TODO()
	for i := 0; i < 10; i++ {
		g.Log().Async().Print(ctx, "async log", i)
	}
	g.Log().Print(ctx, "normal log")
	g.Log().Print(ctx, "normal log")
	g.Log().Print(ctx, "normal log")
	time.Sleep(time.Second)
}
```

After execution, sample terminal output is:

```text
2026-01-05T15:00:44.101+08:00 normal log
2026-01-05T15:00:44.101+08:00 async log 0
2026-01-05T15:00:44.101+08:00 async log 1
2026-01-05T15:00:44.101+08:00 async log 2
2026-01-05T15:00:44.101+08:00 async log 3
2026-01-05T15:00:44.101+08:00 async log 4
2026-01-05T15:00:44.101+08:00 async log 5
2026-01-05T15:00:44.101+08:00 async log 6
2026-01-05T15:00:44.101+08:00 async log 7
2026-01-05T15:00:44.101+08:00 async log 8
2026-01-05T15:00:44.101+08:00 async log 9
2026-01-05T15:00:44.101+08:00 normal log
2026-01-05T15:00:44.103+08:00 normal log
```

## Synchronous Output for `Fatal` / `Fatalf`

:::tip Version Support
Starting from `GoFrame v2.10.5` (PR `#4930`), `Fatal` and `Fatalf` always force synchronous output even when asynchronous logging is enabled.
:::

Because `Fatal` and `Fatalf` call `os.Exit(1)` immediately after logging, dispatching their log messages to the async goroutine pool would cause the process to terminate before the async worker flushes the log, losing the fatal error message.

To prevent this, `glog` explicitly excludes `LEVEL_FATA` from asynchronous dispatch (`l.config.Flags&F_ASYNC > 0 && level != LEVEL_FATA`):

- Even if asynchronous output is enabled via `SetAsync(true)`, `SetFlags(glog.F_ASYNC | ...)`, or chaining `Async()`, `Fatal` and `Fatalf` **synchronously** complete formatting, custom `Handler` execution, and stdout/file/writer output before calling `os.Exit(1)`.
- For `Fatal` / `Fatalf` calls, `HandlerInput.IsAsync` passed to custom handlers is `false`.
- All other levels (`Print`, `Debug`, `Info`, `Notice`, `Warning`, `Error`, `Critical`, `Panic`, etc.) continue to go through the async pool when `F_ASYNC` is enabled.

Example:

```go
package main

import (
	"context"

	"github.com/gogf/gf/v2/frame/g"
)

func main() {
	ctx := context.TODO()
	g.Log().SetAsync(true)
	// Even with async logging enabled, Fatal prints synchronously before exiting the process.
	g.Log().Fatal(ctx, "fatal error: failed to initialize service")
}
```

After execution, the `[FATA]` message (along with its stack trace) is reliably printed before the process exits with status code `1`:

```text
2026-01-05T15:10:02.128+08:00 [FATA] fatal error: failed to initialize service
Stack:
1.  main.main
    /path/to/main.go:13
exit status 1
```
