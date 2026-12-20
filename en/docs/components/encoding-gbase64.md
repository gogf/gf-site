---
title: "BASE64"
url: "https://goframe.org/en/docs/components/encoding-gbase64"
markdown_url: "https://goframe.org/en/docs/components/encoding-gbase64.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Components"
category: "Components / Encoding & Decoding"
published: "2024-11-24"
updated: "2026-12-18"
description: "Complete guide to the encoding/gbase64 package in GoFrame wrapping Go's base64.StdEncoding with 13 public functions for byte slice, string, and file BASE64 encoding and decoding, including Must* helpers. Covers all API signatures, standard alphabet and error handling guidelines, and runnable examples."
keywords: ["GoFrame", "GoFrame framework", "gbase64", "BASE64", "BASE64 encoding", "BASE64 decoding", "Encode", "EncodeString", "EncodeToString", "EncodeFile", "MustEncodeFile", "EncodeFileToString", "MustEncodeFileToString", "Decode", "MustDecode", "DecodeString", "MustDecodeString", "DecodeToString", "MustDecodeToString", "StdEncoding"]
---

# BASE64

## Introduction

The `gbase64` component wraps Go's standard library `encoding/base64` (`base64.StdEncoding`) to offer concise `BASE64` encoding and decoding helpers for `[]byte` slices, `string` values, and local files, along with `Must*` panic variants.

**Usage**:

```go
import "github.com/gogf/gf/v2/encoding/gbase64"
```

**API Documentation**:

[https://pkg.go.dev/github.com/gogf/gf/v2/encoding/gbase64](https://pkg.go.dev/github.com/gogf/gf/v2/encoding/gbase64)

## API Reference

### 1. Encoding Functions

| Signature | Description |
| --- | --- |
| `Encode(src []byte) []byte` | Encodes byte slice `src` using standard `BASE64` and returns the encoded byte slice. |
| `EncodeString(src string) string` | Encodes string `src` using standard `BASE64` and returns the encoded string. |
| `EncodeToString(src []byte) string` | Encodes byte slice `src` using standard `BASE64` and returns the encoded string. |
| `EncodeFile(path string) ([]byte, error)` | Reads all bytes of the file at `path` and encodes them with `BASE64`; returns a wrapped error if reading fails. |
| `MustEncodeFile(path string) []byte` | Same as `EncodeFile`, but panics if an error occurs. |
| `EncodeFileToString(path string) (string, error)` | Reads all bytes of the file at `path` and encodes them to a `BASE64` string; returns an error if reading fails. |
| `MustEncodeFileToString(path string) string` | Same as `EncodeFileToString`, but panics if an error occurs. |

### 2. Decoding Functions

| Signature | Description |
| --- | --- |
| `Decode(data []byte) ([]byte, error)` | Decodes `BASE64` byte slice `data` and returns the decoded bytes; returns a wrapped error on invalid input. |
| `MustDecode(data []byte) []byte` | Same as `Decode`, but panics if decoding fails. |
| `DecodeString(data string) ([]byte, error)` | Decodes `BASE64` string `data` and returns the decoded byte slice; returns an error on invalid input. |
| `MustDecodeString(data string) []byte` | Same as `DecodeString`, but panics if decoding fails. |
| `DecodeToString(data string) (string, error)` | Decodes `BASE64` string `data` and returns the decoded result directly as a string. |
| `MustDecodeToString(data string) string` | Same as `DecodeToString`, but panics if decoding fails. |

## Usage Notes

1. **Standard Alphabet (`base64.StdEncoding`)**: `gbase64` uses the standard RFC 4648 alphabet (`+`, `/`, and `=` padding). If your use case requires URL-safe (`-`, `_`) or unpadded `BASE64` (such as `JWT`), use Go's `base64.URLEncoding` or `base64.RawURLEncoding` directly.
2. **`Must*` Panic Behavior**: `MustEncodeFile*` and `MustDecode*` panic on file I/O failures or malformed `BASE64` inputs. Reserve them for trusted static inputs, startup code, or tests, and prefer error-returning variants for external/user inputs.
3. **Large File Memory Usage**: `EncodeFile` and `EncodeFileToString` load the entire file into memory using `os.ReadFile`. For very large files, stream with `base64.NewEncoder` and `io.Copy` instead.

## Examples

### 1. Encoding & Decoding Strings and Byte Slices

```go
package main

import (
	"fmt"

	"github.com/gogf/gf/v2/encoding/gbase64"
)

func main() {
	src := "GoFrame BASE64 example"

	// Encode and decode a string
	encodedStr := gbase64.EncodeString(src)
	fmt.Println("EncodeString:", encodedStr)

	decodedStr, err := gbase64.DecodeToString(encodedStr)
	if err != nil {
		panic(err)
	}
	fmt.Println("DecodeToString:", decodedStr)

	// Encode and decode byte slices
	encodedBytes := gbase64.Encode([]byte("foobar"))
	fmt.Println("Encode:", string(encodedBytes))
	fmt.Println("EncodeToString:", gbase64.EncodeToString([]byte("foobar")))

	decodedBytes, err := gbase64.Decode(encodedBytes)
	if err != nil {
		panic(err)
	}
	fmt.Println("Decode:", string(decodedBytes))

	// DecodeString and Must* helpers (for known-valid inputs only)
	b, err := gbase64.DecodeString("Zm9vYmFy")
	if err != nil {
		panic(err)
	}
	fmt.Println("DecodeString:", string(b))
	fmt.Println("MustDecodeToString:", gbase64.MustDecodeToString("Zm9vYmFy"))
}
```

Output:

```text
EncodeString: R29GcmFtZSBCQVNFNjQgZXhhbXBsZQ==
DecodeToString: GoFrame BASE64 example
Encode: Zm9vYmFy
EncodeToString: Zm9vYmFy
Decode: foobar
DecodeString: foobar
MustDecodeToString: foobar
```

### 2. Encoding File Contents to `BASE64`

```go
package main

import (
	"fmt"
	"os"
	"path/filepath"

	"github.com/gogf/gf/v2/encoding/gbase64"
)

func main() {
	tmpDir, err := os.MkdirTemp("", "gbase64-demo-*")
	if err != nil {
		panic(err)
	}
	defer os.RemoveAll(tmpDir)

	filePath := filepath.Join(tmpDir, "demo.txt")
	if err = os.WriteFile(filePath, []byte("hello goframe"), 0644); err != nil {
		panic(err)
	}

	// Encode file contents to BASE64 bytes
	encodedBytes, err := gbase64.EncodeFile(filePath)
	if err != nil {
		panic(err)
	}
	fmt.Println("EncodeFile:", string(encodedBytes))

	// Encode file contents directly to a BASE64 string
	encodedStr, err := gbase64.EncodeFileToString(filePath)
	if err != nil {
		panic(err)
	}
	fmt.Println("EncodeFileToString:", encodedStr)

	// Must* helpers (when the file is known to exist and input is valid)
	fmt.Println("MustEncodeFileToString:", gbase64.MustEncodeFileToString(filePath))
	fmt.Println("MustDecode:", string(gbase64.MustDecode(encodedBytes)))
}
```

Output:

```text
EncodeFile: aGVsbG8gZ29mcmFtZQ==
EncodeFileToString: aGVsbG8gZ29mcmFtZQ==
MustEncodeFileToString: aGVsbG8gZ29mcmFtZQ==
MustDecode: hello goframe
```

## Related Components

- [Binary](https://goframe.org/en/docs/components/encoding-gbinary)
- [URL](https://goframe.org/en/docs/components/encoding-gurl)
- [Compression](https://goframe.org/en/docs/components/encoding-gcompress)
