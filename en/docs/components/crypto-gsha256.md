---
title: "SHA256 Algorithm-gsha256"
url: "https://goframe.org/en/docs/components/crypto-gsha256"
markdown_url: "https://goframe.org/en/docs/components/crypto-gsha256.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Components"
category: "Components / Cryptography"
published: "2026-01-27"
updated: "2026-12-18"
description: "Use the gsha256 component in the GoFrame framework to compute SHA-256 digests. Available since GoFrame v2.9.7 and built on top of Go standard library crypto/sha256, gsha256 exports Encrypt, EncryptFile, and MustEncryptFile for hashing arbitrary Go types and streaming files into 64-character lowercase hexadecimal digest strings, ideal for data integrity verification, file checksums, and content deduplication."
keywords: ["GoFrame", "GoFrame Framework", "gsha256", "SHA256", "SHA-256", "Hash Algorithm", "Data Digest", "Cryptographic Hash", "File Checksum", "Encrypt", "EncryptFile", "MustEncryptFile", "Data Integrity", "Digital Fingerprint", "crypto", "gconv"]
---

# SHA256 Algorithm-gsha256

## Basic Introduction

The `gsha256` component provides a convenient wrapper around the `SHA-256` cryptographic hash algorithm for generating `256`-bit (`32`-byte) digests returned as `64`-character lowercase hexadecimal strings. Available since `GoFrame v2.9.7`, it is built directly on top of Go's standard library `crypto/sha256` package.

### Main Features

1. **Arbitrary Input Types**: `Encrypt(v any)` internally converts strings, byte slices, numbers, structs, and other Go values into `[]byte` via `gconv.Bytes(v)` before computing the `SHA-256` digest.
2. **Streaming File Hashing**: `EncryptFile` and `MustEncryptFile` stream file contents into `sha256.New()` using `io.Copy`, avoiding loading large files into memory at once.
3. **Uniform Hexadecimal Output**: All exported functions return a standard `64`-character lowercase hex-encoded digest string.

### Application Scenarios

1. **Data Integrity Verification**: Detect whether data has been modified during transmission or storage.
2. **File Checksums and Fingerprints**: Generate and verify `SHA-256` checksums for release archives, installers, and attachments.
3. **Content Addressing and Deduplication**: Use `256`-bit collision-resistant digests as unique content fingerprints to avoid duplicate storage.
4. **General Cryptographic Digests**: Satisfy standard security and compliance requirements for hashing data.

## Usage

```go
import "github.com/gogf/gf/v2/crypto/gsha256"
```

## API Documentation

[https://pkg.go.dev/github.com/gogf/gf/v2/crypto/gsha256](https://pkg.go.dev/github.com/gogf/gf/v2/crypto/gsha256)

## Exported API Summary

The `gsha256` package exports exactly three functions:

| Function Signature | Description |
| --- | --- |
| `Encrypt(v any) string` | Computes the `SHA-256` digest of any value `v` after converting it with `gconv.Bytes(v)`, returning a `64`-character lowercase hexadecimal string. |
| `EncryptFile(path string) (encrypt string, err error)` | Streams the file at `path` to compute its `SHA-256` digest; returns an empty string and a wrapped `gerror` error if opening or reading the file fails. |
| `MustEncryptFile(path string) string` | Convenience wrapper around `EncryptFile` that panics if any error occurs; suitable for startup initialization, scripts, or unit tests where failures are fatal. |

## Usage Examples

### Computing `SHA-256` Digests for Arbitrary Types

`Encrypt` accepts `any` and converts it internally with `gconv.Bytes`, allowing you to pass `string`, `[]byte`, numeric values, structs, and more:

```go
package main

import (
	"fmt"

	"github.com/gogf/gf/v2/crypto/gsha256"
)

type User struct {
	Name string
	Age  int
}

func main() {
	// Compute SHA-256 digest of a string (64 lowercase hex characters)
	strHash := gsha256.Encrypt("pibigstar")
	fmt.Println("String SHA-256:", strHash)
	// Output:
	// String SHA-256: b5568f1b35aeb9eb7528336dea6c211a2cdcec1f333d98141b8adf346717907e

	// Compute SHA-256 digest of a byte slice
	bytesHash := gsha256.Encrypt([]byte("Hello Go Frame"))
	fmt.Println("Bytes  SHA-256:", bytesHash)
	// Output:
	// Bytes  SHA-256: 8fd86e81f66886d4ef7007c2df565f7f61dce2000d8b67ac7163be547c3115ef

	// Compute SHA-256 digest of a struct (converted via gconv.Bytes internally)
	userHash := gsha256.Encrypt(&User{Name: "GoFrame", Age: 6})
	fmt.Println("Struct SHA-256:", userHash)
}
```

### Computing `SHA-256` Digests for Files

Both `EncryptFile` and `MustEncryptFile` stream file content directly into the hasher, making them efficient for regular and large files alike:

```go
package main

import (
	"fmt"
	"os"
	"path/filepath"

	"github.com/gogf/gf/v2/crypto/gsha256"
)

func main() {
	filePath := filepath.Join(os.TempDir(), "gsha256_demo.txt")
	if err := os.WriteFile(filePath, []byte("Hello Go Frame"), 0o644); err != nil {
		panic(err)
	}
	defer func() { _ = os.Remove(filePath) }()

	// Recommended: handle errors explicitly
	hash, err := gsha256.EncryptFile(filePath)
	if err != nil {
		panic(err)
	}
	fmt.Println("EncryptFile:    ", hash)
	// Output:
	// EncryptFile:     8fd86e81f66886d4ef7007c2df565f7f61dce2000d8b67ac7163be547c3115ef

	// Convenience helper: panics on error
	mustHash := gsha256.MustEncryptFile(filePath)
	fmt.Println("MustEncryptFile:", mustHash)
}
```

### File Integrity Verification

```go
package main

import (
	"fmt"
	"os"
	"path/filepath"
	"strings"

	"github.com/gogf/gf/v2/crypto/gsha256"
)

func verifyFileChecksum(filePath, expectedChecksum string) (bool, error) {
	actual, err := gsha256.EncryptFile(filePath)
	if err != nil {
		return false, err
	}
	return strings.EqualFold(actual, strings.TrimSpace(expectedChecksum)), nil
}

func main() {
	filePath := filepath.Join(os.TempDir(), "gsha256_verify.dat")
	if err := os.WriteFile(filePath, []byte("Hello Go Frame"), 0o644); err != nil {
		panic(err)
	}
	defer func() { _ = os.Remove(filePath) }()

	ok, err := verifyFileChecksum(
		filePath,
		"8fd86e81f66886d4ef7007c2df565f7f61dce2000d8b67ac7163be547c3115ef",
	)
	if err != nil {
		fmt.Println("Verification failed:", err)
		return
	}
	fmt.Println("Checksum matched:", ok)
	// Output:
	// Checksum matched: true
}
```

### Data Deduplication (Using Hash as Unique Identifier)

```go
package main

import (
	"fmt"

	"github.com/gogf/gf/v2/crypto/gsha256"
)

func main() {
	seen := make(map[string]struct{})
	data := []string{
		"data1",
		"data2",
		"data1", // Duplicate
		"data3",
		"data2", // Duplicate
	}

	var uniqueData []string
	for _, item := range data {
		hash := gsha256.Encrypt(item)
		if _, exists := seen[hash]; !exists {
			seen[hash] = struct{}{}
			uniqueData = append(uniqueData, item)
		}
	}

	fmt.Println("Unique Data:", uniqueData)
	// Output:
	// Unique Data: [data1 data2 data3]
}
```

### When You Need `HMAC-SHA256` Signing or Raw Byte Digests

`gsha256` only exports the three hexadecimal digest functions listed above and does not provide `HMAC` signing or raw `[32]byte` output APIs. When you need `HMAC-SHA256` (for example, `API` request signing) or raw byte digests, use Go's standard library `crypto/hmac` and `crypto/sha256` packages directly:

```go
package main

import (
	"crypto/hmac"
	"crypto/sha256"
	"encoding/hex"
	"fmt"
	"sort"
	"strings"

	"github.com/gogf/gf/v2/util/gconv"
)

func generateHMACSHA256(params map[string]any, secret string) string {
	keys := make([]string, 0, len(params))
	for k := range params {
		keys = append(keys, k)
	}
	sort.Strings(keys)

	parts := make([]string, 0, len(keys))
	for _, k := range keys {
		parts = append(parts, fmt.Sprintf("%s=%s", k, gconv.String(params[k])))
	}
	signString := strings.Join(parts, "&")

	mac := hmac.New(sha256.New, []byte(secret))
	mac.Write([]byte(signString))
	return hex.EncodeToString(mac.Sum(nil))
}

func main() {
	params := map[string]any{
		"user_id":   "12345",
		"timestamp": "1609459200",
		"action":    "get_user_info",
	}
	apiSecret := "my-api-secret-key"

	sig := generateHMACSHA256(params, apiSecret)
	fmt.Println("API Signature:", sig)

	// Use constant-time comparison to prevent timing attacks
	expected := generateHMACSHA256(params, apiSecret)
	if hmac.Equal([]byte(sig), []byte(expected)) {
		fmt.Println("Signature is valid!")
	}
}
```

## Important Notes

1. **One-Way Irreversibility**: `SHA-256` is a one-way cryptographic hash function and cannot be reversed back to the original plaintext. For reversible encryption, use [AES](https://goframe.org/en/docs/components/crypto-gaes) or [RSA Algorithm-grsa](https://goframe.org/en/docs/components/crypto-grsa).
2. **Password Storage**: Do not store user passwords using a single `SHA-256` hash (even with a salt). Use dedicated slow password hashing algorithms such as `bcrypt`, `scrypt`, or `Argon2`.
3. **Struct and Non-Byte Conversion**: Because `Encrypt` relies on `gconv.Bytes(v)` internally, if you require deterministic cross-language or cross-version digests for complex objects, serialize them canonically into explicit `[]byte` or `string` values before calling `gsha256.Encrypt`.
4. **Error Handling vs. Panic**: Prefer `EncryptFile` in production business logic so file-not-found or permission errors are handled gracefully; `MustEncryptFile` panics on any error.
5. **Need Raw Bytes or `HMAC-SHA256`**: `gsha256` only exports `Encrypt`, `EncryptFile`, and `MustEncryptFile`. For raw `[32]byte` digests or `HMAC-SHA256`, use Go's standard library `crypto/sha256` and `crypto/hmac` packages directly.

## Comparison with Other Hash Algorithms

| Algorithm | Component | Output Width | Hex Length | Security | Recommended Scenarios |
| --- | --- | --- | --- | --- | --- |
| `MD5` | [MD5](https://goframe.org/en/docs/components/crypto-gmd5) | `128` bits (`16` bytes) | `32` chars | Broken (collision attacks) | Non-security checksums only |
| `SHA-1` | [SHA1](https://goframe.org/en/docs/components/crypto-gsha1) | `160` bits (`20` bytes) | `40` chars | Practical collisions exist | Legacy compatibility only; not recommended for security |
| **`SHA-256`** | **`gsha256`** | **`256` bits (`32` bytes)** | **`64` chars** | **Secure** | **General-purpose cryptographic hashing and checksums** |
| `SHA-512` | [SHA512 Algorithm-gsha512](https://goframe.org/en/docs/components/crypto-gsha512) | `512` bits (`64` bytes) | `128` chars | High security | High-security requirements, large file checksums, and fast 64-bit hashing |
