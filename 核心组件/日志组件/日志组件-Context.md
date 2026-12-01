---
title: "日志组件-Context"
url: "https://goframe.org/核心组件/日志组件/日志组件-Context"
markdown_url: "https://goframe.org/核心组件/日志组件/日志组件-Context.md"
locale: "zh-Hans"
version: "2.6.x"
section: "文档"
category: "文档"
published: "2024-10-31"
updated: "2024-10-31"
description: "从 v2 版本开始， glog 组件将 ctx 上下文变量作为日志打印的必需参数。"
---

# 日志组件-Context

从 `v2` 版本开始， `glog` 组件将 `ctx` 上下文变量作为日志打印的必需参数。

## 自定义 `CtxKeys`

日志组件支持自定义的键值打印，通过 `ctx` 上下文变量中读取。

### 使用配置

```yaml
# 日志组件配置
logger:
  Level:   "all"
  Stdout:  true
  CtxKeys: ["RequestId", "UserId"]
```

其中 `CtxKeys` 用于配置需要从 `context.Context` 接口对象中读取并输出的键名。

### 日志输出

使用上述配置，然后在输出日志的时候，通过 `Ctx` 链式操作方法指定输出的 `context.Context` 接口对象，例如：

```go
package main

import (
    "context"

    "github.com/gogf/gf/v2/frame/g"
)

func main() {
    var ctx = context.Background()
    ctx = context.WithValue(ctx, "RequestId", "123456789")
    ctx = context.WithValue(ctx, "UserId", "10000")
    g.Log().Error(ctx, "runtime error")
}
```

执行后，终端输出：

```html
2024-01-17 21:12:12.182 [ERRO] {123456789, 10000} runtime error
Stack:
1.  main.main
    /Users/txqiangguo/Workspace/gogf/gf/example/os/log/ctx_keys/main.go:13

```

### 日志示例

![](https://goframe.org/markdown/1a4573eec6e09c9c101590cd0ac31f36.png)

## 传递给 `Handler`

如果开发者自定义了日志对象的 `Handler`，那么每个日志打印传递的 `ctx` 上下文变量将会传递给 `Handler` 中。关于日志 `Handler` 的介绍请参考章节： [日志组件-Handler](https://goframe.org/核心组件/日志组件/日志组件-Handler)

## 链路跟踪支持

`glog` 组件支持 `OpenTelemetry` 标准的链路跟踪特性，该支持是内置的，无需开发者做任何设置，具体请参考章节： [服务链路跟踪](https://goframe.org/服务可观测性/服务链路跟踪)

![](https://goframe.org/markdown/91e737fdb26b736e63e76c0248e32c81.png)
