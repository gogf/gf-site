---
title: "DES算法-gdes"
url: "https://goframe.org/docs/components/crypto-gdes"
markdown_url: "https://goframe.org/docs/components/crypto-gdes.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "组件列表"
category: "组件列表 / 加密解密"
published: "2024-10-21"
updated: "2026-12-21"
description: "在GoFrame框架中使用gdes组件进行DES与3DES（TripleDES）对称加密解密。gdes基于Go标准库crypto/des封装，完整支持ECB与CBC模式下的DES及3DES加解密、PKCS5PADDING与NOPADDING补位方式以及16字节自动扩展为24字节的3DES密钥处理，适用于历史系统协议对接与兼容场景。"
keywords: ["GoFrame", "GoFrame框架", "DES算法", "3DES", "TripleDES", "gdes", "对称加密", "EncryptECB", "DecryptECB", "EncryptECBTriple", "DecryptECBTriple", "EncryptCBC", "DecryptCBC", "EncryptCBCTriple", "DecryptCBCTriple", "PKCS5PADDING", "NOPADDING", "crypto"]
---

# DES算法-gdes

## 基本介绍

`gdes` 组件提供了 `DES`（`Data Encryption Standard`）与 `3DES`（`TripleDES` / 三倍长 `DES`）对称加密算法的便捷封装，底层基于 Go 标准库 `crypto/des` 与 `crypto/cipher` 实现，支持 `ECB` 和 `CBC` 两种分组模式以及 `PKCS#5` / 无补位两种补位选项。

:::warning 安全性提示
单 `DES`（有效密钥仅 `56` 位）早已不再安全；`3DES`（分组长度仅 `64` 位）也已被 `NIST` 宣布逐步淘汰，且 `ECB` 模式会暴露相同明文分组的特征。`gdes` **主要适用于对接既有历史系统或传统协议**；新建业务请优先使用 [AES算法-gaes](https://goframe.org/docs/components/crypto-gaes) 或 Go 标准库的 `AES-GCM`。
:::

## 使用方式

```go
import "github.com/gogf/gf/v2/crypto/gdes"
```

## 接口文档

[https://pkg.go.dev/github.com/gogf/gf/v2/crypto/gdes](https://pkg.go.dev/github.com/gogf/gf/v2/crypto/gdes)

## 常量与 API 方法一览

### 补位常量

| 常量名 | 值 | 说明 |
| --- | --- | --- |
| `NOPADDING` | `0` | 不进行补位；明文与密文字节长度**必须是 `8` 的整数倍**，否则返回 `invalid text length` 错误（非 `8` 字节对齐时需自行处理补位）。 |
| `PKCS5PADDING` | `1` | 使用 `PKCS#5` 补位（分组长度 `8` 字节），支持任意长度明文。 |

### `DES` / `3DES` 加解密函数

| 方法签名 | 算法与模式 | 密钥 / `IV` 要求 |
| --- | --- | --- |
| `EncryptECB(plainText []byte, key []byte, padding int) ([]byte, error)` | `DES` + `ECB` 加密 | `key` 必须为 `8` 字节 |
| `DecryptECB(cipherText []byte, key []byte, padding int) ([]byte, error)` | `DES` + `ECB` 解密 | `key` 必须为 `8` 字节 |
| `EncryptECBTriple(plainText []byte, key []byte, padding int) ([]byte, error)` | `3DES` + `ECB` 加密 | `key` 必须为 `16` 或 `24` 字节 |
| `DecryptECBTriple(cipherText []byte, key []byte, padding int) ([]byte, error)` | `3DES` + `ECB` 解密 | `key` 必须为 `16` 或 `24` 字节 |
| `EncryptCBC(plainText []byte, key []byte, iv []byte, padding int) ([]byte, error)` | `DES` + `CBC` 加密 | `key` `8` 字节，`iv` `8` 字节 |
| `DecryptCBC(cipherText []byte, key []byte, iv []byte, padding int) ([]byte, error)` | `DES` + `CBC` 解密 | `key` `8` 字节，`iv` `8` 字节 |
| `EncryptCBCTriple(plainText []byte, key []byte, iv []byte, padding int) ([]byte, error)` | `3DES` + `CBC` 加密 | `key` `16` 或 `24` 字节，`iv` `8` 字节 |
| `DecryptCBCTriple(cipherText []byte, key []byte, iv []byte, padding int) ([]byte, error)` | `3DES` + `CBC` 解密 | `key` `16` 或 `24` 字节，`iv` `8` 字节 |

### 补位辅助函数

| 方法签名 | 说明 |
| --- | --- |
| `Padding(text []byte, padding int) ([]byte, error)` | 按 `NOPADDING` 或 `PKCS5PADDING` 对输入字节执行补位（不支持的常量值返回错误）。 |
| `UnPadding(text []byte, padding int) ([]byte, error)` | 按 `NOPADDING` 或 `PKCS5PADDING` 校验并移除补位；自 `v2.10.7` 起，`PKCS5PADDING` 会校验空输入、填充值范围及各填充字节一致性，非法时返回 `gcode.CodeInvalidParameter` 错误。 |
| `PaddingPKCS5(text []byte, blockSize int) []byte` | 按指定分组长度 `blockSize` 执行 `PKCS#5` 补位（自 `v2.10.7` 起始终返回新分配切片，不修改调用方原始底层数组）。 |
| `UnPaddingPKCS5(text []byte) []byte` | 校验并移除 `PKCS#5` 补位（自 `v2.10.7` 起当输入为空或填充字节非法时安全返回 `nil`）。 |

### 关于密钥与 `IV` 的规则说明

1. **`DES` 密钥**：必须严格为 **`8` 字节**。
2. **`3DES`（`TripleDES`）密钥**：支持 **`16` 字节** 或 **`24` 字节**。当传入 `16` 字节密钥（`key1 || key2`）时，`gdes` 内部会自动将前 `8` 字节追加到末尾扩展为 `24` 字节（即 **`key3` 等于 `key1`**），以兼容常见的双密钥 `3DES`（`EDE2`）规范。
3. **`CBC` 模式 `IV`**：`DES` 与 `3DES` 的分组大小均为 `8` 字节，因此 `CBC` 模式下 `iv` 长度必须严格为 **`8` 字节**。

## 使用示例

### `DES` 的 `ECB` 模式加解密（`PKCS5PADDING` 与 `NOPADDING`）

```go
package main

import (
	"encoding/hex"
	"fmt"

	"github.com/gogf/gf/v2/crypto/gdes"
)

func main() {
	key := []byte("11111111") // DES 密钥：8 字节

	// 1. 使用 PKCS5PADDING（支持任意长度明文）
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

	// 2. 使用 NOPADDING（明文长度必须为 8 字节整数倍）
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

### `3DES` 的 `ECB` 模式加解密（`16` 字节与 `24` 字节密钥）

```go
package main

import (
	"encoding/hex"
	"fmt"

	"github.com/gogf/gf/v2/crypto/gdes"
)

func main() {
	// 1. 16 字节密钥（内部自动扩展为 24 字节，key3 = key1）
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

	// 2. 24 字节完整三倍长密钥 + PKCS5PADDING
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

### `DES` 与 `3DES` 的 `CBC` 模式加解密

```go
package main

import (
	"encoding/base64"
	"fmt"

	"github.com/gogf/gf/v2/crypto/gdes"
)

func main() {
	iv := []byte("12345678") // CBC 模式 IV 必须为 8 字节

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

	// 2. 3DES-CBC（24 字节密钥）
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

## 注意事项

1. **密文编码规范**：加密返回的是原始二进制 `[]byte`，在文本协议传输或持久化存储前请先做 `Base64` 或 `Hex` 编码，解密前须先还原为原始 `[]byte`。
2. **密文长度对齐与填充校验**：`DecryptECB`、`DecryptCBC`、`DecryptECBTriple` 与 `DecryptCBCTriple` 要求密文长度必须为 `8` 字节整数倍。自 `v2.10.7` 起，上述解密方法会在解密前校验密文块长并在 `PKCS5PADDING` 去补位时全面校验填充字节合法性，输入非对齐密文或损坏填充时将安全返回 `gcode.CodeInvalidParameter` 错误（`UnPaddingPKCS5` 返回 `nil`），不再产生越界 `panic`。
3. **新系统算法选型**：除非因对接旧协议而强制要求 `DES` / `3DES`，新项目建议统一迁移至 [AES算法-gaes](https://goframe.org/docs/components/crypto-gaes) 或标准库 `AES-GCM`。
