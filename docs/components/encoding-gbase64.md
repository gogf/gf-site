---
title: "BASE64编解码-gbase64"
url: "https://goframe.org/docs/components/encoding-gbase64"
markdown_url: "https://goframe.org/docs/components/encoding-gbase64.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "组件列表"
category: "组件列表 / 编码解码"
published: "2024-10-21"
updated: "2026-12-18"
description: "详细介绍 GoFrame 框架 encoding/gbase64 组件的 BASE64 编解码能力，封装 Go 标准库 base64.StdEncoding，提供面向字节切片、字符串与本地文件的全部 13 个公开编解码接口及其 Must* 快捷变体。涵盖方法签名一览、编码字符集与错误处理注意事项，以及字符串、字节与文件编解码的完整可运行示例。"
keywords: ["GoFrame", "GoFrame框架", "gbase64", "BASE64", "BASE64编解码", "Encode", "EncodeString", "EncodeToString", "EncodeFile", "MustEncodeFile", "EncodeFileToString", "MustEncodeFileToString", "Decode", "MustDecode", "DecodeString", "MustDecodeString", "DecodeToString", "MustDecodeToString", "StdEncoding"]
---

# BASE64编解码-gbase64

## 基本介绍

`gbase64` 组件基于 Go 标准库 `encoding/base64`（`base64.StdEncoding`）封装，提供简洁易用的 `BASE64` 编解码方法，覆盖 `[]byte` 字节切片、`string` 字符串以及本地文件内容的编码与解码，并提供对应的 `Must*` 快捷方法变体。

**使用方式**：

```go
import "github.com/gogf/gf/v2/encoding/gbase64"
```

**接口文档**：

[https://pkg.go.dev/github.com/gogf/gf/v2/encoding/gbase64](https://pkg.go.dev/github.com/gogf/gf/v2/encoding/gbase64)

## 接口列表

### 1. 编码接口

| 方法签名 | 说明 |
| --- | --- |
| `Encode(src []byte) []byte` | 将字节切片 `src` 进行标准 `BASE64` 编码，返回编码后的字节切片。 |
| `EncodeString(src string) string` | 将字符串 `src` 进行标准 `BASE64` 编码，返回编码后的字符串。 |
| `EncodeToString(src []byte) string` | 将字节切片 `src` 进行标准 `BASE64` 编码，直接返回编码后的字符串。 |
| `EncodeFile(path string) ([]byte, error)` | 读取文件 `path` 的全部内容并进行 `BASE64` 编码，返回编码后的字节切片；文件读取失败时返回包装后的错误。 |
| `MustEncodeFile(path string) []byte` | `EncodeFile` 的快捷版本，发生错误时直接 `panic`。 |
| `EncodeFileToString(path string) (string, error)` | 读取文件 `path` 的全部内容并进行 `BASE64` 编码，返回编码后的字符串；文件读取失败时返回错误。 |
| `MustEncodeFileToString(path string) string` | `EncodeFileToString` 的快捷版本，发生错误时直接 `panic`。 |

### 2. 解码接口

| 方法签名 | 说明 |
| --- | --- |
| `Decode(data []byte) ([]byte, error)` | 对 `BASE64` 字节切片 `data` 进行解码，返回原始字节切片；输入非法时返回包装后的错误。 |
| `MustDecode(data []byte) []byte` | `Decode` 的快捷版本，解码失败时直接 `panic`。 |
| `DecodeString(data string) ([]byte, error)` | 对 `BASE64` 字符串 `data` 进行解码，返回原始字节切片；输入非法时返回错误。 |
| `MustDecodeString(data string) []byte` | `DecodeString` 的快捷版本，解码失败时直接 `panic`。 |
| `DecodeToString(data string) (string, error)` | 对 `BASE64` 字符串 `data` 进行解码，并将结果直接转换为字符串返回；输入非法时返回错误。 |
| `MustDecodeToString(data string) string` | `DecodeToString` 的快捷版本，解码失败时直接 `panic`。 |

## 使用注意事项

1. **标准字符集（`base64.StdEncoding`）**：`gbase64` 统一采用 RFC 4648 标准字母表（包含 `+`、`/` 与 `=` 填充符）。若业务场景需要 URL 安全编码（使用 `-`、`_`）或无填充编码（如 `JWT`），请直接使用 Go 标准库 `encoding/base64` 中的 `base64.URLEncoding` 或 `base64.RawURLEncoding`。
2. **`Must*` 方法的 `panic` 行为**：`MustEncodeFile*` 与 `MustDecode*` 在遇到文件不存在、无权限或非法 `BASE64` 输入时会直接触发 `panic`，建议仅用于可信静态数据、初始化或测试场景；处理外部用户输入时请使用返回 `error` 的常规方法。
3. **大文件编码内存占用**：`EncodeFile` 与 `EncodeFileToString` 内部通过 `os.ReadFile` 将整个文件一次性读入内存；若需处理大体积文件，建议使用标准库 `base64.NewEncoder` 配合流式 `io.Copy`。

## 使用示例

### 1. 字符串与字节切片编解码

```go
package main

import (
	"fmt"

	"github.com/gogf/gf/v2/encoding/gbase64"
)

func main() {
	src := "GoFrame BASE64 编解码示例"

	// 字符串编码与解码
	encodedStr := gbase64.EncodeString(src)
	fmt.Println("EncodeString:", encodedStr)

	decodedStr, err := gbase64.DecodeToString(encodedStr)
	if err != nil {
		panic(err)
	}
	fmt.Println("DecodeToString:", decodedStr)

	// 字节切片编码与解码
	encodedBytes := gbase64.Encode([]byte("foobar"))
	fmt.Println("Encode:", string(encodedBytes))
	fmt.Println("EncodeToString:", gbase64.EncodeToString([]byte("foobar")))

	decodedBytes, err := gbase64.Decode(encodedBytes)
	if err != nil {
		panic(err)
	}
	fmt.Println("Decode:", string(decodedBytes))

	// DecodeString 与 Must* 快捷方法（仅用于确定合法的输入）
	b, err := gbase64.DecodeString("Zm9vYmFy")
	if err != nil {
		panic(err)
	}
	fmt.Println("DecodeString:", string(b))
	fmt.Println("MustDecodeToString:", gbase64.MustDecodeToString("Zm9vYmFy"))
}
```

执行后，输出结果为：

```text
EncodeString: R29GcmFtZSBCQVNFNjQg57yW6Kej56CB56S65L6L
DecodeToString: GoFrame BASE64 编解码示例
Encode: Zm9vYmFy
EncodeToString: Zm9vYmFy
Decode: foobar
DecodeString: foobar
MustDecodeToString: foobar
```

### 2. 文件内容 `BASE64` 编码

```go
package main

import (
	"fmt"
	"os"
	"path/filepath"

	"github.com/gogf/gf/v2/encoding/gbase64"
)

func main() {
	tmpDir, err := os.MkdirTemp("", "gbase64-demo-*")
	if err != nil {
		panic(err)
	}
	defer os.RemoveAll(tmpDir)

	filePath := filepath.Join(tmpDir, "demo.txt")
	if err = os.WriteFile(filePath, []byte("hello goframe"), 0644); err != nil {
		panic(err)
	}

	// 将文件内容编码为 BASE64 字节切片
	encodedBytes, err := gbase64.EncodeFile(filePath)
	if err != nil {
		panic(err)
	}
	fmt.Println("EncodeFile:", string(encodedBytes))

	// 将文件内容直接编码为 BASE64 字符串
	encodedStr, err := gbase64.EncodeFileToString(filePath)
	if err != nil {
		panic(err)
	}
	fmt.Println("EncodeFileToString:", encodedStr)

	// Must* 版本（文件确定存在时使用）
	fmt.Println("MustEncodeFileToString:", gbase64.MustEncodeFileToString(filePath))
	fmt.Println("MustDecode:", string(gbase64.MustDecode(encodedBytes)))
}
```

执行后，输出结果为：

```text
EncodeFile: aGVsbG8gZ29mcmFtZQ==
EncodeFileToString: aGVsbG8gZ29mcmFtZQ==
MustEncodeFileToString: aGVsbG8gZ29mcmFtZQ==
MustDecode: hello goframe
```

## 相关组件

- [二进制编解码-gbinary](https://goframe.org/docs/components/encoding-gbinary)
- [URL编解码-gurl](https://goframe.org/docs/components/encoding-gurl)
- [压缩/解压-gcompress](https://goframe.org/docs/components/encoding-gcompress)
