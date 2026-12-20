---
title: "1.3 Writing Conventions"
url: "https://goframe.org/en/course/starbook/about-convention"
markdown_url: "https://goframe.org/en/course/starbook/about-convention.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Tutorials"
category: "Tutorials / starbook / 第一章-基础信息"
published: "2024-11-24"
updated: "2026-12-18"
description: "This book uses the command line in several places, with the dollar sign ($) serving as the prompt, and uses ellipses (...) to omit unnecessary sections of code blocks to keep examples clean and readable."
keywords: ["Command Line", "GoFrame", "GoFrame Framework", "Code Omission", "Output Command", "Terminal", "Prompt", "Clean Code", "Code Example", "Go"]
---

# 1.3 Writing Conventions

## Command Line
---
This book uses the command line in several places. I will use the `$` symbol as a prompt—you do not need to type this symbol. For example, if I write `$ echo "Hello, GoFrame!"`, you only need to type `echo "Hello, GoFrame!"`.

```bash
$ echo "Hello, GoFrame!"
Hello, GoFrame!
```

`echo` is an output command that prints `Hello, GoFrame!` to the terminal.

## Code Omission
---
To keep the content clean and concise, I will use `...` to omit unnecessary parts of code blocks.

```go
package main

import "fmt"

...

func main() {
    fmt.Println("Hello GoFrame")
}

...
```
