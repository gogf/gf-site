---
title: "HTML编解码-ghtml"
url: "https://goframe.org/docs/components/encoding-ghtml"
markdown_url: "https://goframe.org/docs/components/encoding-ghtml.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "组件列表"
category: "组件列表 / 编码解码"
published: "2024-10-21"
updated: "2026-12-21"
description: "详细介绍 GoFrame 框架 encoding/ghtml 组件的 HTML 内容处理与转义功能，涵盖 StripTags 标签剥离、Entities 与 EntitiesDecode 实体编解码、SpecialChars 与 SpecialCharsDecode 特殊字符编解码，以及对 Map 或 Struct 字符串字段执行批量就地转义的 SpecialCharsMapOrStruct 方法签名、差异说明与完整示例。"
keywords: ["GoFrame", "GoFrame框架", "ghtml", "HTML编解码", "HTML转义", "StripTags", "Entities", "EntitiesDecode", "SpecialChars", "SpecialCharsDecode", "SpecialCharsMapOrStruct", "XSS防护", "HTML标签过滤", "html.EscapeString", "Web安全"]
---

# HTML编解码-ghtml

## 基本介绍

`ghtml` 组件提供了 `HTML` 内容的标签剥离、实体与特殊字符转义/反转义，以及对 `map` 和 `struct` 中字符串值进行批量就地 `HTML` 转义的能力，常用于 Web 业务中的 `XSS` 输出防护与富文本纯文本提取。

**使用方式**：

```go
import "github.com/gogf/gf/v2/encoding/ghtml"
```

**接口文档**：

[https://pkg.go.dev/github.com/gogf/gf/v2/encoding/ghtml](https://pkg.go.dev/github.com/gogf/gf/v2/encoding/ghtml)

## 接口列表

| 方法签名 | 说明 |
| --- | --- |
| `StripTags(s string) string` | 剥离字符串中的所有 `HTML` 标签与注释，仅保留纯文本内容（底层基于 `github.com/grokify/html-strip-tags-go`）。 |
| `Entities(s string) string` | 将 `HTML` 特殊字符转义为实体（底层调用标准库 `html.EscapeString`）。 |
| `EntitiesDecode(s string) string` | 将字符串中的所有标准 `HTML` 实体（包括命名实体、十进制与十六进制字符引用，如 `&lt;`、`&#39;`、`&copy;` 等）解码为原始字符（底层调用标准库 `html.UnescapeString`）。 |
| `SpecialChars(s string) string` | 对 5 个 `HTML` 特殊字符（`&`、`<`、`>`、`"`、`'`）进行转义（底层调用标准库 `html.EscapeString`）。 |
| `SpecialCharsDecode(s string) string` | 仅将 5 个特定转义序列（`&amp;`、`&lt;`、`&gt;`、`&#34;`、`&#39;`）还原为 `&`、`<`、`>`、`"`、`'`。 |
| `SpecialCharsMapOrStruct(mapOrStruct any) error` | 自动对 `map` 中的顶层字符串值或 `struct` 指针中的顶层字符串字段执行就地 `SpecialChars` 转义。 |

## 方法差异与使用注意

1. **`EntitiesDecode` 与 `SpecialCharsDecode` 的区别**：
   - 编码侧，`Entities` 与 `SpecialChars` 在内部均调用 Go 标准库 `html.EscapeString`，会将 `&`、`<`、`>`、`"`、`'` 分别转义为 `&amp;`、`&lt;`、`&gt;`、`&#34;`、`&#39;`。
   - 解码侧，`EntitiesDecode` 调用 `html.UnescapeString`，可解码全部标准 `HTML` 实体（如 `&quot;`、`&apos;`、`&copy;`、`&nbsp;` 等）；而 `SpecialCharsDecode` 仅精确还原上述 5 种序列（`&amp;`、`&lt;`、`&gt;`、`&#34;`、`&#39;`），其余实体保持原样。
2. **`SpecialCharsMapOrStruct` 的入参与反射规则**：
   - **支持类型**：支持 `map`（如 `map[string]string`、`map[string]any` 或其指针，其中 `any` 底层为 `string` 的值也会被转义）以及**结构体指针**（如 `&article`）。
   - **错误处理**：若直接传入**非指针结构体值**（如 `article`）或其他不支持的类型（如切片、整型、字符串），会返回错误码为 `gcode.CodeInvalidParameter` 的错误。
   - **仅处理顶层字段**：该方法只遍历当前 `map` 的顶层键值或 `struct` 的顶层字段，**不会递归**处理嵌套的 `struct`、嵌套 `map` 或 `slice`。
   - **结构体未导出字段与命名字符串类型**：自 `v2.10.7` 起，`SpecialCharsMapOrStruct` 会先通过反射 `CanSet()` 判断字段是否可设置，自动跳过结构体中的未导出（不可设置）字符串字段，不再触发 `panic`；同时改为调用 `SetString` 赋值，兼容底层类型为 `string` 的自定义命名字符串类型（如 `type Title string`）。（在 `v2.10.6` 及更早版本中，结构体存在未导出字符串字段会触发反射 `panic`。）

## 使用示例

### 1. 剥离 `HTML` 标签（`StripTags`）

```go
package main

import (
	"fmt"

	"github.com/gogf/gf/v2/encoding/ghtml"
)

func main() {
	src := `<p>Test paragraph.</p><!-- Comment --> <a href="#fragment">Other text</a>`
	fmt.Println(ghtml.StripTags(src))
}
```

执行后，输出结果为：

```text
Test paragraph. Other text
```

### 2. `HTML` 实体与特殊字符编解码

```go
package main

import (
	"fmt"

	"github.com/gogf/gf/v2/encoding/ghtml"
)

func main() {
	src := `A 'quote' "is" <b>bold</b> & fun`

	// Entities / EntitiesDecode
	encoded := ghtml.Entities(src)
	fmt.Println("Entities:          ", encoded)
	fmt.Println("EntitiesDecode:    ", ghtml.EntitiesDecode(encoded))

	// SpecialChars / SpecialCharsDecode
	special := ghtml.SpecialChars(src)
	fmt.Println("SpecialChars:      ", special)
	fmt.Println("SpecialCharsDecode:", ghtml.SpecialCharsDecode(special))

	// EntitiesDecode 与 SpecialCharsDecode 对其他命名实体（如 &copy;）的解码差异
	mixed := `&lt;b&gt;GoFrame&lt;/b&gt; &copy; 2026`
	fmt.Println("EntitiesDecode(mixed):    ", ghtml.EntitiesDecode(mixed))
	fmt.Println("SpecialCharsDecode(mixed):", ghtml.SpecialCharsDecode(mixed))
}
```

执行后，输出结果为：

```text
Entities:           A &#39;quote&#39; &#34;is&#34; &lt;b&gt;bold&lt;/b&gt; &amp; fun
EntitiesDecode:     A 'quote' "is" <b>bold</b> & fun
SpecialChars:       A &#39;quote&#39; &#34;is&#34; &lt;b&gt;bold&lt;/b&gt; &amp; fun
SpecialCharsDecode: A 'quote' "is" <b>bold</b> & fun
EntitiesDecode(mixed):     <b>GoFrame</b> © 2026
SpecialCharsDecode(mixed): <b>GoFrame</b> &copy; 2026
```

### 3. 批量转义 `Map` 与 `Struct` 字符串字段（`SpecialCharsMapOrStruct`）

```go
package main

import (
	"fmt"

	"github.com/gogf/gf/v2/encoding/ghtml"
)

type Article struct {
	ID      int
	Title   string
	Content string
}

func main() {
	// 1. 就地转义 map[string]any 中的字符串值（非字符串值保持不变）
	m := map[string]any{
		"Title":   "<h1>Hello</h1>",
		"Content": `<script>alert("xss")</script>`,
		"Views":   100,
	}
	if err := ghtml.SpecialCharsMapOrStruct(m); err != nil {
		panic(err)
	}
	fmt.Println("Map Title:  ", m["Title"])
	fmt.Println("Map Content:", m["Content"])
	fmt.Println("Map Views:  ", m["Views"])

	// 2. 就地转义结构体指针中的导出 string 字段
	article := &Article{
		ID:      1,
		Title:   "<b>GoFrame</b>",
		Content: `<a href="https://goframe.org">Docs</a>`,
	}
	if err := ghtml.SpecialCharsMapOrStruct(article); err != nil {
		panic(err)
	}
	fmt.Printf("Struct: %+v\n", *article)

	// 3. 传入非指针结构体值会返回错误
	if err := ghtml.SpecialCharsMapOrStruct(Article{Title: "<i>x</i>"}); err != nil {
		fmt.Println("Non-pointer struct error:", err)
	}
}
```

执行后，输出结果为：

```text
Map Title:   &lt;h1&gt;Hello&lt;/h1&gt;
Map Content: &lt;script&gt;alert(&#34;xss&#34;)&lt;/script&gt;
Map Views:   100
Struct: {ID:1 Title:&lt;b&gt;GoFrame&lt;/b&gt; Content:&lt;a href=&#34;https://goframe.org&#34;&gt;Docs&lt;/a&gt;}
Non-pointer struct error: invalid input parameter type "main.Article", should be type of pointer to struct
```

## 相关组件

- [URL编解码-gurl](https://goframe.org/docs/components/encoding-gurl)
- [BASE64编解码-gbase64](https://goframe.org/docs/components/encoding-gbase64)
- [XML编解码-gxml](https://goframe.org/docs/components/encoding-gxml)
