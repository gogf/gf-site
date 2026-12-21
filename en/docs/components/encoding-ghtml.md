---
title: "HTML"
url: "https://goframe.org/en/docs/components/encoding-ghtml"
markdown_url: "https://goframe.org/en/docs/components/encoding-ghtml.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Components"
category: "Components / Encoding & Decoding"
published: "2024-11-24"
updated: "2026-12-21"
description: "Complete guide to the encoding/ghtml package in GoFrame for HTML tag stripping, HTML entity and special-character escaping/unescaping, and in-place escaping of string values in maps and struct pointers via SpecialCharsMapOrStruct. Includes all 6 API signatures, behavioral differences, usage caveats, and runnable examples."
keywords: ["GoFrame", "GoFrame framework", "ghtml", "HTML encoding", "HTML escaping", "StripTags", "Entities", "EntitiesDecode", "SpecialChars", "SpecialCharsDecode", "SpecialCharsMapOrStruct", "XSS prevention", "strip HTML tags", "html.EscapeString", "web security"]
---

# HTML

## Introduction

The `ghtml` component provides utilities for stripping `HTML` tags, escaping and unescaping `HTML` entities and special characters, and escaping string values in-place within a `map` or `struct` pointer—useful for `XSS` output escaping and plain-text extraction in web applications.

**Usage**:

```go
import "github.com/gogf/gf/v2/encoding/ghtml"
```

**API Documentation**:

[https://pkg.go.dev/github.com/gogf/gf/v2/encoding/ghtml](https://pkg.go.dev/github.com/gogf/gf/v2/encoding/ghtml)

## API Reference

| Signature | Description |
| --- | --- |
| `StripTags(s string) string` | Strips all `HTML` tags and comments from `s`, returning plain text (powered by `github.com/grokify/html-strip-tags-go`). |
| `Entities(s string) string` | Escapes `HTML` special characters into entities (wraps Go's `html.EscapeString`). |
| `EntitiesDecode(s string) string` | Decodes all standard `HTML` entities—including named, decimal, and hexadecimal references such as `&lt;`, `&#39;`, and `&copy;`—back to characters (wraps Go's `html.UnescapeString`). |
| `SpecialChars(s string) string` | Escapes the 5 `HTML` special characters (`&`, `<`, `>`, `"`, `'`) via Go's `html.EscapeString`. |
| `SpecialCharsDecode(s string) string` | Decodes only those 5 escaped sequences (`&amp;`, `&lt;`, `&gt;`, `&#34;`, `&#39;`) back to `&`, `<`, `>`, `"`, `'`. |
| `SpecialCharsMapOrStruct(mapOrStruct any) error` | Automatically escapes in-place all top-level string values in a `map` or top-level string fields in a `struct` pointer using `SpecialChars`. |

## Behavior Differences & Usage Notes

1. **`EntitiesDecode` vs `SpecialCharsDecode`**:
   - For encoding, both `Entities` and `SpecialChars` delegate to Go's `html.EscapeString`, escaping `&`, `<`, `>`, `"`, and `'` into `&amp;`, `&lt;`, `&gt;`, `&#34;`, and `&#39;`.
   - For decoding, `EntitiesDecode` calls `html.UnescapeString` and decodes all standard `HTML` entities (such as `&quot;`, `&apos;`, `&copy;`, `&nbsp;`), whereas `SpecialCharsDecode` strictly replaces only the 5 sequences (`&amp;`, `&lt;`, `&gt;`, `&#34;`, `&#39;`) and leaves other entities untouched.
2. **Rules & Limitations of `SpecialCharsMapOrStruct`**:
   - **Supported types**: Accepts a `map` (such as `map[string]string`, `map[string]any`, or a pointer to a map; `any` values whose dynamic type is `string` are escaped as well) or a **pointer to a `struct`** (`&article`).
   - **Invalid inputs**: Passing a **non-pointer `struct` value** (e.g., `article`) or an unsupported type (slice, int, string, etc.) returns an error with code `gcode.CodeInvalidParameter`.
   - **Top-level only**: It only inspects top-level map entries or top-level struct fields; it does **not** recurse into nested structs, nested maps, or slices.
   - **Unexported fields & named string types**: Starting from `v2.10.7`, `SpecialCharsMapOrStruct` checks `CanSet()` and automatically skips unexported (unsettable) struct fields instead of panicking, and uses `SetString` so custom named types with underlying type `string` (e.g., `type Title string`) are supported as well. (In `v2.10.6` and earlier, unexported `string` fields caused a reflection panic.)

## Examples

### 1. Stripping `HTML` Tags (`StripTags`)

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

Output:

```text
Test paragraph. Other text
```

### 2. Escaping & Unescaping `HTML` Entities and Special Characters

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

	// Difference between EntitiesDecode and SpecialCharsDecode for named entities like &copy;
	mixed := `&lt;b&gt;GoFrame&lt;/b&gt; &copy; 2026`
	fmt.Println("EntitiesDecode(mixed):    ", ghtml.EntitiesDecode(mixed))
	fmt.Println("SpecialCharsDecode(mixed):", ghtml.SpecialCharsDecode(mixed))
}
```

Output:

```text
Entities:           A &#39;quote&#39; &#34;is&#34; &lt;b&gt;bold&lt;/b&gt; &amp; fun
EntitiesDecode:     A 'quote' "is" <b>bold</b> & fun
SpecialChars:       A &#39;quote&#39; &#34;is&#34; &lt;b&gt;bold&lt;/b&gt; &amp; fun
SpecialCharsDecode: A 'quote' "is" <b>bold</b> & fun
EntitiesDecode(mixed):     <b>GoFrame</b> © 2026
SpecialCharsDecode(mixed): <b>GoFrame</b> &copy; 2026
```

### 3. In-Place Escaping for `Map` and `Struct` (`SpecialCharsMapOrStruct`)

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
	// 1. Escape string values in a map[string]any in-place (non-string values stay unchanged)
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

	// 2. Escape exported string fields of a struct pointer in-place
	article := &Article{
		ID:      1,
		Title:   "<b>GoFrame</b>",
		Content: `<a href="https://goframe.org">Docs</a>`,
	}
	if err := ghtml.SpecialCharsMapOrStruct(article); err != nil {
		panic(err)
	}
	fmt.Printf("Struct: %+v\n", *article)

	// 3. Passing a non-pointer struct returns an error
	if err := ghtml.SpecialCharsMapOrStruct(Article{Title: "<i>x</i>"}); err != nil {
		fmt.Println("Non-pointer struct error:", err)
	}
}
```

Output:

```text
Map Title:   &lt;h1&gt;Hello&lt;/h1&gt;
Map Content: &lt;script&gt;alert(&#34;xss&#34;)&lt;/script&gt;
Map Views:   100
Struct: {ID:1 Title:&lt;b&gt;GoFrame&lt;/b&gt; Content:&lt;a href=&#34;https://goframe.org&#34;&gt;Docs&lt;/a&gt;}
Non-pointer struct error: invalid input parameter type "main.Article", should be type of pointer to struct
```

## Related Components

- [URL](https://goframe.org/en/docs/components/encoding-gurl)
- [BASE64](https://goframe.org/en/docs/components/encoding-gbase64)
- [XML](https://goframe.org/en/docs/components/encoding-gxml)
