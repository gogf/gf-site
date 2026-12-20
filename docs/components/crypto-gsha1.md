---
title: "SHA1算法-gsha1"
url: "https://goframe.org/docs/components/crypto-gsha1"
markdown_url: "https://goframe.org/docs/components/crypto-gsha1.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "组件列表"
category: "组件列表 / 加密解密"
published: "2024-10-21"
updated: "2026-12-18"
description: "在GoFrame框架中使用gsha1组件计算SHA-1摘要。gsha1基于Go标准库crypto/sha1封装，导出Encrypt、EncryptFile与MustEncryptFile三个函数，支持任意类型数据与大文件流式SHA-1计算，输出40位小写十六进制摘要字符串，适用于传统协议兼容与非安全场景校验，同时提供现代安全算法迁移建议。"
keywords: ["GoFrame", "GoFrame框架", "gsha1", "SHA1", "SHA-1", "哈希算法", "数据摘要", "文件校验", "Encrypt", "EncryptFile", "MustEncryptFile", "历史兼容", "数据指纹", "crypto", "gconv"]
---

# SHA1算法-gsha1

## 基本介绍

`gsha1` 组件提供了 `SHA-1`（`Secure Hash Algorithm 1`）摘要算法的便捷封装，底层基于 Go 标准库 `crypto/sha1` 实现，用于生成 `160` 位（`20` 字节）摘要并以 `40` 位小写十六进制字符串形式返回。

:::warning 安全性警告
`SHA-1` 已存在实际可行的碰撞攻击（如 `SHAttered` 攻击），并已被 `NIST` 及现代 `TLS`/`PKI` 规范废弃。**请勿在新建项目的数字签名、密码哈希或防篡改安全校验中使用 `SHA-1`**。
- 安全数据摘要与文件完整性校验：请优先使用 [SHA256算法-gsha256](https://goframe.org/docs/components/crypto-gsha256) 或 [SHA512算法-gsha512](https://goframe.org/docs/components/crypto-gsha512)。
- 用户口令存储：请使用 `bcrypt`、`scrypt` 或 `Argon2` 等专用口令哈希算法。
- `gsha1` 仅建议用于**历史系统协议兼容**（如旧版第三方回调校验、传统对象指纹）及**非安全校验场景**。
:::

## 使用方式

```go
import "github.com/gogf/gf/v2/crypto/gsha1"
```

## 接口文档

[https://pkg.go.dev/github.com/gogf/gf/v2/crypto/gsha1](https://pkg.go.dev/github.com/gogf/gf/v2/crypto/gsha1)

## API 方法一览

`gsha1` 包共导出以下三个函数，均返回 `40` 位小写十六进制字符串：

| 方法签名 | 说明 |
| --- | --- |
| `Encrypt(v any) string` | 对任意类型变量 `v` 计算 `SHA-1` 摘要，内部通过 `gconv.Bytes(v)` 转换后计算，返回 `40` 位小写十六进制字符串。 |
| `EncryptFile(path string) (encrypt string, err error)` | 流式读取指定路径 `path` 的文件内容并计算 `SHA-1` 摘要；文件打开或读取失败时返回空字符串及包装后的 `gerror` 错误。 |
| `MustEncryptFile(path string) string` | `EncryptFile` 的快捷版本，计算失败时直接 `panic`，适合脚本、启动初始化或单元测试场景。 |

## 使用示例

### 计算任意类型数据的 `SHA-1` 摘要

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
	// 计算字符串的 SHA-1 摘要（40 位小写十六进制字符串）
	strHash := gsha1.Encrypt("pibigstar")
	fmt.Println("String SHA-1:", strHash)
	// Output:
	// String SHA-1: 5b4c1c2a08ca85ddd031ef8627414f4cb2620b41

	// 计算字节切片的 SHA-1 摘要
	bytesHash := gsha1.Encrypt([]byte("Hello Go Frame"))
	fmt.Println("Bytes  SHA-1:", bytesHash)
	// Output:
	// Bytes  SHA-1: 8b05d3ba24b8d2374b8f5149d9f3fbada14ea984

	// 计算结构体的 SHA-1 摘要（内部经 gconv.Bytes 转换）
	structHash := gsha1.Encrypt(&User{Name: "GoFrame", Age: 6})
	fmt.Println("Struct SHA-1:", structHash)
}
```

### 计算文件内容的 `SHA-1` 摘要

`EncryptFile` 与 `MustEncryptFile` 内部采用 `io.Copy` 流式读取，适合常规文件及大文件摘要计算：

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

	// 推荐：显式处理错误
	fileHash, err := gsha1.EncryptFile(filePath)
	if err != nil {
		panic(err)
	}
	fmt.Println("EncryptFile:    ", fileHash)
	// Output:
	// EncryptFile:     8b05d3ba24b8d2374b8f5149d9f3fbada14ea984

	// 便捷版本：发生错误时直接 panic
	fmt.Println("MustEncryptFile:", gsha1.MustEncryptFile(filePath))
}
```

## 注意事项

1. **单向摘要不可逆**：`SHA-1` 是单向摘要算法，不能从哈希值反向还原明文；可逆加密请使用 [AES算法-gaes](https://goframe.org/docs/components/crypto-gaes) 或 [RSA算法-grsa](https://goframe.org/docs/components/crypto-grsa)。
2. **新系统算法升级**：除非因兼容存量协议必须使用 `SHA-1`，新项目应一律使用 [SHA256算法-gsha256](https://goframe.org/docs/components/crypto-gsha256) 或 [SHA512算法-gsha512](https://goframe.org/docs/components/crypto-gsha512)。
3. **跨语言与结构体输入**：`Encrypt(v any)` 内部依赖 `gconv.Bytes(v)` 进行转换；若需跨语言严格对齐摘要结果，请先将数据序列化为明确的 `[]byte` 或 `string` 后再调用 `gsha1.Encrypt`。
4. **错误处理建议**：生产环境请优先使用 `EncryptFile` 并检查 `err`，避免因文件路径错误或权限不足触发 `MustEncryptFile` 的 `panic`。

## 与其他哈希算法对比

| 算法 | 对应组件 | 输出位宽 | 十六进制长度 | 安全性 | 适用场景 |
| --- | --- | --- | --- | --- | --- |
| `MD5` | [MD5算法-gmd5](https://goframe.org/docs/components/crypto-gmd5) | `128` 位（`16` 字节） | `32` 字符 | 已不安全（存在碰撞攻击） | 仅用于非安全场景的普通校验 |
| **`SHA-1`** | **`gsha1`** | **`160` 位（`20` 字节）** | **`40` 字符** | **存在实际碰撞攻击** | **历史兼容，不推荐用于安全场景** |
| `SHA-256` | [SHA256算法-gsha256](https://goframe.org/docs/components/crypto-gsha256) | `256` 位（`32` 字节） | `64` 字符 | 安全 | 绝大多数通用安全摘要与校验场景 |
| `SHA-512` | [SHA512算法-gsha512](https://goframe.org/docs/components/crypto-gsha512) | `512` 位（`64` 字节） | `128` 字符 | 高安全性 | 高安全要求、大文件校验及 64 位平台高性能摘要 |
