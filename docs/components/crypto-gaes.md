---
title: "AES算法-gaes"
url: "https://goframe.org/docs/components/crypto-gaes"
markdown_url: "https://goframe.org/docs/components/crypto-gaes.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "组件列表"
category: "组件列表 / 加密解密"
published: "2024-10-21"
updated: "2026-12-21"
description: "在GoFrame框架中使用gaes组件进行AES对称加密解密。gaes基于Go标准库crypto/aes与crypto/cipher封装，支持AES-128/192/256密钥长度，提供CBC模式（PKCS#7补位）、CFB模式（ZeroPadding补位）及PKCS#5/PKCS#7/Zero补位辅助函数，并结合随机IV生成与Base64编解码最佳实践保障生产环境数据安全。"
keywords: ["GoFrame", "GoFrame框架", "AES算法", "对称加密", "加解密", "gaes", "EncryptCBC", "DecryptCBC", "EncryptCFB", "DecryptCFB", "PKCS7Padding", "PKCS5Padding", "ZeroPadding", "IVDefaultValue", "Base64", "crypto"]
---

# AES算法-gaes

## 基本介绍

`gaes` 组件提供了 `AES`（`Advanced Encryption Standard`）对称加密算法的便捷封装，底层基于 Go 标准库 `crypto/aes` 与 `crypto/cipher` 实现，支持 `CBC` 与 `CFB` 两种分组加密模式以及常用补位工具函数。

### 主要特性

1. **支持 `AES-128` / `AES-192` / `AES-256`**：依据传入密钥的长度（`16` / `24` / `32` 字节）自动选择对应的 `AES` 强度。
2. **开箱即用的 `CBC` 与 `CFB` 模式**：默认 `Encrypt` / `Decrypt` 为 `EncryptCBC` / `DecryptCBC` 的别名，自动完成 `PKCS#7` 补位与去补位；`CFB` 模式自动完成 `ZeroPadding` 补位与去补位。
3. **可选 `IV` 参数**：支持自定义 `16` 字节初始化向量 `iv`；未传入时回退使用内置常量 `IVDefaultValue`。
4. **独立补位辅助函数**：导出 `PKCS5Padding` / `PKCS5UnPadding`、`PKCS7Padding` / `PKCS7UnPadding`、`ZeroPadding` / `ZeroUnPadding`，方便自定义加解密流程复用。

## 使用方式

```go
import "github.com/gogf/gf/v2/crypto/gaes"
```

## 接口文档

[https://pkg.go.dev/github.com/gogf/gf/v2/crypto/gaes](https://pkg.go.dev/github.com/gogf/gf/v2/crypto/gaes)

## 常量与 API 方法一览

### 导出常量

| 常量名 | 值 | 说明 |
| --- | --- | --- |
| `IVDefaultValue` | `"I Love Go Frame!"` | 未传入自定义 `iv` 时使用的默认 `16` 字节初始化向量。 |

### 加解密函数

| 方法签名 | 说明 |
| --- | --- |
| `Encrypt(plainText []byte, key []byte, iv ...[]byte) ([]byte, error)` | `EncryptCBC` 的别名，使用 `CBC` 模式与 `PKCS#7` 补位加密明文。 |
| `Decrypt(cipherText []byte, key []byte, iv ...[]byte) ([]byte, error)` | `DecryptCBC` 的别名，使用 `CBC` 模式与 `PKCS#7` 去补位解密密文。 |
| `EncryptCBC(plainText []byte, key []byte, iv ...[]byte) ([]byte, error)` | `AES-CBC` 加密，自动应用 `PKCS#7` 补位（分组大小 `16` 字节）。 |
| `DecryptCBC(cipherText []byte, key []byte, iv ...[]byte) ([]byte, error)` | `AES-CBC` 解密并移除 `PKCS#7` 补位；密文长度不足 `16` 字节或非 `16` 字节倍数时返回错误。 |
| `EncryptCFB(plainText []byte, key []byte, padding *int, iv ...[]byte) ([]byte, error)` | `AES-CFB` 加密，内部调用 `ZeroPadding` 并将补位字节数写入 `*padding`（`padding` 不可为 `nil`）。 |
| `DecryptCFB(cipherText []byte, key []byte, unPadding int, iv ...[]byte) ([]byte, error)` | `AES-CFB` 解密并按 `unPadding` 移除末尾零填充字节（自 `v2.10.7` 起，若 `unPadding < 0` 或大于解密后明文长度，将返回 `gcode.CodeInvalidParameter` 错误）。 |

### 补位辅助函数

| 方法签名 | 说明 |
| --- | --- |
| `PKCS5Padding(src []byte, blockSize ...int) []byte` | 按 `PKCS#5` 规则补位，`blockSize` 可选且默认值为 `8`（内部调用 `PKCS7Padding`）。 |
| `PKCS5UnPadding(src []byte, blockSize ...int) ([]byte, error)` | 移除 `PKCS#5` 补位，`blockSize` 可选且默认值为 `8`（内部调用 `PKCS7UnPadding`）。 |
| `PKCS7Padding(src []byte, blockSize int) []byte` | 按 `PKCS#7` 规则将 `src` 补齐至 `blockSize` 的整数倍（自 `v2.10.7` 起始终返回新分配切片，不修改调用方原始底层数组）。 |
| `PKCS7UnPadding(src []byte, blockSize int) ([]byte, error)` | 校验并移除 `PKCS#7` 补位，补位不合法时返回错误。 |
| `ZeroPadding(cipherText []byte, blockSize int) ([]byte, int)` | 以 `0x00` 字节将输入补齐至 `blockSize` 的整数倍，返回补位后新切片与补位字节数（自 `v2.10.7` 起不修改调用方原始底层数组）。 |
| `ZeroUnPadding(plaintext []byte, unPadding int) []byte` | 截去末尾指定数量 `unPadding` 个字节（自 `v2.10.7` 起当 `unPadding < 0` 或大于 `len(plaintext)` 时返回 `nil`）。 |

### 密钥与 `IV` 长度要求

| 参数 | 长度要求 | 说明 |
| --- | --- | --- |
| `key` | **`16`、`24` 或 `32` 字节** | 分别对应 `AES-128`（`128` 位）、`AES-192`（`192` 位）、`AES-256`（`256` 位）。注意：源码注释中的 `16/24/32 bit length` 实际指**字节数**而非比特数，传入其他长度会返回密钥错误。 |
| `iv` | **`16` 字节**（`aes.BlockSize`） | 可选参数；显式传入时长度**必须严格等于 `16` 字节**，否则底层标准库 `cipher.NewCBCEncrypter` / `cipher.NewCFBEncrypter` 会触发 `panic`。 |

## 使用示例

### `CBC` 模式加解密（配合 `Base64` 编解码与随机 `IV`）

生产环境推荐每次加密生成独立的 `16` 字节密码学随机 `IV`，将 `IV` 与密文拼接后再进行 `Base64` 编码存储或传输：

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
	// AES-256 密钥必须为 32 字节（AES-128 为 16 字节，AES-192 为 24 字节）
	key := []byte("0123456789abcdef0123456789abcdef")
	plainText := []byte("Hello, GoFrame AES-CBC!")

	// 1. 生成 16 字节密码学安全随机 IV
	iv := make([]byte, aes.BlockSize)
	if _, err := io.ReadFull(rand.Reader, iv); err != nil {
		panic(err)
	}

	// 2. 使用 CBC 模式加密（gaes.Encrypt 是 gaes.EncryptCBC 的别名）
	cipherText, err := gaes.EncryptCBC(plainText, key, iv)
	if err != nil {
		panic(err)
	}

	// 3. 将 IV 前置拼接到密文后进行 Base64 编码，便于存储或网络传输
	payload := append(iv, cipherText...)
	encoded := base64.StdEncoding.EncodeToString(payload)
	fmt.Println("Encoded (Base64):", encoded)

	// 4. 解密前先 Base64 解码，再拆分出前 16 字节 IV 与后续密文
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

### `CFB` 模式加解密

`EncryptCFB` 内部使用 `ZeroPadding` 并通过 `padding` 指针输出填充字节数，解密调用 `DecryptCFB` 时需传入相同的 `padding` 值以还原原始明文：

```go
package main

import (
	"encoding/hex"
	"fmt"

	"github.com/gogf/gf/v2/crypto/gaes"
)

func main() {
	key := []byte("1234567890123456") // 16 字节（AES-128）
	iv := []byte("abcdef1234567890")  // 16 字节自定义 IV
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

### 补位辅助函数使用示例

```go
package main

import (
	"crypto/aes"
	"fmt"

	"github.com/gogf/gf/v2/crypto/gaes"
)

func main() {
	src := []byte("GoFrame")

	// PKCS#7 补位与去补位（AES 分组大小 16 字节）
	padded7 := gaes.PKCS7Padding(src, aes.BlockSize)
	unpadded7, err := gaes.PKCS7UnPadding(padded7, aes.BlockSize)
	if err != nil {
		panic(err)
	}
	fmt.Printf("PKCS#7: padded len=%d, restored=%q\n", len(padded7), unpadded7)

	// PKCS#5 补位与去补位（默认分组大小 8 字节，也可传入自定义 blockSize）
	padded5 := gaes.PKCS5Padding(src)
	unpadded5, err := gaes.PKCS5UnPadding(padded5)
	if err != nil {
		panic(err)
	}
	fmt.Printf("PKCS#5: padded len=%d, restored=%q\n", len(padded5), unpadded5)

	// ZeroPadding 与 ZeroUnPadding
	paddedZero, padLen := gaes.ZeroPadding(src, aes.BlockSize)
	unpaddedZero := gaes.ZeroUnPadding(paddedZero, padLen)
	fmt.Printf("Zero:   padded len=%d, padLen=%d, restored=%q\n", len(paddedZero), padLen, unpaddedZero)
}
```

## 注意事项

:::warning 生产环境请显式传入随机 `IV`
当省略 `iv` 参数时，`gaes` 会使用固定常量 `gaes.IVDefaultValue`（`"I Love Go Frame!"`）。在生产环境中使用固定 `IV` 会导致相同明文在相同密钥下始终生成相同密文，存在信息泄露风险。**生产业务请务必每次使用 `crypto/rand` 生成随机的 `16` 字节 `IV` 并显式传入**（`IV` 无需保密，可明文前置拼接于密文一起存储或传输）。
:::

1. **密文编码与解码顺序**：`gaes` 的加密结果为原始二进制 `[]byte`。若需在数据库、日志、`JSON` 或 `URL` 中存储传输，应先对密文做编码（如 `Base64` 或 `Hex`）；解密时须严格按相反顺序**先解码为原始 `[]byte`，再调用 `Decrypt*`**。
2. **自定义 `IV` 长度校验**：显式传入的 `iv` 长度必须为 `16` 字节，否则会触发标准库 `panic`。
3. **完整性与认证加密**：`AES-CBC` 与 `AES-CFB` 仅提供机密性，不提供密文完整性校验（存在篡改或填充预言风险）。在对外网络传输或需要防篡改认证加密（`AEAD`）的场景下，建议直接使用 Go 标准库 `crypto/aes` 配合 `crypto/cipher.NewGCM`（`AES-GCM`），或结合 `HMAC-SHA256` 执行 `Encrypt-then-MAC`。
4. **`CFB` 模式的 `padding` 参数**：调用 `EncryptCFB` 时必须传入非 `nil` 的 `*int` 指针，并妥善保存输出的 `padding` 值以供 `DecryptCFB` 使用。
