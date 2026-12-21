---
title: "AES"
url: "https://goframe.org/en/docs/components/crypto-gaes"
markdown_url: "https://goframe.org/en/docs/components/crypto-gaes.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Components"
category: "Components / Cryptography"
published: "2024-11-24"
updated: "2026-12-21"
description: "Use the gaes component in the GoFrame framework for AES symmetric encryption and decryption. Built on Go standard library crypto/aes and crypto/cipher, gaes supports AES-128/192/256 key lengths, CBC mode with PKCS#7 padding, CFB mode with ZeroPadding, standalone PKCS#5/PKCS#7/Zero padding utilities, and production best practices for random IVs and Base64 encoding."
keywords: ["GoFrame", "GoFrame Framework", "AES Algorithm", "Symmetric Encryption", "Encryption and Decryption", "gaes", "EncryptCBC", "DecryptCBC", "EncryptCFB", "DecryptCFB", "PKCS7Padding", "PKCS5Padding", "ZeroPadding", "IVDefaultValue", "Base64", "crypto"]
---

# AES

## Basic Introduction

The `gaes` component provides a convenient wrapper around the `AES` (`Advanced Encryption Standard`) symmetric encryption algorithm. Built on top of Go's standard library `crypto/aes` and `crypto/cipher` packages, it supports `CBC` and `CFB` cipher modes along with commonly used padding helper functions.

### Main Features

1. **Supports `AES-128` / `AES-192` / `AES-256`**: Automatically selects the corresponding `AES` key strength based on key length (`16`, `24`, or `32` bytes).
2. **Ready-to-Use `CBC` and `CFB` Modes**: `Encrypt` / `Decrypt` act as aliases for `EncryptCBC` / `DecryptCBC` with automatic `PKCS#7` padding and unpadding; `CFB` mode handles `ZeroPadding` and `ZeroUnPadding` automatically.
3. **Optional `IV` Parameter**: Accepts a custom `16`-byte initialization vector `iv`, falling back to `IVDefaultValue` when omitted.
4. **Standalone Padding Helpers**: Exports `PKCS5Padding` / `PKCS5UnPadding`, `PKCS7Padding` / `PKCS7UnPadding`, and `ZeroPadding` / `ZeroUnPadding` for custom encryption workflows.

## Usage

```go
import "github.com/gogf/gf/v2/crypto/gaes"
```

## API Documentation

[https://pkg.go.dev/github.com/gogf/gf/v2/crypto/gaes](https://pkg.go.dev/github.com/gogf/gf/v2/crypto/gaes)

## Constants and Exported API Summary

### Exported Constants

| Constant | Value | Description |
| --- | --- | --- |
| `IVDefaultValue` | `"I Love Go Frame!"` | Default `16`-byte initialization vector used when no custom `iv` is passed. |

### Encryption and Decryption Functions

| Function Signature | Description |
| --- | --- |
| `Encrypt(plainText []byte, key []byte, iv ...[]byte) ([]byte, error)` | Alias for `EncryptCBC`; encrypts using `CBC` mode with `PKCS#7` padding. |
| `Decrypt(cipherText []byte, key []byte, iv ...[]byte) ([]byte, error)` | Alias for `DecryptCBC`; decrypts using `CBC` mode and removes `PKCS#7` padding. |
| `EncryptCBC(plainText []byte, key []byte, iv ...[]byte) ([]byte, error)` | Encrypts using `AES-CBC` with automatic `PKCS#7` padding (`16`-byte block size). |
| `DecryptCBC(cipherText []byte, key []byte, iv ...[]byte) ([]byte, error)` | Decrypts `AES-CBC` ciphertext and strips `PKCS#7` padding; returns an error if ciphertext is shorter than `16` bytes or not a multiple of `16`. |
| `EncryptCFB(plainText []byte, key []byte, padding *int, iv ...[]byte) ([]byte, error)` | Encrypts using `AES-CFB`, applies `ZeroPadding`, and writes the padded byte count into `*padding` (`padding` must be non-nil). |
| `DecryptCFB(cipherText []byte, key []byte, unPadding int, iv ...[]byte) ([]byte, error)` | Decrypts `AES-CFB` ciphertext and strips `unPadding` trailing bytes via `ZeroUnPadding` (since `v2.10.7`, returns `gcode.CodeInvalidParameter` if `unPadding < 0` or exceeds the plaintext length). |

### Padding Helper Functions

| Function Signature | Description |
| --- | --- |
| `PKCS5Padding(src []byte, blockSize ...int) []byte` | Applies `PKCS#5` padding with an optional `blockSize` defaulting to `8` (delegates to `PKCS7Padding`). |
| `PKCS5UnPadding(src []byte, blockSize ...int) ([]byte, error)` | Removes `PKCS#5` padding with an optional `blockSize` defaulting to `8` (delegates to `PKCS7UnPadding`). |
| `PKCS7Padding(src []byte, blockSize int) []byte` | Pads `src` using `PKCS#7` to a multiple of `blockSize` (since `v2.10.7`, always returns a newly allocated slice without mutating the caller's backing array). |
| `PKCS7UnPadding(src []byte, blockSize int) ([]byte, error)` | Validates and removes `PKCS#7` padding, returning an error if padding is invalid. |
| `ZeroPadding(cipherText []byte, blockSize int) ([]byte, int)` | Pads input with `0x00` bytes to a multiple of `blockSize`, returning a newly allocated padded slice and the pad byte count (since `v2.10.7`, does not mutate the caller's backing array). |
| `ZeroUnPadding(plaintext []byte, unPadding int) []byte` | Trims `unPadding` bytes from the end of `plaintext` (since `v2.10.7`, safely returns `nil` when `unPadding < 0` or `unPadding > len(plaintext)`). |

### Key and `IV` Length Requirements

| Parameter | Required Length | Notes |
| --- | --- | --- |
| `key` | **`16`, `24`, or `32` bytes** | Corresponds to `AES-128` (`128`-bit), `AES-192` (`192`-bit), and `AES-256` (`256`-bit). Note: source comments say `16/24/32 bit length`, which actually means **bytes** (`len(key)` must be `16`, `24`, or `32`). |
| `iv` | **`16` bytes** (`aes.BlockSize`) | Optional; when explicitly provided, its length **must be exactly `16` bytes**, otherwise Go's `cipher.NewCBCEncrypter` / `cipher.NewCFBEncrypter` will `panic`. |

## Usage Examples

### `CBC` Mode with Random `IV` and `Base64` Encoding

In production, generate a fresh `16`-byte cryptographically random `IV` for every encryption, prepend the `IV` to the ciphertext, and encode the combined payload with `Base64` for text storage or transport:

```go
package main

import (
	"crypto/aes"
	"crypto/rand"
	"encoding/base64"
	"fmt"
	"io"

	"github.com/gogf/gf/v2/crypto/gaes"
)

func main() {
	// AES-256 requires a 32-byte key (16 bytes for AES-128, 24 bytes for AES-192)
	key := []byte("0123456789abcdef0123456789abcdef")
	plainText := []byte("Hello, GoFrame AES-CBC!")

	// 1. Generate a cryptographically secure random 16-byte IV
	iv := make([]byte, aes.BlockSize)
	if _, err := io.ReadFull(rand.Reader, iv); err != nil {
		panic(err)
	}

	// 2. Encrypt using CBC mode (gaes.Encrypt is an alias for gaes.EncryptCBC)
	cipherText, err := gaes.EncryptCBC(plainText, key, iv)
	if err != nil {
		panic(err)
	}

	// 3. Prepend IV to ciphertext and Base64-encode for storage or network transport
	payload := append(iv, cipherText...)
	encoded := base64.StdEncoding.EncodeToString(payload)
	fmt.Println("Encoded (Base64):", encoded)

	// 4. Base64-decode first, then split out the leading 16-byte IV and ciphertext
	raw, err := base64.StdEncoding.DecodeString(encoded)
	if err != nil {
		panic(err)
	}
	decodedIV, decodedCipher := raw[:aes.BlockSize], raw[aes.BlockSize:]

	decrypted, err := gaes.DecryptCBC(decodedCipher, key, decodedIV)
	if err != nil {
		panic(err)
	}
	fmt.Println("Decrypted:", string(decrypted))
	// Output:
	// Decrypted: Hello, GoFrame AES-CBC!
}
```

### `CFB` Mode Encryption/Decryption

`EncryptCFB` internally applies `ZeroPadding` and records the number of pad bytes via the `padding` pointer; pass that exact `padding` value to `DecryptCFB` to restore the original plaintext:

```go
package main

import (
	"encoding/hex"
	"fmt"

	"github.com/gogf/gf/v2/crypto/gaes"
)

func main() {
	key := []byte("1234567890123456") // 16 bytes (AES-128)
	iv := []byte("abcdef1234567890")  // 16-byte custom IV
	plainText := []byte("Hello, GoFrame AES-CFB!")

	var padding int
	cipherText, err := gaes.EncryptCFB(plainText, key, &padding, iv)
	if err != nil {
		panic(err)
	}
	fmt.Printf("CFB Cipher (Hex): %s (padding=%d)\n", hex.EncodeToString(cipherText), padding)

	decrypted, err := gaes.DecryptCFB(cipherText, key, padding, iv)
	if err != nil {
		panic(err)
	}
	fmt.Println("CFB Decrypted:", string(decrypted))
	// Output:
	// CFB Decrypted: Hello, GoFrame AES-CFB!
}
```

### Using Padding Helper Functions

```go
package main

import (
	"crypto/aes"
	"fmt"

	"github.com/gogf/gf/v2/crypto/gaes"
)

func main() {
	src := []byte("GoFrame")

	// PKCS#7 padding and unpadding (AES block size: 16 bytes)
	padded7 := gaes.PKCS7Padding(src, aes.BlockSize)
	unpadded7, err := gaes.PKCS7UnPadding(padded7, aes.BlockSize)
	if err != nil {
		panic(err)
	}
	fmt.Printf("PKCS#7: padded len=%d, restored=%q\n", len(padded7), unpadded7)

	// PKCS#5 padding and unpadding (default block size: 8 bytes; custom blockSize optional)
	padded5 := gaes.PKCS5Padding(src)
	unpadded5, err := gaes.PKCS5UnPadding(padded5)
	if err != nil {
		panic(err)
	}
	fmt.Printf("PKCS#5: padded len=%d, restored=%q\n", len(padded5), unpadded5)

	// ZeroPadding and ZeroUnPadding
	paddedZero, padLen := gaes.ZeroPadding(src, aes.BlockSize)
	unpaddedZero := gaes.ZeroUnPadding(paddedZero, padLen)
	fmt.Printf("Zero:   padded len=%d, padLen=%d, restored=%q\n", len(paddedZero), padLen, unpaddedZero)
}
```

## Important Notes

:::warning Always Pass a Random `IV` in Production
When `iv` is omitted, `gaes` falls back to the static constant `gaes.IVDefaultValue` (`"I Love Go Frame!"`). Reusing a fixed `IV` causes identical plaintexts under the same key to produce identical ciphertexts, leaking patterns. **Always generate a unique `16`-byte random `IV` using `crypto/rand` per encryption in production** (the `IV` does not need to be secret and can be prepended to the ciphertext for storage or transmission).
:::

1. **Encoding and Decoding Order**: `gaes` outputs raw binary `[]byte` ciphertext. When storing or transmitting ciphertext in databases, `JSON`, or `URLs`, encode it after encryption (e.g., `Base64` or `Hex`), and **decode it back to raw `[]byte` before calling `Decrypt*`**.
2. **Custom `IV` Length**: Any explicitly provided `iv` must be exactly `16` bytes long, otherwise the underlying `crypto/cipher` constructor will `panic`.
3. **Integrity and Authenticated Encryption**: `AES-CBC` and `AES-CFB` provide confidentiality only—not integrity or authenticity (making unauthenticated `CBC` vulnerable to tampering and padding oracle attacks). When you need authenticated encryption (`AEAD`), use Go's standard library `crypto/aes` with `crypto/cipher.NewGCM` (`AES-GCM`), or pair encryption with `HMAC-SHA256` (`Encrypt-then-MAC`).
4. **`padding` Parameter in `CFB` Mode**: Always pass a non-nil `*int` pointer to `EncryptCFB` and retain the recorded `padding` value for `DecryptCFB`.
