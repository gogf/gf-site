---
title: "Charset Conversion"
url: "https://goframe.org/en/docs/components/encoding-gcharset"
markdown_url: "https://goframe.org/en/docs/components/encoding-gcharset.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Components"
category: "Components / Encoding & Decoding"
published: "2024-11-24"
updated: "2026-12-18"
description: "Complete guide to the encoding/gcharset package in GoFrame, built on golang.org/x/text/encoding/ianaindex for converting between Chinese (GBK/GB18030/GB2312/Big5), Japanese, Korean, Unicode, and other international character encodings. Covers Supported, Convert, ToUTF8, and UTF8To, parameter ordering, GB2312 alias behavior, and runnable examples."
keywords: ["GoFrame", "GoFrame framework", "gcharset", "charset conversion", "character encoding conversion", "Convert", "ToUTF8", "UTF8To", "Supported", "UTF-8", "GBK", "GB2312", "GB18030", "Big5", "ianaindex", "codec", "i18n"]
---

# Charset Conversion

## Introduction

The `GoFrame` framework provides the `gcharset` character encoding conversion component, built on top of `golang.org/x/text/encoding` and `ianaindex.MIB` to convert text between common international character sets.

**Supported character sets**:

| Category | Character Sets |
| --- | --- |
| **Chinese** | `GBK/GB18030/GB2312/Big5` |
| **Japanese** | `EUCJP/ISO2022JP/ShiftJIS` |
| **Korean** | `EUCKR` |
| **Unicode** | `UTF-8/UTF-16/UTF-16BE/UTF-16LE` |
| **Other Encodings** | `macintosh/IBM*/Windows*/ISO-*` |

**Usage**:

```go
import "github.com/gogf/gf/v2/encoding/gcharset"
```

**API Documentation**:

[https://pkg.go.dev/github.com/gogf/gf/v2/encoding/gcharset](https://pkg.go.dev/github.com/gogf/gf/v2/encoding/gcharset)

## API Reference

| Signature | Description |
| --- | --- |
| `Supported(charset string) bool` | Reports whether the given charset name `charset` is supported (resolving built-in aliases before looking up `ianaindex.MIB.Encoding`). |
| `Convert(dstCharset string, srcCharset string, src string) (dst string, err error)` | Converts `src` from `srcCharset` to `dstCharset`. If `dstCharset == srcCharset`, returns `src` immediately with `nil` error. |
| `ToUTF8(srcCharset string, src string) (dst string, err error)` | Convenience wrapper equivalent to `Convert("UTF-8", srcCharset, src)`, converting `src` from `srcCharset` to `UTF-8`. |
| `UTF8To(dstCharset string, src string) (dst string, err error)` | Convenience wrapper equivalent to `Convert(dstCharset, "UTF-8", src)`, converting `UTF-8` string `src` to `dstCharset`. |

## Usage Notes

1. **`Convert` Parameter Order**: In `Convert(dstCharset, srcCharset, src)`, the **destination charset comes first**, followed by the source charset. When neither charset is `UTF-8`, `gcharset` automatically converts through `UTF-8` as an intermediate encoding.
2. **Return Values on Error**:
   - If `srcCharset` or `dstCharset` is unsupported, `Convert` returns the original `src` string along with a `gcode.CodeInvalidParameter` error.
   - If decoding or encoding fails during stream transformation, it returns an empty string `""` and a wrapped error.
3. **`GB2312` Alias Behavior**:
   - The built-in alias map translates `GB2312`, `gb2312`, `HZGB2312`, and `hzgb2312` to `HZ-GB-2312` (the 7-bit `~{...~}` escape-based encoding).
   - When converting binary 2-byte `GB2312` / `EUC-CN` data (such as legacy Chinese Windows files or web pages), specify `GBK` or `GB18030` instead, as both are backward-compatible supersets of binary `GB2312`.

## Examples

### 1. Checking Charset Support (`Supported`)

```go
package main

import (
	"fmt"

	"github.com/gogf/gf/v2/encoding/gcharset"
)

func main() {
	fmt.Println("UTF-8:", gcharset.Supported("UTF-8"))
	fmt.Println("GBK:", gcharset.Supported("GBK"))
	fmt.Println("GB2312:", gcharset.Supported("GB2312"))
	fmt.Println("Big5:", gcharset.Supported("Big5"))
	fmt.Println("UTF-80:", gcharset.Supported("UTF-80"))
}
```

Output:

```text
UTF-8: true
GBK: true
GB2312: true
Big5: true
UTF-80: false
```

### 2. Converting Between Arbitrary Charsets (`Convert`)

```go
package main

import (
	"fmt"

	"github.com/gogf/gf/v2/encoding/gcharset"
)

func main() {
	var (
		src        = "~{;(<dR;:x>F#,6@WCN^O`GW!#"
		srcCharset = "GB2312"
		dstCharset = "UTF-8"
	)
	str, err := gcharset.Convert(dstCharset, srcCharset, src)
	if err != nil {
		panic(err)
	}
	fmt.Println("GB2312 -> UTF-8:", str)

	// Convert directly between two non-UTF-8 charsets (via UTF-8 internally)
	big5Str := "Hello \xb1`\xa5\u03b0\xea\xa6r\xbc\u0437\u01e6r\xc5\xe9\xaa\xed"
	gbkStr, err := gcharset.Convert("GBK", "Big5", big5Str)
	if err != nil {
		panic(err)
	}
	utf8Str, err := gcharset.ToUTF8("GBK", gbkStr)
	if err != nil {
		panic(err)
	}
	fmt.Println("Big5 -> GBK -> UTF-8:", utf8Str)
}
```

Output:

```text
GB2312 -> UTF-8: 花间一壶酒，独酌无相亲。
Big5 -> GBK -> UTF-8: Hello 常用國字標準字體表
```

### 3. `UTF-8` Convenience Methods (`UTF8To` & `ToUTF8`)

```go
package main

import (
	"fmt"

	"github.com/gogf/gf/v2/encoding/gcharset"
)

func main() {
	origin := "花间一壶酒，独酌无相亲。"

	// Convert UTF-8 to GBK
	gbkStr, err := gcharset.UTF8To("GBK", origin)
	if err != nil {
		panic(err)
	}
	fmt.Printf("GBK bytes length: %d\n", len(gbkStr))

	// Convert GBK back to UTF-8
	utf8Str, err := gcharset.ToUTF8("GBK", gbkStr)
	if err != nil {
		panic(err)
	}
	fmt.Println("ToUTF8:", utf8Str)
}
```

Output:

```text
GBK bytes length: 24
ToUTF8: 花间一壶酒，独酌无相亲。
```

## Related Components

- [XML](https://goframe.org/en/docs/components/encoding-gxml)
- [URL](https://goframe.org/en/docs/components/encoding-gurl)
- [HTML](https://goframe.org/en/docs/components/encoding-ghtml)
- [BASE64](https://goframe.org/en/docs/components/encoding-gbase64)
