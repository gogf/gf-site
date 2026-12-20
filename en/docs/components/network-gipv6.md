---
title: "IPv6"
url: "https://goframe.org/en/docs/components/network-gipv6"
markdown_url: "https://goframe.org/en/docs/components/network-gipv6.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Components"
category: "Components / Networking"
published: "2026-12-18"
updated: "2026-12-18"
description: "Guide to the lightweight net/gipv6 IPv6 address utility package in GoFrame, covering Validate(ip string) bool for validating full 8-group hexadecimal IPv6 addresses as well as zero-compressed IPv6 formats, along with format boundary notes and complete Go examples."
keywords: ["GoFrame", "GoFrame framework", "gipv6", "IPv6", "IPv6 validation", "Validate", "address validation", "compressed IPv6", "standard IPv6", "network component", "network utility", "IP verification", "regex validation", "Go language", "net"]
---

# IPv6

## Introduction

`gipv6` is a lightweight `IPv6` address utility package providing `Validate` to quickly verify whether a string is a valid `IPv6` address in either full 8-group hexadecimal notation or zero-compressed (`::`) notation.

**Usage**:

```go
import "github.com/gogf/gf/v2/net/gipv6"
```

**API Documentation**:

[https://pkg.go.dev/github.com/gogf/gf/v2/net/gipv6](https://pkg.go.dev/github.com/gogf/gf/v2/net/gipv6)

## API Reference

### `Validate`

```go
func Validate(ip string) bool
```

- **Description**: Checks via regular expression whether `ip` is a valid `IPv6` address.
- **Supported Formats**:
  - **Full 8-group hexadecimal notation**: 1 to 4 hex digits per group (case-insensitive), e.g., `2001:0db8:85a3:0000:0000:8a2e:0370:7334`, `FE80:0000:0000:0000:0202:B3FF:FE1E:8329`.
  - **Leading zero compression**: Starting with `::`, e.g., `::` (unspecified address), `::1` (loopback), `::ffff:0:1`.
  - **Middle zero compression**: A single `::` collapsing consecutive zero groups, e.g., `2001:db8::1`, `2001:db8:85a3::8a2e:370:7334`.
  - **Trailing zero compression**: Ending with `::`, e.g., `fe80::`, `2001:db8::`.

:::note Format Boundaries
`gipv6.Validate` validates pure hexadecimal-group `IPv6` strings and returns `false` for:

- `IPv4` addresses (e.g., `192.168.1.1`) or dotted-quad `IPv4`-mapped `IPv6` notation (e.g., `::ffff:192.0.2.1`);
- Addresses with multiple `::` compressions, more than 8 groups, or non-hexadecimal characters;
- `CIDR` notation (e.g., `2001:db8::1/64`), zone identifiers (`Zone ID`, e.g., `fe80::1%eth0`), or bracketed host-port strings (e.g., `[::1]:8080`).

If you need to parse addresses with zone identifiers or dotted-quad `IPv4`-mapped `IPv6` notation, use Go's standard library `net/netip.ParseAddr`.
:::

## Example

```go
package main

import (
	"fmt"

	"github.com/gogf/gf/v2/net/gipv6"
)

func main() {
	cases := []string{
		// Standard full notation
		"2001:0db8:85a3:0000:0000:8a2e:0370:7334",
		"FE80:0000:0000:0000:0202:B3FF:FE1E:8329",
		// Zero-compressed notations
		"::",
		"::1",
		"2001:db8::1",
		"fe80::",
		// Invalid or non-pure IPv6 formats
		"192.168.1.1",
		"2001:db8::1::2",
		"2001:db8::1/64",
		"fe80::1%eth0",
		"[::1]:8080",
	}

	for _, ip := range cases {
		fmt.Printf("%-42s -> %v\n", ip, gipv6.Validate(ip))
	}
}
```

Output:

```text
2001:0db8:85a3:0000:0000:8a2e:0370:7334    -> true
FE80:0000:0000:0000:0202:B3FF:FE1E:8329    -> true
::                                         -> true
::1                                        -> true
2001:db8::1                                -> true
fe80::                                     -> true
192.168.1.1                                -> false
2001:db8::1::2                             -> false
2001:db8::1/64                             -> false
fe80::1%eth0                               -> false
[::1]:8080                                 -> false
```

## Related Components

- [IPv4](https://goframe.org/en/docs/components/network-gipv4)
- [TCP](https://goframe.org/en/docs/components/network-gtcp)
- [UDP](https://goframe.org/en/docs/components/network-gudp)
