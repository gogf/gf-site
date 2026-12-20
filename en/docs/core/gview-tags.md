---
title: "Template Engine - Tags"
url: "https://goframe.org/en/docs/core/gview-tags"
markdown_url: "https://goframe.org/en/docs/core/gview-tags.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Core Components"
category: "Core Components / Template Engine"
published: "2024-11-24"
updated: "2026-12-18"
description: "A complete guide to template tags and syntax in GoFrame gview, including customizing delimiters via View.SetDelimiters, accessing local and root contexts, pipelines, if...else conditionals, range iteration over array/slice/map/channel, with redirection, define/template/block composition, GoFrame include tag for cross-path templates, comments, and whitespace trimming."
keywords: ["GoFrame", "GoFrame Framework", "Template Engine", "gview", "Template Tags", "SetDelimiters", "pipeline", "if...else", "range", "with", "define", "template", "block", "include", "template comments", "whitespace trimming"]
---

# Template Engine - Tags

The template engine uses `{{` and `}}` as the default left and right delimiters. Developers can set custom template delimiters using the `View` instance method `view.SetDelimiters` (or `g.View().SetDelimiters`).

Use `.` to access the value of the current object (template local variables).

Use `$` to reference the root context of the current template (template global variables).

Use `$var` to access specific template variables.

**Supported `Go` language literals in templates**

```
{{"string"}}     // General string
{{`raw string`}} // Raw string
{{'c'}}          // Byte
{{print nil}}    // nil is also supported
```

**`pipeline` in templates**

A pipeline can be a context variable output or chained return values passed between functions:

```
{{. | FuncA | FuncB | FuncC}}
```

When the value of a `pipeline` is:

- `false` or `0`
- a `nil` pointer or `nil` interface
- an `array`, `slice`, `map`, or `string` of length `0`

then this `pipeline` is considered empty.

:::warning
Note: In the `GoFrame` template engine, when a referenced variable does not exist in the template, it renders as empty (whereas the Go standard library template engine renders `<no value>`).
:::

## `if … else … end`

```
{{if pipeline}}...{{end}}
```

In an `if` condition, an empty `pipeline` evaluates to `false`.

Nested conditionals are supported:

```
{{if .condition}}
    ...
{{else}}
    {{if .condition2}}
        ...
    {{end}}
{{end}}
```

You can also use `else if` for multi-branch conditions:

```
{{if .condition}}
    ...
{{else if .condition2}}
    ...
{{else}}
    ...
{{end}}
```

## `range … end`

```
{{range pipeline}} {{.}} {{end}}
```

The types supported by `pipeline` are `array`, `slice`, `map`, and `channel`.

Note: Inside a `range` loop, the `.` symbol is rebound to each element of the collection (local variable). To access outer (root/global) variables inside the loop, prefix them with `$`, such as `{{$.Session.Name}}`.

Additionally, when the collection length is `0`, the `range` body does not execute and `.` remains unchanged.

For example, iterating over a `map`:

```
{{range $key, $value := .MapContent}}
    {{$key}}:{{$value}}
{{end}}
```

For example, iterating over a `slice`:

```
{{range $index, $elem := .SliceContent}}
    {{range $key, $value := $elem}}
        {{$key}}:{{$value}}
    {{end}}
{{end}}
```

## `with … end`

```
{{with pipeline}}...{{end}}
```

`with` redirects the `.` context to `pipeline`:

```
{{with .Field.NestField.SubField}}
    {{.Var}}
{{end}}
```

## `define`

`define` can be used to **define named template blocks** (assigning a template name to a section of template content) for modularization and template nesting (used together with `template` or `block` tags).

```
{{define "loop"}}
    <li>{{.Name}}</li>
{{end}}
```

Here `loop` is the name of the template block, which can then be invoked with the `template` tag:

```
<ul>
    {{range .Items}}
        {{template "loop" .}}
    {{end}}
</ul>
```

:::warning
The `define` tag works together with `template` (or `block`) and supports cross-file usage across template files sharing the same extension within the same template directory and its subdirectories. Under the hood, when building the template object, `gview` recursively scans matching files via `gres.ScanDirFile` (checking the resource manager first) or `gfile.ScanDir` (local filesystem) and parses each file into the template set via `Parse` (see `os/gview/gview_parse.go`).
:::

## `template`

```
{{template "templateName" pipeline}}
```

Passes `pipeline` as the context to the named template block and renders it.

Note: The first argument to `template` is a **template name**, not a file path. The `template` tag does not accept file paths.

:::warning
The `template` tag works together with `define` and supports cross-file usage across template files sharing the same extension within the same template directory and its subdirectories. Under the hood, `gview` recursively scans matching template files via `gres.ScanDirFile` / `gfile.ScanDir` and parses them into the same template set using `Parse`.
:::

## `block`

`block` is a Go standard library tag that is shorthand for defining a template block with default content via `define` and immediately executing it in place via `template`:

```
{{block "templateName" pipeline}}
    Default content
{{end}}
```

If another template file in the same directory (or subdirectory) redefines the same block name using `{{define "templateName"}}...{{end}}`, the redefined block overrides the default content; otherwise, the default content inside `block` is rendered. This is especially useful in layout templates for overridable sections, for example:

```
<title>{{block "title" .}}Default Title{{end}}</title>
```

## `include`

**This is a tag added by the `GoFrame` template engine**

```
{{include "templateFileName(with full file suffix)" pipeline}}
```

The `include` tag loads another template from any path, supporting both **relative paths** (resolved against configured template search paths) and filesystem **absolute paths**. To pass the current template variables to the included sub-template, pass `.` as the pipeline:

```
{{include "templateFileName(with full file suffix)" .}}
```

The difference from `template` is that `include` only supports **file paths** (not **template names**), whereas `template` only supports **template names** (not **file paths**).

## Comments

Multiline text comments are supported, but comments cannot be nested.

```
{{/*
comment content
support new line
*/}}
```

## Removing Whitespace

Trim leading and trailing spaces and newlines:

```
# Use {{- to trim all whitespace to the left of the action, and -}} to trim all whitespace to the right.

# Note: - must be adjacent to {{ or }}, and separated from the template expression by a space.

{{- .Name -}}

{{- range $key, $value := .list}}
  "{{$value}}"
{{- end}}
```

## More Usage Instructions

- [template package - html/template - Go Packages](https://pkg.go.dev/html/template)
- [template package - text/template - Go Packages](https://pkg.go.dev/text/template)
