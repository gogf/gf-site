---
title: "命令管理-终端交互"
url: "https://goframe.org/docs/core/gcmd-scan"
markdown_url: "https://goframe.org/docs/core/gcmd-scan.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "核心组件"
category: "核心组件 / 命令管理"
published: "2024-10-21"
updated: "2026-02-11"
description: "详细介绍`GoFrame`框架`gcmd`组件的终端交互功能，提供`Scan`和`Scanf`两种方法从终端读取用户输入数据，适用于需要与用户进行交互的命令行程序场景，如配置信息收集、确认操作等，支持格式化输入和自动回车确认。"
keywords: ["GoFrame", "GoFrame框架", "命令管理", "终端交互", "gcmd组件", "用户输入", "Scan方法", "Scanf方法", "终端读取", "交互示例"]
---

# 命令管理-终端交互

## 基本介绍

`gcmd` 组件支持从终端读取用户输入数据，常用于终端交互场景。

相关方法：

```go
func Scan(info ...interface{}) string
func Scanf(format string, info ...interface{}) string
```

这两个方法都是向终端展示给定的信息，自动读取终端用户输入的信息返回，通过回车符号返回。

## `Scan` 使用

```go
package main

import (
    "fmt"

    "github.com/gogf/gf/v2/os/gcmd"
)

func main() {
    name := gcmd.Scan("What's your name?\n")
    fmt.Println("Your name is:", name)
}
```

执行后，交互示例：

```
> What's your name?
john
> Your name is: john
```

## `Scanf` 使用

```go
package main

import (
    "fmt"

    "github.com/gogf/gf/v2/os/gcmd"
)

func main() {
    name := gcmd.Scan("> What's your name?\n")
    age := gcmd.Scanf("> Hello %s, how old are you?\n", name)
    fmt.Printf("> %s's age is: %s", name, age)
}
```

执行后，交互示例：

```
> What's your name?
john
> Hello john, how old are you?
18
> john's age is: 18
```
