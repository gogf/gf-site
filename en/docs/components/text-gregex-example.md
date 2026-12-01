---
title: "Regular Expressions - Usage"
url: "https://goframe.org/en/docs/components/text-gregex-example"
markdown_url: "https://goframe.org/en/docs/components/text-gregex-example.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Components"
category: "Components / Text Processing / 正则表达式-gregex"
published: "2024-11-24"
updated: "2024-11-24"
description: "Demonstrates how to use regular expressions in the GoFrame framework for basic text matching operations. Through a simple example code, you can learn how to extract and process information from strings, providing an important reference for developers in text processing."
keywords: ["GoFrame", "GoFrame framework", "regular expressions", "basic usage", "programming example", "Golang", "text processing", "software development", "open source framework", "Go language"]
---

# Regular Expressions - Usage

A simple example:

```go
package main

import (
    "fmt"
    "github.com/gogf/gf/v2/text/gregex"
)

func main() {
    match, _ := gregex.MatchString(`(\w+).+\-\-\s*(.+)`, `GoFrame is best! -- John`)
    fmt.Printf(`%s says "%s" is the one he loves!`, match[2], match[1])
}
```

After execution, the output result is:

```
John says "GoFrame" is the one he loves!
```
