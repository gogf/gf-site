---
title: "日志组件-常见问题"
url: "https://goframe.org/docs/core/glog-faq"
markdown_url: "https://goframe.org/docs/core/glog-faq.md"
locale: "zh-Hans"
version: "2.9.x"
section: "文档"
category: "文档"
published: "2026-01-27"
updated: "2026-01-27"
description: "在使用GoFrame框架进行日志记录时，打印error变量的堆栈信息，而不是打印日志方法调用时的堆栈。提供了具体的Go代码示例，帮助开发者更准确地进行错误日志的记录和调试。"
keywords: ["GoFrame", "GoFrame框架", "日志组件", "常见问题", "error变量", "错误堆栈", "日志方法", "打印错误", "g.Log", "GoFrame日志"]
---

# 日志组件-常见问题

## 如果打印 `error` 变量，打印出 `error` 对应的堆栈而不是日志方法调用时的堆栈

通过以下方法只会打印 `error` 的字符串描述信息，并且堆栈只是日志方法 `Error` 调用时的堆栈：

```go
g.Log().Error(ctx, err)
```

如果想要打印 `error` 变量的堆栈，并不想打印 `Error` 方法调用时的堆栈，可以通过以下方式：

```go
g.Log().Printf(ctx, "%+v", err)
```

参考连接：

- [https://github.com/gogf/gf/issues/1640](https://github.com/gogf/gf/issues/1640)
- [错误处理-其他特性](https://goframe.org/docs/core/gerror-other)
