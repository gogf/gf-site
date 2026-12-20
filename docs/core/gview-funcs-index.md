---
title: "模板函数-基础函数"
url: "https://goframe.org/docs/core/gview-funcs-index"
markdown_url: "https://goframe.org/docs/core/gview-funcs-index.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "核心组件"
category: "核心组件 / 模板引擎 / 模板引擎-模板函数"
published: "2024-10-21"
updated: "2026-12-18"
description: "详细讲解 `GoFrame` 框架 `gview` 模板引擎支持的 `Golang` 标准库基础语法与基础模板函数及框架改进，包括管道传参、逻辑运算函数（`and`、`or`、`not`）、函数调用与索引长度函数（`call`、`index`、`len`）、格式化输出函数（`print`、`printf`、`println`）、编码函数 `urlquery` 以及比较函数（`eq`、`ne`、`lt`、`le`、`gt`、`ge`）。重点剖析 `GoFrame` 对跨类型比较函数的底层转换与比较规则，以及浮点数比较时的整数截断注意事项与可运行示例。"
keywords: ["Golang", "GoFrame", "GoFrame框架", "模板引擎", "gview", "基础函数", "模板函数", "逻辑运算", "数据比较", "参数传递", "函数调用", "管道传参", "标准库", "模板渲染", "eq", "ne", "lt", "le", "gt", "ge"]
---

# 模板函数-基础函数

:::tip
以下为 `Golang` 标准库的一些基础语法和基础函数，`GoFrame` 框架对部分基础函数做了必要的改进。
:::
变量可以使用符号 `|` 在函数间传递：

```
{{.value | Func1 | Func2}}
```

使用括号：

```
{{printf "nums is %s %d" (printf "%d %d" 1 2) 3}}
```

## `and`

```
{{and .X .Y .Z}}
```

`and` 会逐一判断每个参数，返回第一个为空的参数，否则返回最后一个非空参数。

## `call`

```
{{call .Field.Func .Arg1 .Arg2}}
```

`call` 可以调用函数并传入参数。

调用的函数需要返回 1 个值或者 2 个值；返回两个值时，第二个值必须为 `error` 类型。返回的错误不等于 `nil` 时，模板执行将终止并返回该错误。

## `index`

`index` 支持 `map`、`slice`、`array`、`string`，用于读取指定类型对应下标或键的值。

```
{{index .Maps "name"}}
```

## `len`

```
{{printf "The content length is %d" (.Content|len)}}
```

返回对应类型的长度，支持类型：`map`、`slice`、`array`、`string`、`chan`。

## `not`

`not` 返回输入参数的否定值。

例如，判断变量是否为空：

```
{{if not .Var}}
// 执行为空操作(.Var为空, 如: nil, 0, "", 长度为0的slice/map)
{{else}}
// 执行非空操作(.Var不为空)
{{end}}
```

## `or`

```
{{or .X .Y .Z}}
```

`or` 会逐一判断每个参数，返回第一个非空的参数，否则返回最后一个参数。

## `print`

同 `fmt.Sprint`。

## `printf`

同 `fmt.Sprintf`。

## `println`

同 `fmt.Sprintln`。

## `urlquery`

```
{{urlquery "http://johng.cn"}}
```

将返回：

```
http%3A%2F%2Fjohng.cn
```

## `eq / ne / lt / le / gt / ge`

这类函数一般配合在 `if` 中使用：

```
`eq`: arg1 == arg2
`ne`: arg1 != arg2
`lt`: arg1 < arg2
`le`: arg1 <= arg2
`gt`: arg1 > arg2
`ge`: arg1 >= arg2
```

`eq` 和其他比较函数不一样的地方是，支持多个参数：

```
{{eq arg1 arg2 arg3 arg4}}
```

和下面的逻辑判断相同：

```
arg1==arg2 || arg1==arg3 || arg1==arg4 ...
```

与 `if` 一起使用：

```
{{if eq true .Var1 .Var2 .Var3}}...{{end}}
```

```
{{if lt 100 200}}...{{end}}
```

例如，判断变量不为空时执行：

```
{{if .Var}}
// 执行非空操作(.Var不为空)
{{else}}
// 执行为空操作(.Var为空, 如: nil, 0, "", 长度为0的slice/map)
{{end}}
```

### 对比函数改进

`GoFrame` 框架模板引擎对标准库自带的对比模板函数 `eq`/`ne`/`lt`/`le`/`gt`/`ge` 做了改进，以便支持不同数据类型之间的比较。例如，在标准库模板中的以下比较：

```
{{eq 1 "1"}}
```

将会引发错误：

```
panic: template: at <eq 1 "1">: error calling eq: incompatible types for comparison
```

由于比较的两个参数不是同一数据类型，因此引发了 `panic` 错误。

在 `GoFrame` 框架的模板引擎中（源码位于 `os/gview/gview_buildin.go`），比较函数会自动进行类型转换后再比较，具体规则区分如下：

1. **`eq` 与 `ne`**：始终先通过 `gconv.String` 将参与比较的参数全部转换为字符串，再调用 `strings.Compare` 按字符串精确比较（区分大小写，不做数值转换）。
2. **`lt`、`le`、`gt`、`ge`**：先通过 `gconv.String` 将两侧参数分别转换为字符串，再调用 `gstr.IsNumeric` 判断两侧是否均为数值字符串（支持正负号及浮点数格式）：
   - 若两侧均满足 `gstr.IsNumeric`，则调用 `gconv.Int64` 将原始参数转换为 `int64` 整数后进行数值大小比较；
   - 否则，调用 `strings.Compare` 按字符串字典序进行比较（区分大小写）。

:::warning 比较注意事项
1. `eq` / `ne` 始终按字符串比较，不做数值等价转换。例如 `{{eq 1 "1"}}` 结果为 `true`，但 `{{eq "01" 1}}` 会按 `"01"` 与 `"1"` 比较，结果为 `false`。
2. `lt` / `le` / `gt` / `ge` 在两侧均为数值字符串时会通过 `gconv.Int64` 转为 64 位整数比较，**浮点数的小数部分会被截断取整**。例如 `1.2` 与 `1.8` 转换后均为 `1`，此时 `{{lt 1.2 1.8}}` 将返回 `false`。若需精确比较浮点数，建议绑定自定义模板函数处理，详见 [模板函数-自定义函数](https://goframe.org/docs/core/gview-funcs-custom)。
:::

### 改进运行示例

我们来看一个 `GoFrame` 框架模板引擎中的对比模板函数运行示例。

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

运行后，输出结果为：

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
