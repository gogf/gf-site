---
title: "1.1 Writing Conventions"
url: "https://goframe.org/en/course/proxima-book/about-convention"
markdown_url: "https://goframe.org/en/course/proxima-book/about-convention.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Tutorials"
category: "Tutorials / proxima-book / 第一章-基础信息"
published: "2024-12-17"
updated: "2024-12-17"
description: "This chapter introduces the writing conventions used in the GoFrame microservices tutorial, including code simplification principles, command line usage standards, and code omission explanations to help readers better understand the tutorial content."
keywords: ["GoFrame", "proxima-book", "writing convention", "code examples", "command line usage", "code simplification", "microservices development"]
---

# 1.1 Writing Conventions

## Simplified Code Examples
---
If you're reading this book, you're likely already an experienced developer. Therefore, I'll minimize unnecessary verbosity and skip non-essential code details, **focusing primarily on the microservices development process and its key features.**

## Command Line Usage
---
Throughout this book, I'll use the `$` symbol as a command prompt - you don't need to type this symbol. For example, if you see `$ echo "Hello, GoFrame!"`, you should only type `echo "Hello, GoFrame!"`.

```bash
$ echo "Hello, GoFrame!"
Hello, GoFrame!
```

## Code Omissions
---
To keep the content concise and clean, I'll use `...` to indicate omitted code in vertical code blocks.

```go
package main

import "fmt"

...

func main() {
    fmt.Println("Hello GoFrame")
}

...
