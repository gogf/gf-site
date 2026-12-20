---
title: "Template Funcs - Intro"
url: "https://goframe.org/en/docs/core/gview-funcs-index"
markdown_url: "https://goframe.org/en/docs/core/gview-funcs-index.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Core Components"
category: "Core Components / Template Engine / 模板引擎-模板函数"
published: "2024-11-24"
updated: "2026-12-18"
description: "A comprehensive guide to Go standard library template functions and GoFrame gview enhancements, covering logical operators (and, or, not), function invocation and indexing (call, index, len), output helpers (print, printf, println), URL escaping (urlquery), and cross-type comparison functions (eq, ne, lt, le, gt, ge), including string comparison behavior and int64 truncation caveats for floats."
keywords: ["Golang", "GoFrame", "GoFrame framework", "template engine", "gview", "basic functions", "template functions", "logical operations", "data comparison", "parameter passing", "function call", "pipeline", "standard library", "template rendering", "eq", "ne", "lt", "le", "gt", "ge"]
---

# Template Funcs - Intro

:::tip
Below are basic syntax rules and basic functions from the Go standard library. The `GoFrame` framework has made necessary improvements to several of these functions.
:::
Variables can be passed between functions using the `|` pipeline symbol:

```
{{.value | Func1 | Func2}}
```

Using parentheses:

```
{{printf "nums is %s %d" (printf "%d %d" 1 2) 3}}
```

## `and`

```
{{and .X .Y .Z}}
```

`and` evaluates each argument in order and returns the first empty argument; otherwise, it returns the last non-empty argument.

## `call`

```
{{call .Field.Func .Arg1 .Arg2}}
```

`call` invokes a function and passes in parameters.

The called function must return 1 or 2 values. When returning two values, the second value must be of type `error`. If the returned error is not `nil`, template execution stops and returns that error.

## `index`

`index` supports `map`, `slice`, `array`, and `string`, reading the value at the specified index or key.

```
{{index .Maps "name"}}
```

## `len`

```
{{printf "The content length is %d" (.Content|len)}}
```

Returns the length of the given value. Supported types: `map`, `slice`, `array`, `string`, `chan`.

## `not`

`not` returns the boolean negation of the input argument.

For example, checking whether a variable is empty:

```
{{if not .Var}}
// Executes when empty (.Var is empty, e.g., nil, 0, "", or slice/map of length 0)
{{else}}
// Executes when not empty (.Var is not empty)
{{end}}
```

## `or`

```
{{or .X .Y .Z}}
```

`or` evaluates each argument in order and returns the first non-empty argument; otherwise, it returns the last argument.

## `print`

Same as `fmt.Sprint`.

## `printf`

Same as `fmt.Sprintf`.

## `println`

Same as `fmt.Sprintln`.

## `urlquery`

```
{{urlquery "http://johng.cn"}}
```

Returns:

```
http%3A%2F%2Fjohng.cn
```

## `eq / ne / lt / le / gt / ge`

These comparison functions are typically used inside an `if` action:

```
`eq`: arg1 == arg2
`ne`: arg1 != arg2
`lt`: arg1 < arg2
`le`: arg1 <= arg2
`gt`: arg1 > arg2
`ge`: arg1 >= arg2
```

Unlike the other comparison functions, `eq` accepts multiple arguments:

```
{{eq arg1 arg2 arg3 arg4}}
```

This is equivalent to the following logical expression:

```
arg1==arg2 || arg1==arg3 || arg1==arg4 ...
```

Using with `if`:

```
{{if eq true .Var1 .Var2 .Var3}}...{{end}}
```

```
{{if lt 100 200}}...{{end}}
```

For example, executing when a variable is non-empty:

```
{{if .Var}}
// Executes when not empty (.Var is not empty)
{{else}}
// Executes when empty (.Var is empty, e.g., nil, 0, "", or slice/map of length 0)
{{end}}
```

### Comparison Function Improvements

The `GoFrame` template engine improves the standard library comparison functions `eq`/`ne`/`lt`/`le`/`gt`/`ge` so that values of different data types can be compared. For example, in the standard library template engine:

```
{{eq 1 "1"}}
```

This fails with an error:

```
panic: template: at <eq 1 "1">: error calling eq: incompatible types for comparison
```

Because the two operands have different types, the standard library raises a comparison error.

In `GoFrame`'s template engine (implemented in `os/gview/gview_buildin.go`), arguments are automatically converted before comparison with two distinct rules:

1. **`eq` and `ne`**: Always convert all arguments to strings via `gconv.String` and perform a case-sensitive string comparison using `strings.Compare` (no numeric conversion is performed).
2. **`lt`, `le`, `gt`, `ge`**: First convert both operands to strings via `gconv.String`, then check `gstr.IsNumeric` on both strings (supports signed integers and floating-point string formats):
   - If both strings satisfy `gstr.IsNumeric`, the original values are converted via `gconv.Int64` and compared as 64-bit signed integers;
   - Otherwise, the strings are compared lexicographically (case-sensitive) using `strings.Compare`.

:::warning Comparison Caveats
1. `eq` and `ne` always compare string representations without numeric normalization. For example, `{{eq 1 "1"}}` evaluates to `true`, whereas `{{eq "01" 1}}` compares `"01"` against `"1"` and evaluates to `false`.
2. For `lt`, `le`, `gt`, and `ge`, numeric operands are converted via `gconv.Int64`, which **truncates the fractional part of floating-point numbers**. For example, both `1.2` and `1.8` convert to `1`, so `{{lt 1.2 1.8}}` evaluates to `false`. If you need exact floating-point comparisons, register a custom template function instead; see [Template Funcs - Custom](https://goframe.org/en/docs/core/gview-funcs-custom).
:::

### Improved Execution Example

Below is an example running comparison template functions in `GoFrame`'s template engine.

```go
package main

import (
	"context"
	"fmt"

	"github.com/gogf/gf/v2/frame/g"
)

func main() {
	tplContent := `
eq:
eq "a" "a": {{eq "a" "a"}}
eq "1" "1": {{eq "1" "1"}}
eq  1  "1": {{eq  1  "1"}}
eq "01" 1 : {{eq "01" 1 }}

ne:
ne  1  "1": {{ne  1  "1"}}
ne "a" "a": {{ne "a" "a"}}
ne "a" "b": {{ne "a" "b"}}

lt:
lt  1  "2": {{lt  1  "2"}}
lt  2   2 : {{lt  2   2 }}
lt "a" "b": {{lt "a" "b"}}

le:
le  1  "2": {{le  1  "2"}}
le  2   1 : {{le  2   1 }}
le "a" "a": {{le "a" "a"}}

gt:
gt  1  "2": {{gt  1  "2"}}
gt  2   1 : {{gt  2   1 }}
gt "a" "a": {{gt "a" "a"}}

ge:
ge  1  "2": {{ge  1  "2"}}
ge  2   1 : {{ge  2   1 }}
ge "a" "a": {{ge "a" "a"}}
`
	content, err := g.View().ParseContent(context.TODO(), tplContent, nil)
	if err != nil {
		panic(err)
	}
	fmt.Println(content)
}
```

After running, the output is:

```
eq:
eq "a" "a": true
eq "1" "1": true
eq  1  "1": true
eq "01" 1 : false

ne:
ne  1  "1": false
ne "a" "a": false
ne "a" "b": true

lt:
lt  1  "2": true
lt  2   2 : false
lt "a" "b": true

le:
le  1  "2": true
le  2   1 : false
le "a" "a": true

gt:
gt  1  "2": false
gt  2   1 : true
gt "a" "a": false

ge:
ge  1  "2": false
ge  2   1 : true
ge "a" "a": true
```
