---
title: "IPv4"
url: "https://goframe.org/en/docs/components/network-gipv4"
markdown_url: "https://goframe.org/en/docs/components/network-gipv4.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Components"
category: "Components / Networking"
published: "2026-12-18"
updated: "2026-12-18"
description: "Complete reference for the net/gipv4 package in GoFrame, covering IPv4 address validation and parsing (Validate, ParseAddress, GetSegment), big-endian and little-endian uint32 conversions (IpToLongBigEndian, LongToIpBigEndian, IpToLongLittleEndian, LongToIpLittleEndian, plus deprecated Ip2long and Long2ip), local and intranet IP detection (GetIpArray, GetIntranetIp, MustGetIntranetIp, GetIntranetIpArray, IsIntranet), DNS forward and reverse lookups, and host MAC address retrieval."
keywords: ["GoFrame", "GoFrame framework", "gipv4", "IPv4", "network utilities", "Validate", "ParseAddress", "GetSegment", "IpToLongBigEndian", "LongToIpBigEndian", "IpToLongLittleEndian", "LongToIpLittleEndian", "GetIntranetIp", "IsIntranet", "DNS lookup", "MAC address", "Ip2long"]
---

# IPv4

## Introduction

The `gipv4` component provides lightweight, practical utilities for handling `IPv4` addresses, covering address validation and parsing, big-endian and little-endian integer conversions, local and intranet `IP` detection, `DNS` forward/reverse lookups, and host `MAC` address retrieval.

**Usage**:

```go
import "github.com/gogf/gf/v2/net/gipv4"
```

**API Documentation**:

[https://pkg.go.dev/github.com/gogf/gf/v2/net/gipv4](https://pkg.go.dev/github.com/gogf/gf/v2/net/gipv4)

## Validation & Parsing

| Signature | Description |
| --- | --- |
| `Validate(ip string) bool` | Reports whether `ip` is a valid `IPv4` address (uses `net.ParseIP` and verifies `To4() != nil`; returns `false` for `IPv6` addresses). |
| `ParseAddress(address string) (string, int)` | Splits a `host:port` string into its host and integer port (e.g., `"192.168.1.1:80"` -> `"192.168.1.1", 80`). Returns `("", 0)` if splitting or port parsing fails. |
| `GetSegment(ip string) string` | Returns the first three octets of a valid `IPv4` address (e.g., `"192.168.2.102"` -> `"192.168.2"`), or `""` if invalid. |

### Example

```go
package main

import (
	"fmt"

	"github.com/gogf/gf/v2/net/gipv4"
)

func main() {
	fmt.Println("Validate 192.168.1.1:", gipv4.Validate("192.168.1.1"))
	fmt.Println("Validate 256.0.0.1:", gipv4.Validate("256.0.0.1"))
	fmt.Println("Validate ::1:", gipv4.Validate("::1"))

	host, port := gipv4.ParseAddress("192.168.1.1:8080")
	fmt.Printf("ParseAddress: host=%s, port=%d\n", host, port)

	fmt.Println("GetSegment:", gipv4.GetSegment("192.168.2.102"))
}
```

Output:

```text
Validate 192.168.1.1: true
Validate 256.0.0.1: false
Validate ::1: false
ParseAddress: host=192.168.1.1, port=8080
GetSegment: 192.168.2
```

## Big-Endian & Little-Endian Integer Conversion

`gipv4` converts between dotted-decimal `IPv4` strings and `uint32` integers in either big-endian (network byte order) or little-endian order—useful for compact database storage, range comparisons, and binary protocols:

| Signature | Status | Description |
| --- | --- | --- |
| `IpToLongBigEndian(ip string) uint32` | Recommended | Converts an `IPv4` string to a **big-endian** `uint32`. Safely returns `0` for invalid strings or `IPv6` addresses. |
| `LongToIpBigEndian(long uint32) string` | Recommended | Converts a **big-endian** `uint32` back to an `IPv4` string. |
| `IpToLongLittleEndian(ip string) uint32` | Recommended | Converts an `IPv4` string to a **little-endian** `uint32`. Safely returns `0` for invalid strings or `IPv6` addresses. |
| `LongToIpLittleEndian(long uint32) string` | Recommended | Converts a **little-endian** `uint32` back to an `IPv4` string. |
| `Ip2long(ip string) uint32` | **Deprecated** | Wrapper around `IpToLongBigEndian`; use `IpToLongBigEndian` instead. |
| `Long2ip(long uint32) string` | **Deprecated** | Wrapper around `LongToIpBigEndian`; use `LongToIpBigEndian` instead. |

:::warning Deprecated Functions
`gipv4.Ip2long` and `gipv4.Long2ip` are **Deprecated**. New code should explicitly use `IpToLongBigEndian` / `LongToIpBigEndian` (or `IpToLongLittleEndian` / `LongToIpLittleEndian` when little-endian order is required) to make byte order unambiguous.
:::

### Example

```go
package main

import (
	"fmt"

	"github.com/gogf/gf/v2/net/gipv4"
)

func main() {
	ip := "192.168.1.1"

	big := gipv4.IpToLongBigEndian(ip)
	fmt.Println("BigEndian uint32:", big)
	fmt.Println("BigEndian back:", gipv4.LongToIpBigEndian(big))

	little := gipv4.IpToLongLittleEndian(ip)
	fmt.Println("LittleEndian uint32:", little)
	fmt.Println("LittleEndian back:", gipv4.LongToIpLittleEndian(little))

	// Non-IPv4 inputs (including IPv6 or malformed strings) safely return 0
	fmt.Println("IPv6 to long:", gipv4.IpToLongBigEndian("2001:db8::1"))
}
```

Output:

```text
BigEndian uint32: 3232235777
BigEndian back: 192.168.1.1
LittleEndian uint32: 16885952
LittleEndian back: 192.168.1.1
IPv6 to long: 0
```

## Local Host & Intranet `IP` Detection

| Signature | Description |
| --- | --- |
| `GetIpArray() (ips []string, err error)` | Returns all non-loopback `IPv4` addresses configured on the current host (both private and public). |
| `GetIntranetIp() (ip string, err error)` | Returns the first intranet `IPv4` address of the current machine (via `GetIntranetIpArray()`), or returns `"no intranet ip found"` if none exists. |
| `MustGetIntranetIp() string` | Same as `GetIntranetIp()`, but panics if an error occurs. |
| `GetIntranetIpArray() (ips []string, err error)` | Returns all intranet `IPv4` addresses on active (`FlagUp`), non-loopback (`FlagLoopback == 0`) interfaces, skipping interfaces prefixed with `w-` (warden bridges). |
| `IsIntranet(ip string) bool` | Reports whether `ip` is an intranet (private) or loopback address. |

### `IsIntranet` Address Ranges

`IsIntranet` parses `ip` via the Go standard library `net/netip.ParseAddr` and returns `addr.IsPrivate() || addr.IsLoopback()`, matching:

| Category | CIDR / Range | Examples |
| --- | --- | --- |
| `IPv4` Class A Private | `10.0.0.0/8` (`10.0.0.0` - `10.255.255.255`) | `10.0.0.1` |
| `IPv4` Class B Private | `172.16.0.0/12` (`172.16.0.0` - `172.31.255.255`) | `172.16.0.1` |
| `IPv4` Class C Private | `192.168.0.0/16` (`192.168.0.0` - `192.168.255.255`) | `192.168.1.100` |
| Loopback | `127.0.0.0/8`, `::1` | `127.0.0.1`, `::1` |
| `IPv6` Unique Local Address (`ULA`) | `fc00::/7` | `fc00::1`, `fd00::1` |

:::note Edge Cases
Public addresses (e.g., `8.8.8.8`), `IPv6` link-local addresses (e.g., `fe80::1`), `CIDR` strings (e.g., `10.0.0.1/24`), and invalid or empty strings all return `false`.
:::

### Example

```go
package main

import (
	"fmt"

	"github.com/gogf/gf/v2/net/gipv4"
)

func main() {
	// Check whether addresses are intranet/loopback
	for _, ip := range []string{"10.0.0.1", "172.16.0.1", "192.168.1.1", "127.0.0.1", "8.8.8.8"} {
		fmt.Printf("IsIntranet(%s) = %v\n", ip, gipv4.IsIntranet(ip))
	}

	// Get all non-loopback IPv4 addresses on current host
	ips, err := gipv4.GetIpArray()
	if err != nil {
		panic(err)
	}
	fmt.Println("Host IPv4s:", ips)

	// Get the first intranet IPv4 address
	intranetIP, err := gipv4.GetIntranetIp()
	if err != nil {
		fmt.Println("GetIntranetIp err:", err)
	} else {
		fmt.Println("First Intranet IP:", intranetIP)
	}
}
```

Sample output (host addresses vary by machine):

```text
IsIntranet(10.0.0.1) = true
IsIntranet(172.16.0.1) = true
IsIntranet(192.168.1.1) = true
IsIntranet(127.0.0.1) = true
IsIntranet(8.8.8.8) = false
Host IPv4s: [192.168.1.100]
First Intranet IP: 192.168.1.100
```

## `DNS` Lookup & Reverse Lookup

| Signature | Description |
| --- | --- |
| `GetHostByName(hostname string) (string, error)` | Resolves `hostname` via `net.LookupIP` and returns the first `IPv4` address (or `"", nil` if DNS succeeds with no `IPv4` record). |
| `GetHostsByName(hostname string) ([]string, error)` | Resolves `hostname` via `net.LookupIP` and returns all `IPv4` addresses. |
| `GetNameByAddr(ipAddress string) (string, error)` | Performs reverse `DNS` lookup via `net.LookupAddr` and returns the first hostname with any trailing `"."` trimmed. |

### Example

```go
package main

import (
	"fmt"

	"github.com/gogf/gf/v2/net/gipv4"
)

func main() {
	ip, err := gipv4.GetHostByName("localhost")
	if err != nil {
		panic(err)
	}
	fmt.Println("GetHostByName(localhost):", ip)

	ips, err := gipv4.GetHostsByName("localhost")
	if err != nil {
		panic(err)
	}
	fmt.Println("GetHostsByName(localhost):", ips)

	name, err := gipv4.GetNameByAddr("127.0.0.1")
	if err != nil {
		fmt.Println("GetNameByAddr err:", err)
	} else {
		fmt.Println("GetNameByAddr(127.0.0.1):", name)
	}
}
```

Sample output (reverse lookup depends on local `hosts` / `DNS` configuration):

```text
GetHostByName(localhost): 127.0.0.1
GetHostsByName(localhost): [127.0.0.1]
GetNameByAddr(127.0.0.1): localhost
```

## Network Interface `MAC` Address Retrieval

| Signature | Description |
| --- | --- |
| `GetMac() (mac string, err error)` | Returns the first non-empty hardware `MAC` address on the current host (or `"", nil` if none is available). |
| `GetMacArray() (macs []string, err error)` | Iterates `net.Interfaces()` and returns all non-empty hardware `MAC` addresses on the current host. |

### Example

```go
package main

import (
	"fmt"

	"github.com/gogf/gf/v2/net/gipv4"
)

func main() {
	mac, err := gipv4.GetMac()
	if err != nil {
		panic(err)
	}
	fmt.Println("First MAC:", mac)

	macs, err := gipv4.GetMacArray()
	if err != nil {
		panic(err)
	}
	fmt.Println("MAC count:", len(macs))
}
```

## Related Components

- [IPv6](https://goframe.org/en/docs/components/network-gipv6)
- [TCP](https://goframe.org/en/docs/components/network-gtcp)
- [UDP](https://goframe.org/en/docs/components/network-gudp)
