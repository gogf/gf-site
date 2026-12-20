---
title: "Logging - Writer Interface"
url: "https://goframe.org/en/docs/core/glog-writer"
markdown_url: "https://goframe.org/en/docs/core/glog-writer.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Core Components"
category: "Core Components / Logging"
published: "2024-11-24"
updated: "2026-12-18"
description: "A comprehensive guide to customizing log output using the io.Writer interface in the GoFrame glog module. Explains the three independent output channels (StdoutPrint, Path file output, and custom Writer) and how to avoid duplicate stdout logs, covers SetWriter, GetWriter, NewWithWriter, To, and SetWriterColorEnable, and provides compilable examples for log hooks and Graylog integration."
keywords: ["GoFrame", "GoFrame framework", "logging component", "Writer interface", "io.Writer", "SetWriter", "GetWriter", "NewWithWriter", "SetStdoutPrint", "SetWriterColorEnable", "custom log output", "custom Writer", "glog", "log hook", "Graylog", "centralized logging"]
---

# Logging - Writer Interface

:::tip
The `Writer` interface is the lowest-level `IO` writing interface. If you need to customize log formatting or structured log output, it is recommended to use the `Handler` feature instead. Refer to [Logging - Handler](https://goframe.org/en/docs/core/glog-handler).
:::

## Custom `Writer` Interface

The `glog` module provides built-in support for standard output (`StdoutPrint`) and file output (`Path`). In addition, developers can implement the Go standard library `io.Writer` interface to send logs to custom destinations. `io.Writer` is defined as follows:

```go
type Writer interface {
	Write(p []byte) (n int, err error)
}
```

You can configure a custom `Writer` using the following APIs:

| Method Signature | Scope | Description |
| --- | --- | --- |
| `NewWithWriter(writer io.Writer) *Logger` | `glog` package | Creates and returns a `*glog.Logger` instance configured with a custom `io.Writer` |
| `SetWriter(writer io.Writer)` | `glog` package / `*glog.Logger` | Sets a custom `io.Writer` for the logger |
| `GetWriter() io.Writer` | `glog` package / `*glog.Logger` | Returns the configured custom `io.Writer`, or `nil` if none is set |
| `To(writer io.Writer) *Logger` | `glog` package / `*glog.Logger` | Chaining method that temporarily directs the current log call to the specified `io.Writer` |
| `SetWriterColorEnable(enabled bool)` | `glog` package / `*glog.Logger` | Enables or disables ANSI color codes when writing to a custom `Writer` or file (`false` by default) |

Additionally, `glog.Logger` itself implements the `io.Writer` interface (`Write(p []byte) (int, error)` internally calls `l.Header(false).Print(...)`), making it easy to plug `glog` into any third-party or standard library component that accepts an `io.Writer`.

## Three Independent Output Channels

:::warning Avoiding Duplicate Terminal Output
Inside `glog` (`doFinalPrint`), **standard output (`StdoutPrint`)**, **disk file output (`Path`)**, and **custom `Writer`** are **three independent output channels that are not mutually exclusive** and can operate simultaneously:

1. When `StdoutPrint` is `true` (the default), logs are written to stdout;
2. When `Path` is non-empty, logs are written to files in that directory;
3. When `Writer` is non-nil, logs are written to the custom `io.Writer`.

Therefore, if your custom `Writer` wraps and delegates to another `glog.New()` instance (whose `StdoutPrint` also defaults to `true`), be sure to call `SetStdoutPrint(false)` on the outer logger; otherwise, every log entry will be printed twice to the terminal. On the other hand, if your custom `Writer` only forwards logs to an external target (such as a monitoring alert service, `Graylog`, or `Kafka`), you do not need to wrap an inner `glog.Logger`—it naturally coexists with the outer logger's stdout and file outputs.
:::

## Example 1: Implementing a Log `HOOK`

In this example, we implement a custom `Writer` named `MyWriter`. Inside `Write`, we inspect the log content: if a `PANI` or `FATA` level error occurs, it immediately notifies the `Monitor` service via `HTTP`, and then writes the log through the internal `w.logger`. Because `w.logger` handles writing to stdout, we call `glog.SetStdoutPrint(false)` on the outer logger to prevent duplicate terminal output.

```go
package main

import (
	"context"
	"fmt"

	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/os/glog"
	"github.com/gogf/gf/v2/text/gregex"
)

type MyWriter struct {
	logger *glog.Logger
}

func (w *MyWriter) Write(p []byte) (n int, err error) {
	var (
		s   = string(p)
		ctx = context.Background()
	)
	if gregex.IsMatchString(`PANI|FATA`, s) {
		fmt.Println("SERIOUS ISSUE OCCURRED!! I'd better tell monitor in first time!")
		g.Client().PostContent(ctx, "http://monitor.mydomain.com", s)
	}
	return w.logger.Write(p)
}

func main() {
	var ctx = context.Background()
	// Disable outer stdout output so logs are not printed twice alongside w.logger
	glog.SetStdoutPrint(false)
	glog.SetWriter(&MyWriter{
		logger: glog.New(),
	})
	glog.Fatal(ctx, "FATAL ERROR")
}
```

After execution, the output is:

```text
SERIOUS ISSUE OCCURRED!! I'd better tell monitor in first time!
2026-07-02T20:14:49.374+08:00 [FATA] FATAL ERROR
Stack:
1.  main.main
    /path/to/demo/main.go:35
```

## Example 2: Integrating with `Graylog`

Suppose we want to output logs to disk files and stdout while also forwarding them to `Graylog`. Thanks to the three independent output channels, we can keep stdout enabled (default), configure a file path via `SetPath`, and have our custom `Writer` simply forward each log entry to `Graylog`. The same pattern applies when integrating with `Kafka`, databases, or other log collectors.

> `Graylog` is a centralized log management solution comparable to `ELK`, supporting data collection, search, and visual dashboards.

Example code:

```go
package main

import (
	"context"

	"github.com/gogf/gf/v2/os/glog"
	gelf "github.com/robertkowalski/graylog-golang"
)

type MyGrayLogWriter struct {
	gelf *gelf.Gelf
}

func (w *MyGrayLogWriter) Write(p []byte) (n int, err error) {
	w.gelf.Send(p)
	return len(p), nil
}

func main() {
	var ctx = context.Background()
	// StdoutPrint is true by default; stdout, file output, and custom Writer work independently at the same time
	_ = glog.SetPath("/var/log/app")
	glog.SetWriter(&MyGrayLogWriter{
		gelf: gelf.New(gelf.Config{
			GraylogPort:     80,
			GraylogHostname: "graylog-host.com",
			Connection:      "wan",
			MaxChunkSizeWan: 42,
			MaxChunkSizeLan: 1337,
		}),
	})
	glog.Print(ctx, "test log")
}
```
