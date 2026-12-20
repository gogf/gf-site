---
title: "加密解密"
url: "https://goframe.org/docs/components/crypto"
markdown_url: "https://goframe.org/docs/components/crypto.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "组件列表"
category: "组件列表 / 加密解密"
published: "2024-11-04"
updated: "2026-12-18"
description: "介绍GoFrame框架内置的crypto加密解密组件集合，涵盖AES与DES/3DES对称加密（gaes、gdes）、RSA非对称加密（grsa）、SHA-256与SHA-512安全哈希摘要（gsha256、gsha512）、SHA-1与MD5传统哈希（gsha1、gmd5）以及CRC32循环冗余校验（gcrc32），帮助开发者按业务场景正确选型并安全落地。"
keywords: ["GoFrame", "GoFrame框架", "加密解密", "crypto", "gaes", "AES", "gdes", "DES", "3DES", "grsa", "RSA", "gcrc32", "CRC32", "gmd5", "MD5", "gsha1", "SHA1", "gsha256", "SHA256", "gsha512", "SHA512", "数据安全"]
---

# 加密解密

## 基本介绍

`GoFrame` 框架在 `github.com/gogf/gf/v2/crypto` 目录下内置了常用的加密解密、摘要哈希与校验和组件，基于 Go 标准库进行轻量化封装，提供统一、简洁的调用体验。

## 组件一览

| 分类 | 组件包 | 文档入口 | 核心能力与适用场景 |
| --- | --- | --- | --- |
| 对称加密 | `gaes` | [AES算法-gaes](https://goframe.org/docs/components/crypto-gaes) | `AES-128`/`192`/`256` 对称加解密，支持 `CBC`/`CFB` 模式及 `PKCS#5`/`PKCS#7`/`Zero` 补位，推荐用于通用对称数据加密。 |
| 对称加密 | `gdes` | [DES算法-gdes](https://goframe.org/docs/components/crypto-gdes) | `DES` 与 `3DES`（`TripleDES`）对称加解密，支持 `ECB`/`CBC` 模式及 `PKCS5PADDING`/`NOPADDING`，主要用于历史系统协议兼容。 |
| 非对称加密 | `grsa` | [RSA算法-grsa](https://goframe.org/docs/components/crypto-grsa) | `RSA` 非对称加解密与密钥管理，支持 `PKCS#1`/`PKCS#8` 密钥对生成与自动识别，推荐使用 `OAEP` 填充模式，自 `v2.9.7` 起提供。 |
| 密码学哈希 | `gsha256` | [SHA256算法-gsha256](https://goframe.org/docs/components/crypto-gsha256) | `SHA-256` 摘要算法，支持任意类型数据与大文件流式哈希计算，输出 `64` 位十六进制字符串，自 `v2.9.7` 起提供。 |
| 密码学哈希 | `gsha512` | [SHA512算法-gsha512](https://goframe.org/docs/components/crypto-gsha512) | `SHA-512` 高强度摘要算法，支持任意类型数据与大文件流式哈希计算，输出 `128` 位十六进制字符串，自 `v2.10.1` 起提供。 |
| 传统哈希 | `gsha1` | [SHA1算法-gsha1](https://goframe.org/docs/components/crypto-gsha1) | `SHA-1` 摘要算法，支持任意类型数据与文件流式计算，输出 `40` 位十六进制字符串，仅建议用于历史兼容或非安全校验。 |
| 传统哈希 | `gmd5` | [MD5算法-gmd5](https://goframe.org/docs/components/crypto-gmd5) | `MD5` 摘要算法，支持任意类型、字节切片、字符串及文件哈希计算，输出 `32` 位十六进制字符串，仅建议用于非安全校验与历史兼容。 |
| 校验和 | `gcrc32` | [CRC32算法-gcrc32](https://goframe.org/docs/components/crypto-gcrc32) | 基于 `IEEE` 多项式的 `CRC32` 循环冗余校验和（非密码学），适用于传输误码检测与快速分片哈希。 |

:::tip 选型与安全建议
1. **对称加密**：新业务请优先选择 [AES算法-gaes](https://goframe.org/docs/components/crypto-gaes) 并在生产环境显式使用随机 `IV`；仅在对接旧协议时使用 [DES算法-gdes](https://goframe.org/docs/components/crypto-gdes)。如需认证加密（如 `AES-GCM`），请直接使用 Go 标准库 `crypto/aes` 与 `crypto/cipher`。
2. **非对称加密**：使用 [RSA算法-grsa](https://goframe.org/docs/components/crypto-grsa) 时，新项目应优先选用 `OAEP` 系列函数（如 `EncryptOAEP`/`DecryptOAEP`），避免传统的 `PKCS#1 v1.5` 填充。如需 `RSA` 数字签名（`Sign`/`Verify`），请直接使用 Go 标准库 `crypto/rsa`。
3. **密码学哈希与口令存储**：安全摘要与文件完整性校验请优先使用 [SHA256算法-gsha256](https://goframe.org/docs/components/crypto-gsha256) 或 [SHA512算法-gsha512](https://goframe.org/docs/components/crypto-gsha512)，避免在安全敏感场景使用 `MD5`、`SHA-1` 或 `CRC32`。用户口令存储请使用 `bcrypt`、`scrypt` 或 `Argon2` 等专用口令哈希算法；如需 `HMAC` 消息认证码，可直接使用 Go 标准库 `crypto/hmac`。
:::

## 相关文档

## 目录导航

- [AES算法-gaes](https://goframe.org/docs/components/crypto-gaes.md)：在GoFrame框架中使用gaes组件进行AES对称加密解密。gaes基于Go标准库crypto/aes与crypto/cipher封装，支持AES-128/192/256密钥长度，提供CBC模式（PKCS#7补位）、CFB模式（Zero…
- [CRC32算法-gcrc32](https://goframe.org/docs/components/crypto-gcrc32.md)：在GoFrame框架中使用gcrc32组件计算数据的CRC32循环冗余校验和。gcrc32基于Go标准库hash/crc32的IEEE多项式封装，导出Encrypt(v any) uint32方法，支持将任意Go数据类型自动转换后快速生成…
- [DES算法-gdes](https://goframe.org/docs/components/crypto-gdes.md)：在GoFrame框架中使用gdes组件进行DES与3DES（TripleDES）对称加密解密。gdes基于Go标准库crypto/des封装，完整支持ECB与CBC模式下的DES及3DES加解密、PKCS5PADDING与NOPADDIN…
- [MD5算法-gmd5](https://goframe.org/docs/components/crypto-gmd5.md)：在GoFrame框架中使用gmd5组件计算数据的MD5摘要。gmd5基于Go标准库crypto/md5封装，提供Encrypt、MustEncrypt、EncryptBytes、MustEncryptBytes、EncryptString…
- [RSA算法-grsa](https://goframe.org/docs/components/crypto-grsa.md)：在GoFrame框架中使用grsa组件进行RSA非对称加密解密与密钥管理。grsa自v2.9.7起提供，支持PKCS#1与PKCS#8格式PEM密钥对生成、公钥提取与私钥格式自动识别，同时提供推荐的OAEP填充（含自定义哈希与Base64…
- [SHA1算法-gsha1](https://goframe.org/docs/components/crypto-gsha1.md)：在GoFrame框架中使用gsha1组件计算SHA-1摘要。gsha1基于Go标准库crypto/sha1封装，导出Encrypt、EncryptFile与MustEncryptFile三个函数，支持任意类型数据与大文件流式SHA-1计算…
- [SHA256算法-gsha256](https://goframe.org/docs/components/crypto-gsha256.md)：在GoFrame框架中使用gsha256组件进行SHA-256摘要计算。gsha256自v2.9.7起提供，基于Go标准库crypto/sha256封装，导出Encrypt、EncryptFile与MustEncryptFile三个核心函…
- [SHA512算法-gsha512](https://goframe.org/docs/components/crypto-gsha512.md)：在GoFrame框架中使用gsha512组件进行SHA-512摘要计算。gsha512自v2.10.1起提供，基于Go标准库crypto/sha512封装，提供Encrypt、EncryptFile与MustEncryptFile三个核心…
