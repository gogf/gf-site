---
title: "Template Funcs - Custom"
url: "https://goframe.org/en/docs/core/gview-funcs-custom"
markdown_url: "https://goframe.org/en/docs/core/gview-funcs-custom.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Core Components"
category: "Core Components / Template Engine / 模板引擎-模板函数"
published: "2024-11-24"
updated: "2024-11-24"
description: "In the GoFrame framework, developers can define custom template functions and globally bind them to specified view objects. Additionally, custom objects can be assigned to templates, allowing method calls on these objects. The sample code demonstrates how to define and bind template functions, and how to pass parameters for template parsing in both regular and pipeline ways."
keywords: ["GoFrame", "GoFrame framework", "template functions", "custom functions", "view object", "global binding", "object assignment", "method invocation", "pipeline argument passing", "template parsing"]
---

# Template Funcs - Custom

## Introduction

Developers can define custom template functions and globally bind them to specified view objects.
:::tip
Custom objects can also be assigned to templates, allowing method calls on those objects.
:::
## Example

```go
package main

import (
    "context"
    "fmt"
    "github.com/gogf/gf/v2/frame/g"
)

// Test built-in function with parameters
func funcHello(name string) string {
    return fmt.Sprintf(`Hello %s`, name)
}

func main() {
    // Bind global template function
    g.View().BindFunc("hello", funcHello)

    // Pass parameters in a regular way
    parsed1, err := g.View().ParseContent(context.TODO(), `{{hello "GoFrame"}}`, nil)
    if err != nil {
        panic(err)
    }
    fmt.Println(string(parsed1))

    // Pass parameters through a pipeline
    parsed2, err := g.View().ParseContent(context.TODO(), `{{"GoFrame" | hello}}`, nil)
    if err != nil {
        panic(err)
    }
    fmt.Println(string(parsed2))
}
```

After execution, the output is:

```
Hello GoFrame
Hello GoFrame
```
