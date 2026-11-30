---
title: "Logging - FAQ"
url: "https://goframe.org/en/docs/core/glog-faq"
markdown_url: "https://goframe.org/en/docs/core/glog-faq.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Core Components"
category: "Core Components / Logging"
published: "2024-11-24"
updated: "2024-11-24"
description: "When using the GoFrame framework for logging, print the stack information of the error variable instead of the stack when the log method is called. Provides specific Go code examples to help developers record and debug error logs more accurately."
keywords: ["GoFrame", "GoFrame Framework", "Log Component", "FAQ", "error variable", "Error Stack", "Log Method", "Print Error", "g.Log", "GoFrame Log"]
---

# Logging - FAQ

## How to print the stack of an `error` variable rather than the stack at the time the log method is called

Using the following method will only print the string description of the `error`, and the stack is just the stack at the time the log method `Error` is called:

```go
g.Log().Error(ctx, err)
```

If you want to print the stack of the `error` variable, and not the stack when the `Error` method is called, you can do it as follows:

```go
g.Log().Printf(ctx, "%+v", err)
```

Reference links:

- [https://github.com/gogf/gf/issues/1640](https://github.com/gogf/gf/issues/1640)
- [Error Handling - Other Features](https://goframe.org/en/docs/core/gerror-other)
