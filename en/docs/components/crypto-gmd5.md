---
title: "MD5"
url: "https://goframe.org/en/docs/components/crypto-gmd5"
markdown_url: "https://goframe.org/en/docs/components/crypto-gmd5.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Components"
category: "Components / Cryptography"
published: "2024-11-24"
updated: "2026-12-18"
description: "Use the gmd5 component in the GoFrame framework to compute MD5 digests. Built on Go standard library crypto/md5, gmd5 exports 8 functions—Encrypt, MustEncrypt, EncryptBytes, MustEncryptBytes, EncryptString, MustEncryptString, EncryptFile, and MustEncryptFile—returning 32-character lowercase hexadecimal strings for non-security checksums, cache keys, and legacy compatibility."
keywords: ["GoFrame", "GoFrame Framework", "gmd5", "MD5", "MD5 Algorithm", "Hash Algorithm", "Data Digest", "Encrypt", "MustEncrypt", "EncryptBytes", "MustEncryptBytes", "EncryptString", "MustEncryptString", "EncryptFile", "MustEncryptFile", "File Checksum", "crypto"]
---

# MD5

## Basic Introduction

The `gmd5` component provides convenient wrappers for the `MD5` (`Message-Digest Algorithm 5`) digest algorithm on top of Go's standard library `crypto/md5`, generating `128`-bit (`16`-byte) digests formatted as `32`-character lowercase hexadecimal strings.

:::warning Security Warning
`MD5` is cryptographically broken with practical low-cost collision attacks. **Never use `MD5` for password storage, digital signatures, certificate verification, or any security-critical integrity checks.**
- For secure digests and tamper-resistant file verification, prefer [SHA256 Algorithm-gsha256](https://goframe.org/en/docs/components/crypto-gsha256) or [SHA512 Algorithm-gsha512](https://goframe.org/en/docs/components/crypto-gsha512).
- For user password storage, use dedicated password hashing algorithms such as `bcrypt`, `scrypt`, or `Argon2`.
- Use `gmd5` only for **non-security use cases** (e.g., cache key shortening, HTTP `ETag`, quick deduplication) or **legacy system interoperability**.
:::

## Usage

```go
import "github.com/gogf/gf/v2/crypto/gmd5"
```

## API Documentation

[https://pkg.go.dev/github.com/gogf/gf/v2/crypto/gmd5](https://pkg.go.dev/github.com/gogf/gf/v2/crypto/gmd5)

## Exported API Summary

The `gmd5` package exports `8` functions (`4` pairs of error-returning and `Must*` variants), all returning `32`-character lowercase hexadecimal strings:

| Function Signature | Description |
| --- | --- |
| `Encrypt(data any) (encrypt string, err error)` | Computes the `MD5` digest of any Go value `data` (converts via `gconv.Bytes(data)` and calls `EncryptBytes`). |
| `MustEncrypt(data any) string` | Convenience wrapper around `Encrypt` that panics on error. |
| `EncryptBytes(data []byte) (encrypt string, err error)` | Computes the `MD5` digest of a byte slice `data`. |
| `MustEncryptBytes(data []byte) string` | Convenience wrapper around `EncryptBytes` that panics on error. |
| `EncryptString(data string) (encrypt string, err error)` | Computes the `MD5` digest of a string `data` without `gconv` conversion overhead. |
| `MustEncryptString(data string) string` | Convenience wrapper around `EncryptString` that panics on error. |
| `EncryptFile(path string) (encrypt string, err error)` | Streams file contents at `path` into `md5.New()` via `io.Copy`, suitable for large files. |
| `MustEncryptFile(path string) string` | Convenience wrapper around `EncryptFile` that panics if opening or reading the file fails. |

## Usage Examples

### Computing `MD5` Digests for Strings, Byte Slices, and Arbitrary Values

```go
package main

import (
	"fmt"

	"github.com/gogf/gf/v2/crypto/gmd5"
)

type User struct {
	Name string
	Age  int
}

func main() {
	// 1. Arbitrary types (Encrypt / MustEncrypt)
	anyHash, err := gmd5.Encrypt(123456)
	if err != nil {
		panic(err)
	}
	fmt.Println("Encrypt(123456):     ", anyHash)
	// Output:
	// Encrypt(123456):      1427562bb29f88a1161590b76398ab72

	structHash := gmd5.MustEncrypt(&User{Name: "GoFrame", Age: 6})
	fmt.Println("MustEncrypt(struct): ", structHash)

	// 2. Strings (EncryptString / MustEncryptString)
	strHash, err := gmd5.EncryptString("pibigstar")
	if err != nil {
		panic(err)
	}
	fmt.Println("EncryptString:       ", strHash)
	// Output:
	// EncryptString:        d175a1ff66aedde64344785f7f7a3df8
	fmt.Println("MustEncryptString:   ", gmd5.MustEncryptString("pibigstar"))

	// 3. Byte slices (EncryptBytes / MustEncryptBytes)
	bytesHash, err := gmd5.EncryptBytes([]byte("Hello Go Frame"))
	if err != nil {
		panic(err)
	}
	fmt.Println("EncryptBytes:        ", bytesHash)
	// Output:
	// EncryptBytes:         e6e6e1cd41895beebff16d5452dfce12
	fmt.Println("MustEncryptBytes:    ", gmd5.MustEncryptBytes([]byte("Hello Go Frame")))
}
```

### Computing `MD5` Digests for Files

`EncryptFile` and `MustEncryptFile` stream file contents with `io.Copy`, avoiding loading large files into memory at once:

```go
package main

import (
	"fmt"
	"os"
	"path/filepath"

	"github.com/gogf/gf/v2/crypto/gmd5"
)

func main() {
	filePath := filepath.Join(os.TempDir(), "gmd5_demo.txt")
	if err := os.WriteFile(filePath, []byte("Hello Go Frame"), 0o644); err != nil {
		panic(err)
	}
	defer func() { _ = os.Remove(filePath) }()

	// Recommended: handle errors explicitly
	fileHash, err := gmd5.EncryptFile(filePath)
	if err != nil {
		panic(err)
	}
	fmt.Println("EncryptFile:    ", fileHash)
	// Output:
	// EncryptFile:     e6e6e1cd41895beebff16d5452dfce12

	// Convenience helper: panics on error
	fmt.Println("MustEncryptFile:", gmd5.MustEncryptFile(filePath))
}
```

## Important Notes

1. **One-Way Irreversibility**: `MD5` is a one-way digest function and cannot be decrypted back to the original data. Use [AES](https://goframe.org/en/docs/components/crypto-gaes) or [RSA Algorithm-grsa](https://goframe.org/en/docs/components/crypto-grsa) for reversible encryption.
2. **Prefer Typed Helpers**: When your input is already a `string` or `[]byte`, prefer `EncryptString`/`MustEncryptString` or `EncryptBytes`/`MustEncryptBytes` to avoid `gconv.Bytes` conversion overhead.
3. **File Error Handling**: Prefer `EncryptFile` in production business logic so missing-file or permission errors are handled gracefully; reserve `MustEncryptFile` for scripts, initialization, or tests.
4. **Cross-Language Consistency**: `Encrypt(any)` relies on `gconv.Bytes`; for cross-language digest matching, serialize your data canonically into `string` or `[]byte` first.

## Comparison with Other Hash Algorithms

| Algorithm | Component | Output Width | Hex Length | Security | Recommended Scenarios |
| --- | --- | --- | --- | --- | --- |
| **`MD5`** | **`gmd5`** | **`128` bits (`16` bytes)** | **`32` chars** | **Broken (collision attacks)** | **Non-security checksums and legacy compatibility only** |
| `SHA-1` | [SHA1](https://goframe.org/en/docs/components/crypto-gsha1) | `160` bits (`20` bytes) | `40` chars | Practical collisions exist | Legacy compatibility only; not recommended for security |
| `SHA-256` | [SHA256 Algorithm-gsha256](https://goframe.org/en/docs/components/crypto-gsha256) | `256` bits (`32` bytes) | `64` chars | Secure | General-purpose cryptographic hashing and checksums |
| `SHA-512` | [SHA512 Algorithm-gsha512](https://goframe.org/en/docs/components/crypto-gsha512) | `512` bits (`64` bytes) | `128` chars | High security | High-security requirements, large file checksums, and fast 64-bit hashing |
