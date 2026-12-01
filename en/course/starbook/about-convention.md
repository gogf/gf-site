---
title: "1.3 Writing Conventions"
url: "https://goframe.org/en/course/starbook/about-convention"
markdown_url: "https://goframe.org/en/course/starbook/about-convention.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Tutorials"
category: "Tutorials / starbook / 第一章-基础信息"
published: "2024-11-24"
updated: "2024-11-24"
description: "This book uses the command line in some parts, with the dollar symbol as a prompt. It outputs information to the terminal, omitting unnecessary code to maintain cleanliness. Examples show how to perform basic output operations and code writing techniques using the GoFrame framework."
keywords: ["command line", "GoFrame", "GoFrame framework", "code omission", "output command", "terminal", "prompt", "clean code", "program example", "Go language"]
---

# 1.3 Writing Conventions

## Command Line
---
This book will use the command line in some places. I will use the `$` symbol as a prompt, and you do not need to type this symbol. For example, if I write `$ echo "Hello, GoFrame!"`, you only need to type `echo "Hello, GoFrame!"`.

```bash
$ echo "Hello, GoFrame!"
Hello, GoFrame!
```

`echo` is an output command, which outputs `Hello, GoFrame!` to the terminal.

## Code Omission
---
To maintain neatness, I will use `...` to omit code in unnecessary vertical code blocks.

```go
package main

import "fmt"

...

func main() {
    fmt.Println("Hello GoFrame")
}

...
```
