---
title: "RSA算法-grsa"
url: "https://goframe.org/docs/components/crypto-grsa"
markdown_url: "https://goframe.org/docs/components/crypto-grsa.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "组件列表"
category: "组件列表 / 加密解密"
published: "2026-01-27"
updated: "2026-12-21"
description: "在GoFrame框架中使用grsa组件进行RSA非对称加密解密与密钥管理。grsa自v2.9.7起提供，支持PKCS#1与PKCS#8格式PEM密钥对生成、公钥提取与私钥格式自动识别，同时提供推荐的OAEP填充（含自定义哈希与Base64封装）及用于历史兼容的PKCS#1 v1.5加解密方法，适用于安全密钥交换与敏感短数据加密场景。"
keywords: ["GoFrame", "GoFrame框架", "RSA算法", "加密解密", "grsa", "公钥加密", "私钥解密", "非对称加密", "PKCS1", "PKCS8", "PKIX", "OAEP", "PEM", "Base64", "EncryptOAEP", "DecryptOAEP", "GenerateKeyPair", "crypto"]
---

# RSA算法-grsa

## 基本介绍

`grsa` 组件提供了 `RSA` 非对称加密解密及密钥管理的便捷封装，支持 `PKCS#1` 与 `PKCS#8`/`PKIX` 格式的 `PEM` 密钥对生成、格式自动识别、公钥提取以及多种填充模式的加解密能力。该组件自 `GoFrame v2.9.7` 版本开始提供，底层基于 Go 标准库 `crypto/rsa`、`crypto/x509` 与 `encoding/pem` 实现。

### 主要特性

1. **密钥对生成与管理**：支持生成 `PKCS#1` 与 `PKCS#8`（公钥为 `PKIX`）格式的 `PEM` 密钥对，并支持从 `PKCS#1` 私钥提取公钥及自动识别私钥类型。
2. **双填充模式支持**：提供安全推荐的 `OAEP` 填充（支持默认 `SHA-256` 及自定义 `hash.Hash`/`label`），同时保留 `PKCS#1 v1.5` 填充以兼容存量系统。
3. **支持 `PEM` 与 `Base64` 编码的 `PEM` 密钥**：所有加解密与类型检测接口均接收 `PEM` 文本字节切片，并提供对应的 `*Base64` 函数直接处理经过 `Base64` 编码的 `PEM` 密钥与密文。
4. **自动格式检测**：通用函数（`EncryptOAEP*`、`DecryptOAEP*`、`Encrypt`、`Decrypt` 等）能够自动识别 `PKIX`/`PKCS#1` 公钥与 `PKCS#8`/`PKCS#1` 私钥。
5. **明文长度前置校验**：加密前自动依据密钥位宽与填充模式校验明文最大字节数，超限时返回清晰的 `gerror` 错误提示。

:::tip 安全选型建议
`grsa` 提供两种填充方案：
1. **`OAEP`（推荐）**：由 `EncryptOAEP`、`DecryptOAEP`、`EncryptOAEPWithHash`、`DecryptOAEPWithHash`、`EncryptOAEPBase64`、`DecryptOAEPBase64` 提供。`OAEP`（最优非对称加密填充）具备更高的安全性，**所有新项目请优先使用 `OAEP` 系列函数**。
2. **`PKCS#1 v1.5`（传统兼容）**：由 `Encrypt`、`Decrypt`、`EncryptPKIX*`、`EncryptPKCS1*`、`DecryptPKCS8*`、`DecryptPKCS1*` 等函数提供。该模式容易受到填充预言攻击，仅建议用于兼容既有系统。
:::

## 使用方式

```go
import "github.com/gogf/gf/v2/crypto/grsa"
```

## 接口文档

[https://pkg.go.dev/github.com/gogf/gf/v2/crypto/grsa](https://pkg.go.dev/github.com/gogf/gf/v2/crypto/grsa)

## 常量与 API 方法一览

### 导出常量

| 常量名 | 值 | 说明 |
| --- | --- | --- |
| `DefaultRSAKeyBits` | `2048` | `GenerateDefaultKeyPair` 使用的默认 `RSA` 密钥位宽。 |
| `KeyTypePKCS1` | `"PKCS#1"` | `GetPrivateKeyType` / `GetPrivateKeyTypeBase64` 返回的 `PKCS#1` 私钥类型标识。 |
| `KeyTypePKCS8` | `"PKCS#8"` | `GetPrivateKeyType` / `GetPrivateKeyTypeBase64` 返回的 `PKCS#8` 私钥类型标识。 |

### 密钥生成与密钥辅助函数

| 方法签名 | 说明 |
| --- | --- |
| `GenerateKeyPair(bits int) (privateKey, publicKey []byte, err error)` | 生成指定位宽的 `PKCS#1` 格式 `PEM` 密钥对（`RSA PRIVATE KEY` / `RSA PUBLIC KEY`）。 |
| `GenerateKeyPairPKCS8(bits int) (privateKey, publicKey []byte, err error)` | 生成指定位宽的 `PKCS#8` 私钥（`PRIVATE KEY`）与 `PKIX` 公钥（`PUBLIC KEY`）`PEM` 密钥对。 |
| `GenerateDefaultKeyPair() (privateKey, publicKey []byte, err error)` | 使用 `DefaultRSAKeyBits`（`2048` 位）生成 `PKCS#1` 格式 `PEM` 密钥对。 |
| `ExtractPKCS1PublicKey(privateKey []byte) ([]byte, error)` | 从 `PKCS#1` 格式的 `PEM` 私钥中提取对应的 `PKCS#1` 格式 `PEM` 公钥。 |
| `GetPrivateKeyType(privateKey []byte) (string, error)` | 检测 `PEM` 私钥格式，返回 `KeyTypePKCS1` 或 `KeyTypePKCS8`。 |
| `GetPrivateKeyTypeBase64(privateKeyBase64 string) (string, error)` | 检测 `Base64` 编码后的 `PEM` 私钥格式，返回 `KeyTypePKCS1` 或 `KeyTypePKCS8`。 |

### `OAEP` 加解密函数（推荐）

以下函数均自动识别 `PKIX`/`PKCS#1` 公钥与 `PKCS#8`/`PKCS#1` 私钥：

| 方法签名 | 说明 |
| --- | --- |
| `EncryptOAEP(plainText, publicKey []byte) ([]byte, error)` | 使用 `OAEP` 填充（默认 `SHA-256`、`label` 为 `nil`）加密数据。 |
| `DecryptOAEP(cipherText, privateKey []byte) ([]byte, error)` | 使用 `OAEP` 填充（默认 `SHA-256`、`label` 为 `nil`）解密数据。 |
| `EncryptOAEPWithHash(plainText, publicKey, label []byte, hash hash.Hash) ([]byte, error)` | 使用自定义 `label` 与哈希算法（如 `sha256.New()`、`sha512.New()`）执行 `OAEP` 加密（自 `v2.10.7` 起，`hash` 为 `nil` 时返回 `gcode.CodeInvalidParameter` 错误）。 |
| `DecryptOAEPWithHash(cipherText, privateKey, label []byte, hash hash.Hash) ([]byte, error)` | 使用与加密一致的 `label` 与哈希算法执行 `OAEP` 解密。 |
| `EncryptOAEPBase64(plainText []byte, publicKeyBase64 string) (string, error)` | 使用 `Base64` 编码的 `PEM` 公钥执行 `OAEP`（`SHA-256`）加密，返回 `Base64` 编码密文。 |
| `DecryptOAEPBase64(cipherTextBase64, privateKeyBase64 string) ([]byte, error)` | 使用 `Base64` 编码的 `PEM` 私钥解密 `Base64` 编码的 `OAEP` 密文。 |

### `PKCS#1 v1.5` 通用与指定格式函数（传统兼容）

| 方法签名 | 说明 |
| --- | --- |
| `Encrypt(plainText, publicKey []byte) ([]byte, error)` | 自动识别 `PKIX`/`PKCS#1` 公钥，使用 `PKCS#1 v1.5` 加密。 |
| `Decrypt(cipherText, privateKey []byte) ([]byte, error)` | 自动识别 `PKCS#8`/`PKCS#1` 私钥，使用 `PKCS#1 v1.5` 解密。 |
| `EncryptBase64(plainText []byte, publicKeyBase64 string) (string, error)` | 自动识别 `Base64` 编码的 `PEM` 公钥，执行 `PKCS#1 v1.5` 加密并返回 `Base64` 密文。 |
| `DecryptBase64(cipherTextBase64, privateKeyBase64 string) ([]byte, error)` | 自动识别 `Base64` 编码的 `PEM` 私钥，解密 `Base64` 密文。 |
| `EncryptPKIX(plainText, publicKey []byte) ([]byte, error)` | 使用标准 `PKIX`（`PUBLIC KEY`）公钥执行 `PKCS#1 v1.5` 加密。 |
| `EncryptPKCS1(plainText, publicKey []byte) ([]byte, error)` | 使用 `PKCS#1`（`RSA PUBLIC KEY`）公钥执行 `PKCS#1 v1.5` 加密。 |
| `DecryptPKCS8(cipherText, privateKey []byte) ([]byte, error)` | 使用 `PKCS#8`（`PRIVATE KEY`）私钥执行 `PKCS#1 v1.5` 解密。 |
| `DecryptPKCS1(cipherText, privateKey []byte) ([]byte, error)` | 使用 `PKCS#1`（`RSA PRIVATE KEY`）私钥执行 `PKCS#1 v1.5` 解密。 |
| `EncryptPKIXBase64(plainText []byte, publicKeyBase64 string) (string, error)` | 使用 `Base64` 编码的 `PKIX` 公钥加密并返回 `Base64` 密文。 |
| `EncryptPKCS1Base64(plainText []byte, publicKeyBase64 string) (string, error)` | 使用 `Base64` 编码的 `PKCS#1` 公钥加密并返回 `Base64` 密文。 |
| `DecryptPKCS8Base64(cipherTextBase64, privateKeyBase64 string) ([]byte, error)` | 使用 `Base64` 编码的 `PKCS#8` 私钥解密 `Base64` 密文。 |
| `DecryptPKCS1Base64(cipherTextBase64, privateKeyBase64 string) ([]byte, error)` | 使用 `Base64` 编码的 `PKCS#1` 私钥解密 `Base64` 密文。 |
| `EncryptPKCS8(plainText, publicKey []byte) ([]byte, error)` | **已废弃（Deprecated）**：`EncryptPKIX` 的兼容别名，请改用 `EncryptPKIX`。 |
| `EncryptPKCS8Base64(plainText []byte, publicKeyBase64 string) (string, error)` | **已废弃（Deprecated）**：`EncryptPKIXBase64` 的兼容别名，请改用 `EncryptPKIXBase64`。 |

:::warning 废弃 API 提示
在 `X.509` 规范中，与 `PKCS#8` 私钥配对的标准公钥格式称为 `PKIX`（`PEM` 头为 `PUBLIC KEY`），而非 `PKCS#8`。源码已将 `EncryptPKCS8` 与 `EncryptPKCS8Base64` 标记为 `Deprecated`，请统一使用 `EncryptPKIX` 与 `EncryptPKIXBase64`（新项目更推荐使用 `EncryptOAEP` / `EncryptOAEPBase64`）。
:::

## 使用示例

### 密钥对生成与公钥提取

```go
package main

import (
	"fmt"

	"github.com/gogf/gf/v2/crypto/grsa"
)

func main() {
	// 1. 生成默认 2048 位（grsa.DefaultRSAKeyBits）的 PKCS#1 格式密钥对
	privateKey, publicKey, err := grsa.GenerateDefaultKeyPair()
	if err != nil {
		panic(err)
	}
	fmt.Printf("Default PKCS#1 Private Key bytes: %d\n", len(privateKey))
	fmt.Printf("Default PKCS#1 Public Key  bytes: %d\n", len(publicKey))

	// 2. 从 PKCS#1 私钥提取对应的 PKCS#1 公钥
	extractedPub, err := grsa.ExtractPKCS1PublicKey(privateKey)
	if err != nil {
		panic(err)
	}
	fmt.Println("Extracted public key matches:", string(extractedPub) == string(publicKey))

	// 3. 生成指定位宽的 PKCS#1 格式密钥对（例如 4096 位）
	_, _, err = grsa.GenerateKeyPair(4096)
	if err != nil {
		panic(err)
	}

	// 4. 生成 PKCS#8 私钥 + PKIX 公钥格式密钥对
	privPKCS8, pubPKIX, err := grsa.GenerateKeyPairPKCS8(grsa.DefaultRSAKeyBits)
	if err != nil {
		panic(err)
	}
	fmt.Printf("PKCS#8 Private Key bytes: %d, PKIX Public Key bytes: %d\n", len(privPKCS8), len(pubPKIX))
}
```

### `OAEP` 加密解密与自定义哈希（推荐）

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

	// 1. 默认 OAEP 模式（内部使用 SHA-256，label 为 nil）
	cipherText, err := grsa.EncryptOAEP(plainText, publicKey)
	if err != nil {
		panic(err)
	}
	decrypted, err := grsa.DecryptOAEP(cipherText, privateKey)
	if err != nil {
		panic(err)
	}
	fmt.Println("OAEP (SHA-256):", string(decrypted))

	// 2. 自定义哈希算法与 label 的 OAEP 模式（加解密必须保持 label 与 hash 一致）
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

### `Base64` 便捷封装（`OAEP` 与 `PKCS#1 v1.5`）

当密钥与密文需要以单行文本形式存放在配置文件、环境变量或 `JSON` 中时，可先对 `PEM` 密钥做 `Base64` 编码，再配合 `*Base64` 系列函数使用：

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

	// 注意：*Base64 接口期望传入“PEM 文本经 Base64 编码后的字符串”
	privateKeyBase64 := base64.StdEncoding.EncodeToString(privateKey)
	publicKeyBase64 := base64.StdEncoding.EncodeToString(publicKey)

	plainText := []byte("Hello, GoFrame!")

	// 1. 推荐：OAEP Base64 加解密
	oaepCipherB64, err := grsa.EncryptOAEPBase64(plainText, publicKeyBase64)
	if err != nil {
		panic(err)
	}
	oaepPlain, err := grsa.DecryptOAEPBase64(oaepCipherB64, privateKeyBase64)
	if err != nil {
		panic(err)
	}
	fmt.Println("OAEP Base64:", string(oaepPlain))

	// 2. 传统兼容：PKCS#1 v1.5 Base64 加解密（自动识别密钥格式）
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

### 指定密钥格式加解密（`PKCS#1 v1.5`）

当需要明确限定密钥格式以对接历史系统时，可使用 `EncryptPKCS1`/`DecryptPKCS1`、`EncryptPKIX`/`DecryptPKCS8` 及其 `*Base64` 版本：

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

	// 1. PKCS#1 格式（PEM 字节）
	c1, err := grsa.EncryptPKCS1(plainText, pubPKCS1)
	if err != nil {
		panic(err)
	}
	p1, err := grsa.DecryptPKCS1(c1, privPKCS1)
	if err != nil {
		panic(err)
	}
	fmt.Println("PKCS#1:", string(p1))

	// 2. PKIX 公钥 + PKCS#8 私钥格式（替代已废弃的 EncryptPKCS8）
	c2, err := grsa.EncryptPKIX(plainText, pubPKIX)
	if err != nil {
		panic(err)
	}
	p2, err := grsa.DecryptPKCS8(c2, privPKCS8)
	if err != nil {
		panic(err)
	}
	fmt.Println("PKIX / PKCS#8:", string(p2))

	// 3. 指定格式的 Base64 版本（EncryptPKIXBase64 / DecryptPKCS8Base64 / EncryptPKCS1Base64 / DecryptPKCS1Base64）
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

### 私钥类型检测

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

	// 检测 PEM 字节格式的私钥类型
	keyType1, err := grsa.GetPrivateKeyType(privPKCS1)
	if err != nil {
		panic(err)
	}
	fmt.Println("Key Type 1:", keyType1, "is PKCS#1:", keyType1 == grsa.KeyTypePKCS1)

	// 检测 Base64 编码 PEM 格式的私钥类型
	privPKCS8B64 := base64.StdEncoding.EncodeToString(privPKCS8)
	keyType2, err := grsa.GetPrivateKeyTypeBase64(privPKCS8B64)
	if err != nil {
		panic(err)
	}
	fmt.Println("Key Type 2:", keyType2, "is PKCS#8:", keyType2 == grsa.KeyTypePKCS8)
}
```

## 注意事项

### 仅接受 `PEM`（或 `Base64` 编码的 `PEM`）密钥，不支持裸 `DER` 字节

`grsa` 内部所有解析密钥的函数均会调用标准库 `pem.Decode`，因此：

- 字节切片接口（如 `EncryptOAEP`、`DecryptOAEP`、`EncryptPKIX`、`GetPrivateKeyType` 等）**必须传入包含 `-----BEGIN ...-----` 头尾的 `PEM` 文本字节**；直接传入裸二进制 `DER` 字节会返回 `invalid public key` 或 `invalid private key` 错误。
- `*Base64` 系列接口（如 `EncryptOAEPBase64`、`DecryptOAEPBase64`、`GetPrivateKeyTypeBase64` 等）内部会先 `Base64` 解码再调用 `pem.Decode`，因此传入的字符串应当是**对完整 `PEM` 文本进行 `Base64` 编码后的结果**，而非单纯的 `DER` 字节的 `Base64`。
- 如果业务已有裸 `DER` 密钥，请先通过标准库 `pem.EncodeToMemory` 包装为 `PEM` 块后再传入 `grsa`。

### 密钥格式说明

- **`PKCS#1`**：传统的 `RSA` 专用格式，私钥 `PEM` 头为 `RSA PRIVATE KEY`，公钥 `PEM` 头为 `RSA PUBLIC KEY`。注意 `ExtractPKCS1PublicKey` 仅接受 `PKCS#1` 私钥。
- **`PKCS#8` / `PKIX`**：通用密钥格式，私钥 `PEM` 头为 `PRIVATE KEY`（`PKCS#8`），公钥 `PEM` 头为 `PUBLIC KEY`（`PKIX` / `X.509`）。
- 通用接口（`EncryptOAEP*`、`DecryptOAEP*`、`Encrypt`、`Decrypt`、`EncryptBase64`、`DecryptBase64`）会自动尝试解析上述两种格式。

### 明文长度限制与混合加密

`RSA` 加密对单次明文字节长度存在上限，取决于密钥位宽与填充模式：

- **`OAEP` 填充**：`最大明文字节数 = 密钥字节数 - 2 * 哈希输出字节数 - 2`
  - 例如：`2048` 位（`256` 字节）密钥配合默认 `SHA-256`（`32` 字节）最多加密 **`190` 字节**；配合 `SHA-512`（`64` 字节）最多加密 **`126` 字节**。
- **`PKCS#1 v1.5` 填充**：`最大明文字节数 = 密钥字节数 - 11`
  - 例如：`2048` 位密钥最多加密 **`245` 字节**。

如需加密任意长度的业务数据，请采用**混合加密方案**：每次随机生成对称密钥，用 [AES算法-gaes](https://goframe.org/docs/components/crypto-gaes)（或标准库 `AES-GCM`）加密正文，再用 `grsa.EncryptOAEP` 加密该对称密钥。

### 不含数字签名（`Sign`/`Verify`）接口

`grsa` 专注于 `RSA` 加解密与密钥管理，**不提供数字签名与验签接口**。若业务需要 `RSA` 数字签名（如 `RSA-PSS` 或 `RSASSA-PKCS1-v1_5`），请直接使用 Go 标准库 `crypto/rsa` 中的 `rsa.SignPSS`/`rsa.VerifyPSS` 或 `rsa.SignPKCS1v15`/`rsa.VerifyPKCS1v15`。

### 安全性建议

1. **密钥长度**：生产环境建议使用至少 `2048` 位（`grsa.DefaultRSAKeyBits`）密钥，更高安全要求可选用 `3072` 或 `4096` 位。
2. **优先使用 `OAEP`**：新项目统一使用 `EncryptOAEP*` 与 `DecryptOAEP*`，避免 `PKCS#1 v1.5`。
3. **私钥保管与轮换**：私钥应通过密钥管理服务（`KMS`）或受保护的凭据存储加载，切勿硬编码进代码仓库，并建立定期轮换机制。
