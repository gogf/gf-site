---
title: "模板函数-内置函数"
url: "https://goframe.org/docs/core/gview-funcs-builtin"
markdown_url: "https://goframe.org/docs/core/gview-funcs-builtin.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "核心组件"
category: "核心组件 / 模板引擎 / 模板引擎-模板函数"
published: "2024-10-21"
updated: "2026-12-18"
description: "全面介绍 GoFrame 框架 gview 模板引擎注册的内置模板函数，涵盖可变多参数算术运算（plus、minus、times、divide 及管道传参顺序与除零行为）、HTML 与 URL 编解码（text、htmlencode、htmldecode、urlencode、urldecode）、日期格式化（date）、字符串处理（compare、replace、substr、strlimit、concat、hidestr、highlight、toupper、tolower、nl2br）、模板引入（include）、开发模式调试打印（dump）、类型转换（map、maps）以及数据序列化（json、xml 可选根标签、ini、yaml、yamli、toml）。"
keywords: ["GoFrame", "GoFrame框架", "模板引擎", "gview", "模板函数", "内置函数", "plus", "minus", "times", "divide", "urlencode", "urldecode", "htmlencode", "include", "dump", "xml", "json", "yaml", "toml", "字符串操作", "日期格式化"]
---

# 模板函数-内置函数

## `plus/minus/times/divide`

四个算术运算内置函数均支持**可变多参数连续运算**（按从左到右顺序依次计算，内部转换为 `float64` 运算后返回字符串）：

| 函数 | 说明 | 直接调用格式（推荐） | 直接调用示例 | 管道调用示例 | 备注 |
| --- | --- | --- | --- | --- | --- |
| `plus` | **加** | `{{plus .v1 .v2 ...}}` | `{{plus 1 2 3}} => 6` | `{{2 \| plus 3}} => 5` | `3 + 2` |
| `minus` | **减** | `{{minus .v1 .v2 ...}}` | `{{minus 10 3 2}} => 5` | `{{2 \| minus 3}} => 1` | `3 - 2` |
| `times` | **乘** | `{{times .v1 .v2 ...}}` | `{{times 2 3 4}} => 24` | `{{2 \| times 3}} => 6` | `3 * 2` |
| `divide` | **除** | `{{divide .v1 .v2 ...}}` | `{{divide 24 2 3}} => 4` | `{{2 \| divide 3}} => 1.5` | `3 / 2` |

:::warning 管道传参顺序与除零说明
1. **管道传参顺序**：在 `Go` 模板语法中，管道 `|` 会将左侧的值作为**最后一个参数**传给右侧函数。因此对于不满足交换律的 `minus` 和 `divide`，`{{2 | minus 3}}` 等价于 `{{minus 3 2}}`（计算 `3 - 2 = 1`），`{{2 | divide 3}}` 等价于 `{{divide 3 2}}`（计算 `3 / 2 = 1.5`）。为避免参数顺序混淆，日常使用推荐采用直接调用格式 `{{minus .value1 .value2}}` / `{{divide .value1 .value2}}`。
2. **除数为 `0` 的处理**：在 `divide` 运算过程中，若任意一个除数为 `0`，函数不会触发异常，而是直接返回 `"0"`。
:::

## `text`

```text
{{.value | text}}
```

将 `value` 变量值去掉 `HTML` 标签，仅显示文字内容（并且去掉 `script` 标签）。示例：

```text
{{"<div>测试</div>" | text}}
// 输出: 测试
```

## `htmlencode/encode/html`

```text
{{.value | htmlencode}}
{{.value | encode}}
{{.value | html}}
```

将 `value` 变量值进行 `HTML` 转义。示例：

```text
{{"<div>测试</div>" | html}}
// 输出: &lt;div&gt;测试&lt;/div&gt;
```

## `htmldecode/decode`

```text
{{.value | htmldecode}}
{{.value | decode}}
```

将 `value` 变量值进行 `HTML` 反转义。示例：

```text
{{"&lt;div&gt;测试&lt;/div&gt;" | htmldecode}}
// 输出: <div>测试</div>
```

## `urlencode/url`

```text
{{.url | urlencode}}
{{.url | url}}
```

将 `url` 变量值进行 `URL` 转义。示例：

```text
{{"https://goframe.org" | urlencode}}
{{"https://goframe.org" | url}}
// 输出:
// https%3A%2F%2Fgoframe.org
// https%3A%2F%2Fgoframe.org
```

## `urldecode`

```text
{{.url | urldecode}}
```

将 `url` 变量值进行 `URL` 反转义。示例：

```text
{{"https%3A%2F%2Fgoframe.org" | urldecode}}
// 输出: https://goframe.org
```

## `date`

```text
{{.timestamp | date .format}}
{{date .format .timestamp}}
{{date .format}}
```

将 `timestamp` 时间戳变量进行时间日期格式化，类似 `PHP` 的 `date` 方法，`format` 参数支持 [PHP date](http://php.net/manual/en/function.date.php) 方法格式，亦可参考 [时间管理-gtime](https://goframe.org/docs/components/os-gtime)。

当 `timestamp` 变量为空（或者 `0`）时，表示以当前时间作为时间戳参数执行格式化。

示例：

```text
{{1540822968 | date "Y-m-d"}}
{{"1540822968" | date "Y-m-d H:i:s"}}
{{date "Y-m-d H:i:s"}}
// 输出:
// 2018-10-29
// 2018-10-29 22:22:48
// 2018-12-05 10:22:00
```

## `compare`

```text
{{compare .str1 .str2}}
{{.str2 | compare .str1}}
```

将 `str1` 和 `str2` 转换为字符串后进行比较，返回值：

- `0`：`str1 == str2`
- `1`：`str1 > str2`
- `-1`：`str1 < str2`

示例：

```text
{{compare "A" "B"}}
{{compare "1" "2"}}
{{compare 2 1}}
{{compare 1 1}}
// 输出:
// -1
// -1
// 1
// 0
```

## `replace`

```text
{{.str | replace .search .replace}}
{{replace .search .replace .str}}
```

将 `str` 中的 `search` 全部替换为 `replace`。示例：

```text
{{"I'm中国人" | replace "I'm" "我是"}}
// 输出:
// 我是中国人
```

## `substr`

```text
{{.str | substr .start .length}}
{{substr .start .length .str}}
```

将 `str` 从 `start` 索引位置（索引从 `0` 开始，按 `rune` 字符计数）截取 `length` 长度，支持中文，类似 `PHP` 的 `substr` 函数。示例：

```text
{{"我是中国人" | substr 2 -1}}
{{"我是中国人" | substr 2 2}}
// 输出:
// 中国人
// 中国
```

## `strlimit`

```text
{{.str | strlimit .length .suffix}}
```

将 `str` 字符串按 `rune` 字符计数截取 `length` 长度，支持中文，超过长度则追加 `suffix` 字符串到末尾。示例：

```text
{{"我是中国人" | strlimit 2 "..."}}
// 输出:
// 我是...
```

## `concat`

```text
{{concat .str1 .str2 .str3 ...}}
```

拼接多个字符串。示例：

```text
{{concat "我" "是" "中" "国" "人"}}
// 输出:
// 我是中国人
```

## `hidestr`

```text
{{.str | hidestr .percent .hide}}
```

将 `str` 字符串按照 `percent` 百分比从字符串中间向两边隐藏字符（主要用于姓名、手机号、邮箱地址、身份证号等的脱敏隐藏），隐藏字符由 `hide` 变量定义。支持中文，支持 `email` 格式。示例：

```text
{{"热爱GF热爱生活" | hidestr 20 "*"}}
{{"热爱GF热爱生活" | hidestr 50 "*"}}
// 输出:
// 热爱GF*爱生活
// 热爱****生活
```

## `highlight`

```text
{{.str | highlight .key .color}}
```

将 `str` 字符串中的关键字 `key` 按照定义的颜色 `color` 进行前置颜色高亮。示例：

```text
{{"热爱GF热爱生活" | highlight "GF" "red"}}
// 输出:
// 热爱<span style="color:red;">GF</span>热爱生活
```

## `toupper/tolower`

```text
{{.str | toupper}}
{{.str | tolower}}
```

将 `str` 字符串进行大小写转换。示例：

```text
{{"gf" | toupper}}
{{"GF" | tolower}}
// 输出:
// GF
// gf
```

## `nl2br`

```text
{{.str | nl2br}}
```

将 `str` 字符串中的 `\n` / `\r` 替换为 `HTML` 中的 `<br />` 标签。示例：

```text
{{"Go\nFrame" | nl2br}}
// 输出:
// Go<br />Frame
```

## `include`

```text
{{include "file.html" .}}
{{include "file.html"}}
```

`include` 也是注册在 `gview` 默认 `FuncMap` 中的内置函数，用于在当前模板中引入并解析任意路径下的子模板文件，可选传入模板变量 `map`（通常传入 `.` 以复用当前模板上下文变量）。其返回值为 `html/template.HTML` 类型，即使开启了 `AutoEncode` 自动编码配置也不会对引入的子模板内容进行 `HTML` 转义。更多用法请参考 [模板引擎-模板标签](https://goframe.org/docs/core/gview-tags)。

## `dump`

```text
{{dump .var}}
{{dump .var1 .var2}}
```

格式化打印一个或多个模板变量（输出包裹在 `HTML` 注释 `` 中），功能类似于 `g.Dump` 方法，常用于开发调试。

:::warning 仅在开发模式下生效
出于安全考虑，`dump` 内置函数仅在程序处于**开发模式**（`gmode.IsDevelop() == true`）时才会打印变量详情；在非开发模式下（例如 `gmode.SetProduct()` 或设置了生产模式环境变量），`dump` 将固定输出：

```html
<!--
dump feature is disabled as process is not running in develop mode
-->
```
:::

示例：

```go
package main

import (
    "context"
    "fmt"

    "github.com/gogf/gf/v2/frame/g"
)

func main() {
    view := g.View()
    view.Assign("var", g.Map{
        "name": "john",
    })
    res, _ := view.ParseContent(context.Background(), `{{dump .var}}`)
    fmt.Println(res)
}
```

开发模式下输出结果类似：

```html
<!--
{
    "name": "john",
}
-->
```

## `map`

```text
{{map .var}}
```

将模板变量转换为 `map[string]any` 类型，常用于 `range...end` 遍历。

## `maps`

```text
{{maps .var}}
```

将模板变量转换为 `[]map[string]any` 类型，常用于 `range...end` 遍历。

## `json/xml/ini/yaml/yamli/toml`

| 函数 | 说明 | 格式 |
| --- | --- | --- |
| `json` | 将模板变量转换为 `JSON` 格式字符串。 | `{{json .var}}` |
| `xml` | 将模板变量转换为 `XML` 格式字符串，支持可选根标签参数 `rootTag`。 | `{{xml .var}}` 或 `{{xml .var "rootTag"}}` |
| `ini` | 将模板变量转换为 `INI` 格式字符串。 | `{{ini .var}}` |
| `yaml` | 将模板变量转换为 `YAML` 格式字符串。 | `{{yaml .var}}` |
| `yamli` | 将模板变量转换为带有自定义缩进字符串 `indent` 的 `YAML` 格式字符串。 | `{{yamli .var .indent}}` |
| `toml` | 将模板变量转换为 `TOML` 格式字符串。 | `{{toml .var}}` |
