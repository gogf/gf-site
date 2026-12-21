---
title: "DES"
url: "https://goframe.org/en/docs/components/crypto-gdes"
markdown_url: "https://goframe.org/en/docs/components/crypto-gdes.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Components"
category: "Components / Cryptography"
published: "2024-11-24"
updated: "2026-12-21"
description: "Use the gdes component in the GoFrame framework for DES and 3DES (TripleDES) symmetric encryption and decryption. Built on Go standard library crypto/des, gdes supports ECB and CBC modes for both DES and TripleDES, PKCS5PADDING and NOPADDING options, and automatic expansion of 16-byte TripleDES keys to 24 bytes for legacy system compatibility."
keywords: ["GoFrame", "GoFrame Framework", "DES Algorithm", "3DES", "TripleDES", "gdes", "Symmetric Encryption", "EncryptECB", "DecryptECB", "EncryptECBTriple", "DecryptECBTriple", "EncryptCBC", "DecryptCBC", "EncryptCBCTriple", "DecryptCBCTriple", "PKCS5PADDING", "NOPADDING", "crypto"]
---

# DES

## Basic Introduction

The `gdes` component provides a convenient wrapper around `DES` (`Data Encryption Standard`) and `3DES` (`TripleDES`) symmetric encryption algorithms. Built on top of Go's standard library `crypto/des` and `crypto/cipher` packages, it supports `ECB` and `CBC` block modes along with `PKCS#5` and no-padding options.

:::warning Security Warning
Single `DES` (only `56` effective key bits) is cryptographically broken, `3DES` (`64`-bit block size) has been deprecated by `NIST` for new applications, and `ECB` mode leaks identical plaintext block patterns. `gdes` is **primarily intended for legacy system interoperability**; for new applications, prefer [AES](https://goframe.org/en/docs/components/crypto-gaes) or Go's standard library `AES-GCM`.
:::

## Usage

```go
import "github.com/gogf/gf/v2/crypto/gdes"
```

## API Documentation

[https://pkg.go.dev/github.com/gogf/gf/v2/crypto/gdes](https://pkg.go.dev/github.com/gogf/gf/v2/crypto/gdes)

## Constants and Exported API Summary

### Padding Constants

| Constant | Value | Description |
| --- | --- | --- |
| `NOPADDING` | `0` | Disables automatic padding; plaintext and ciphertext lengths **must be an exact multiple of `8` bytes**, otherwise an `invalid text length` error is returned (custom padding is required if input is not block-aligned). |
| `PKCS5PADDING` | `1` | Applies `PKCS#5` padding (`8`-byte block size), supporting arbitrary-length plaintexts. |

### `DES` / `3DES` Encryption and Decryption Functions

| Function Signature | Algorithm & Mode | Key / `IV` Requirements |
| --- | --- | --- |
| `EncryptECB(plainText []byte, key []byte, padding int) ([]byte, error)` | `DES` + `ECB` Encrypt | `key`: `8` bytes |
| `DecryptECB(cipherText []byte, key []byte, padding int) ([]byte, error)` | `DES` + `ECB` Decrypt | `key`: `8` bytes |
| `EncryptECBTriple(plainText []byte, key []byte, padding int) ([]byte, error)` | `3DES` + `ECB` Encrypt | `key`: `16` or `24` bytes |
| `DecryptECBTriple(cipherText []byte, key []byte, padding int) ([]byte, error)` | `3DES` + `ECB` Decrypt | `key`: `16` or `24` bytes |
| `EncryptCBC(plainText []byte, key []byte, iv []byte, padding int) ([]byte, error)` | `DES` + `CBC` Encrypt | `key`: `8` bytes, `iv`: `8` bytes |
| `DecryptCBC(cipherText []byte, key []byte, iv []byte, padding int) ([]byte, error)` | `DES` + `CBC` Decrypt | `key`: `8` bytes, `iv`: `8` bytes |
| `EncryptCBCTriple(plainText []byte, key []byte, iv []byte, padding int) ([]byte, error)` | `3DES` + `CBC` Encrypt | `key`: `16` or `24` bytes, `iv`: `8` bytes |
| `DecryptCBCTriple(cipherText []byte, key []byte, iv []byte, padding int) ([]byte, error)` | `3DES` + `CBC` Decrypt | `key`: `16` or `24` bytes, `iv`: `8` bytes |

### Padding Helper Functions

| Function Signature | Description |
| --- | --- |
| `Padding(text []byte, padding int) ([]byte, error)` | Pads input according to `NOPADDING` or `PKCS5PADDING` (returns an error for unsupported padding values). |
| `UnPadding(text []byte, padding int) ([]byte, error)` | Validates and removes padding according to `NOPADDING` or `PKCS5PADDING`; since `v2.10.7`, `PKCS5PADDING` verifies non-empty input, padding length bounds, and byte consistency, returning `gcode.CodeInvalidParameter` on invalid padding. |
| `PaddingPKCS5(text []byte, blockSize int) []byte` | Applies `PKCS#5` padding for the given `blockSize` (since `v2.10.7`, always returns a newly allocated slice without mutating the caller's backing array). |
| `UnPaddingPKCS5(text []byte) []byte` | Validates and strips `PKCS#5` padding (since `v2.10.7`, safely returns `nil` for empty input or invalid padding bytes). |

### Key and `IV` Rules

1. **`DES` Key**: Must be strictly **`8` bytes**.
2. **`3DES` (`TripleDES`) Key**: Must be **`16` bytes** or **`24` bytes**. When a `16`-byte key (`key1 || key2`) is passed, `gdes` automatically appends the first `8` bytes to expand it to `24` bytes (i.e., **`key3` equals `key1`**), matching the standard two-key `3DES` (`EDE2`) convention.
3. **`CBC` Mode `IV`**: Both `DES` and `3DES` use an `8`-byte block size, so `iv` in `CBC` mode must be strictly **`8` bytes**.

## Usage Examples

### `DES` in `ECB` Mode (`PKCS5PADDING` and `NOPADDING`)

```go
package main

import (
	"encoding/hex"
	"fmt"

	"github.com/gogf/gf/v2/crypto/gdes"
)

func main() {
	key := []byte("11111111") // DES key: 8 bytes

	// 1. With PKCS5PADDING (supports arbitrary plaintext length)
	plain1 := []byte("Hello GoFrame!")
	cipher1, err := gdes.EncryptECB(plain1, key, gdes.PKCS5PADDING)
	if err != nil {
		panic(err)
	}
	decrypted1, err := gdes.DecryptECB(cipher1, key, gdes.PKCS5PADDING)
	if err != nil {
		panic(err)
	}
	fmt.Printf("DES-ECB (PKCS5): hex=%s, plain=%s\n", hex.EncodeToString(cipher1), string(decrypted1))

	// 2. With NOPADDING (plaintext length must be a multiple of 8 bytes)
	plain2 := []byte("12345678")
	cipher2, err := gdes.EncryptECB(plain2, key, gdes.NOPADDING)
	if err != nil {
		panic(err)
	}
	decrypted2, err := gdes.DecryptECB(cipher2, key, gdes.NOPADDING)
	if err != nil {
		panic(err)
	}
	fmt.Printf("DES-ECB (NoPad): hex=%s, plain=%s\n", hex.EncodeToString(cipher2), string(decrypted2))
	// Output:
	// DES-ECB (NoPad): hex=858b176da8b12503, plain=12345678
}
```

### `3DES` in `ECB` Mode (`16`-Byte and `24`-Byte Keys)

```go
package main

import (
	"encoding/hex"
	"fmt"

	"github.com/gogf/gf/v2/crypto/gdes"
)

func main() {
	// 1. 16-byte key (automatically expanded to 24 bytes with key3 = key1)
	key16 := []byte("1111111111111234")
	cipher16, err := gdes.EncryptECBTriple([]byte("1234567812345678"), key16, gdes.NOPADDING)
	if err != nil {
		panic(err)
	}
	plain16, err := gdes.DecryptECBTriple(cipher16, key16, gdes.NOPADDING)
	if err != nil {
		panic(err)
	}
	fmt.Printf("3DES-ECB (16B key): hex=%s, plain=%s\n", hex.EncodeToString(cipher16), string(plain16))

	// 2. Full 24-byte TripleDES key with PKCS5PADDING
	key24 := []byte("111111111111123412345678")
	cipher24, err := gdes.EncryptECBTriple([]byte("123456789"), key24, gdes.PKCS5PADDING)
	if err != nil {
		panic(err)
	}
	plain24, err := gdes.DecryptECBTriple(cipher24, key24, gdes.PKCS5PADDING)
	if err != nil {
		panic(err)
	}
	fmt.Printf("3DES-ECB (24B key): hex=%s, plain=%s\n", hex.EncodeToString(cipher24), string(plain24))
}
```

### `DES` and `3DES` in `CBC` Mode

```go
package main

import (
	"encoding/base64"
	"fmt"

	"github.com/gogf/gf/v2/crypto/gdes"
)

func main() {
	iv := []byte("12345678") // CBC IV must be 8 bytes

	// 1. DES-CBC
	desKey := []byte("11111111")
	desCipher, err := gdes.EncryptCBC([]byte("Hello DES-CBC"), desKey, iv, gdes.PKCS5PADDING)
	if err != nil {
		panic(err)
	}
	desEncoded := base64.StdEncoding.EncodeToString(desCipher)
	desRaw, err := base64.StdEncoding.DecodeString(desEncoded)
	if err != nil {
		panic(err)
	}
	desPlain, err := gdes.DecryptCBC(desRaw, desKey, iv, gdes.PKCS5PADDING)
	if err != nil {
		panic(err)
	}
	fmt.Printf("DES-CBC:  base64=%s, plain=%s\n", desEncoded, string(desPlain))

	// 2. 3DES-CBC (24-byte key)
	tripleKey := []byte("111111111111123412345678")
	tripleCipher, err := gdes.EncryptCBCTriple([]byte("Hello 3DES-CBC"), tripleKey, iv, gdes.PKCS5PADDING)
	if err != nil {
		panic(err)
	}
	triplePlain, err := gdes.DecryptCBCTriple(tripleCipher, tripleKey, iv, gdes.PKCS5PADDING)
	if err != nil {
		panic(err)
	}
	fmt.Printf("3DES-CBC: plain=%s\n", string(triplePlain))
}
```

## Important Notes

1. **Binary Ciphertext Encoding**: Encryption functions return raw binary `[]byte`. Encode the output with `Base64` or `Hex` before text transport or storage, and decode back to raw `[]byte` before calling `Decrypt*`.
2. **Block Alignment and Padding Validation**: `DecryptECB`, `DecryptCBC`, `DecryptECBTriple`, and `DecryptCBCTriple` require `8`-byte-aligned ciphertexts. Starting from `v2.10.7`, all decrypt methods validate ciphertext block alignment upfront and verify `PKCS5PADDING` bytes on unpadding, safely returning a `gcode.CodeInvalidParameter` error (`nil` for `UnPaddingPKCS5`) on misaligned or corrupted inputs instead of panicking.
3. **Prefer Modern Algorithms**: Unless legacy protocol compatibility requires `DES` or `3DES`, migrate new systems to [AES](https://goframe.org/en/docs/components/crypto-gaes) or Go's standard library `AES-GCM`.
