---
title: "RSA Algorithm-grsa"
url: "https://goframe.org/en/docs/components/crypto-grsa"
markdown_url: "https://goframe.org/en/docs/components/crypto-grsa.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Components"
category: "Components / Cryptography"
published: "2026-01-27"
updated: "2026-12-21"
description: "Use the grsa component in the GoFrame framework for RSA asymmetric encryption, decryption, and key management. Available since GoFrame v2.9.7, grsa supports generating PKCS#1 and PKCS#8 PEM key pairs, extracting PKCS#1 public keys, auto-detecting private key formats, and encrypting/decrypting with recommended OAEP padding (including custom hashes and Base64 helpers) as well as legacy PKCS#1 v1.5 compatibility."
keywords: ["GoFrame", "GoFrame Framework", "RSA Algorithm", "Encryption and Decryption", "grsa", "Public Key Encryption", "Private Key Decryption", "Asymmetric Encryption", "PKCS1", "PKCS8", "PKIX", "OAEP", "PEM", "Base64", "EncryptOAEP", "DecryptOAEP", "GenerateKeyPair", "crypto"]
---

# RSA Algorithm-grsa

## Basic Introduction

The `grsa` component provides convenient wrappers for `RSA` asymmetric encryption, decryption, and key management, supporting `PKCS#1` and `PKCS#8`/`PKIX` `PEM` key pair generation, automatic key format detection, public key extraction, and multiple padding schemes. Available since `GoFrame v2.9.7`, it is built on top of Go's standard library `crypto/rsa`, `crypto/x509`, and `encoding/pem` packages.

### Main Features

1. **Key Pair Generation and Utilities**: Generate `PEM`-encoded key pairs in `PKCS#1` and `PKCS#8` (with `PKIX` public keys) formats, extract a `PKCS#1` public key from a `PKCS#1` private key, and detect private key formats automatically.
2. **Dual Padding Support**: Provides the recommended `OAEP` padding scheme (defaulting to `SHA-256`, with custom `hash.Hash` and `label` support) alongside legacy `PKCS#1 v1.5` padding for backward compatibility.
3. **`PEM` and `Base64`-Encoded `PEM` Keys**: All byte-slice APIs accept `PEM`-formatted keys, and matching `*Base64` convenience functions handle `Base64`-encoded `PEM` keys and `Base64`-encoded ciphertexts directly.
4. **Automatic Format Detection**: General-purpose functions (`EncryptOAEP*`, `DecryptOAEP*`, `Encrypt`, `Decrypt`, etc.) automatically detect `PKIX`/`PKCS#1` public keys and `PKCS#8`/`PKCS#1` private keys.
5. **Upfront Plaintext Length Validation**: Checks maximum allowed plaintext length according to key size and padding scheme before encrypting, returning descriptive `gerror` errors when exceeded.

:::tip Security Recommendations
`grsa` provides two padding schemes:
1. **`OAEP` (Recommended)**: Provided by `EncryptOAEP`, `DecryptOAEP`, `EncryptOAEPWithHash`, `DecryptOAEPWithHash`, `EncryptOAEPBase64`, and `DecryptOAEPBase64`. `OAEP` (Optimal Asymmetric Encryption Padding) provides stronger security guarantees and **should be used for all new applications**.
2. **`PKCS#1 v1.5` (Legacy Compatibility)**: Provided by `Encrypt`, `Decrypt`, `EncryptPKIX*`, `EncryptPKCS1*`, `DecryptPKCS8*`, and `DecryptPKCS1*`. This scheme is vulnerable to padding oracle attacks and is only provided for compatibility with existing systems.
:::

## Usage

```go
import "github.com/gogf/gf/v2/crypto/grsa"
```

## API Documentation

[https://pkg.go.dev/github.com/gogf/gf/v2/crypto/grsa](https://pkg.go.dev/github.com/gogf/gf/v2/crypto/grsa)

## Constants and Exported API Summary

### Exported Constants

| Constant | Value | Description |
| --- | --- | --- |
| `DefaultRSAKeyBits` | `2048` | Default `RSA` key bit length used by `GenerateDefaultKeyPair`. |
| `KeyTypePKCS1` | `"PKCS#1"` | Private key type string returned for `PKCS#1` keys by `GetPrivateKeyType` / `GetPrivateKeyTypeBase64`. |
| `KeyTypePKCS8` | `"PKCS#8"` | Private key type string returned for `PKCS#8` keys by `GetPrivateKeyType` / `GetPrivateKeyTypeBase64`. |

### Key Generation and Inspection Functions

| Function Signature | Description |
| --- | --- |
| `GenerateKeyPair(bits int) (privateKey, publicKey []byte, err error)` | Generates a `PKCS#1` `PEM` key pair (`RSA PRIVATE KEY` / `RSA PUBLIC KEY`) with the specified bit size. |
| `GenerateKeyPairPKCS8(bits int) (privateKey, publicKey []byte, err error)` | Generates a `PKCS#8` private key (`PRIVATE KEY`) and `PKIX` public key (`PUBLIC KEY`) in `PEM` format. |
| `GenerateDefaultKeyPair() (privateKey, publicKey []byte, err error)` | Generates a `PKCS#1` `PEM` key pair using `DefaultRSAKeyBits` (`2048` bits). |
| `ExtractPKCS1PublicKey(privateKey []byte) ([]byte, error)` | Extracts the `PKCS#1` `PEM` public key from a `PKCS#1` `PEM` private key. |
| `GetPrivateKeyType(privateKey []byte) (string, error)` | Detects the format of a `PEM` private key, returning `KeyTypePKCS1` or `KeyTypePKCS8`. |
| `GetPrivateKeyTypeBase64(privateKeyBase64 string) (string, error)` | Detects the format of a `Base64`-encoded `PEM` private key, returning `KeyTypePKCS1` or `KeyTypePKCS8`. |

### `OAEP` Encryption/Decryption Functions (Recommended)

All functions below automatically detect `PKIX`/`PKCS#1` public keys and `PKCS#8`/`PKCS#1` private keys:

| Function Signature | Description |
| --- | --- |
| `EncryptOAEP(plainText, publicKey []byte) ([]byte, error)` | Encrypts with `OAEP` padding using `SHA-256` and a `nil` label. |
| `DecryptOAEP(cipherText, privateKey []byte) ([]byte, error)` | Decrypts `OAEP` ciphertext using `SHA-256` and a `nil` label. |
| `EncryptOAEPWithHash(plainText, publicKey, label []byte, hash hash.Hash) ([]byte, error)` | Encrypts with `OAEP` padding using a custom `label` and hash function (e.g., `sha256.New()`, `sha512.New()`; since `v2.10.7`, returns `gcode.CodeInvalidParameter` if `hash` is `nil`). |
| `DecryptOAEPWithHash(cipherText, privateKey, label []byte, hash hash.Hash) ([]byte, error)` | Decrypts `OAEP` ciphertext using the matching `label` and hash function. |
| `EncryptOAEPBase64(plainText []byte, publicKeyBase64 string) (string, error)` | Encrypts with a `Base64`-encoded `PEM` public key using `OAEP` (`SHA-256`) and returns `Base64`-encoded ciphertext. |
| `DecryptOAEPBase64(cipherTextBase64, privateKeyBase64 string) ([]byte, error)` | Decrypts `Base64`-encoded `OAEP` ciphertext using a `Base64`-encoded `PEM` private key. |

### `PKCS#1 v1.5` General and Format-Specific Functions (Legacy Compatibility)

| Function Signature | Description |
| --- | --- |
| `Encrypt(plainText, publicKey []byte) ([]byte, error)` | Auto-detects `PKIX`/`PKCS#1` public key and encrypts with `PKCS#1 v1.5`. |
| `Decrypt(cipherText, privateKey []byte) ([]byte, error)` | Auto-detects `PKCS#8`/`PKCS#1` private key and decrypts `PKCS#1 v1.5`. |
| `EncryptBase64(plainText []byte, publicKeyBase64 string) (string, error)` | Auto-detects `Base64`-encoded `PEM` public key, encrypts with `PKCS#1 v1.5`, and returns `Base64` ciphertext. |
| `DecryptBase64(cipherTextBase64, privateKeyBase64 string) ([]byte, error)` | Auto-detects `Base64`-encoded `PEM` private key and decrypts `Base64` ciphertext. |
| `EncryptPKIX(plainText, publicKey []byte) ([]byte, error)` | Encrypts with a standard `PKIX` (`PUBLIC KEY`) public key using `PKCS#1 v1.5`. |
| `EncryptPKCS1(plainText, publicKey []byte) ([]byte, error)` | Encrypts with a `PKCS#1` (`RSA PUBLIC KEY`) public key using `PKCS#1 v1.5`. |
| `DecryptPKCS8(cipherText, privateKey []byte) ([]byte, error)` | Decrypts with a `PKCS#8` (`PRIVATE KEY`) private key using `PKCS#1 v1.5`. |
| `DecryptPKCS1(cipherText, privateKey []byte) ([]byte, error)` | Decrypts with a `PKCS#1` (`RSA PRIVATE KEY`) private key using `PKCS#1 v1.5`. |
| `EncryptPKIXBase64(plainText []byte, publicKeyBase64 string) (string, error)` | Encrypts with a `Base64`-encoded `PKIX` public key and returns `Base64` ciphertext. |
| `EncryptPKCS1Base64(plainText []byte, publicKeyBase64 string) (string, error)` | Encrypts with a `Base64`-encoded `PKCS#1` public key and returns `Base64` ciphertext. |
| `DecryptPKCS8Base64(cipherTextBase64, privateKeyBase64 string) ([]byte, error)` | Decrypts `Base64` ciphertext with a `Base64`-encoded `PKCS#8` private key. |
| `DecryptPKCS1Base64(cipherTextBase64, privateKeyBase64 string) ([]byte, error)` | Decrypts `Base64` ciphertext with a `Base64`-encoded `PKCS#1` private key. |
| `EncryptPKCS8(plainText, publicKey []byte) ([]byte, error)` | **Deprecated**: Alias for `EncryptPKIX`; use `EncryptPKIX` instead. |
| `EncryptPKCS8Base64(plainText []byte, publicKeyBase64 string) (string, error)` | **Deprecated**: Alias for `EncryptPKIXBase64`; use `EncryptPKIXBase64` instead. |

:::warning Deprecated APIs
In `X.509` standards, the public key format paired with `PKCS#8` private keys is `PKIX` (`PEM` header `PUBLIC KEY`), not `PKCS#8`. `EncryptPKCS8` and `EncryptPKCS8Base64` are marked as `Deprecated` in source code; use `EncryptPKIX` and `EncryptPKIXBase64` instead (or prefer `EncryptOAEP` / `EncryptOAEPBase64` for new applications).
:::

## Usage Examples

### Key Pair Generation and Public Key Extraction

```go
package main

import (
	"fmt"

	"github.com/gogf/gf/v2/crypto/grsa"
)

func main() {
	// 1. Generate a default 2048-bit (grsa.DefaultRSAKeyBits) PKCS#1 key pair
	privateKey, publicKey, err := grsa.GenerateDefaultKeyPair()
	if err != nil {
		panic(err)
	}
	fmt.Printf("Default PKCS#1 Private Key bytes: %d\n", len(privateKey))
	fmt.Printf("Default PKCS#1 Public Key  bytes: %d\n", len(publicKey))

	// 2. Extract the PKCS#1 public key from a PKCS#1 private key
	extractedPub, err := grsa.ExtractPKCS1PublicKey(privateKey)
	if err != nil {
		panic(err)
	}
	fmt.Println("Extracted public key matches:", string(extractedPub) == string(publicKey))

	// 3. Generate a PKCS#1 key pair with a custom bit size (e.g., 4096 bits)
	_, _, err = grsa.GenerateKeyPair(4096)
	if err != nil {
		panic(err)
	}

	// 4. Generate a PKCS#8 private key + PKIX public key pair
	privPKCS8, pubPKIX, err := grsa.GenerateKeyPairPKCS8(grsa.DefaultRSAKeyBits)
	if err != nil {
		panic(err)
	}
	fmt.Printf("PKCS#8 Private Key bytes: %d, PKIX Public Key bytes: %d\n", len(privPKCS8), len(pubPKIX))
}
```

### `OAEP` Encryption/Decryption and Custom Hash (Recommended)

```go
package main

import (
	"crypto/sha512"
	"fmt"

	"github.com/gogf/gf/v2/crypto/grsa"
)

func main() {
	privateKey, publicKey, err := grsa.GenerateKeyPairPKCS8(grsa.DefaultRSAKeyBits)
	if err != nil {
		panic(err)
	}

	plainText := []byte("Hello, GoFrame!")

	// 1. Default OAEP mode (uses SHA-256 and nil label internally)
	cipherText, err := grsa.EncryptOAEP(plainText, publicKey)
	if err != nil {
		panic(err)
	}
	decrypted, err := grsa.DecryptOAEP(cipherText, privateKey)
	if err != nil {
		panic(err)
	}
	fmt.Println("OAEP (SHA-256):", string(decrypted))

	// 2. OAEP mode with custom hash and label (label and hash must match on decrypt)
	label := []byte("order-service-v1")
	cipherText512, err := grsa.EncryptOAEPWithHash(plainText, publicKey, label, sha512.New())
	if err != nil {
		panic(err)
	}
	decrypted512, err := grsa.DecryptOAEPWithHash(cipherText512, privateKey, label, sha512.New())
	if err != nil {
		panic(err)
	}
	fmt.Println("OAEP (SHA-512):", string(decrypted512))
}
```

### `Base64` Convenience Helpers (`OAEP` and `PKCS#1 v1.5`)

When storing keys or ciphertexts as single-line text in configuration files, environment variables, or `JSON`, `Base64`-encode the `PEM` keys and use the `*Base64` helper functions:

```go
package main

import (
	"encoding/base64"
	"fmt"

	"github.com/gogf/gf/v2/crypto/grsa"
)

func main() {
	privateKey, publicKey, err := grsa.GenerateKeyPairPKCS8(grsa.DefaultRSAKeyBits)
	if err != nil {
		panic(err)
	}

	// Note: *Base64 functions expect Base64-encoded PEM text
	privateKeyBase64 := base64.StdEncoding.EncodeToString(privateKey)
	publicKeyBase64 := base64.StdEncoding.EncodeToString(publicKey)

	plainText := []byte("Hello, GoFrame!")

	// 1. Recommended: OAEP Base64 encryption/decryption
	oaepCipherB64, err := grsa.EncryptOAEPBase64(plainText, publicKeyBase64)
	if err != nil {
		panic(err)
	}
	oaepPlain, err := grsa.DecryptOAEPBase64(oaepCipherB64, privateKeyBase64)
	if err != nil {
		panic(err)
	}
	fmt.Println("OAEP Base64:", string(oaepPlain))

	// 2. Legacy compatibility: PKCS#1 v1.5 Base64 encryption/decryption (auto-detects key format)
	legacyCipherB64, err := grsa.EncryptBase64(plainText, publicKeyBase64)
	if err != nil {
		panic(err)
	}
	legacyPlain, err := grsa.DecryptBase64(legacyCipherB64, privateKeyBase64)
	if err != nil {
		panic(err)
	}
	fmt.Println("PKCS#1 v1.5 Base64:", string(legacyPlain))
}
```

### Format-Specific Encryption/Decryption (`PKCS#1 v1.5`)

When interoperating with legacy systems that require an explicit key format, use `EncryptPKCS1`/`DecryptPKCS1`, `EncryptPKIX`/`DecryptPKCS8`, or their `*Base64` variants:

```go
package main

import (
	"encoding/base64"
	"fmt"

	"github.com/gogf/gf/v2/crypto/grsa"
)

func main() {
	privPKCS1, pubPKCS1, err := grsa.GenerateKeyPair(grsa.DefaultRSAKeyBits)
	if err != nil {
		panic(err)
	}
	privPKCS8, pubPKIX, err := grsa.GenerateKeyPairPKCS8(grsa.DefaultRSAKeyBits)
	if err != nil {
		panic(err)
	}

	plainText := []byte("Hello, GoFrame!")

	// 1. PKCS#1 format (PEM bytes)
	c1, err := grsa.EncryptPKCS1(plainText, pubPKCS1)
	if err != nil {
		panic(err)
	}
	p1, err := grsa.DecryptPKCS1(c1, privPKCS1)
	if err != nil {
		panic(err)
	}
	fmt.Println("PKCS#1:", string(p1))

	// 2. PKIX public key + PKCS#8 private key (replaces deprecated EncryptPKCS8)
	c2, err := grsa.EncryptPKIX(plainText, pubPKIX)
	if err != nil {
		panic(err)
	}
	p2, err := grsa.DecryptPKCS8(c2, privPKCS8)
	if err != nil {
		panic(err)
	}
	fmt.Println("PKIX / PKCS#8:", string(p2))

	// 3. Format-specific Base64 helpers (EncryptPKIXBase64 / DecryptPKCS8Base64 / EncryptPKCS1Base64 / DecryptPKCS1Base64)
	c2B64, err := grsa.EncryptPKIXBase64(plainText, base64.StdEncoding.EncodeToString(pubPKIX))
	if err != nil {
		panic(err)
	}
	p2B64, err := grsa.DecryptPKCS8Base64(c2B64, base64.StdEncoding.EncodeToString(privPKCS8))
	if err != nil {
		panic(err)
	}
	fmt.Println("PKIX / PKCS#8 Base64:", string(p2B64))
}
```

### Private Key Type Detection

```go
package main

import (
	"encoding/base64"
	"fmt"

	"github.com/gogf/gf/v2/crypto/grsa"
)

func main() {
	privPKCS1, _, err := grsa.GenerateKeyPair(grsa.DefaultRSAKeyBits)
	if err != nil {
		panic(err)
	}
	privPKCS8, _, err := grsa.GenerateKeyPairPKCS8(grsa.DefaultRSAKeyBits)
	if err != nil {
		panic(err)
	}

	// Detect format from PEM bytes
	keyType1, err := grsa.GetPrivateKeyType(privPKCS1)
	if err != nil {
		panic(err)
	}
	fmt.Println("Key Type 1:", keyType1, "is PKCS#1:", keyType1 == grsa.KeyTypePKCS1)

	// Detect format from Base64-encoded PEM text
	privPKCS8B64 := base64.StdEncoding.EncodeToString(privPKCS8)
	keyType2, err := grsa.GetPrivateKeyTypeBase64(privPKCS8B64)
	if err != nil {
		panic(err)
	}
	fmt.Println("Key Type 2:", keyType2, "is PKCS#8:", keyType2 == grsa.KeyTypePKCS8)
}
```

## Important Notes

### Accepts Only `PEM` (or `Base64`-Encoded `PEM`) Keys — Raw `DER` Bytes Are Not Supported

Every key-parsing function in `grsa` calls `pem.Decode` internally:

- Byte-slice APIs (`EncryptOAEP`, `DecryptOAEP`, `EncryptPKIX`, `GetPrivateKeyType`, etc.) **require full `PEM` text bytes** including the `-----BEGIN ...-----` header and footer. Passing raw binary `DER` bytes directly returns an `invalid public key` or `invalid private key` error.
- `*Base64` APIs (`EncryptOAEPBase64`, `DecryptOAEPBase64`, `GetPrivateKeyTypeBase64`, etc.) decode `Base64` first and then call `pem.Decode`, so the input string must be **`Base64`-encoded `PEM` text**, not `Base64`-encoded raw `DER` bytes.
- If you have raw `DER` bytes, wrap them into a `PEM` block with Go's standard library `pem.EncodeToMemory` before passing them to `grsa`.

### Key Format Details

- **`PKCS#1`**: Traditional `RSA`-specific format with `PEM` headers `RSA PRIVATE KEY` and `RSA PUBLIC KEY`. Note that `ExtractPKCS1PublicKey` only accepts `PKCS#1` private keys.
- **`PKCS#8` / `PKIX`**: Universal key formats with `PEM` headers `PRIVATE KEY` (`PKCS#8` private key) and `PUBLIC KEY` (`PKIX` / `X.509` public key).
- Auto-detect functions (`EncryptOAEP*`, `DecryptOAEP*`, `Encrypt`, `Decrypt`, `EncryptBase64`, `DecryptBase64`) automatically try both formats.

### Plaintext Size Limits and Hybrid Encryption

`RSA` imposes a strict maximum plaintext length depending on key size and padding scheme:

- **`OAEP` padding**: `max plaintext bytes = key size in bytes - 2 * hash size in bytes - 2`
  - Example: a `2048`-bit (`256`-byte) key with default `SHA-256` (`32` bytes) encrypts at most **`190` bytes**; with `SHA-512` (`64` bytes), at most **`126` bytes**.
- **`PKCS#1 v1.5` padding**: `max plaintext bytes = key size in bytes - 11`
  - Example: a `2048`-bit key encrypts at most **`245` bytes**.

To encrypt larger payloads, use **hybrid encryption**: generate a random symmetric key per message, encrypt the payload with [AES](https://goframe.org/en/docs/components/crypto-gaes) (or standard library `AES-GCM`), and encrypt the symmetric key with `grsa.EncryptOAEP`.

### No Digital Signature (`Sign`/`Verify`) APIs

`grsa` focuses on `RSA` encryption, decryption, and key management and **does not export digital signature or verification APIs**. If you need `RSA` signatures (such as `RSA-PSS` or `RSASSA-PKCS1-v1_5`), use Go's standard library `crypto/rsa` (`rsa.SignPSS`/`rsa.VerifyPSS` or `rsa.SignPKCS1v15`/`rsa.VerifyPKCS1v15`) directly.

### Security Recommendations

1. **Key Size**: Use at least `2048`-bit keys (`grsa.DefaultRSAKeyBits`) in production; consider `3072` or `4096` bits for higher security requirements.
2. **Prefer `OAEP`**: Use `EncryptOAEP*` and `DecryptOAEP*` for all new implementations instead of `PKCS#1 v1.5`.
3. **Key Protection & Rotation**: Load private keys from a secret manager / `KMS` or restricted credentials store rather than hardcoding them in source code, and rotate keys periodically.
