---
title: "Logging - FAQ"
url: "https://goframe.org/en/docs/core/glog-faq"
markdown_url: "https://goframe.org/en/docs/core/glog-faq.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Core Components"
category: "Core Components / Logging"
published: "2024-11-24"
updated: "2026-12-18"
description: "Frequently asked questions when using the GoFrame logging component. Explains how to print the stack trace of an error variable by contrasting Error and Printf: Error logs only the error string and the stack trace at the log call site, whereas Printf(ctx, \"%+v\", err) prints the complete stack trace carried by the error object itself for more accurate debugging and troubleshooting."
keywords: ["GoFrame", "GoFrame Framework", "Logging Component", "FAQ", "error Variable", "Error Stack", "Log Method", "Print Error", "g.Log", "GoFrame Logging"]
---

# Logging - FAQ

## How to Print an `error` Variable's Own Stack Trace Instead of the Log Method Call Stack

The following method only prints the string message of the `error`, and the stack trace printed is only the call stack where the `Error` log method was called:

```go
g.Log().Error(ctx, err)
```

If you want to print the stack trace of the `error` variable itself without printing the stack trace where `Error` was called, use the following approach:

```go
g.Log().Printf(ctx, "%+v", err)
```

References:

- [https://github.com/gogf/gf/issues/1640](https://github.com/gogf/gf/issues/1640)
- [Error Handling - Other Features](https://goframe.org/en/docs/core/gerror-other)
