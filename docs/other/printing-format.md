---
title: "格式化打印占位符"
url: "https://goframe.org/docs/other/printing-format"
markdown_url: "https://goframe.org/docs/other/printing-format.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "其他资料"
category: "其他资料"
published: "2024-10-21"
updated: "2026-12-18"
description: "系统汇总 Go 标准库格式化输出与错误包装函数的常用打印占位符完整速查表，按变量类型清晰覆盖通用格式、布尔值、整型进制、浮点数与复数、字符串与字节切片、指针地址、错误链包装占位符、输出宽度与小数精度标识符以及对齐填充修饰符，并深入补充 GoFrame 框架错误组件 gerror.Error 专有的错误文本与完整调用堆栈格式化动词及代码示例，帮助开发者高效编写日志打印与排错代码。"
keywords: ["GoFrame", "GoFrame框架", "格式化打印", "printf", "fmt", "占位符", "gerror", "错误堆栈", "fmt.Errorf", "宽度精度", "修饰符", "数据类型", "Go语法", "布尔型", "整型", "浮点数"]
---

# 格式化打印占位符

`Go` 标准库 `fmt` 以及 `GoFrame` 日志/错误组件中的 `*Printf` / `*Errorf` 系列函数均支持 `format` 格式化占位符。本文按照变量类型与使用场景整理速查表，并补充 `GoFrame` `gerror.Error` 特有的错误堆栈格式化动词。

## 标准库占位符列表

| 分类 | 占位符 | 说明 |
| --- | --- | --- |
| **通用占位符** | `%v` | 值的默认格式表示 |
|  | `%+v` | 类似 `%v`，输出结构体时会同时打印字段名 |
|  | `%#v` | 值的 `Go` 语法表示 |
|  | `%T` | 打印值的 `Go` 类型 |
|  | `%%` | 百分号字面量 `%`（不消耗参数） |
| **布尔型** | `%t` | `true` 或 `false` |
| **整型** | `%b` | 表示为二进制 |
|  | `%c` | 该值对应的 `Unicode` 码点字符 |
|  | `%d` | 表示为十进制 |
|  | `%o` | 表示为八进制 |
|  | `%O` | 表示为带 `0o` 前缀的八进制 |
|  | `%x` | 表示为十六进制，使用小写字母 `a-f` |
|  | `%X` | 表示为十六进制，使用大写字母 `A-F` |
|  | `%U` | 表示为 `Unicode` 格式：`U+1234`，等价于 `U+%04X` |
|  | `%q` | 该值对应的单引号括起来的 `Go` 语法字符字面值，必要时会采用安全转义 |
| **浮点数与复数** | `%b` | 无小数部分、二进制指数的科学计数法，如：`-123456p-78` |
|  | `%e` | 科学计数法（小写 `e`），如：`-1234.456e+78` |
|  | `%E` | 科学计数法（大写 `E`），如：`-1234.456E+78` |
|  | `%f` | 有小数部分但无指数部分，如：`123.456` |
|  | `%F` | 等价于 `%f` |
|  | `%g` | 根据实际情况采用 `%e` 或 `%f` 格式（以获得更简洁、准确的输出） |
|  | `%G` | 根据实际情况采用 `%E` 或 `%F` 格式（以获得更简洁、准确的输出） |
|  | `%x` | 十六进制表示（带二进制指数，小写） |
|  | `%X` | 十六进制表示（带二进制指数，大写） |
| **字符串与 `[]byte`** | `%s` | 直接输出字符串或 `[]byte` 的原始字节内容 |
|  | `%q` | 双引号括起来的 `Go` 语法字符串字面值，必要时会采用安全转义 |
|  | `%x` | 每个字节用两位十六进制数表示（小写 `a-f`） |
|  | `%X` | 每个字节用两位十六进制数表示（大写 `A-F`） |
| **指针** | `%p` | 表示为十六进制地址，带前导 `0x` |
| **错误包装（`fmt.Errorf`）** | `%w` | 仅用于 `fmt.Errorf`，包装实现 `error` 接口的值以保留错误链，便于后续通过 `errors.Is` / `errors.As` / `errors.Unwrap` 检视（`Go 1.20+` 支持单次传入多个 `%w`） |
| **宽度与精度标识符** | `%f` | 默认宽度，默认精度（6 位小数） |
|  | `%9f` | 最小宽度 9，默认精度 |
|  | `%.2f` | 默认宽度，精度 2 |
|  | `%9.2f` | 最小宽度 9，精度 2 |
|  | `%9.f` | 最小宽度 9，精度 0 |
| **占位修饰符** | `+` | 总是输出数值的正负号；对 `%q`（`%+q`）强制只输出 `ASCII` 字符（非 `ASCII` 字符转义） |
|  | ` `（空格） | 对数值，正数前加空格、负数前加负号；对字符串采用 `%x`/`%X` 时（`% x`/`% X`）在字节之间插入空格 |
|  | `-` | 在输出右侧填充空白（从默认右对齐切换为左对齐） |
|  | `#` | 八进制前加 `0`（`%#o`）；十六进制前加 `0x`/`0X`（`%#x`/`%#X`）；指针去掉前导 `0x`（`%#p`）；对 `%q`（`%#q`）尽可能输出反引号原始字符串；对 `%U`（`%#U`）同时输出空格和单引号字符字面值 |
|  | `0` | 使用 `0` 而不是空格进行前导填充，对于数值类型会将 `0` 填充在正负号之后 |

## GoFrame `gerror` 特有格式化动词

`GoFrame` 的错误对象 `*gerror.Error` 实现了标准库 `fmt.Formatter` 接口（源码位于 `errors/gerror/gerror_error_format.go`），在配合 `fmt.Printf`、`g.Log().Errorf` 等格式化输出函数使用时，支持以下专有格式化动词：

| 占位符 | 说明 | 底层等价输出 |
| --- | --- | --- |
| `%v` / `%s` | 打印完整的错误链文本（逐层拼接，不含调用堆栈） | `err.Error()` |
| `%-v` / `%-s` | 仅打印**当前层级**的错误文本（不含下层被包装的错误文本；若当前层无独立文本则回退输出 `err.Error()`） | `err.TextWithArgs()`（非空时） |
| `%+s` | **仅打印**完整的错误调用堆栈列表 | `err.Stack()` |
| `%+v` | 打印完整错误链信息 **+** 完整调用堆栈列表（排错日志最常用） | `err.Error() + "\n" + err.Stack()` |

### 使用示例

```go
package main

import (
	"fmt"

	"github.com/gogf/gf/v2/errors/gerror"
)

func openDB() error {
	return gerror.New("connection refused")
}

func queryUser() error {
	if err := openDB(); err != nil {
		return gerror.Wrap(err, "query user failed")
	}
	return nil
}

func main() {
	err := queryUser()

	fmt.Printf("%%v  => %v\n", err)  // query user failed: connection refused
	fmt.Printf("%%-v => %-v\n", err) // query user failed
	fmt.Printf("%%+s =>\n%+s\n", err) // 仅打印完整调用堆栈
	fmt.Printf("%%+v =>\n%+v\n", err) // 打印完整错误信息 + 完整调用堆栈
}
```

更多堆栈打印与错误码用法请参考：[错误处理-堆栈特性](https://goframe.org/docs/core/gerror-stack)。

## 参考资料

- [https://pkg.go.dev/fmt](https://pkg.go.dev/fmt)
- [https://www.liwenzhou.com/posts/Go/go_fmt/](https://www.liwenzhou.com/posts/Go/go_fmt/)
