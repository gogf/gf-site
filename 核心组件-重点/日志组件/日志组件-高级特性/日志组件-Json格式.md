---
title: "日志组件-Json格式"
url: "https://goframe.org/核心组件-重点/日志组件/日志组件-高级特性/日志组件-Json格式"
markdown_url: "https://goframe.org/核心组件-重点/日志组件/日志组件-高级特性/日志组件-Json格式.md"
locale: "zh-Hans"
version: "1.16.x"
section: "文档"
category: "文档"
published: "2024-10-31"
updated: "2024-10-31"
description: "glog 对日志分析工具非常友好，支持输出 JSON 格式的日志内容，以便于后期对日志内容进行解析分析。想要支持 JSON 数据格式的日志输出非常简单，给打印方法提供 map/ struct 类型参数即可。"
---

# 日志组件-Json格式

`glog` 对日志分析工具非常友好，支持输出 `JSON` 格式的日志内容，以便于后期对日志内容进行解析分析。想要支持 `JSON` 数据格式的日志输出非常简单，给打印方法提供 `map`/ `struct` 类型参数即可。

使用示例：

```go
package main

import (
    "github.com/gogf/gf/frame/g"
)

func main() {
    g.Log().Debug(g.Map{"uid": 100, "name": "john"})
    type User struct {
        Uid  int    `json:"uid"`
        Name string `json:"name"`
    }
    g.Log().Debug(User{100, "john"})
}
```

执行后，终端输出结果：

```html
2019-06-02 15:28:52.653 [DEBU] {"name":"john","uid":100}
2019-06-02 15:28:52.653 [DEBU] {"uid":100,"name":"john"}

```
