---
title: "SHA1"
url: "https://goframe.org/en/docs/components/crypto-gsha1"
markdown_url: "https://goframe.org/en/docs/components/crypto-gsha1.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Components"
category: "Components / Cryptography"
published: "2024-11-24"
updated: "2026-12-18"
description: "Use the gsha1 component in the GoFrame framework to compute SHA-1 digests. Built on Go standard library crypto/sha1, gsha1 exports Encrypt, EncryptFile, and MustEncryptFile for hashing arbitrary Go types and streaming files into 40-character lowercase hexadecimal digest strings for legacy protocol compatibility and non-security checksums, with migration guidance toward SHA-256 and SHA-512."
keywords: ["GoFrame", "GoFrame Framework", "gsha1", "SHA1", "SHA-1", "Hash Algorithm", "Data Digest", "File Checksum", "Encrypt", "EncryptFile", "MustEncryptFile", "Legacy Compatibility", "Digital Fingerprint", "crypto", "gconv"]
---

# SHA1

## Basic Introduction

The `gsha1` component provides convenient wrappers around the `SHA-1` (`Secure Hash Algorithm 1`) digest algorithm on top of Go's standard library `crypto/sha1`, producing `160`-bit (`20`-byte) digests formatted as `40`-character lowercase hexadecimal strings.

:::warning Security Warning
`SHA-1` is vulnerable to practical collision attacks (such as `SHAttered`) and has been deprecated by `NIST` and modern `TLS`/`PKI` standards. **Do not use `SHA-1` for digital signatures, password hashing, or security-critical integrity verification in new projects.**
- For secure digests and tamper-resistant file verification, prefer [SHA256 Algorithm-gsha256](https://goframe.org/en/docs/components/crypto-gsha256) or [SHA512 Algorithm-gsha512](https://goframe.org/en/docs/components/crypto-gsha512).
- For user password storage, use dedicated password hashing algorithms such as `bcrypt`, `scrypt`, or `Argon2`.
- Use `gsha1` only for **legacy protocol compatibility** (such as older webhook signatures or legacy object fingerprints) and **non-security checksums**.
:::

## Usage

```go
import "github.com/gogf/gf/v2/crypto/gsha1"
```

## API Documentation

[https://pkg.go.dev/github.com/gogf/gf/v2/crypto/gsha1](https://pkg.go.dev/github.com/gogf/gf/v2/crypto/gsha1)

## Exported API Summary

The `gsha1` package exports exactly three functions, all returning `40`-character lowercase hexadecimal strings:

| Function Signature | Description |
| --- | --- |
| `Encrypt(v any) string` | Computes the `SHA-1` digest of any value `v` after converting it with `gconv.Bytes(v)`, returning a `40`-character lowercase hexadecimal string. |
| `EncryptFile(path string) (encrypt string, err error)` | Streams file contents at `path` into `sha1.New()` via `io.Copy`; returns an empty string and a wrapped `gerror` error if opening or reading fails. |
| `MustEncryptFile(path string) string` | Convenience wrapper around `EncryptFile` that panics on error; suitable for scripts, initialization, or unit tests. |

## Usage Examples

### Computing `SHA-1` Digests for Arbitrary Types

```go
package main

import (
	"fmt"

	"github.com/gogf/gf/v2/crypto/gsha1"
)

type User struct {
	Name string
	Age  int
}

func main() {
	// Compute SHA-1 digest of a string (40 lowercase hex characters)
	strHash := gsha1.Encrypt("pibigstar")
	fmt.Println("String SHA-1:", strHash)
	// Output:
	// String SHA-1: 5b4c1c2a08ca85ddd031ef8627414f4cb2620b41

	// Compute SHA-1 digest of a byte slice
	bytesHash := gsha1.Encrypt([]byte("Hello Go Frame"))
	fmt.Println("Bytes  SHA-1:", bytesHash)
	// Output:
	// Bytes  SHA-1: 8b05d3ba24b8d2374b8f5149d9f3fbada14ea984

	// Compute SHA-1 digest of a struct (converted via gconv.Bytes internally)
	structHash := gsha1.Encrypt(&User{Name: "GoFrame", Age: 6})
	fmt.Println("Struct SHA-1:", structHash)
}
```

### Computing `SHA-1` Digests for Files

Both `EncryptFile` and `MustEncryptFile` stream file contents with `io.Copy`, making them suitable for regular and large files:

```go
package main

import (
	"fmt"
	"os"
	"path/filepath"

	"github.com/gogf/gf/v2/crypto/gsha1"
)

func main() {
	filePath := filepath.Join(os.TempDir(), "gsha1_demo.txt")
	if err := os.WriteFile(filePath, []byte("Hello Go Frame"), 0o644); err != nil {
		panic(err)
	}
	defer func() { _ = os.Remove(filePath) }()

	// Recommended: handle errors explicitly
	fileHash, err := gsha1.EncryptFile(filePath)
	if err != nil {
		panic(err)
	}
	fmt.Println("EncryptFile:    ", fileHash)
	// Output:
	// EncryptFile:     8b05d3ba24b8d2374b8f5149d9f3fbada14ea984

	// Convenience helper: panics on error
	fmt.Println("MustEncryptFile:", gsha1.MustEncryptFile(filePath))
}
```

## Important Notes

1. **One-Way Irreversibility**: `SHA-1` is a one-way digest function and cannot be reversed back to plaintext. For reversible encryption, use [AES](https://goframe.org/en/docs/components/crypto-gaes) or [RSA Algorithm-grsa](https://goframe.org/en/docs/components/crypto-grsa).
2. **Migrate to Stronger Algorithms**: Unless legacy interoperability strictly requires `SHA-1`, use [SHA256 Algorithm-gsha256](https://goframe.org/en/docs/components/crypto-gsha256) or [SHA512 Algorithm-gsha512](https://goframe.org/en/docs/components/crypto-gsha512) for all new projects.
3. **Struct and Non-Byte Inputs**: Because `Encrypt(v any)` relies on `gconv.Bytes(v)` internally, serialize complex objects canonically into explicit `[]byte` or `string` values when cross-language determinism is required.
4. **Error Handling**: Prefer `EncryptFile` in production business logic so missing-file or permission errors are handled gracefully rather than panicking via `MustEncryptFile`.

## Comparison with Other Hash Algorithms

| Algorithm | Component | Output Width | Hex Length | Security | Recommended Scenarios |
| --- | --- | --- | --- | --- | --- |
| `MD5` | [MD5](https://goframe.org/en/docs/components/crypto-gmd5) | `128` bits (`16` bytes) | `32` chars | Broken (collision attacks) | Non-security checksums only |
| **`SHA-1`** | **`gsha1`** | **`160` bits (`20` bytes)** | **`40` chars** | **Practical collisions exist** | **Legacy compatibility only; not recommended for security** |
| `SHA-256` | [SHA256 Algorithm-gsha256](https://goframe.org/en/docs/components/crypto-gsha256) | `256` bits (`32` bytes) | `64` chars | Secure | General-purpose cryptographic hashing and checksums |
| `SHA-512` | [SHA512 Algorithm-gsha512](https://goframe.org/en/docs/components/crypto-gsha512) | `512` bits (`64` bytes) | `128` chars | High security | High-security requirements, large file checksums, and fast 64-bit hashing |
