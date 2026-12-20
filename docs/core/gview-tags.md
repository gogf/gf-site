---
title: "模板引擎-模板标签"
url: "https://goframe.org/docs/core/gview-tags"
markdown_url: "https://goframe.org/docs/core/gview-tags.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "核心组件"
category: "核心组件 / 模板引擎"
published: "2024-10-21"
updated: "2026-12-18"
description: "全面讲解 `GoFrame` 框架 `gview` 模板引擎的标签语法、上下文变量与使用方法。介绍如何通过视图实例方法 `SetDelimiters` 自定义左右模板闭合标签，使用 `.` 访问当前局部变量、`$` 访问模板根级全局变量。详细说明 `pipeline` 管道机制、`if...else` 条件判断、`range` 遍历 `array`/`slice`/`map`/`channel` 数据、`with` 重定向、`define`/`template`/`block` 模板块定义与跨文件复用原理，以及框架新增的 `include` 任意路径引入标签与空白符裁剪语法。"
keywords: ["GoFrame", "GoFrame框架", "模板引擎", "gview", "模板标签", "SetDelimiters", "pipeline", "if...else", "range", "with", "define", "template", "block", "include", "模板注释", "删除空白符号"]
---

# 模板引擎-模板标签

模板引擎默认使用 `{{` 和 `}}` 作为左右闭合标签，开发者可通过 `View` 实例方法 `view.SetDelimiters`（或 `g.View().SetDelimiters`）设置自定义的模板闭合标签。

使用 `.` 来访问当前对象的值（模板局部变量）。

使用 `$` 来引用当前模板根级的上下文（模板全局变量）。

使用 `$var` 来访问特定的模板变量。

**模板中支持的 `Go` 语言符号**

```
{{"string"}}     // 一般 string
{{`raw string`}} // 原始 string
{{'c'}}          // byte
{{print nil}}    // nil 也被支持
```

**模板中的 `pipeline`**

可以是上下文的变量输出，也可以是函数通过管道传递的返回值：

```
{{. | FuncA | FuncB | FuncC}}
```

当 `pipeline` 的值等于以下情况时：

- `false` 或 `0`
- `nil` 指针或 `nil` 接口
- 长度为 `0` 的 `array`、`slice`、`map`、`string`

那么这个 `pipeline` 被认为是空。

:::warning
需要注意：在 `GoFrame` 模板引擎中，当模板中展示的指定变量不存在时，将会显示为空（标准库模板引擎会展示 `<no value>`）。
:::

## `if … else … end`

```
{{if pipeline}}...{{end}}
```

`if` 判断时，`pipeline` 为空时相当于判断为 `false`。

支持嵌套的条件判断：

```
{{if .condition}}
    ...
{{else}}
    {{if .condition2}}
        ...
    {{end}}
{{end}}
```

也可以使用 `else if` 进行多分支判断：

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

`pipeline` 支持的类型为 `array`、`slice`、`map`、`channel`。

注意：在 `range` 循环内部，`.` 符号会被覆盖为以上类型的子元素（局部变量）。如果想在循环中访问外部变量（全局变量），请加上 `$` 符号，如：`{{$.Session.Name}}`。

此外，对应的值长度为 `0` 时，`range` 不会执行，`.` 不会改变。

例如，遍历 `map`：

```
{{range $key, $value := .MapContent}}
    {{$key}}:{{$value}}
{{end}}
```

例如，遍历 `slice`：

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

`with` 用于重定向 `pipeline`：

```
{{with .Field.NestField.SubField}}
    {{.Var}}
{{end}}
```

## `define`

`define` 可以用来 **自定义模板内容块**（给一段模板内容定义一个模板名称），可用于模块定义和模板嵌套（配合 `template` 或 `block` 标签使用）。

```
{{define "loop"}}
    <li>{{.Name}}</li>
{{end}}
```

其中 `loop` 为该模板内容块的名称，随后可使用 `template` 标签调用模板：

```
<ul>
    {{range .Items}}
        {{template "loop" .}}
    {{end}}
</ul>
```

:::warning
`define` 标签需要结合 `template`（或 `block`）标签一起使用，并且支持跨模板使用（在同一模板目录及其子目录下、同文件扩展名的模板文件中有效）。其底层原理是 `gview` 在解析模板对象时，会优先通过 `gres.ScanDirFile`（资源管理器）或 `gfile.ScanDir`（本地文件系统）递归扫描该目录下同扩展名的所有模板文件，并逐一调用标准库模板对象的 `Parse` 方法解析加载（详见 `os/gview/gview_parse.go`）。
:::

## `template`

```
{{template "模板名称" pipeline}}
```

将对应的上下文 `pipeline` 传给指定名称的模板块并执行渲染。

注意：`template` 标签的参数为 **模板名称**，而不是模板文件路径，`template` 标签不支持模板文件路径。

:::warning
`template` 标签需要结合 `define` 标签一起使用，并且支持跨模板使用（在同一模板目录及其子目录下、同文件扩展名的模板文件中有效）。其底层通过 `gres.ScanDirFile` / `gfile.ScanDir` 递归扫描同扩展名模板文件并逐一调用 `Parse` 解析到同一模板集合中。
:::

## `block`

`block` 是 `Go` 标准库提供的模板标签，相当于先使用 `define` 定义一个带默认内容的模板块，并在当前位置立即使用 `template` 执行该模板块：

```
{{block "模板名称" pipeline}}
    默认内容
{{end}}
```

当同目录（或子目录）下的其他模板文件使用 `{{define "模板名称"}}...{{end}}` 重新定义了同名模板块时，渲染结果会被覆盖为新定义的内容；否则输出 `block` 内部的默认内容。该标签非常适合用于页面布局（Layout）中定义可被子页面覆写的默认区域，例如：

```
<title>{{block "title" .}}默认标题{{end}}</title>
```

## `include`

**该标签为 `GoFrame` 框架模板引擎新增标签**

```
{{include "模板文件名(需要带完整文件名后缀)" pipeline}}
```

在模板中可以使用 `include` 标签载入其他模板（任意路径），模板文件名支持 **相对路径** 以及文件系统的 **绝对路径**。如果想要把当前模板的模板变量传递给子模板（嵌套模板），可以这样写：

```
{{include "模板文件名(需要带完整文件名后缀)" .}}
```

与 `template` 标签的区别是：`include` 仅支持 **文件路径**，不支持 **模板名称**；而 `template` 标签仅支持 **模板名称**，不支持 **文件路径**。

## 注释

允许多行文本注释，不允许嵌套。

```
{{/*
comment content
support new line
*/}}
```

## 删除空白符号

删除移除空格与换行符：

```
# 使用 {{- 语法去除模板内容左侧的所有空白符号，使用 -}} 去除模板内容右侧的所有空白符号。

# 注意：- 要紧挨 {{ 和 }}，同时与模板值之间需要使用空格分隔。

{{- .Name -}}

{{- range $key, $value := .list}}
  "{{$value}}"
{{- end}}
```

## 更多使用说明

- [template package - html/template - Go Packages](https://pkg.go.dev/html/template)
- [template package - text/template - Go Packages](https://pkg.go.dev/text/template)
