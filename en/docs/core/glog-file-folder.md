---
title: "Logging - File Directory"
url: "https://goframe.org/en/docs/core/glog-file-folder"
markdown_url: "https://goframe.org/en/docs/core/glog-file-folder.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Core Components"
category: "Core Components / Logging"
published: "2024-11-24"
updated: "2026-12-18"
description: "Learn how to configure log file naming patterns and output directories in GoFrame glog. Customize log filenames with gtime date placeholders using SetFile or chained File (defaulting to {Y-m-d}.log), manage log output paths with SetPath and GetPath backed by gfpool for high-efficiency writes, and toggle terminal output with SetStdoutPrint."
keywords: ["GoFrame", "GoFrame framework", "logging component", "file directory", "log file", "glog", "SetFile", "File", "SetPath", "GetPath", "Path", "SetStdoutPrint", "gtime time format", "chaining operations", "gfpool", "file pointer pool"]
---

# Logging - File Directory

## Log Files

By default, log files are named using the current date with the pattern `{Y-m-d}.log` (for example, `2026-01-05.log`). You can customize the filename pattern using `SetFile` (or the chained `File` method), which supports [Time](https://goframe.org/en/docs/components/os-gtime) date/time format placeholders.

Simple example:

```go
package main

import (
	"context"

	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/os/gfile"
	"github.com/gogf/gf/v2/os/glog"
)

func main() {
	ctx := context.TODO()
	path := "./glog"
	if err := glog.SetPath(path); err != nil {
		panic(err)
	}
	glog.SetStdoutPrint(false)
	// Use the default filename pattern
	glog.Print(ctx, "Standard filename pattern using the current date")
	// Set filename pattern via SetFile
	glog.SetFile("stdout.log")
	glog.Print(ctx, "Write all log output to a single file")
	// Use chaining operations to set the filename pattern per call
	glog.File("stderr.log").Print(ctx, "Supports chaining operations")
	glog.File("error-{Ymd}.log").Print(ctx, "Filename supports gtime date format")
	glog.File("access-{Ymd}.log").Print(ctx, "Filename supports gtime date format")

	list, err := gfile.ScanDir(path, "*")
	g.Dump(err)
	g.Dump(list)
}
```

After execution, the output is:

```text
<nil>
[
    "/path/to/project/glog/2026-01-05.log",
    "/path/to/project/glog/access-20260105.log",
    "/path/to/project/glog/error-20260105.log",
    "/path/to/project/glog/stderr.log",
    "/path/to/project/glog/stdout.log",
]
```

As shown above, when using `gtime` time format patterns in filenames, wrap the pattern inside `{xxx}`. This example also uses chaining operations; for details, see [Logging - Chaining Operations](https://goframe.org/en/docs/core/glog-chaining).

## Log Directory

By default, `glog` outputs logs only to standard output (`stdout`) without writing to disk. You can set a directory path for log files with `SetPath` so that log output is persisted to files in that directory; internally, `glog` uses the `gfpool` file pointer pool for high-efficiency file writes. You can also retrieve the currently configured log directory path with `GetPath` (which returns `""` if no directory path is set).

Related method signatures:

```go
// Package-level functions
func SetPath(path string) error
func GetPath() string

// Logger methods
func (l *Logger) SetPath(path string) error
func (l *Logger) GetPath() string
```

Simple example:

```go
package main

import (
	"context"

	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/os/gfile"
	"github.com/gogf/gf/v2/os/glog"
)

func main() {
	ctx := context.TODO()
	path := "./glog"
	if err := glog.SetPath(path); err != nil {
		panic(err)
	}
	glog.Print(ctx, "Log content")
	g.Dump(glog.GetPath())
	list, err := gfile.ScanDir(path, "*")
	g.Dump(err)
	g.Dump(list)
}
```

After execution, the output is:

```text
2026-01-05T11:32:16.742+08:00 Log content
"./glog"
<nil>
[
    "/path/to/project/glog/2026-01-05.log",
]
```

When setting the log output directory via `SetPath`, if the directory does not exist, `SetPath` recursively creates it automatically. As shown above, after calling `glog.SetPath("./glog")` and `glog.Print`, the `./glog` directory is created in the current working directory with a date-named log file inside, and `glog.GetPath()` returns the configured directory path. Note that by default, logs are printed to both the file and the terminal; call `SetStdoutPrint(false)` to disable terminal output so logs are written to files only.
