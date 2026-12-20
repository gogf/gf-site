---
title: "Printing Placeholder Format"
url: "https://goframe.org/en/docs/other/printing-format"
markdown_url: "https://goframe.org/en/docs/other/printing-format.md"
locale: "en"
version: "2.10.x(Latest)"
section: "References"
category: "References"
published: "2024-11-24"
updated: "2026-12-18"
description: "Quick reference for Go standard library fmt (*printf and fmt.Errorf) formatting verbs covering general, boolean, integer, floating-point and complex, string and byte slice, pointer, %w error wrapping, width/precision specifiers, and flags, plus GoFrame gerror.Error custom formatting verbs (%+v, %+s, %-v, %-s) for concise error chains and full stack traces."
keywords: ["GoFrame", "GoFrame Framework", "Formatted Printing", "printf", "fmt", "Placeholders", "gerror", "Error Stack", "fmt.Errorf", "Width and Precision", "Modifiers", "Data Types", "Go Syntax", "Boolean", "Integer", "Float"]
---

# Printing Placeholder Format

Both the Go standard library `fmt` package and `GoFrame` logging/error `*Printf` / `*Errorf` functions support format verbs. Below is a quick reference organized by data type, followed by the custom formatting verbs supported by `GoFrame`'s `gerror.Error`.

## Standard Library Format Verbs

| Category | Placeholder | Description |
| --- | --- | --- |
| **General** | `%v` | Default format representation of the value |
|  | `%+v` | Like `%v`, also prints field names for structs |
|  | `%#v` | Go-syntax representation of the value |
|  | `%T` | Go-syntax representation of the type of the value |
|  | `%%` | Literal percent sign `%` (consumes no value) |
| **Boolean** | `%t` | `true` or `false` |
| **Integer** | `%b` | Base 2 (binary) |
|  | `%c` | Character represented by the corresponding `Unicode` code point |
|  | `%d` | Base 10 (decimal) |
|  | `%o` | Base 8 (octal) |
|  | `%O` | Base 8 with `0o` prefix |
|  | `%x` | Base 16 (hexadecimal), lowercase `a-f` |
|  | `%X` | Base 16 (hexadecimal), uppercase `A-F` |
|  | `%U` | `Unicode` format: `U+1234`, equivalent to `U+%04X` |
|  | `%q` | Single-quoted Go character literal safely escaped |
| **Floating Point & Complex** | `%b` | Decimalless scientific notation with exponent a power of two, e.g. `-123456p-78` |
|  | `%e` | Scientific notation (lowercase `e`), e.g. `-1234.456e+78` |
|  | `%E` | Scientific notation (uppercase `E`), e.g. `-1234.456E+78` |
|  | `%f` | Decimal point with no exponent, e.g. `123.456` |
|  | `%F` | Synonym for `%f` |
|  | `%g` | `%e` for large exponents, `%f` otherwise (more concise output) |
|  | `%G` | `%E` for large exponents, `%F` otherwise |
|  | `%x` | Hexadecimal notation with binary exponent (lowercase) |
|  | `%X` | Uppercase hexadecimal notation with binary exponent |
| **String & `[]byte`** | `%s` | Uninterpreted bytes of the string or `[]byte` |
|  | `%q` | Double-quoted Go string literal safely escaped |
|  | `%x` | Base 16, lowercase, two characters per byte (`a-f`) |
|  | `%X` | Base 16, uppercase, two characters per byte (`A-F`) |
| **Pointer** | `%p` | Base 16 address notation with leading `0x` |
| **Error Wrapping (`fmt.Errorf`)** | `%w` | Supported only by `fmt.Errorf`; wraps an `error` value so `errors.Is` / `errors.As` / `errors.Unwrap` can inspect the error chain (`Go 1.20+` allows multiple `%w` verbs) |
| **Width & Precision** | `%f` | Default width, default precision (6 decimal places) |
|  | `%9f` | Width 9, default precision |
|  | `%.2f` | Default width, precision 2 |
|  | `%9.2f` | Width 9, precision 2 |
|  | `%9.f` | Width 9, precision 0 |
| **Flags / Modifiers** | `+` | Always print a sign for numeric values; for `%q` (`%+q`), guarantee ASCII-only output via escapes |
|  | ` ` (space) | Leave a space for elided sign in positive numbers; put spaces between bytes when printing strings/slices with `% x` or `% X` |
|  | `-` | Pad with spaces on the right rather than the left (left-justify the field) |
|  | `#` | Alternate format: add leading `0` for octal (`%#o`), `0x`/`0X` for hex (`%#x`/`%#X`); omit leading `0x` for `%#p`; print raw backquoted string for `%#q` if possible; print space and quoted character for `%#U` |
|  | `0` | Pad with leading zeros rather than spaces; for numbers, padding is placed after the sign |

## GoFrame `gerror` Custom Format Verbs

`GoFrame`'s `*gerror.Error` implements the standard library `fmt.Formatter` interface (`errors/gerror/gerror_error_format.go`), enabling dedicated verbs for formatting error chains and stack traces in `fmt.Printf`, `g.Log().Errorf`, and similar APIs:

| Verb | Description | Equivalent Output |
| --- | --- | --- |
| `%v` / `%s` | Prints the full error message chain without stack trace | `err.Error()` |
| `%-v` / `%-s` | Prints **only the current layer's** error message (omitting wrapped child errors; falls back to `err.Error()` if current layer text is empty) | `err.TextWithArgs()` (when non-empty) |
| `%+s` | Prints **only** the full error call stack list | `err.Stack()` |
| `%+v` | Prints the full error message **plus** the full call stack list (most commonly used in error logs) | `err.Error() + "\n" + err.Stack()` |

### Example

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
	fmt.Printf("%%+s =>\n%+s\n", err) // Prints only the full call stack
	fmt.Printf("%%+v =>\n%+v\n", err) // Prints full error message + full call stack
}
```

For more details on stack traces and error codes, refer to: [Error Handling - Stack Feature](https://goframe.org/en/docs/core/gerror-stack).

## References

- [https://pkg.go.dev/fmt](https://pkg.go.dev/fmt)
- [https://www.liwenzhou.com/posts/Go/go_fmt/](https://www.liwenzhou.com/posts/Go/go_fmt/)
