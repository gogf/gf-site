---
title: "ORM Senior - Debug Mode"
url: "https://goframe.org/en/docs/core/gdb-senior-debugging"
markdown_url: "https://goframe.org/en/docs/core/gdb-senior-debugging.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Core Components"
category: "Core Components / Database ORM / ORM高级特性"
published: "2024-11-24"
updated: "2026-12-18"
description: "A detailed guide to Debug Mode in GoFrame ORM, explaining how to enable and toggle SQL debug logging via the debug configuration option or runtime methods db.SetDebug and db.GetDebug, together with updated SQL log output examples including database group, schema name, affected/returned rows, transaction ID, and error-level logging details."
keywords: ["GoFrame", "GoFrame Framework", "ORM", "gdb", "Debug Mode", "Debug", "SetDebug", "GetDebug", "SQL Log", "Log Output", "DEBU", "ERRO", "schema", "rows", "txid", "Configuration"]
---

# ORM Senior - Debug Mode

## Introduction

To simplify troubleshooting during development, `GoFrame ORM` provides a debug mode (disabled by default). You can enable it either via the `debug` configuration option or programmatically using `SetDebug`. Once enabled, every database operation emits detailed logs through the built-in logger: successful statements are logged at `DEBUG` (`[DEBU]`) level, while failed statements are logged at `ERROR` (`[ERRO]`) level with error details appended.

For logger configuration and a complete field-by-field breakdown of the log format, see [ORM Senior - Logging](https://goframe.org/en/docs/core/gdb-senior-logging).

## Enable via Configuration File

Set `debug: true` on the target database node in `config.yaml`:

```yaml
database:
  default:
    link:  "mysql:root:12345678@tcp(127.0.0.1:3306)/user"
    debug: true
```

## Dynamic Control in Code

The `gdb.DB` interface provides concurrency-safe runtime methods (backed by `*gtype.Bool`) to toggle and inspect debug mode:

```go
// SetDebug enables or disables debug mode for SQL logging.
// When enabled, all SQL statements and their execution time are logged.
SetDebug(debug bool)

// GetDebug returns whether debug mode is enabled.
GetDebug() bool
```

Example:

```go
package main

import (
    "fmt"

    _ "github.com/gogf/gf/contrib/drivers/mysql/v2"

    "github.com/gogf/gf/v2/frame/g"
    "github.com/gogf/gf/v2/os/gctx"
)

func main() {
    var (
        ctx = gctx.New()
        db  = g.DB()
    )

    // Enable debug mode dynamically
    db.SetDebug(true)
    fmt.Println("debug mode:", db.GetDebug())

    // Execute a query; SQL logs will be emitted to stdout or configured log files
    _, err := db.Model("user").Ctx(ctx).Where("id", 1).One()
    if err != nil {
        g.Log().Error(ctx, err)
    }

    // Disable debug mode dynamically
    db.SetDebug(false)
    fmt.Println("debug mode:", db.GetDebug())
}
```

## Log Output Example

With debug mode enabled, the emitted log entries look as follows (displaying timestamp, log level, `TraceID`, latency, configuration group, database `schema`, affected/returned rows, transaction ID, and the formatted `SQL` statement):

```text
2025-06-18T15:36:08.315+08:00 [DEBU] {38d45cbf2743db16f1062074f7473e5c} [  4 ms] [default] [user] [rows:0  ] [txid:1] BEGIN (IosolationLevel: Default, ReadOnly: false)
2025-06-18T15:36:08.316+08:00 [DEBU] {38d45cbf2743db16f1062074f7473e5c} [  0 ms] [default] [user] [rows:0  ] [txid:1] SAVEPOINT `transaction0`
2025-06-18T15:36:08.329+08:00 [DEBU] {38d45cbf2743db16f1062074f7473e5c} [ 13 ms] [default] [user] [rows:8  ] [txid:1] SHOW FULL COLUMNS FROM `user`
2025-06-18T15:36:08.330+08:00 [DEBU] {38d45cbf2743db16f1062074f7473e5c} [  1 ms] [default] [user] [rows:1  ] [txid:1] INSERT INTO `user`(`id`,`name`) VALUES(1,'john')
2025-06-18T15:36:08.331+08:00 [DEBU] {38d45cbf2743db16f1062074f7473e5c} [  1 ms] [default] [user] [rows:0  ] [txid:1] ROLLBACK TO SAVEPOINT `transaction0`
2025-06-18T15:36:08.331+08:00 [DEBU] {38d45cbf2743db16f1062074f7473e5c} [  0 ms] [default] [user] [rows:1  ] [txid:1] INSERT INTO `user`(`id`,`name`) VALUES(2,'smith')
2025-06-18T15:36:08.332+08:00 [DEBU] {38d45cbf2743db16f1062074f7473e5c} [  1 ms] [default] [user] [rows:0  ] [txid:1] COMMIT
```

:::tip
In high-concurrency production environments, logging every `SQL` statement adds significant I/O overhead and may expose sensitive values. Keep `debug: false` by default in production and enable it selectively during development or temporary diagnostics via configuration or `db.SetDebug(true)`.
:::
