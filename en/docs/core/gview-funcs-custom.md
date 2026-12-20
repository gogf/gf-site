---
title: "Template Funcs - Custom"
url: "https://goframe.org/en/docs/core/gview-funcs-custom"
markdown_url: "https://goframe.org/en/docs/core/gview-funcs-custom.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Core Components"
category: "Core Components / Template Engine / 模板引擎-模板函数"
published: "2024-11-24"
updated: "2026-12-18"
description: "Learn how to register and use custom template functions in GoFrame gview with BindFunc for single binding and BindFuncMap with gview.FuncMap for batch binding. Covers function signature rules (1 return value or (any, error)), concurrency safety during startup initialization, and runnable examples for direct arguments, pipelines, and error handling."
keywords: ["GoFrame", "GoFrame framework", "template engine", "gview", "template functions", "custom functions", "BindFunc", "BindFuncMap", "FuncMap", "view object", "global binding", "object assignment", "method invocation", "pipeline argument passing", "template parsing", "error return"]
---

# Template Funcs - Custom

## Introduction

Developers can define custom template functions and globally bind them to a specified `View` object using `BindFunc` or `BindFuncMap`.

```go
type FuncMap = map[string]any

// Bind a single custom global template function
func (view *View) BindFunc(name string, function any)

// Batch-bind multiple custom global template functions via FuncMap
func (view *View) BindFuncMap(funcMap FuncMap)
```

Custom template functions follow the signature constraints of Go's standard `text/template` and `html/template` packages:

- They may accept any number and types of input parameters;
- They must return either **1 value**, or **2 values where the second value is of type `error`** (i.e., `(any, error)`). When 2 values are returned and `error != nil`, template execution stops immediately and returns that error.

:::tip
Custom objects can also be assigned as template variables, allowing exported methods on those objects to be invoked directly within templates.
:::

:::warning Concurrency Safety
`BindFunc` and `BindFuncMap` directly mutate the view object's function map and clear the global template cache; they are **not concurrent-safe**. Always register custom template functions during application startup before rendering templates concurrently.
:::

## Examples

### Example 1: Binding a Single Function with `BindFunc`

```go
package main

import (
	"context"
	"fmt"

	"github.com/gogf/gf/v2/frame/g"
)

// Custom template function with a parameter
func funcHello(name string) string {
	return fmt.Sprintf(`Hello %s`, name)
}

func main() {
	// Bind a global template function
	g.View().BindFunc("hello", funcHello)

	// Pass parameters directly
	parsed1, err := g.View().ParseContent(context.TODO(), `{{hello "GoFrame"}}`, nil)
	if err != nil {
		panic(err)
	}
	fmt.Println(parsed1)

	// Pass parameters via a pipeline
	parsed2, err := g.View().ParseContent(context.TODO(), `{{"GoFrame" | hello}}`, nil)
	if err != nil {
		panic(err)
	}
	fmt.Println(parsed2)
}
```

After execution, the output is:

```
Hello GoFrame
Hello GoFrame
```

### Example 2: Batch-Binding Functions with `BindFuncMap` (Including Error Return)

```go
package main

import (
	"context"
	"errors"
	"fmt"
	"strings"

	"github.com/gogf/gf/v2/os/gview"
)

// Template function returning 1 value
func funcGreeting(name string) string {
	return fmt.Sprintf("Welcome, %s!", name)
}

// Template function returning 2 values: (any, error)
func funcSafeUpper(s string) (string, error) {
	if s == "" {
		return "", errors.New("input string cannot be empty")
	}
	return strings.ToUpper(s), nil
}

func main() {
	view := gview.New()
	// Batch-register multiple custom template functions via BindFuncMap
	view.BindFuncMap(gview.FuncMap{
		"greeting":  funcGreeting,
		"safeUpper": funcSafeUpper,
	})

	result, err := view.ParseContent(context.TODO(), `{{greeting ("goframe" | safeUpper)}}`)
	if err != nil {
		panic(err)
	}
	fmt.Println(result)

	// When a custom function returns a non-nil error, template parsing halts and returns the error
	_, err = view.ParseContent(context.TODO(), `{{safeUpper ""}}`)
	if err != nil {
		fmt.Println("parse error:", err)
	}
}
```

After execution, the output is similar to:

```
Welcome, GOFRAME!
parse error: template parsing failed: template: TemplateContent:1:2: executing "TemplateContent" at <safeUpper "">: error calling safeUpper: input string cannot be empty
```
