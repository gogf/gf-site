---
title: "Template Engine - Variables"
url: "https://goframe.org/en/docs/core/gview-variable"
markdown_url: "https://goframe.org/en/docs/core/gview-variable.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Core Components"
category: "Core Components / Template Engine"
published: "2024-11-24"
updated: "2026-12-18"
description: "Detailed guide on built-in template variables and custom struct variable objects in the GoFrame gview template engine. Covers the engine's built-in {{.version}} and {{.I18nLanguage}} variables alongside WebServer built-in variables, demonstrates accessing exported fields and invoking methods on custom structs inside templates, and accurately explains Go's method-set rules for pointer (*T) versus value (T) types with pointer and value receivers."
keywords: ["GoFrame", "GoFrame Framework", "Template Engine", "gview", "Template Variables", "Built-in Variables", "version", "I18nLanguage", "Variable Objects", "Custom Objects", "Object Properties", "Object Methods", "Pointer Receiver", "Value Receiver", "Template Parsing", "WebServer Built-in Variables"]
---

# Template Engine - Variables

## Built-in Variables

### `gview` Built-in Template Variables

The `gview` template engine automatically injects the following built-in variables during template rendering:

| Variable | Example | Description |
| --- | --- | --- |
| `version` | `{{.version}}` | Current `GoFrame` framework version (`gf.VERSION`, e.g., `v2.10.6`). |
| `I18nLanguage` | `{{.I18nLanguage}}` | Active `i18n` language code. If not explicitly provided in template variables and `gi18n.WithLanguage` is set on `ctx`, `gview` automatically populates this variable from context; if explicitly passed, it overrides the `i18n` language for that render. |

Example:

```go
package main

import (
    "context"
    "fmt"

    "github.com/gogf/gf/v2/frame/g"
    "github.com/gogf/gf/v2/i18n/gi18n"
)

func main() {
    ctx := gi18n.WithLanguage(context.Background(), "zh-CN")
    content := `GoFrame: {{.version}}, Lang: {{.I18nLanguage}}`
    res, err := g.View().ParseContent(ctx, content)
    if err != nil {
        panic(err)
    }
    fmt.Println(res)
    // Output:
    // GoFrame: v2.10.6, Lang: zh-CN
}
```

### `WebServer` Built-in Template Variables

When rendering templates in `WebServer` via `r.Response.WriteTpl*` / `r.Response.ParseTpl*`, the framework also automatically injects request and configuration built-in variables (`Form`, `Query`, `Request`, `Cookie`, `Session`, `Config`). See [Response - Template Parsing](https://goframe.org/en/docs/web/response-template) for details.

## Variable Objects

You can pass custom struct objects as template variables, access their exported fields (capitalized), and invoke their exported methods directly in templates.

Example:

```go
package main

import (
    "context"

    "github.com/gogf/gf/v2/frame/g"
)

type T struct {
    Name string
}

// Pointer-receiver method
func (t *T) Hello(name string) string {
    return "Hello " + name
}

// Value-receiver method
func (t T) Test() string {
    return "This is test"
}

func main() {
    t := &T{Name: "John"}
    v := g.View()
    content := `{{.t.Hello "there"}}, my name's {{.t.Name}}. {{.t.Test}}.`
    if r, err := v.ParseContent(context.TODO(), content, g.Map{"t": t}); err != nil {
        g.Dump(err)
    } else {
        g.Dump(r)
    }
}
```

After execution, the output is:

```text
"Hello there, my name's John. This is test."
```

:::note Method Receiver Rules (Pointer vs. Value Types)
Following `Go`'s method-set specification, variables passed to templates may be either a **pointer** `*T` or a **value** `T`, with different callable method sets:
1. **When passing a pointer `*T`**: The method set of `*T` includes **both pointer-receiver methods `(t *T)` and value-receiver methods `(t T)`**, so templates can call both (as shown in the example above).
2. **When passing a value `T`**: Because template variables stored in `map[string]any` are non-addressable, the method set of `T` includes **only value-receiver methods `(t T)`**, and pointer-receiver methods `(t *T)` cannot be called.

Therefore, whenever a struct has pointer-receiver methods, pass a pointer `&T{...}` to the template.
:::
