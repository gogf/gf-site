---
title: "CRC32"
url: "https://goframe.org/en/docs/components/crypto-gcrc32"
markdown_url: "https://goframe.org/en/docs/components/crypto-gcrc32.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Components"
category: "Components / Cryptography"
published: "2024-11-24"
updated: "2026-12-18"
description: "Use the gcrc32 component in the GoFrame framework to compute CRC32 cyclic redundancy checksums using the IEEE polynomial. Built on Go standard library hash/crc32.ChecksumIEEE, gcrc32 exports Encrypt(v any) uint32 to hash arbitrary Go values into 32-bit unsigned checksums for accidental corruption detection, hash sharding, and fast non-cryptographic fingerprinting."
keywords: ["GoFrame", "GoFrame Framework", "gcrc32", "CRC32", "CRC-32", "IEEE", "ChecksumIEEE", "Cyclic Redundancy Check", "Data Checksum", "Checksum", "Encrypt", "Hash Sharding", "Corruption Detection", "crypto", "gconv"]
---

# CRC32

## Basic Introduction

The `gcrc32` component provides a lightweight wrapper for `CRC32` (Cyclic Redundancy Check) computation using the `IEEE` polynomial. Built directly on Go's standard library `hash/crc32.ChecksumIEEE`, it converts arbitrary Go values into `[]byte` and returns a `uint32` checksum.

### Main Features

1. **Arbitrary Input Types**: `Encrypt(v any)` internally converts strings, byte slices, numbers, or structs via `gconv.Bytes(v)` before computing the checksum.
2. **Standard `IEEE` Polynomial**: Uses the standard `IEEE 802.3` (`0xedb88320`) polynomial compatible with `gzip`, `zip`, `PNG`, and common network protocols.
3. **High Performance**: Produces a `32`-bit unsigned integer (`uint32`) with minimal CPU overhead, ideal for high-frequency checks and sharding.

### Application Scenarios

1. **Accidental Corruption Detection**: Quickly verify that network frames, cache entries, or data blocks were not accidentally corrupted during storage or transfer.
2. **Sharding and Partition Routing**: Map keys to buckets or shards using fast modulo hashing over `uint32`.
3. **Lightweight Change Detection**: Quickly detect whether internal non-adversarial payloads or configs have changed.

## Usage

```go
import "github.com/gogf/gf/v2/crypto/gcrc32"
```

## API Documentation

[https://pkg.go.dev/github.com/gogf/gf/v2/crypto/gcrc32](https://pkg.go.dev/github.com/gogf/gf/v2/crypto/gcrc32)

## Exported API Summary

The `gcrc32` package exports a single function:

| Function Signature | Description |
| --- | --- |
| `Encrypt(v any) uint32` | Converts any value `v` to bytes using `gconv.Bytes(v)` and returns its `IEEE` `CRC32` checksum via `crc32.ChecksumIEEE`. |

## Usage Examples

### Computing `CRC32` Checksums for Arbitrary Types

```go
package main

import (
	"fmt"

	"github.com/gogf/gf/v2/crypto/gcrc32"
)

func main() {
	// Strings and equivalent byte slices produce identical checksums
	sum1 := gcrc32.Encrypt("pibigstar")
	sum2 := gcrc32.Encrypt([]byte("pibigstar"))
	fmt.Printf("Decimal: %d, Hex: %08x, Equal: %v\n", sum1, sum1, sum1 == sum2)
	// Output:
	// Decimal: 693191136, Hex: 295141e0, Equal: true

	// Numeric values are also supported (converted via gconv.Bytes internally)
	numSum := gcrc32.Encrypt(123456)
	fmt.Printf("Number CRC32: %d (%08x)\n", numSum, numSum)
}
```

### Shard Routing and Basic Integrity Check

```go
package main

import (
	"fmt"

	"github.com/gogf/gf/v2/crypto/gcrc32"
)

func pickShard(key string, totalShards uint32) uint32 {
	return gcrc32.Encrypt(key) % totalShards
}

func main() {
	// 1. Route user keys across 16 shards
	for _, uid := range []string{"user:1001", "user:1002", "user:1003"} {
		fmt.Printf("%s -> shard %d\n", uid, pickShard(uid, 16))
	}

	// 2. Simple payload checksum comparison
	payload := []byte("event-payload-v1")
	checksum := gcrc32.Encrypt(payload)
	fmt.Println("Payload intact:", gcrc32.Encrypt(payload) == checksum)
}
```

## Important Notes

:::warning Non-Cryptographic Algorithm — Do Not Use for Security
Although `gcrc32` resides under `crypto/` and its function is named `Encrypt`, `CRC32` is **neither an encryption algorithm nor a cryptographic hash function**. Collisions are trivial to craft. **Never use `CRC32` for passwords, signatures, or tamper-resistant integrity checks**; use [SHA256 Algorithm-gsha256](https://goframe.org/en/docs/components/crypto-gsha256) or [SHA512 Algorithm-gsha512](https://goframe.org/en/docs/components/crypto-gsha512) for security-sensitive digests.
:::

1. **Large Files or Alternative Polynomials**: `gcrc32.Encrypt` converts its argument to `[]byte` in memory. For streaming large files or using other polynomials like `Castagnoli` (`CRC32C`), use Go's standard library `hash/crc32` (`crc32.NewIEEE()`, `crc32.MakeTable(crc32.Castagnoli)`) together with `io.Copy`.
2. **Cross-Language Consistency**: Because `Encrypt` relies on `gconv.Bytes(v)`, pass explicit `[]byte` or `string` inputs whenever checksums must match external systems or languages.
