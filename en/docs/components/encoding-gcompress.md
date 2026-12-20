---
title: "Compression"
url: "https://goframe.org/en/docs/components/encoding-gcompress"
markdown_url: "https://goframe.org/en/docs/components/encoding-gcompress.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Components"
category: "Components / Encoding & Decoding"
published: "2024-11-24"
updated: "2026-12-18"
description: "Complete guide to the encoding/gcompress package in GoFrame supporting Zlib in-memory compression, GZip in-memory/stream/file compression, and Zip multi-path file and directory archiving with prefix-based extraction. Documents all 12 exported APIs with runnable examples, plus v2.10.6 Zip Slip path traversal and symlink escape protection (#5010) and decompression reader cleanup fixes (#5013)."
keywords: ["GoFrame", "GoFrame framework", "gcompress", "compression", "decompression", "Zlib", "UnZlib", "GZip", "UnGzip", "GzipFile", "GzipPathWriter", "UnGzipFile", "Zip", "ZipPath", "ZipPathWriter", "ZipPathContent", "UnZipFile", "UnZipContent", "Zip Slip", "path traversal protection", "os.Root"]
---

# Compression

## Introduction

The `gcompress` component provides compression and decompression utilities for binary data, files, and directories across three formats:

- **`Zlib`**: Lightweight in-memory byte slice compression and decompression.
- **`GZip`**: Compression and decompression for in-memory byte slices, local files, and any `io.Writer`, with configurable compression levels.
- **`Zip`**: Archiving of single or multiple (comma-separated) files and directories to `.zip` files, `io.Writer`, or `[]byte`, plus full or prefix-filtered extraction from files or memory.

**Usage**:

```go
import "github.com/gogf/gf/v2/encoding/gcompress"
```

**API Documentation**:

[https://pkg.go.dev/github.com/gogf/gf/v2/encoding/gcompress](https://pkg.go.dev/github.com/gogf/gf/v2/encoding/gcompress)

## API Reference

### 1. `Zlib` Compression

| Signature | Description |
| --- | --- |
| `Zlib(data []byte) ([]byte, error)` | Compresses `data` using the `zlib` algorithm. When `len(data) < 13`, returns `data, nil` unchanged without compressing. |
| `UnZlib(data []byte) ([]byte, error)` | Decompresses `data` using the `zlib` algorithm. When `len(data) < 13`, returns `data, nil` unchanged; ensures the underlying reader is closed on return. |

### 2. `GZip` Compression

| Signature | Description |
| --- | --- |
| `Gzip(data []byte, level ...int) ([]byte, error)` | Compresses `data` using `gzip`. The optional `level` sets the compression level (accepts Go standard library `compress/gzip` values `-2` through `9`, defaulting to `gzip.DefaultCompression`); returns an error for invalid levels. |
| `GzipFile(srcFilePath, dstFilePath string, level ...int) (err error)` | Compresses local file `srcFilePath` and writes the `gzip` output to `dstFilePath`. |
| `GzipPathWriter(filePath string, writer io.Writer, level ...int) error` | Reads `filePath` and writes the `gzip`-compressed stream to `writer`. |
| `UnGzip(data []byte) ([]byte, error)` | Decompresses `gzip`-encoded `data`, ensuring the underlying reader is properly closed on both success and error paths. |
| `UnGzipFile(srcFilePath, dstFilePath string) error` | Decompresses `gzip` file `srcFilePath` and writes the output to `dstFilePath`. |

### 3. `Zip` Archiving & Extraction

| Signature | Description |
| --- | --- |
| `ZipPath(fileOrFolderPaths, dstFilePath string, prefix ...string) error` | Compresses files or directories into a `.zip` file at `dstFilePath`. `fileOrFolderPaths` accepts multiple comma-separated (`,`) paths; automatically excludes `dstFilePath` itself if it resides inside a zipped directory; optional `prefix` sets the internal archive path prefix. |
| `ZipPathWriter(fileOrFolderPaths string, writer io.Writer, prefix ...string) error` | Compresses single or multiple comma-separated files/directories into a `zip` stream written to `writer` (ideal for HTTP archive downloads). |
| `ZipPathContent(fileOrFolderPaths string, prefix ...string) ([]byte, error)` | Compresses single or multiple comma-separated files/directories and returns the resulting `zip` archive as `[]byte` in memory. |
| `UnZipFile(zippedFilePath, dstFolderPath string, zippedPrefix ...string) error` | Extracts a `.zip` file to `dstFolderPath`. Optional `zippedPrefix` extracts only entries under that archive prefix directory (stripping the prefix from extracted paths). |
| `UnZipContent(zippedContent []byte, dstFolderPath string, zippedPrefix ...string) error` | Extracts an in-memory `zip` archive byte slice to `dstFolderPath`, supporting the same `zippedPrefix` selective extraction. |

## Security & Resource Cleanup (`v2.10.6+`)

:::warning `Zip Slip` Path Traversal & Symlink Escape Protection (`#5010`)
Starting in **`v2.10.6`**, `UnZipFile` and `UnZipContent` enforce strict `Zip Slip` protection during extraction:
1. **Root Anchoring (`os.OpenRoot`)**: Before extracting, the destination directory is opened via `os.OpenRoot(dstFolderPath)`. All directory creations (`root.MkdirAll`) and file writes (`root.OpenFile`) are confined strictly within that root.
2. **Path Normalization & Traversal Rejection (`filepath.IsLocal`)**: Archive entry names have `\` normalized to `/` and leading/trailing `/` trimmed, then are validated with `filepath.IsLocal` and `filepath.Clean`. Entries collapsing to empty or `.` are skipped; traversal entries such as `../evil.txt`, `a/../../evil.txt`, `..\evil.txt`, or absolute paths are rejected with `gcode.CodeInvalidParameter`.
3. **Symlink Escape Prevention**: If `dstFolderPath` contains a pre-existing symlink pointing outside the destination root, `os.Root` blocks writes through it, while symlinks resolving inside `dstFolderPath` continue to work normally.
4. **Whole-Segment Prefix Matching**: `zippedPrefix` matches complete path segments only (for example, prefix `"a"` matches `"a/..."` and does not match sibling directory `"ab/..."` or file `"abc.txt"`).
:::

:::info Decompression Reader Cleanup (`#5013`) & Untrusted Archives
- Starting in **`v2.10.6`**, `UnZlib` and `UnGzip` consistently use `defer reader.Close()` with `io.ReadAll`, preventing reader leaks on both successful decompression and error paths (including truncated or corrupted inputs).
- `gcompress` does not enforce an upper limit on decompressed output size. When processing untrusted user-uploaded archives, enforce application-level size and entry-count limits to mitigate zip bombs.
:::

## Examples

### 1. In-Memory `Zlib` Compression & Decompression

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

Output:

```text
Original: 43 bytes -> Zlib compressed: 49 bytes
UnZlib result: GoFrame gcompress Zlib compression example!
```

:::note Short Input Threshold
`Zlib` and `UnZlib` return inputs shorter than `13` bytes unchanged without compressing or decompressing, avoiding size overhead from `zlib` headers and checksums on tiny payloads.
:::

### 2. `GZip` In-Memory, File & `io.Writer` Compression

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
	// 1. In-memory GZip compression and decompression with an explicit level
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

	// 2. File-level GZip compression and decompression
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

	// 3. Stream a GZip-compressed file to an io.Writer using GzipPathWriter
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

Output:

```text
Gzip: 59 -> 46 bytes, UnGzip: Hello GoFrame GZip! Hello GoFrame GZip! Hello GoFrame GZip!
UnGzipFile content: GZip file content demo
GzipPathWriter stream: GZip file content demo
```

### 3. `Zip` Multi-Path Archiving & Prefix-Filtered Extraction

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

	// Prepare two sample directories
	dirA := filepath.Join(tmpDir, "dirA")
	dirB := filepath.Join(tmpDir, "dirB")
	if err = gfile.PutContents(filepath.Join(dirA, "a.txt"), "hello from dirA"); err != nil {
		panic(err)
	}
	if err = gfile.PutContents(filepath.Join(dirB, "b.txt"), "hello from dirB"); err != nil {
		panic(err)
	}

	// 1. Archive multiple comma-separated paths into a .zip file under prefix "bundle"
	zipFile := filepath.Join(tmpDir, "archive.zip")
	if err = gcompress.ZipPath(dirA+","+dirB, zipFile, "bundle"); err != nil {
		panic(err)
	}

	// Extract the entire archive
	extractAll := filepath.Join(tmpDir, "extract_all")
	if err = gcompress.UnZipFile(zipFile, extractAll); err != nil {
		panic(err)
	}
	fmt.Println("UnZipFile a.txt:", gfile.GetContents(filepath.Join(extractAll, "bundle", "a.txt")))
	fmt.Println("UnZipFile b.txt:", gfile.GetContents(filepath.Join(extractAll, "bundle", "b.txt")))

	// 2. Build an in-memory Zip archive and selectively extract only the "dirA" prefix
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

	// 3. Stream a Zip archive directly into any io.Writer
	var streamBuf bytes.Buffer
	if err = gcompress.ZipPathWriter(dirA, &streamBuf); err != nil {
		panic(err)
	}
	fmt.Println("ZipPathWriter stream bytes > 0:", streamBuf.Len() > 0)
}
```

Output:

```text
UnZipFile a.txt: hello from dirA
UnZipFile b.txt: hello from dirB
UnZipContent (prefix=dirA) a.txt: hello from dirA
b.txt exists in extract_dirA: false
ZipPathWriter stream bytes > 0: true
```

## Related Components

- [Binary](https://goframe.org/en/docs/components/encoding-gbinary)
- [BASE64](https://goframe.org/en/docs/components/encoding-gbase64)
- [File](https://goframe.org/en/docs/components/os-gfile)
