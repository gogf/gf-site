---
title: "URL"
url: "https://goframe.org/en/docs/components/encoding-gurl"
markdown_url: "https://goframe.org/en/docs/components/encoding-gurl.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Components"
category: "Components / Encoding & Decoding"
published: "2024-11-24"
updated: "2026-12-18"
description: "Complete guide to the encoding/gurl package in GoFrame for URL query encoding and decoding, RFC 3986 raw encoding and decoding, query string construction, and URL component parsing. Covers all six exported functions (Encode, Decode, RawEncode, RawDecode, BuildQuery, ParseURL), highlights the differences in space and plus-sign handling, and provides runnable examples."
keywords: ["GoFrame", "GoFrame framework", "gurl", "URL encoding", "URL decoding", "Encode", "Decode", "RawEncode", "RawDecode", "BuildQuery", "ParseURL", "RFC 3986", "query string", "URL parsing", "codec", "Go"]
---

# URL

## Introduction

The `gurl` component wraps Go's standard `net/url` package to provide convenient APIs for URL encoding and decoding, RFC 3986 raw encoding and decoding, query string construction, and bitmask-based URL component parsing.

**Usage**:

```go
import "github.com/gogf/gf/v2/encoding/gurl"
```

**API Documentation**:

[https://pkg.go.dev/github.com/gogf/gf/v2/encoding/gurl](https://pkg.go.dev/github.com/gogf/gf/v2/encoding/gurl)

## API Reference

| Signature | Description |
| --- | --- |
| `Encode(str string) string` | Escapes a string for safe placement in a URL query (wraps `url.QueryEscape`), encoding spaces as `+`. |
| `Decode(str string) (string, error)` | Inverse of `Encode` (wraps `url.QueryUnescape`), decoding `%XX` sequences and converting `+` to a space. Returns an error if any `%` is not followed by two hexadecimal digits. |
| `RawEncode(str string) string` | Encodes a string according to `RFC 3986` (similar to PHP's `rawurlencode`), encoding spaces as `%20` instead of `+`. |
| `RawDecode(str string) (string, error)` | Inverse of `RawEncode` (wraps `url.PathUnescape`, similar to PHP's `rawurldecode`), decoding `%XX` sequences while preserving literal `+` characters. |
| `BuildQuery(queryData url.Values) string` | Generates a URL-encoded query string sorted alphabetically by key (wraps `queryData.Encode()`). |
| `ParseURL(str string, component int) (map[string]string, error)` | Parses a URL and returns the components selected by the bitmask `component`. |

## `Encode`/`Decode` vs. `RawEncode`/`RawDecode`

The main difference between the two pairs lies in how spaces and `+` characters are handled:

| Function | Underlying Implementation | Space Handling | Literal `+` Handling | Typical Use Cases |
| --- | --- | --- | --- | --- |
| `Encode` | `url.QueryEscape` | Encodes spaces as `+` | Encodes `+` as `%2B` | URL query parameters (`application/x-www-form-urlencoded`) |
| `Decode` | `url.QueryUnescape` | Decodes both `+` and `%20` as spaces | Decodes `%2B` as `+` | Decoding query strings produced by `Encode` or HTML forms |
| `RawEncode` | `url.QueryEscape` with `+` replaced by `%20` | Encodes spaces as `%20` | Encodes `+` as `%2B` | `RFC 3986` path segments, OAuth, and signature generation requiring `%20` |
| `RawDecode` | `url.PathUnescape` | Decodes `%20` as spaces | Preserves literal `+`; decodes `%2B` as `+` | Decoding URL paths or strings encoded by `RawEncode` |

:::note Behavior Fix in `v2.10.6`
Starting from `v2.10.6`, `RawDecode` calls `url.PathUnescape` directly so literal `+` characters are preserved instead of being turned into spaces (for example, `gurl.RawDecode("a+b%20c%2Bd")` returns `"a+b c+d"`).
:::

## Examples

### 1. Building a Query String (`BuildQuery`)

```go
package main

import (
	"fmt"
	"net/url"

	"github.com/gogf/gf/v2/encoding/gurl"
)

func main() {
	// Construct URL query parameters
	values := url.Values{}
	values.Add("name", "gopher")
	values.Add("limit", "20")
	values.Add("page", "7")

	// Generate a URL-encoded query string sorted by key
	urlStr := gurl.BuildQuery(values)
	fmt.Println(urlStr)
}
```

Output:

```text
limit=20&name=gopher&page=7
```

### 2. Query Encoding and Decoding (`Encode` / `Decode`)

```go
package main

import (
	"fmt"
	"log"

	"github.com/gogf/gf/v2/encoding/gurl"
)

func main() {
	raw := "https://golang.org/x/crypto?go-get=1 +"

	// Escape string for safe placement in a URL query (space becomes "+")
	encodeStr := gurl.Encode(raw)
	fmt.Println("Encode:", encodeStr)

	// Unescape query string (both "+" and "%20" decode to space)
	decodeStr, err := gurl.Decode(encodeStr)
	if err != nil {
		log.Fatal(err)
	}
	fmt.Println("Decode:", decodeStr)
}
```

Output:

```text
Encode: https%3A%2F%2Fgolang.org%2Fx%2Fcrypto%3Fgo-get%3D1+%2B
Decode: https://golang.org/x/crypto?go-get=1 +
```

### 3. `RFC 3986` Raw Encoding and Decoding (`RawEncode` / `RawDecode`)

```go
package main

import (
	"fmt"
	"log"

	"github.com/gogf/gf/v2/encoding/gurl"
)

func main() {
	raw := "https://golang.org/x/crypto?go-get=1 +"

	// Encode according to RFC 3986 (space becomes "%20", "+" becomes "%2B")
	rawEncoded := gurl.RawEncode(raw)
	fmt.Println("RawEncode:", rawEncoded)

	// Decode RFC 3986 encoded string
	rawDecoded, err := gurl.RawDecode(rawEncoded)
	if err != nil {
		log.Fatal(err)
	}
	fmt.Println("RawDecode:", rawDecoded)

	// RawDecode preserves literal "+" while decoding "%20" to space
	keepPlus, err := gurl.RawDecode("a+b%20c%2Bd")
	if err != nil {
		log.Fatal(err)
	}
	fmt.Println("Keep plus:", keepPlus)
}
```

Output:

```text
RawEncode: https%3A%2F%2Fgolang.org%2Fx%2Fcrypto%3Fgo-get%3D1%20%2B
RawDecode: https://golang.org/x/crypto?go-get=1 +
Keep plus: a+b c+d
```

### 4. Parsing URL Components (`ParseURL`)

The `component` parameter accepts a single flag or a bitwise OR (`|`) combination of flags. Pass `-1` to return all components:

| Value | Map Key | Description |
| --- | --- | --- |
| `-1` | All keys | Returns all 8 components listed below |
| `1` | `scheme` | URL scheme (e.g., `http`, `https`) |
| `2` | `host` | Hostname without port |
| `4` | `port` | Port number |
| `8` | `user` | Username |
| `16` | `pass` | Password |
| `32` | `path` | Path |
| `64` | `query` | Raw query string (without `?`) |
| `128` | `fragment` | Fragment identifier (without `#`) |

```go
package main

import (
	"fmt"
	"log"

	"github.com/gogf/gf/v2/encoding/gurl"
)

func main() {
	rawURL := "http://username:password@127.0.0.1:8199/goods?limit=20&name=gopher#top"

	// Parse all components
	data, err := gurl.ParseURL(rawURL, -1)
	if err != nil {
		log.Fatal(err)
	}
	fmt.Println("scheme:", data["scheme"])
	fmt.Println("user:", data["user"])
	fmt.Println("pass:", data["pass"])
	fmt.Println("host:", data["host"])
	fmt.Println("port:", data["port"])
	fmt.Println("path:", data["path"])
	fmt.Println("query:", data["query"])
	fmt.Println("fragment:", data["fragment"])

	// Combine flags with bitwise OR to extract host(2), port(4), and path(32) only
	part, err := gurl.ParseURL(rawURL, 2|4|32)
	if err != nil {
		log.Fatal(err)
	}
	fmt.Println("partial:", part)
}
```

Output:

```text
scheme: http
user: username
pass: password
host: 127.0.0.1
port: 8199
path: /goods
query: limit=20&name=gopher
fragment: top
partial: map[host:127.0.0.1 path:/goods port:8199]
```

## Related Components

- [HTML](https://goframe.org/en/docs/components/encoding-ghtml)
- [BASE64](https://goframe.org/en/docs/components/encoding-gbase64)
- [Charset Conversion](https://goframe.org/en/docs/components/encoding-gcharset)
