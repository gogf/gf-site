---
title: "Regular Expressions - Usage"
url: "https://goframe.org/docs/components/text-gregex-example"
markdown_url: "https://goframe.org/docs/components/text-gregex-example.md"
locale: "en"
version: "2.9.x"
section: "Documentation"
category: "Documentation"
published: "2026-01-27"
updated: "2026-01-27"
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
