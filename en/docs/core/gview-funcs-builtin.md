---
title: "Template Funcs - Built-In"
url: "https://goframe.org/en/docs/core/gview-funcs-builtin"
markdown_url: "https://goframe.org/en/docs/core/gview-funcs-builtin.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Core Components"
category: "Core Components / Template Engine / 模板引擎-模板函数"
published: "2024-11-24"
updated: "2026-12-18"
description: "Comprehensive reference for all built-in template functions registered in the GoFrame gview template engine. Covers variadic arithmetic functions (plus, minus, times, divide including pipeline argument order and zero-division behavior), HTML and URL encoding/decoding (text, htmlencode, htmldecode, urlencode, urldecode), date formatting (date), string manipulation (compare, replace, substr, strlimit, concat, hidestr, highlight, toupper, tolower, nl2br), template inclusion (include), develop-mode debugging (dump), map conversions (map, maps), and serialization (json, xml with optional root tag, ini, yaml, yamli, toml)."
keywords: ["GoFrame", "GoFrame Framework", "Template Engine", "gview", "Template Functions", "Built-in Functions", "plus", "minus", "times", "divide", "urlencode", "urldecode", "htmlencode", "include", "dump", "xml", "json", "yaml", "toml", "String Operations", "Date Formatting"]
---

# Template Funcs - Built-In

## `plus/minus/times/divide`

All four built-in arithmetic functions support **variadic multiple arguments** (evaluated sequentially from left to right as `float64` values and returned as a string):

| Function | Description | Direct Call Format (Recommended) | Direct Call Example | Pipeline Example | Remarks |
| --- | --- | --- | --- | --- | --- |
| `plus` | **Add** | `{{plus .v1 .v2 ...}}` | `{{plus 1 2 3}} => 6` | `{{2 \| plus 3}} => 5` | `3 + 2` |
| `minus` | **Subtract** | `{{minus .v1 .v2 ...}}` | `{{minus 10 3 2}} => 5` | `{{2 \| minus 3}} => 1` | `3 - 2` |
| `times` | **Multiply** | `{{times .v1 .v2 ...}}` | `{{times 2 3 4}} => 24` | `{{2 \| times 3}} => 6` | `3 * 2` |
| `divide` | **Divide** | `{{divide .v1 .v2 ...}}` | `{{divide 24 2 3}} => 4` | `{{2 \| divide 3}} => 1.5` | `3 / 2` |

:::warning Pipeline Argument Order and Division by Zero
1. **Pipeline argument order**: In `Go` template syntax, the pipe operator `|` passes the left-hand value as the **last argument** to the function on the right. Therefore, for non-commutative operations like `minus` and `divide`, `{{2 | minus 3}}` is equivalent to `{{minus 3 2}}` (`3 - 2 = 1`), and `{{2 | divide 3}}` is equivalent to `{{divide 3 2}}` (`3 / 2 = 1.5`). To avoid confusion, direct function calls (`{{minus .value1 .value2}}` / `{{divide .value1 .value2}}`) are generally recommended.
2. **Division by zero**: If any divisor in `divide` evaluates to `0`, the function does not panic or return an error — it directly returns `"0"`.
:::

## `text`

```text
{{.value | text}}
```

Strips `HTML` tags from `value` and outputs plain text only (also removing `script` tags). Example:

```text
{{"<div>Test</div>" | text}}
// Output: Test
```

## `htmlencode/encode/html`

```text
{{.value | htmlencode}}
{{.value | encode}}
{{.value | html}}
```

Applies `HTML` entity encoding to `value`. Example:

```text
{{"<div>Test</div>" | html}}
// Output: &lt;div&gt;Test&lt;/div&gt;
```

## `htmldecode/decode`

```text
{{.value | htmldecode}}
{{.value | decode}}
```

Decodes `HTML` entities in `value`. Example:

```text
{{"&lt;div&gt;Test&lt;/div&gt;" | htmldecode}}
// Output: <div>Test</div>
```

## `urlencode/url`

```text
{{.url | urlencode}}
{{.url | url}}
```

Applies `URL` encoding to `url`. Example:

```text
{{"https://goframe.org" | urlencode}}
{{"https://goframe.org" | url}}
// Output:
// https%3A%2F%2Fgoframe.org
// https%3A%2F%2Fgoframe.org
```

## `urldecode`

```text
{{.url | urldecode}}
```

Decodes a `URL`-encoded string. Example:

```text
{{"https%3A%2F%2Fgoframe.org" | urldecode}}
// Output: https://goframe.org
```

## `date`

```text
{{.timestamp | date .format}}
{{date .format .timestamp}}
{{date .format}}
```

Formats `timestamp` into a date/time string similar to `PHP`'s `date` function. The `format` parameter supports [PHP date](http://php.net/manual/en/function.date.php) format specifiers; see also [Time](https://goframe.org/en/docs/components/os-gtime).

When `timestamp` is omitted (or `0`), the current timestamp is used.

Example:

```text
{{1540822968 | date "Y-m-d"}}
{{"1540822968" | date "Y-m-d H:i:s"}}
{{date "Y-m-d H:i:s"}}
// Output:
// 2018-10-29
// 2018-10-29 22:22:48
// 2018-12-05 10:22:00
```

## `compare`

```text
{{compare .str1 .str2}}
{{.str2 | compare .str1}}
```

Converts `str1` and `str2` to strings and compares them lexicographically. Return values:

- `0`: `str1 == str2`
- `1`: `str1 > str2`
- `-1`: `str1 < str2`

Example:

```text
{{compare "A" "B"}}
{{compare "1" "2"}}
{{compare 2 1}}
{{compare 1 1}}
// Output:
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

Replaces all occurrences of `search` with `replace` in `str`. Example:

```text
{{"I'm Chinese" | replace "I'm" "I am"}}
// Output:
// I am Chinese
```

## `substr`

```text
{{.str | substr .start .length}}
{{substr .start .length .str}}
```

Extracts a substring of `length` runes from `str` starting at `start` (0-based index), supporting multi-byte Unicode characters (similar to `PHP`'s `substr`). Example:

```text
{{"我是中国人" | substr 2 -1}}
{{"我是中国人" | substr 2 2}}
// Output:
// 中国人
// 中国
```

## `strlimit`

```text
{{.str | strlimit .length .suffix}}
```

Truncates `str` to `length` runes (supporting multi-byte Unicode characters) and appends `suffix` if truncated. Example:

```text
{{"我是中国人" | strlimit 2 "..."}}
// Output:
// 我是...
```

## `concat`

```text
{{concat .str1 .str2 .str3 ...}}
```

Concatenates multiple values as strings. Example:

```text
{{concat "Go" "Frame" " " "v2"}}
// Output:
// GoFrame v2
```

## `hidestr`

```text
{{.str | hidestr .percent .hide}}
```

Masks characters in `str` by replacing `percent` percent of characters from the center outward with `hide` (useful for masking names, phone numbers, email addresses, and ID numbers). Supports Unicode characters and email addresses. Example:

```text
{{"热爱GF热爱生活" | hidestr 20 "*"}}
{{"热爱GF热爱生活" | hidestr 50 "*"}}
// Output:
// 热爱GF*爱生活
// 热爱****生活
```

## `highlight`

```text
{{.str | highlight .key .color}}
```

Highlights keyword `key` in `str` using the specified CSS color `color`. Example:

```text
{{"Love GF, love life" | highlight "GF" "red"}}
// Output:
// Love <span style="color:red;">GF</span>, love life
```

## `toupper/tolower`

```text
{{.str | toupper}}
{{.str | tolower}}
```

Converts `str` to uppercase or lowercase. Example:

```text
{{"gf" | toupper}}
{{"GF" | tolower}}
// Output:
// GF
// gf
```

## `nl2br`

```text
{{.str | nl2br}}
```

Replaces `\n` / `\r` line breaks in `str` with `HTML` `<br />` tags. Example:

```text
{{"Go\nFrame" | nl2br}}
// Output:
// Go<br />Frame
```

## `include`

```text
{{include "file.html" .}}
{{include "file.html"}}
```

`include` is also registered in `gview`'s default `FuncMap` as a built-in function. It parses and includes another template file from any search path, optionally passing a template data map (commonly `.` to pass through the current template context). It returns `html/template.HTML`, so its output is not HTML-escaped even when `AutoEncode` is enabled. For more details, see [Template Engine - Tags](https://goframe.org/en/docs/core/gview-tags).

## `dump`

```text
{{dump .var}}
{{dump .var1 .var2}}
```

Formats and dumps one or more template variables (wrapped inside an `HTML` comment ``), similar to `g.Dump`, commonly used for development debugging.

:::warning Develop Mode Only
For security, `dump` prints variable details **only when the process is running in develop mode** (`gmode.IsDevelop() == true`). In non-develop modes (e.g., when `gmode.SetProduct()` or production mode environment variables are active), `dump` outputs:

```html
<!--
dump feature is disabled as process is not running in develop mode
-->
```
:::

Example:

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

In develop mode, the output looks like:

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

Converts a template variable to `map[string]any`, commonly used for `range...end` iteration.

## `maps`

```text
{{maps .var}}
```

Converts a template variable to `[]map[string]any`, commonly used for `range...end` iteration.

## `json/xml/ini/yaml/yamli/toml`

| Function | Description | Format |
| --- | --- | --- |
| `json` | Converts a template variable to a `JSON` formatted string. | `{{json .var}}` |
| `xml` | Converts a template variable to an `XML` formatted string, with an optional `rootTag` parameter. | `{{xml .var}}` or `{{xml .var "rootTag"}}` |
| `ini` | Converts a template variable to an `INI` formatted string. | `{{ini .var}}` |
| `yaml` | Converts a template variable to a `YAML` formatted string. | `{{yaml .var}}` |
| `yamli` | Converts a template variable to a `YAML` formatted string with custom indentation string `indent`. | `{{yamli .var .indent}}` |
| `toml` | Converts a template variable to a `TOML` formatted string. | `{{toml .var}}` |
