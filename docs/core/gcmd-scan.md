---
title: "命令管理-终端交互"
url: "https://goframe.org/docs/core/gcmd-scan"
markdown_url: "https://goframe.org/docs/core/gcmd-scan.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "核心组件"
category: "核心组件 / 命令管理"
published: "2024-10-21"
updated: "2026-12-18"
description: "详细介绍GoFrame框架gcmd组件的终端交互功能，全面讲解Scan和Scanf两个核心方法的函数签名、格式化提示输出与标准输入读取机制，说明返回值自动调用gstr.Trim去除首尾空白及换行符的特性，并提供完整可运行的交互式命令行代码示例，适用于信息录入与操作确认等终端交互场景。"
keywords: ["GoFrame", "GoFrame框架", "命令管理", "终端交互", "gcmd组件", "用户输入", "Scan方法", "Scanf方法", "标准输入", "终端读取", "自动Trim", "交互式命令行", "CLI交互", "格式化提示", "Golang终端", "代码示例"]
---

# 命令管理-终端交互

## 基本介绍

`gcmd` 组件支持从终端标准输入（`os.Stdin`）读取用户输入数据，常用于交互式命令行提示、配置信息录入与操作确认等场景。

相关方法：

```go
func Scan(info ...any) string
func Scanf(format string, info ...any) string
```

这两个方法都会先向终端标准输出（`os.Stdout`）打印给定的提示信息，随后阻塞读取终端用户输入直到按下回车键（`\n`）并返回结果：

- `Scan(info ...any)`：使用 `fmt.Print` 输出提示信息，并读取用户输入。
- `Scanf(format string, info ...any)`：使用 `fmt.Printf` 按格式化模板输出提示信息，并读取用户输入。

:::note
读取用户输入时，内部会自动调用 `gstr.Trim` 去除返回字符串首尾的空白字符与换行符（如空格、`\t`、`\r`、`\n`），调用方无需再手动截断换行符。
:::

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

```text
What's your name?
john
Your name is: john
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
	fmt.Printf("> %s's age is: %s\n", name, age)
}
```

执行后，交互示例：

```text
> What's your name?
john
> Hello john, how old are you?
18
> john's age is: 18
```
