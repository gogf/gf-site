---
title: "压缩/解压-gcompress"
url: "https://goframe.org/docs/components/encoding-gcompress"
markdown_url: "https://goframe.org/docs/components/encoding-gcompress.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "组件列表"
category: "组件列表 / 编码解码"
published: "2024-10-21"
updated: "2026-12-18"
description: "详细介绍 GoFrame 框架 encoding/gcompress 模块的数据压缩与解压缩能力，全面支持 Zlib 内存编解码、GZip 内存/流/文件压缩解压以及 Zip 单路径/多路径文件与目录归档压缩及按前缀解压。涵盖全部 12 个公开接口签名与完整可运行示例，并重点说明 v2.10.6 新增的 Zip Slip 路径穿越与符号链接逃逸安全防护（#5010）及解压 Reader 资源关闭修复（#5013）。"
keywords: ["GoFrame", "GoFrame框架", "gcompress", "压缩解压", "Zlib", "UnZlib", "GZip", "UnGzip", "GzipFile", "GzipPathWriter", "UnGzipFile", "Zip", "ZipPath", "ZipPathWriter", "ZipPathContent", "UnZipFile", "UnZipContent", "Zip Slip", "路径穿越防护", "os.Root"]
---

# 压缩/解压-gcompress

## 基本介绍

`gcompress` 组件提供了面向二进制数据、文件与目录的常用压缩和解压缩能力，全面支持以下三种算法与格式：

- **`Zlib`**：面向内存字节切片的轻量级压缩与解压。
- **`GZip`**：支持内存字节切片、本地文件以及任意 `io.Writer` 的压缩与解压，支持自定义压缩等级。
- **`Zip`**：支持单个或多个（逗号分隔）文件与目录的归档压缩（输出到 `.zip` 文件、`io.Writer` 或 `[]byte`）以及从文件或内存解压，支持归档前缀控制与按目录前缀局部解压。

**使用方式**：

```go
import "github.com/gogf/gf/v2/encoding/gcompress"
```

**接口文档**：

[https://pkg.go.dev/github.com/gogf/gf/v2/encoding/gcompress](https://pkg.go.dev/github.com/gogf/gf/v2/encoding/gcompress)

## 接口列表

### 1. `Zlib` 算法

| 方法签名 | 说明 |
| --- | --- |
| `Zlib(data []byte) ([]byte, error)` | 使用 `zlib` 算法压缩字节切片 `data`。当 `len(data) < 13` 时不执行压缩，直接原样返回 `data, nil`。 |
| `UnZlib(data []byte) ([]byte, error)` | 使用 `zlib` 算法解压字节切片 `data`。当 `len(data) < 13` 时直接原样返回 `data, nil`；解压完成后确保关闭内部读取流。 |

### 2. `GZip` 算法

| 方法签名 | 说明 |
| --- | --- |
| `Gzip(data []byte, level ...int) ([]byte, error)` | 使用 `gzip` 算法压缩字节切片 `data`。可选参数 `level` 用于指定压缩等级（支持标准库 `compress/gzip` 定义的 `-2` 至 `9`，默认使用 `gzip.DefaultCompression`）；传入非法等级时返回错误。 |
| `GzipFile(srcFilePath, dstFilePath string, level ...int) (err error)` | 将本地源文件 `srcFilePath` 按 `gzip` 算法压缩写入目标文件 `dstFilePath`。 |
| `GzipPathWriter(filePath string, writer io.Writer, level ...int) error` | 读取文件 `filePath` 并以 `gzip` 压缩流形式写入 `writer`。 |
| `UnGzip(data []byte) ([]byte, error)` | 使用 `gzip` 算法解压字节切片 `data`，并在成功与错误路径均正确关闭读取流。 |
| `UnGzipFile(srcFilePath, dstFilePath string) error` | 将 `gzip` 压缩文件 `srcFilePath` 解压写入目标文件 `dstFilePath`。 |

### 3. `Zip` 文件与目录归档

| 方法签名 | 说明 |
| --- | --- |
| `ZipPath(fileOrFolderPaths, dstFilePath string, prefix ...string) error` | 将文件或目录压缩为 `dstFilePath` 指定的 `.zip` 文件。`fileOrFolderPaths` 支持以逗号 `,` 分隔传入多个文件或目录路径；若 `dstFilePath` 位于被压缩目录内会自动排除自身；可选参数 `prefix` 用于设置归档内路径前缀。 |
| `ZipPathWriter(fileOrFolderPaths string, writer io.Writer, prefix ...string) error` | 将单个或多个（逗号分隔）文件/目录压缩为 `zip` 数据流并写入 `writer`（常用于 HTTP 打包下载响应流）。 |
| `ZipPathContent(fileOrFolderPaths string, prefix ...string) ([]byte, error)` | 将单个或多个（逗号分隔）文件/目录压缩为 `zip` 归档，直接返回内存中的 `[]byte`。 |
| `UnZipFile(zippedFilePath, dstFolderPath string, zippedPrefix ...string) error` | 将 `.zip` 文件解压到目标目录 `dstFolderPath`。可选参数 `zippedPrefix` 用于仅解压归档内指定前缀目录对应的内容（解压后自动剥离该前缀）。 |
| `UnZipContent(zippedContent []byte, dstFolderPath string, zippedPrefix ...string) error` | 将内存中的 `zip` 字节内容解压到目标目录 `dstFolderPath`，同样支持通过 `zippedPrefix` 指定局部解压前缀。 |

## 安全与资源释放说明（`v2.10.6+`）

:::warning `Zip Slip` 路径穿越与符号链接逃逸防护（`#5010`）
自 **`v2.10.6`** 起，`UnZipFile` 与 `UnZipContent` 内置了完整的 `Zip Slip` 安全校验机制：
1. **根目录锚定（`os.OpenRoot`）**：解压前对目标目录执行 `os.OpenRoot(dstFolderPath)`，所有子目录创建（`root.MkdirAll`）与文件写入（`root.OpenFile`）均严格约束在目标目录根内。
2. **路径规范化与越界拦截（`filepath.IsLocal`）**：所有归档条目路径都会统一将 `\` 转为 `/` 并去除首尾 `/`，经 `filepath.IsLocal` 与 `filepath.Clean` 校验；空路径与 `.` 会被安全跳过，包含 `../evil.txt`、`a/../../evil.txt`、`..\evil.txt` 或绝对路径等试图逃逸目标目录的条目会被直接拒绝，并返回 `gcode.CodeInvalidParameter` 错误。
3. **符号链接逃逸拦截**：若目标目录内预存指向目标目录外部的符号链接，`os.Root` 会阻止向其写入；指向目标目录内部的合法符号链接仍可正常写入。
4. **整段前缀匹配**：`zippedPrefix` 按完整路径段匹配（例如传入 `"a"` 仅匹配 `"a/..."`，不会误匹配同前缀兄弟目录 `"ab/..."` 或文件 `"abc.txt"`）。
:::

:::info 解压 Reader 资源关闭修复（`#5013`）与大文件提示
- 自 **`v2.10.6`** 起，`UnZlib` 与 `UnGzip` 统一使用 `defer reader.Close()` 配合 `io.ReadAll` 读取数据，无论解压成功还是遇到截断/损坏数据报错，都会及时释放底层解压读取器资源。
- `gcompress` 不会自动限制解压后的最大输出体积；在处理来自不可信外部来源的压缩包时，业务侧仍应结合文件大小、条目数量等策略防范压缩炸弹（Zip Bomb）。
:::

## 使用示例

### 1. `Zlib` 内存数据压缩与解压

```go
package main

import (
	"fmt"

	"github.com/gogf/gf/v2/encoding/gcompress"
)

func main() {
	src := []byte("GoFrame gcompress Zlib compression example!")

	compressed, err := gcompress.Zlib(src)
	if err != nil {
		panic(err)
	}
	fmt.Printf("Original: %d bytes -> Zlib compressed: %d bytes\n", len(src), len(compressed))

	uncompressed, err := gcompress.UnZlib(compressed)
	if err != nil {
		panic(err)
	}
	fmt.Println("UnZlib result:", string(uncompressed))
}
```

执行后，输出结果为：

```text
Original: 43 bytes -> Zlib compressed: 49 bytes
UnZlib result: GoFrame gcompress Zlib compression example!
```

:::note 关于短数据阈值
`Zlib` 与 `UnZlib` 对长度小于 `13` 字节的输入会直接原样返回（不压缩/不解压），以避免极短内容在添加 `zlib` 头部与校验和后反而膨胀。
:::

### 2. `GZip` 内存、文件与 `io.Writer` 压缩解压

```go
package main

import (
	"bytes"
	"compress/gzip"
	"fmt"
	"os"
	"path/filepath"

	"github.com/gogf/gf/v2/encoding/gcompress"
	"github.com/gogf/gf/v2/os/gfile"
)

func main() {
	// 1. 内存字节压缩与解压（可指定压缩等级，如 gzip.BestCompression）
	raw := []byte("Hello GoFrame GZip! Hello GoFrame GZip! Hello GoFrame GZip!")
	gzBytes, err := gcompress.Gzip(raw, gzip.BestCompression)
	if err != nil {
		panic(err)
	}
	plainBytes, err := gcompress.UnGzip(gzBytes)
	if err != nil {
		panic(err)
	}
	fmt.Printf("Gzip: %d -> %d bytes, UnGzip: %s\n", len(raw), len(gzBytes), string(plainBytes))

	// 2. 文件级 GZip 压缩、流写入与解压
	tmpDir, err := os.MkdirTemp("", "gcompress-gzip-*")
	if err != nil {
		panic(err)
	}
	defer os.RemoveAll(tmpDir)

	srcFile := filepath.Join(tmpDir, "source.txt")
	gzFile := filepath.Join(tmpDir, "source.txt.gz")
	dstFile := filepath.Join(tmpDir, "restored.txt")

	if err = gfile.PutContents(srcFile, "GZip file content demo"); err != nil {
		panic(err)
	}
	if err = gcompress.GzipFile(srcFile, gzFile, gzip.DefaultCompression); err != nil {
		panic(err)
	}
	if err = gcompress.UnGzipFile(gzFile, dstFile); err != nil {
		panic(err)
	}
	fmt.Println("UnGzipFile content:", gfile.GetContents(dstFile))

	// 3. 使用 GzipPathWriter 将文件压缩流写入自定义 io.Writer
	var buf bytes.Buffer
	if err = gcompress.GzipPathWriter(srcFile, &buf); err != nil {
		panic(err)
	}
	streamPlain, err := gcompress.UnGzip(buf.Bytes())
	if err != nil {
		panic(err)
	}
	fmt.Println("GzipPathWriter stream:", string(streamPlain))
}
```

执行后，输出结果为：

```text
Gzip: 59 -> 46 bytes, UnGzip: Hello GoFrame GZip! Hello GoFrame GZip! Hello GoFrame GZip!
UnGzipFile content: GZip file content demo
GzipPathWriter stream: GZip file content demo
```

### 3. `Zip` 多路径归档压缩与按前缀局部解压

```go
package main

import (
	"bytes"
	"fmt"
	"os"
	"path/filepath"

	"github.com/gogf/gf/v2/encoding/gcompress"
	"github.com/gogf/gf/v2/os/gfile"
)

func main() {
	tmpDir, err := os.MkdirTemp("", "gcompress-zip-*")
	if err != nil {
		panic(err)
	}
	defer os.RemoveAll(tmpDir)

	// 准备待压缩的两个目录
	dirA := filepath.Join(tmpDir, "dirA")
	dirB := filepath.Join(tmpDir, "dirB")
	if err = gfile.PutContents(filepath.Join(dirA, "a.txt"), "hello from dirA"); err != nil {
		panic(err)
	}
	if err = gfile.PutContents(filepath.Join(dirB, "b.txt"), "hello from dirB"); err != nil {
		panic(err)
	}

	// 1. 使用 ZipPath 将多个路径（逗号分隔）打包为 .zip 文件，并统一归档前缀为 "bundle"
	zipFile := filepath.Join(tmpDir, "archive.zip")
	if err = gcompress.ZipPath(dirA+","+dirB, zipFile, "bundle"); err != nil {
		panic(err)
	}

	// 解压整个归档文件
	extractAll := filepath.Join(tmpDir, "extract_all")
	if err = gcompress.UnZipFile(zipFile, extractAll); err != nil {
		panic(err)
	}
	fmt.Println("UnZipFile a.txt:", gfile.GetContents(filepath.Join(extractAll, "bundle", "a.txt")))
	fmt.Println("UnZipFile b.txt:", gfile.GetContents(filepath.Join(extractAll, "bundle", "b.txt")))

	// 2. 使用 ZipPathContent 生成内存 Zip 归档，并用 zippedPrefix 局部解压
	zipBytes, err := gcompress.ZipPathContent(dirA + "," + dirB)
	if err != nil {
		panic(err)
	}
	extractDirA := filepath.Join(tmpDir, "extract_dirA")
	if err = gcompress.UnZipContent(zipBytes, extractDirA, "dirA"); err != nil {
		panic(err)
	}
	fmt.Println("UnZipContent (prefix=dirA) a.txt:", gfile.GetContents(filepath.Join(extractDirA, "a.txt")))
	fmt.Println("b.txt exists in extract_dirA:", gfile.Exists(filepath.Join(extractDirA, "b.txt")))

	// 3. 使用 ZipPathWriter 将归档流写入任意 io.Writer
	var streamBuf bytes.Buffer
	if err = gcompress.ZipPathWriter(dirA, &streamBuf); err != nil {
		panic(err)
	}
	fmt.Println("ZipPathWriter stream bytes > 0:", streamBuf.Len() > 0)
}
```

执行后，输出结果为：

```text
UnZipFile a.txt: hello from dirA
UnZipFile b.txt: hello from dirB
UnZipContent (prefix=dirA) a.txt: hello from dirA
b.txt exists in extract_dirA: false
ZipPathWriter stream bytes > 0: true
```

## 相关组件

- [二进制编解码-gbinary](https://goframe.org/docs/components/encoding-gbinary)
- [BASE64编解码-gbase64](https://goframe.org/docs/components/encoding-gbase64)
- [文件管理-gfile](https://goframe.org/docs/components/os-gfile)
