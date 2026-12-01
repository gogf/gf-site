---
title: "1.3.写作约定"
url: "https://goframe.org/course/starbook/about-convention"
markdown_url: "https://goframe.org/course/starbook/about-convention.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "实战教程"
category: "实战教程 / starbook / 第一章-基础信息"
published: "2024-11-16"
updated: "2024-12-17"
description: "本书在某些部分使用命令行，其中使用美元符号作为提示符号。通过命令输出信息到终端，并在不必要的代码中省略部分以保持整洁。示例展示了如何使用GoFrame框架进行基本的输出操作和代码编写技巧。"
keywords: ["命令行", "GoFrame", "GoFrame框架", "代码省略", "输出命令", "终端", "提示符", "代码整洁", "程序示例", "Go语言"]
---

# 1.3.写作约定

## 命令行
---
本书会在一些地方使用命令行，我将使用 `$` 符号作为提示符，您不需要输入这个符号。比如，如果我写了 `$ echo "Hello, GoFrame!" `，您只需要输入 `echo "Hello, GoFrame!" ` 即可。

```bash
$ echo "Hello, GoFrame!"
Hello, GoFrame!
```

`echo` 是一个输出命令，它会将 `Hello, GoFrame!` 输出到终端。

## 代码省略
---
为了保证篇幅的整洁，在不必要的竖版代码中，我会使用`...`来省略代码。

```go
package main

import "fmt"

...

func main() {
    fmt.Println("Hello GoFrame")
}

...
```
