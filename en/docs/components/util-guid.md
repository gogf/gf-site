---
title: "Unique Number"
url: "https://goframe.org/en/docs/components/util-guid"
markdown_url: "https://goframe.org/en/docs/components/util-guid.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Components"
category: "Components / Utilities"
published: "2024-11-24"
updated: "2026-12-18"
description: "Detailed guide to GoFrame's util/guid package for generating high-performance 32-byte global unique strings composed of digits and lowercase letters. Covers default and custom-data byte composition layouts, the strict runtime panic constraint when more than 2 custom byte slices are passed to guid.S, benchmark results, and compilable examples including custom SessionId generation."
keywords: ["GoFrame", "GoFrame Framework", "guid", "GUID", "util/guid", "guid.S", "global unique ID", "unique identifier", "high performance", "32 bytes", "nanosecond timestamp", "concurrent-safe sequence", "SessionId", "TraceId", "utilities"]
---

# Unique Number

## Basic Introduction

The `guid` package (`github.com/gogf/gf/v2/util/guid`) provides simple, high-performance global unique ID generation. The generated `uid` string consists solely of **digits and lowercase English letters**, with a fixed length of `32` bytes.

- **Advantages**: High performance, easy to use, concurrency-safe.
- **Disadvantages**: Limited character set (base-36 characters), fixed `32`-byte length (not a strict `UUID` algorithm).

> The `guid` module is designed to offer a simpler, faster unique identifier generator suitable for most business scenarios. Its implementation is concise and straightforward—see `util/guid/guid.go` for details.

**Characters:**

```text
Type       Characters
Numeric    0123456789
English    abcdefghijklmnopqrstuvwxyz
```

**Usage:**

```go
import "github.com/gogf/gf/v2/util/guid"
```

**API Documentation:**

[https://pkg.go.dev/github.com/gogf/gf/v2/util/guid](https://pkg.go.dev/github.com/gogf/gf/v2/util/guid)

## Generation Mechanism

`guid` generates a `32`-byte unique string via the `S` function:

```go
func S(data ...[]byte) string
```

1. **Without parameters (default mode)**, the generated ID is composed as follows:

   `MACHash(7) + PID(4) + TimestampNano(12) + Sequence(3) + RandomString(6)`

   Where:
   - `MACHash`: 7-byte base-36 `SDBM` hash of the host machine's `MAC` addresses;
   - `PID`: 4-byte base-36 representation of the current process ID;
   - `TimestampNano`: 12-byte base-36 nanosecond timestamp;
   - `Sequence`: 3-byte concurrency-safe base-36 sequence number within the current process (up to `zzz`, i.e., `46655`);
   - `RandomString`: 6-byte random string.

2. **With custom parameters**, the generated ID is composed as follows:

   `DataHash(7/14) + TimestampNano(12) + Sequence(3) + RandomString(3/10)`

   Key points:
   - `Data`: Custom parameters of type `[]byte`, supporting **at most `2` inputs**, occupying `7` or `14` bytes in total;
   - Custom inputs should carry distinguishing business attributes to maximize uniqueness;
   - Regardless of the length of each non-empty `[]byte` argument, it is hashed into a `7`-byte base-36 hash string;
   - `TimestampNano`: 12-byte current nanosecond timestamp;
   - `Sequence`: 3-byte concurrency-safe process sequence number;
   - `RandomString`: Fills the remaining bytes (`3` or `10` bytes):
     - With `1` non-empty custom argument, `10` bytes are filled with random characters;
     - With `2` non-empty custom arguments, `3` bytes are filled with random characters.

:::warning Parameter Count Constraint
Passing **more than `2`** custom `[]byte` slices to `guid.S(data ...[]byte)` will directly trigger a runtime `panic` with error code `gcode.CodeInvalidParameter` (`"too many data parts, it should be no more than 2 parts"`). Always keep the number of arguments to at most `2`; if you need to mix more dimensions, concatenate them into 1 or 2 `[]byte` slices beforehand.
:::

## Benchmark

```text
goos: darwin
goarch: amd64
pkg: github.com/gogf/gf/v2/util/guid
cpu: Intel(R) Core(TM) i7-9750H CPU @ 2.60GHz
Benchmark_S
Benchmark_S-12                2665587           423.8 ns/op
Benchmark_S_Data_1
Benchmark_S_Data_1-12         2027568           568.2 ns/op
Benchmark_S_Data_2
Benchmark_S_Data_2-12         4352824           275.5 ns/op
PASS
```

## Usage Examples

### Example 1: Basic Usage

```go
package main

import (
	"fmt"

	"github.com/gogf/gf/v2/util/guid"
)

func main() {
	fmt.Printf("TraceId: %s\n", guid.S())
}
```

After execution, the output is:

```text
TraceId: oa9sdw03dk0c35q9bdwcnz42p00trwfr
```

### Example 2: Custom Parameters

When generating a `SessionId` that requires strong uniqueness and collision resistance, you can pass client address and request headers as custom inputs (up to `2` slices) to `guid.S`:

```go
package main

import (
	"fmt"

	"github.com/gogf/gf/v2/net/ghttp"
	"github.com/gogf/gf/v2/util/guid"
)

func CreateSessionId(r *ghttp.Request) string {
	var (
		address = r.RemoteAddr
		header  = fmt.Sprintf("%v", r.Header)
	)
	return guid.S([]byte(address), []byte(header))
}
```

As shown above, `SessionId` leverages two distinctive business attributes (`r.RemoteAddr` and `r.Header`) together with `guid.S`'s built-in nanosecond timestamp, concurrency-safe sequence number, and random suffix to produce an efficient, highly unique identifier.
