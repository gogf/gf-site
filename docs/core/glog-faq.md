---
title: "日志组件-常见问题"
url: "https://goframe.org/docs/core/glog-faq"
markdown_url: "https://goframe.org/docs/core/glog-faq.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "核心组件"
category: "核心组件 / 日志组件"
published: "2024-10-21"
updated: "2026-02-11"
description: "解答`GoFrame`框架日志组件使用过程中的常见问题。重点讲解如何正确打印`error`变量的堆栈信息，区分使用`Error`方法和`Printf`方法的不同效果。使用`Error`方法仅打印`error`的字符串描述和日志调用处的堆栈，而使用`Printf(ctx, \"%+v\", err)`则可以打印`error`对象自身的完整堆栈信息，帮助开发者更准确地进行错误调试和问题定位。"
keywords: ["GoFrame", "GoFrame框架", "日志组件", "常见问题", "error变量", "错误堆栈", "日志方法", "打印错误", "g.Log", "GoFrame日志"]
---

# 日志组件-常见问题

## 如何打印`error`变量，打印出`error`对应的堆栈而不是日志方法调用时的堆栈

通过以下方法只会打印`error`的字符串描述信息，并且堆栈只是日志方法`Error`调用时的堆栈：

```go
g.Log().Error(ctx, err)
```

如果想要打印`error`变量的堆栈，并不想打印`Error`方法调用时的堆栈，可以通过以下方式：

```go
g.Log().Printf(ctx, "%+v", err)
```

参考连接：

- [https://github.com/gogf/gf/issues/1640](https://github.com/gogf/gf/issues/1640)
- [错误处理-其他特性](https://goframe.org/docs/core/gerror-other)
