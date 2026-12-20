---
title: "Crypto"
url: "https://goframe.org/en/docs/components/crypto"
markdown_url: "https://goframe.org/en/docs/components/crypto.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Components"
category: "Components / Cryptography"
published: "2024-11-24"
updated: "2026-12-18"
description: "Overview of the built-in crypto components in the GoFrame framework, covering symmetric encryption (gaes for AES, gdes for DES/3DES), asymmetric encryption (grsa for RSA), cryptographic hashing (gsha256 for SHA-256, gsha512 for SHA-512), legacy digests (gsha1 for SHA-1, gmd5 for MD5), and non-cryptographic checksums (gcrc32 for CRC32) to help developers choose and apply the right algorithm safely."
keywords: ["GoFrame", "GoFrame Framework", "Encryption", "Decryption", "crypto", "gaes", "AES", "gdes", "DES", "3DES", "grsa", "RSA", "gcrc32", "CRC32", "gmd5", "MD5", "gsha1", "SHA1", "gsha256", "SHA256", "gsha512", "SHA512", "Data Security"]
---

# Crypto

## Basic Introduction

The `GoFrame` framework provides a set of commonly used encryption, decryption, cryptographic hashing, and checksum components under `github.com/gogf/gf/v2/crypto`. Built as lightweight wrappers on top of Go's standard library, they offer a clean and consistent API across common data security workflows.

## Component Overview

| Category | Package | Documentation | Core Capabilities & Recommended Use |
| --- | --- | --- | --- |
| Symmetric Encryption | `gaes` | [AES](https://goframe.org/en/docs/components/crypto-gaes) | `AES-128`/`192`/`256` symmetric encryption/decryption with `CBC`/`CFB` modes and `PKCS#5`/`PKCS#7`/`Zero` padding helpers. Recommended for general symmetric encryption. |
| Symmetric Encryption | `gdes` | [DES](https://goframe.org/en/docs/components/crypto-gdes) | `DES` and `3DES` (`TripleDES`) encryption/decryption supporting `ECB`/`CBC` modes and `PKCS5PADDING`/`NOPADDING`. Intended mainly for legacy system interoperability. |
| Asymmetric Encryption | `grsa` | [RSA Algorithm-grsa](https://goframe.org/en/docs/components/crypto-grsa) | `RSA` asymmetric encryption/decryption and key utilities supporting `PKCS#1`/`PKCS#8` key pair generation, auto-detection, and recommended `OAEP` padding. Available since `v2.9.7`. |
| Cryptographic Hash | `gsha256` | [SHA256 Algorithm-gsha256](https://goframe.org/en/docs/components/crypto-gsha256) | `SHA-256` digest computation for arbitrary Go types and streaming files, returning `64`-character lowercase hex strings. Available since `v2.9.7`. |
| Cryptographic Hash | `gsha512` | [SHA512 Algorithm-gsha512](https://goframe.org/en/docs/components/crypto-gsha512) | `SHA-512` high-strength digest computation for arbitrary Go types and streaming files, returning `128`-character lowercase hex strings. Available since `v2.10.1`. |
| Legacy Hash | `gsha1` | [SHA1](https://goframe.org/en/docs/components/crypto-gsha1) | `SHA-1` digest computation for arbitrary Go types and streaming files, returning `40`-character lowercase hex strings. Use only for legacy compatibility or non-security checks. |
| Legacy Hash | `gmd5` | [MD5](https://goframe.org/en/docs/components/crypto-gmd5) | `MD5` digest computation for arbitrary values, byte slices, strings, and files, returning `32`-character lowercase hex strings. Use only for non-security checks and legacy compatibility. |
| Checksum | `gcrc32` | [CRC32](https://goframe.org/en/docs/components/crypto-gcrc32) | `CRC32` cyclic redundancy checksum using the `IEEE` polynomial (non-cryptographic), ideal for accidental corruption detection and fast hash sharding. |

:::tip Algorithm Selection & Security Recommendations
1. **Symmetric Encryption**: Prefer [AES](https://goframe.org/en/docs/components/crypto-gaes) with a freshly generated random `IV` in production; only use [DES](https://goframe.org/en/docs/components/crypto-gdes) when integrating with legacy systems. If you need authenticated encryption (AEAD such as `AES-GCM`), use Go's standard library `crypto/aes` and `crypto/cipher` directly.
2. **Asymmetric Encryption**: When using [RSA Algorithm-grsa](https://goframe.org/en/docs/components/crypto-grsa), prefer the `OAEP` functions (`EncryptOAEP`/`DecryptOAEP`) for new applications instead of legacy `PKCS#1 v1.5` padding. If you need `RSA` digital signatures (`Sign`/`Verify`), use Go's standard library `crypto/rsa` directly.
3. **Cryptographic Hashing & Passwords**: Prefer [SHA256 Algorithm-gsha256](https://goframe.org/en/docs/components/crypto-gsha256) or [SHA512 Algorithm-gsha512](https://goframe.org/en/docs/components/crypto-gsha512) for security-sensitive digests and file integrity verification; avoid `MD5`, `SHA-1`, and `CRC32` in security contexts. For user password storage, use dedicated password hashing algorithms (`bcrypt`, `scrypt`, or `Argon2`); for `HMAC` message authentication codes, use Go's standard library `crypto/hmac`.
:::

## Related Documents

## Directory Index

- [MD5](https://goframe.org/en/docs/components/crypto-gmd5.md): Use the gmd5 component in the GoFrame framework to compute MD5 digests. Built on Go standard library crypto/md5, gmd5…
- [AES](https://goframe.org/en/docs/components/crypto-gaes.md): Use the gaes component in the GoFrame framework for AES symmetric encryption and decryption. Built on Go standard…
- [DES](https://goframe.org/en/docs/components/crypto-gdes.md): Use the gdes component in the GoFrame framework for DES and 3DES (TripleDES) symmetric encryption and decryption. Built…
- [SHA1](https://goframe.org/en/docs/components/crypto-gsha1.md): Use the gsha1 component in the GoFrame framework to compute SHA-1 digests. Built on Go standard library crypto/sha1,…
- [CRC32](https://goframe.org/en/docs/components/crypto-gcrc32.md): Use the gcrc32 component in the GoFrame framework to compute CRC32 cyclic redundancy checksums using the IEEE…
- [RSA Algorithm-grsa](https://goframe.org/en/docs/components/crypto-grsa.md): Use the grsa component in the GoFrame framework for RSA asymmetric encryption, decryption, and key management.…
- [SHA256 Algorithm-gsha256](https://goframe.org/en/docs/components/crypto-gsha256.md): Use the gsha256 component in the GoFrame framework to compute SHA-256 digests. Available since GoFrame v2.9.7 and built…
- [SHA512 Algorithm-gsha512](https://goframe.org/en/docs/components/crypto-gsha512.md): Use the gsha512 component in the GoFrame framework to compute SHA-512 digests. Introduced in GoFrame v2.10.1 and built…
