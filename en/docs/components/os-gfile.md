---
title: "File"
url: "https://goframe.org/en/docs/components/os-gfile"
markdown_url: "https://goframe.org/en/docs/components/os-gfile.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Components"
category: "Components / OS & System"
published: "2024-11-24"
updated: "2026-12-18"
description: "Complete guide to the os/gfile file management component in GoFrame. Covers package constants and variables, reading and writing file contents with optional watch-backed caching, batch content replacement, modification time and size utilities, file sorting and searching, recursive directory scanning, system directories, file/directory creation and CopyOption copying, RemoveFile and RemoveAll deletion, Glob and MatchGlob wildcard matching, and path utilities."
keywords: ["GoFrame", "GoFrame framework", "gfile", "file management", "file operations", "file IO", "file caching", "directory scanning", "file copy", "CopyOption", "RemoveFile", "RemoveAll", "MatchGlob", "path operations", "content replacement", "file permissions", "temp directory"]
---

# File

## Introduction

The `gfile` file management component wraps and extends Go's standard `os` and `path/filepath` packages, providing rich and ergonomic file and directory operations.

**Usage**:

```go
import "github.com/gogf/gf/v2/os/gfile"
```

**API Documentation**:

[https://pkg.go.dev/github.com/gogf/gf/v2/os/gfile](https://pkg.go.dev/github.com/gogf/gf/v2/os/gfile)

:::tip
The list below covers commonly used methods. For full details and the latest additions, please refer to the API documentation: [https://pkg.go.dev/github.com/gogf/gf/v2/os/gfile](https://pkg.go.dev/github.com/gogf/gf/v2/os/gfile)
:::

## Constants and Variables

`gfile` exports the following common constants and package-level variable:

| Name | Type and Default Value | Description |
| --- | --- | --- |
| `Separator` | `const Separator = string(filepath.Separator)` | Path separator for the current OS (`/` on Unix/Linux/macOS, `\` on Windows). |
| `DefaultPermOpen` | `const DefaultPermOpen = os.FileMode(0666)` | Default permission mode used when opening or creating files (subject to process `umask`). |
| `DefaultPermCopy` | `const DefaultPermCopy = os.FileMode(0755)` | Default permission mode used when copying files or directories (applied when `CopyOption.PreserveMode` is `false` and `Mode` is `0`). |
| `DefaultReadBuffer` | `var DefaultReadBuffer = 1024` | Default read buffer size in bytes used by offset-scanning functions such as `GetNextCharOffset`; can be modified as needed. |

## Content Management

### `GetContents`

- Description: Reads the content of the specified file path and returns it as a string. Returns an empty string if reading fails (e.g., file does not exist or permission error).
- Signature:

```go
func GetContents(path string) string
```

- Example:

```go
func ExampleGetContents() {
	// init
	var (
		fileName = "gfile_example.txt"
		tempDir  = gfile.Temp("gfile_example_content")
		tempFile = gfile.Join(tempDir, fileName)
	)

	// write contents
	gfile.PutContents(tempFile, "goframe example content")

	// It reads and returns the file content as string.
	// It returns empty string if it fails reading, for example, with permission or IO error.
	fmt.Println(gfile.GetContents(tempFile))

	// Output:
	// goframe example content
}
```

### `GetContentsWithCache`

- Description: Reads file content with in-memory caching and an optional cache expiration duration (defaults to the `gf.gfile.cache` setting, `1m` by default). When the file changes, its cache entry is cleared automatically via `gfsnotify`. The registered watcher callback is automatically removed when the cache expires, and passing a negative `duration` skips both caching and file watching.
- Signature:

```go
func GetContentsWithCache(path string, duration ...time.Duration) string
```

- Example:

```go
func ExampleGetContentsWithCache() {
	// init
	var (
		fileName = "gfile_example.txt"
		tempDir  = gfile.Temp("gfile_example_cache")
		tempFile = gfile.Join(tempDir, fileName)
	)

	// write contents
	gfile.PutContents(tempFile, "goframe example content")

	// It reads the file content with cache duration of one minute,
	// which means it reads from cache after then without any IO operations within one minute.
	fmt.Println(gfile.GetContentsWithCache(tempFile, time.Minute))

	// write new contents will clear its cache
	gfile.PutContents(tempFile, "new goframe example content")

	// There's some delay for cache clearing after file content change.
	time.Sleep(time.Second * 1)

	// read contents
	fmt.Println(gfile.GetContentsWithCache(tempFile))

	// May Output:
	// goframe example content
	// new goframe example content
}
```

### `GetBytesWithCache`

- Description: Reads file content with in-memory caching and returns it as `[]byte`, clearing the cache automatically when the file changes. Cache expiration and watcher cleanup semantics match `GetContentsWithCache`.
- Signature:

```go
func GetBytesWithCache(path string, duration ...time.Duration) []byte
```

- Example:

```go
func ExampleGetBytesWithCache() {
	// init
	var (
		fileName = "gfile_example.txt"
		tempDir  = gfile.Temp("gfile_example_cache")
		tempFile = gfile.Join(tempDir, fileName)
	)

	// write contents
	gfile.PutContents(tempFile, "goframe example content")

	// It reads the file content with cache duration of one minute,
	// which means it reads from cache after then without any IO operations within one minute.
	fmt.Println(gfile.GetBytesWithCache(tempFile, time.Minute))

	// write new contents will clear its cache
	gfile.PutContents(tempFile, "new goframe example content")

	// There's some delay for cache clearing after file content change.
	time.Sleep(time.Second * 1)

	// read contents
	fmt.Println(gfile.GetBytesWithCache(tempFile))

	// May Output:
	// [103 111 102 114 97 109 101 32 101 120 97 109 112 108 101 32 99 111 110 116 101 110 116]
	// [110 101 119 32 103 111 102 114 97 109 101 32 101 120 97 109 112 108 101 32 99 111 110 116 101 110 116]
}
```

### `GetBytes`

- Description: Reads the content of the specified file path and returns it as a `[]byte` slice. Returns `nil` if reading fails.
- Signature:

```go
func GetBytes(path string) []byte
```

- Example:

```go
func ExampleGetBytes() {
	// init
	var (
		fileName = "gfile_example.txt"
		tempDir  = gfile.Temp("gfile_example_content")
		tempFile = gfile.Join(tempDir, fileName)
	)

	// write contents
	gfile.PutContents(tempFile, "goframe example content")

	// It reads and returns the file content as []byte.
	// It returns nil if it fails reading, for example, with permission or IO error.
	fmt.Println(gfile.GetBytes(tempFile))

	// Output:
	// [103 111 102 114 97 109 101 32 101 120 97 109 112 108 101 32 99 111 110 116 101 110 116]
}
```

### `GetBytesTilChar`

- Description: Reads file content starting at offset `start` up to the next occurrence of byte `char`, returning the content as `[]byte` (including the trailing `char`) along with the offset of `char`. Returns `nil, -1` if not found.
- Signature:

```go
func GetBytesTilChar(reader io.ReaderAt, char byte, start int64) ([]byte, int64)
```

- Example:

```go
func ExampleGetBytesTilChar() {
	// init
	var (
		fileName = "gfile_example.txt"
		tempDir  = gfile.Temp("gfile_example_content")
		tempFile = gfile.Join(tempDir, fileName)
	)

	// write contents
	gfile.PutContents(tempFile, "goframe example content")

	f, _ := gfile.OpenWithFlagPerm(tempFile, os.O_RDONLY, gfile.DefaultPermOpen)
	defer f.Close()

	// GetBytesTilChar returns the contents of the file as []byte
	// until the next specified byte `char` position.
	char, i := gfile.GetBytesTilChar(f, 'f', 0)
	fmt.Println(char)
	fmt.Println(i)

	// Output:
	// [103 111 102]
	// 2
}
```

### `GetBytesByTwoOffsets`

- Description: Reads file content in the half-open byte range `[start, end)` and returns it as `[]byte` (excluding the byte at `end`).
- Signature:

```go
func GetBytesByTwoOffsets(reader io.ReaderAt, start int64, end int64) []byte
```

- Example:

```go
func ExampleGetBytesByTwoOffsets() {
	// init
	var (
		fileName = "gfile_example.txt"
		tempDir  = gfile.Temp("gfile_example_content")
		tempFile = gfile.Join(tempDir, fileName)
	)

	// write contents
	gfile.PutContents(tempFile, "goframe example content")

	f, _ := gfile.OpenWithFlagPerm(tempFile, os.O_RDONLY, gfile.DefaultPermOpen)
	defer f.Close()

	// GetBytesByTwoOffsets returns the binary content in range [start, end).
	char := gfile.GetBytesByTwoOffsets(f, 0, 3)
	fmt.Println(char)

	// Output:
	// [103 111 102]
}
```

### `PutContents`

- Description: Writes string content to the specified file path, overwriting any existing content. Parent directories and the file are created recursively if they do not exist.
- Signature:

```go
func PutContents(path string, content string) error
```

- Example:

```go
func ExamplePutContents() {
	// init
	var (
		fileName = "gfile_example.txt"
		tempDir  = gfile.Temp("gfile_example_content")
		tempFile = gfile.Join(tempDir, fileName)
	)

	// It creates and puts content string into specified file path.
	// It automatically creates directory recursively if it does not exist.
	gfile.PutContents(tempFile, "goframe example content")

	// read contents
	fmt.Println(gfile.GetContents(tempFile))

	// Output:
	// goframe example content
}
```

### `PutBytes`

- Description: Writes byte slice content to the specified file path, overwriting any existing content. Parent directories and the file are created recursively if they do not exist.
- Signature:

```go
func PutBytes(path string, content []byte) error
```

- Example:

```go
func ExamplePutBytes() {
	// init
	var (
		fileName = "gfile_example.txt"
		tempDir  = gfile.Temp("gfile_example_content")
		tempFile = gfile.Join(tempDir, fileName)
	)

	// write contents
	gfile.PutBytes(tempFile, []byte("goframe example content"))

	// read contents
	fmt.Println(gfile.GetContents(tempFile))

	// Output:
	// goframe example content
}
```

### `PutContentsAppend`

- Description: Appends string content to the end of the specified file. Parent directories and the file are created recursively if they do not exist.
- Signature:

```go
func PutContentsAppend(path string, content string) error
```

- Example:

```go
func ExamplePutContentsAppend() {
	// init
	var (
		fileName = "gfile_example.txt"
		tempDir  = gfile.Temp("gfile_example_content")
		tempFile = gfile.Join(tempDir, fileName)
	)

	// write contents
	gfile.PutContents(tempFile, "goframe example content")

	// read contents
	fmt.Println(gfile.GetContents(tempFile))

	// It creates and appends content string into specified file path.
	// It automatically creates directory recursively if it does not exist.
	gfile.PutContentsAppend(tempFile, " append content")

	// read contents
	fmt.Println(gfile.GetContents(tempFile))

	// Output:
	// goframe example content
	// goframe example content append content
}
```

### `PutBytesAppend`

- Description: Appends byte slice content to the end of the specified file. Parent directories and the file are created recursively if they do not exist.
- Signature:

```go
func PutBytesAppend(path string, content []byte) error
```

- Example:

```go
func ExamplePutBytesAppend() {
	// init
	var (
		fileName = "gfile_example.txt"
		tempDir  = gfile.Temp("gfile_example_content")
		tempFile = gfile.Join(tempDir, fileName)
	)

	// write contents
	gfile.PutContents(tempFile, "goframe example content")

	// read contents
	fmt.Println(gfile.GetContents(tempFile))

	// write contents
	gfile.PutBytesAppend(tempFile, []byte(" append"))

	// read contents
	fmt.Println(gfile.GetContents(tempFile))

	// Output:
	// goframe example content
	// goframe example content append
}
```

### `GetNextCharOffset`

- Description: Scans `reader` starting from offset `start` and returns the offset of the first occurrence of byte `char`. Returns `-1` if not found.
- Signature:

```go
func GetNextCharOffset(reader io.ReaderAt, char byte, start int64) int64
```

- Example:

```go
func ExampleGetNextCharOffset() {
	// init
	var (
		fileName = "gfile_example.txt"
		tempDir  = gfile.Temp("gfile_example_content")
		tempFile = gfile.Join(tempDir, fileName)
	)

	// write contents
	gfile.PutContents(tempFile, "goframe example content")

	f, _ := gfile.OpenWithFlagPerm(tempFile, os.O_RDONLY, gfile.DefaultPermOpen)
	defer f.Close()

	// read contents
	index := gfile.GetNextCharOffset(f, 'f', 0)
	fmt.Println(index)

	// Output:
	// 2
}
```

### `GetNextCharOffsetByPath`

- Description: Opens the file at `path` and returns the offset of the first occurrence of byte `char` starting from `start`. Returns `-1` if not found or if the file cannot be opened.
- Signature:

```go
func GetNextCharOffsetByPath(path string, char byte, start int64) int64
```

- Example:

```go
func ExampleGetNextCharOffsetByPath() {
	// init
	var (
		fileName = "gfile_example.txt"
		tempDir  = gfile.Temp("gfile_example_content")
		tempFile = gfile.Join(tempDir, fileName)
	)

	// write contents
	gfile.PutContents(tempFile, "goframe example content")

	// read contents
	index := gfile.GetNextCharOffsetByPath(tempFile, 'f', 0)
	fmt.Println(index)

	// Output:
	// 2
}
```

### `GetBytesTilCharByPath`

- Description: Opens the file at `path`, reads from `start` up to the next occurrence of byte `char`, and returns the bytes (including `char`) along with its offset.
- Signature:

```go
func GetBytesTilCharByPath(path string, char byte, start int64) ([]byte, int64)
```

- Example:

```go
func ExampleGetBytesTilCharByPath() {
	// init
	var (
		fileName = "gfile_example.txt"
		tempDir  = gfile.Temp("gfile_example_content")
		tempFile = gfile.Join(tempDir, fileName)
	)

	// write contents
	gfile.PutContents(tempFile, "goframe example content")

	// read contents
	fmt.Println(gfile.GetBytesTilCharByPath(tempFile, 'f', 0))

	// Output:
	// [103 111 102] 2
}
```

### `GetBytesByTwoOffsetsByPath`

- Description: Opens the file at `path` and returns the binary content in the half-open range `[start, end)` as `[]byte`.
- Signature:

```go
func GetBytesByTwoOffsetsByPath(path string, start int64, end int64) []byte
```

- Example:

```go
func ExampleGetBytesByTwoOffsetsByPath() {
	// init
	var (
		fileName = "gfile_example.txt"
		tempDir  = gfile.Temp("gfile_example_content")
		tempFile = gfile.Join(tempDir, fileName)
	)

	// write contents
	gfile.PutContents(tempFile, "goframe example content")

	// read contents
	fmt.Println(gfile.GetBytesByTwoOffsetsByPath(tempFile, 0, 7))

	// Output:
	// [103 111 102 114 97 109 101]
}
```

### `ReadLines`

- Description: Reads file content line by line and passes each line as a `string` (with trailing `\r`/`\n` stripped) to `callback`. The default `64KB` `bufio.Scanner` token limit is lifted internally so arbitrarily long lines are read safely. Returning a non-`nil` error from `callback` stops scanning immediately and returns that error.
- Signature:

```go
func ReadLines(file string, callback func(line string) error) error
```

- Example:

```go
func ExampleReadLines() {
	// init
	var (
		fileName = "gfile_example.txt"
		tempDir  = gfile.Temp("gfile_example_content")
		tempFile = gfile.Join(tempDir, fileName)
	)

	// write contents
	gfile.PutContents(tempFile, "L1 goframe example content\nL2 goframe example content")

	// read contents
	gfile.ReadLines(tempFile, func(line string) error {
		// Process each line
		fmt.Println(line)
		return nil
	})

	// Output:
	// L1 goframe example content
	// L2 goframe example content
}
```

### `ReadLinesBytes`

- Description: Reads file content line by line and passes each line as `[]byte` to `callback`, also without the `64KB` per-line scanner limit.
- Signature:

```go
func ReadLinesBytes(file string, callback func(bytes []byte) error) error
```

- Example:

```go
func ExampleReadLinesBytes() {
	// init
	var (
		fileName = "gfile_example.txt"
		tempDir  = gfile.Temp("gfile_example_content")
		tempFile = gfile.Join(tempDir, fileName)
	)

	// write contents
	gfile.PutContents(tempFile, "L1 goframe example content\nL2 goframe example content")

	// read contents
	gfile.ReadLinesBytes(tempFile, func(bytes []byte) error {
		// Process each line
		fmt.Println(bytes)
		return nil
	})

	// Output:
	// [76 49 32 103 111 102 114 97 109 101 32 101 120 97 109 112 108 101 32 99 111 110 116 101 110 116]
	// [76 50 32 103 111 102 114 97 109 101 32 101 120 97 109 112 108 101 32 99 111 110 116 101 110 116]
}
```

### `Truncate`

- Description: Truncates the file at `path` to the specified byte size `size`.
- Note: If `path` is a symbolic link, this modifies the target file.
- Signature:

```go
func Truncate(path string, size int) (err error)
```

- Example:

```go
func ExampleTruncate() {
	// init
	var (
		path = gfile.Join(gfile.Temp("gfile_example_basic_dir"), "file1")
	)
	gfile.PutContents(path, "hello goframe")

	// Check the `path` size
	stat, _ := gfile.Stat(path)
	fmt.Println(stat.Size())

	// Truncate file
	gfile.Truncate(path, 0)

	// Check the `path` size again
	stat, _ = gfile.Stat(path)
	fmt.Println(stat.Size())

	// Output:
	// 13
	// 0
}
```

## Content Replacement

### `ReplaceFile`

- Description: Replaces occurrences of `search` with `replace` in the specified file.
- Signature:

```go
func ReplaceFile(search, replace, path string) error
```

- Example:

```go
func ExampleReplaceFile() {
	// init
	var (
		fileName = "gfile_example.txt"
		tempDir  = gfile.Temp("gfile_example_replace")
		tempFile = gfile.Join(tempDir, fileName)
	)

	// write contents
	gfile.PutContents(tempFile, "goframe example content")

	// read contents
	fmt.Println(gfile.GetContents(tempFile))

	// It replaces content directly by file path.
	gfile.ReplaceFile("content", "replace word", tempFile)

	fmt.Println(gfile.GetContents(tempFile))

	// Output:
	// goframe example content
	// goframe example replace word
}
```

### `ReplaceFileFunc`

- Description: Replaces the content of the specified file using a custom callback function `f` (only writes back to disk if the returned content differs from the original).
- Signature:

```go
func ReplaceFileFunc(f func(path, content string) string, path string) error
```

- Example:

```go
func ExampleReplaceFileFunc() {
	// init
	var (
		fileName = "gfile_example.txt"
		tempDir  = gfile.Temp("gfile_example_replace")
		tempFile = gfile.Join(tempDir, fileName)
	)

	// write contents
	gfile.PutContents(tempFile, "goframe example 123")

	// read contents
	fmt.Println(gfile.GetContents(tempFile))

	// It replaces content directly by file path and callback function.
	gfile.ReplaceFileFunc(func(path, content string) string {
		// Replace with regular match
		reg, _ := regexp.Compile(`\d{3}`)
		return reg.ReplaceAllString(content, "[num]")
	}, tempFile)

	fmt.Println(gfile.GetContents(tempFile))

	// Output:
	// goframe example 123
	// goframe example [num]
}
```

### `ReplaceDir`

- Description: Scans the specified directory and replaces `search` with `replace` in files matching `pattern`. Optional `recursive` controls recursive scanning.
- Signature:

```go
func ReplaceDir(search, replace, path, pattern string, recursive ...bool) error
```

- Example:

```go
func ExampleReplaceDir() {
	// init
	var (
		fileName = "gfile_example.txt"
		tempDir  = gfile.Temp("gfile_example_replace")
		tempFile = gfile.Join(tempDir, fileName)
	)

	// write contents
	gfile.PutContents(tempFile, "goframe example content")

	// read contents
	fmt.Println(gfile.GetContents(tempFile))

	// It replaces content of all files under specified directory recursively.
	gfile.ReplaceDir("content", "replace word", tempDir, "gfile_example.txt", true)

	// read contents
	fmt.Println(gfile.GetContents(tempFile))

	// Output:
	// goframe example content
	// goframe example replace word
}
```

### `ReplaceDirFunc`

- Description: Scans the specified directory and transforms content in files matching `pattern` using custom callback `f`. Optional `recursive` controls recursive scanning.
- Signature:

```go
func ReplaceDirFunc(f func(path, content string) string, path, pattern string, recursive ...bool) error
```

- Example:

```go
func ExampleReplaceDirFunc() {
	// init
	var (
		fileName = "gfile_example.txt"
		tempDir  = gfile.Temp("gfile_example_replace")
		tempFile = gfile.Join(tempDir, fileName)
	)

	// write contents
	gfile.PutContents(tempFile, "goframe example 123")

	// read contents
	fmt.Println(gfile.GetContents(tempFile))

	// It replaces content of all files under specified directory with custom callback function recursively.
	gfile.ReplaceDirFunc(func(path, content string) string {
		// Replace with regular match
		reg, _ := regexp.Compile(`\d{3}`)
		return reg.ReplaceAllString(content, "[num]")
	}, tempDir, "gfile_example.txt", true)

	fmt.Println(gfile.GetContents(tempFile))

	// Output:
	// goframe example 123
	// goframe example [num]
}
```

## File Time

### `MTime`

- Description: Gets the modification time of `path`. Returns zero `time.Time{}` if the path does not exist.
- Signature:

```go
func MTime(path string) time.Time
```

- Example:

```go
func ExampleMTime() {
	t := gfile.MTime(gfile.Temp())
	fmt.Println(t)

	// May Output:
	// 2021-11-02 15:18:43.901141 +0800 CST
}
```

### `MTimestamp`

- Description: Gets the modification timestamp of `path` in seconds. Returns `-1` if the path does not exist.
- Signature:

```go
func MTimestamp(path string) int64
```

- Example:

```go
func ExampleMTimestamp() {
	t := gfile.MTimestamp(gfile.Temp())
	fmt.Println(t)

	// May Output:
	// 1635838398
}
```

### `MTimestampMilli`

- Description: Gets the modification timestamp of `path` in milliseconds. Returns `-1` if the path does not exist.
- Signature:

```go
func MTimestampMilli(path string) int64
```

- Example:

```go
func ExampleMTimestampMilli() {
	t := gfile.MTimestampMilli(gfile.Temp())
	fmt.Println(t)

	// May Output:
	// 1635838529330
}
```

## File Size

### `Size`

- Description: Gets the size of `path` in bytes without formatting. Returns `0` if the path does not exist.
- Signature:

```go
func Size(path string) int64
```

- Example:

```go
func ExampleSize() {
	// init
	var (
		fileName = "gfile_example.txt"
		tempDir  = gfile.Temp("gfile_example_size")
		tempFile = gfile.Join(tempDir, fileName)
	)

	// write contents
	gfile.PutContents(tempFile, "0123456789")
	fmt.Println(gfile.Size(tempFile))

	// Output:
	// 10
}
```

### `SizeFormat`

- Description: Gets the size of `path` and formats it as a human-readable size string.
- Signature:

```go
func SizeFormat(path string) string
```

- Example:

```go
func ExampleSizeFormat() {
	// init
	var (
		fileName = "gfile_example.txt"
		tempDir  = gfile.Temp("gfile_example_size")
		tempFile = gfile.Join(tempDir, fileName)
	)

	// write contents
	gfile.PutContents(tempFile, "0123456789")
	fmt.Println(gfile.SizeFormat(tempFile))

	// Output:
	// 10.00B
}
```

### `ReadableSize`

- Description: Gets the size of `path` and formats it in a human-readable form (calls `FormatSize(Size(path))`).
- Signature:

```go
func ReadableSize(path string) string
```

- Example:

```go
func ExampleReadableSize() {
	// init
	var (
		fileName = "gfile_example.txt"
		tempDir  = gfile.Temp("gfile_example_size")
		tempFile = gfile.Join(tempDir, fileName)
	)

	// write contents
	gfile.PutContents(tempFile, "01234567899876543210")
	fmt.Println(gfile.ReadableSize(tempFile))

	// Output:
	// 20.00B
}
```

### `StrToSize`

- Description: Converts a formatted size string (e.g., `"100MB"`, `"1.5G"`, case-insensitive) into bytes. Returns `-1` for unrecognized units.
- Signature:

```go
func StrToSize(sizeStr string) int64
```

- Example:

```go
func ExampleStrToSize() {
	size := gfile.StrToSize("100MB")
	fmt.Println(size)

	// Output:
	// 104857600
}
```

### `FormatSize`

- Description: Formats a byte count into a human-readable string with units `B`, `K`, `M`, `G`, `T`, `P`, `E`, `Z`, `Y`, or `BB` (returns `"TooLarge"` if larger).
- Signature:

```go
func FormatSize(raw int64) string
```

- Example:

```go
func ExampleFormatSize() {
	sizeStr := gfile.FormatSize(104857600)
	fmt.Println(sizeStr)
	sizeStr0 := gfile.FormatSize(1024)
	fmt.Println(sizeStr0)
	sizeStr1 := gfile.FormatSize(999999999999999999)
	fmt.Println(sizeStr1)

	// Output:
	// 100.00M
	// 1.00K
	// 888.18P
}
```

## File Sorting

### `SortFiles`

- Description: Sorts file paths and returns a new slice (without mutating the input). Ordering places **directories before files**, and entries of the same type are sorted lexicographically (`strings.Compare`). Absolute paths are recommended so directory detection is accurate.
- Signature:

```go
func SortFiles(files []string) []string
```

- Example:

```go
func ExampleSortFiles() {
	files := []string{
		"/aaa/bbb/ccc.txt",
		"/aaa/bbb/",
		"/aaa/",
		"/aaa",
		"/aaa/ccc/ddd.txt",
		"/bbb",
		"/0123",
		"/ddd",
		"/ccc",
	}
	sortOut := gfile.SortFiles(files)
	fmt.Println(sortOut)

	// Output:
	// [/0123 /aaa /aaa/ /aaa/bbb/ /aaa/bbb/ccc.txt /aaa/ccc/ddd.txt /bbb /ccc /ddd]
}
```

## File Search

### `Search`

- Description: Searches for `name` (non-recursively) and returns its absolute path. Search priority order: `prioritySearchPaths`, `Pwd()` (current working directory), `SelfDir()` (binary directory), and `MainPkgPath()` (`main` package source directory). If `name` already exists as a valid path, its absolute path is returned immediately.
- Signature:

```go
func Search(name string, prioritySearchPaths ...string) (realPath string, err error)
```

- Example:

```go
func ExampleSearch() {
	// init
	var (
		fileName = "gfile_example.txt"
		tempDir  = gfile.Temp("gfile_example_search")
		tempFile = gfile.Join(tempDir, fileName)
	)

	// write contents
	gfile.PutContents(tempFile, "goframe example content")

	// search file
	realPath, _ := gfile.Search(fileName, tempDir)
	fmt.Println(gfile.Basename(realPath))

	// Output:
	// gfile_example.txt
}
```

## Directory Scanning

### `ScanDir`

- Description: Scans the specified directory and returns sorted absolute paths of matching entries (both files and directories). `pattern` supports comma-separated wildcard patterns (e.g., `"*.go,*.txt"`), and optional `recursive` enables recursive scanning (default `false`).
- Signature:

```go
func ScanDir(path string, pattern string, recursive ...bool) ([]string, error)
```

- Example:

```go
func ExampleScanDir() {
	// init
	var (
		fileName = "gfile_example.txt"
		tempDir  = gfile.Temp("gfile_example_scan_dir")
		tempFile = gfile.Join(tempDir, fileName)

		tempSubDir  = gfile.Join(tempDir, "sub_dir")
		tempSubFile = gfile.Join(tempSubDir, fileName)
	)

	// write contents
	gfile.PutContents(tempFile, "goframe example content")
	gfile.PutContents(tempSubFile, "goframe example content")

	// scans directory recursively
	list, _ := gfile.ScanDir(tempDir, "*", true)
	for _, v := range list {
		fmt.Println(gfile.Basename(v))
	}

	// Output:
	// gfile_example.txt
	// sub_dir
	// gfile_example.txt
}
```

### `ScanDirFile`

- Description: Scans only files (excluding directories) in the specified directory, returning sorted absolute paths. Supports comma-separated wildcard patterns and recursive scanning.
- Signature:

```go
func ScanDirFile(path string, pattern string, recursive ...bool) ([]string, error)
```

- Example:

```go
func ExampleScanDirFile() {
	// init
	var (
		fileName = "gfile_example.txt"
		tempDir  = gfile.Temp("gfile_example_scan_dir_file")
		tempFile = gfile.Join(tempDir, fileName)

		tempSubDir  = gfile.Join(tempDir, "sub_dir")
		tempSubFile = gfile.Join(tempSubDir, fileName)
	)

	// write contents
	gfile.PutContents(tempFile, "goframe example content")
	gfile.PutContents(tempSubFile, "goframe example content")

	// scans directory recursively exclusive of directories
	list, _ := gfile.ScanDirFile(tempDir, "*.txt", true)
	for _, v := range list {
		fmt.Println(gfile.Basename(v))
	}

	// Output:
	// gfile_example.txt
	// gfile_example.txt
}
```

### `ScanDirFunc`

- Description: Scans the specified directory (files and directories) and filters or transforms each path through `handler`. Returning an empty string `""` from `handler` skips that entry.
- Signature:

```go
func ScanDirFunc(path string, pattern string, recursive bool, handler func(path string) string) ([]string, error)
```

- Example:

```go
func ExampleScanDirFunc() {
	// init
	var (
		fileName = "gfile_example.txt"
		tempDir  = gfile.Temp("gfile_example_scan_dir_func")
		tempFile = gfile.Join(tempDir, fileName)

		tempSubDir  = gfile.Join(tempDir, "sub_dir")
		tempSubFile = gfile.Join(tempSubDir, fileName)
	)

	// write contents
	gfile.PutContents(tempFile, "goframe example content")
	gfile.PutContents(tempSubFile, "goframe example content")

	// scans directory recursively
	list, _ := gfile.ScanDirFunc(tempDir, "*", true, func(path string) string {
		// ignores some files
		if gfile.Basename(path) == "gfile_example.txt" {
			return ""
		}
		return path
	})
	for _, v := range list {
		fmt.Println(gfile.Basename(v))
	}

	// Output:
	// sub_dir
}
```

### `ScanDirFileFunc`

- Description: Scans only files (excluding directories) in the specified directory and filters or transforms each path through `handler`, supporting recursive scanning.
- Signature:

```go
func ScanDirFileFunc(path string, pattern string, recursive bool, handler func(path string) string) ([]string, error)
```

- Example:

```go
func ExampleScanDirFileFunc() {
	// init
	var (
		fileName = "gfile_example.txt"
		tempDir  = gfile.Temp("gfile_example_scan_dir_file_func")
		tempFile = gfile.Join(tempDir, fileName)

		fileName1 = "gfile_example_ignores.txt"
		tempFile1 = gfile.Join(tempDir, fileName1)

		tempSubDir  = gfile.Join(tempDir, "sub_dir")
		tempSubFile = gfile.Join(tempSubDir, fileName)
	)

	// write contents
	gfile.PutContents(tempFile, "goframe example content")
	gfile.PutContents(tempFile1, "goframe example content")
	gfile.PutContents(tempSubFile, "goframe example content")

	// scans directory recursively exclusive of directories
	list, _ := gfile.ScanDirFileFunc(tempDir, "*.txt", true, func(path string) string {
		// ignores some files
		if gfile.Basename(path) == "gfile_example_ignores.txt" {
			return ""
		}
		return path
	})
	for _, v := range list {
		fmt.Println(gfile.Basename(v))
	}

	// Output:
	// gfile_example.txt
	// gfile_example.txt
}
```

## Common Directories

### `Pwd`

- Description: Gets the absolute path of the current working directory.
- Signature:

```go
func Pwd() string
```

- Example:

```go
func ExamplePwd() {
	// Get absolute path of current working directory.
	fmt.Println(gfile.Pwd())

	// May Output:
	// xxx/gf/os/gfile
}
```

### `Home`

- Description: Gets the absolute path of the current user's home directory. Optional `names` are joined as sub-paths using the system path separator.
- Signature:

```go
func Home(names ...string) (string, error)
```

- Example:

```go
func ExampleHome() {
	// user's home directory
	homePath, _ := gfile.Home()
	fmt.Println(homePath)

	// May Output:
	// /Users/john
}
```

### `Temp`

- Description: Gets the absolute path of the system temporary directory. Optional `names` are joined as sub-paths using the system path separator.
- Signature:

```go
func Temp(names ...string) string
```

- Example:

```go
func ExampleTemp() {
	// init
	var (
		fileName = "gfile_example_basic_dir"
	)

	// fetch an absolute path under system temp directory.
	path := gfile.Temp(fileName)

	fmt.Println(path)

	// May Output:
	// /tmp/gfile_example_basic_dir
}
```

### `SelfPath`

- Description: Gets the absolute file path of the currently running executable binary.
- Signature:

```go
func SelfPath() string
```

- Example:

```go
func ExampleSelfPath() {
	// Get absolute file path of current running process
	fmt.Println(gfile.SelfPath())

	// May Output:
	// /path/to/app
}
```

### `SelfDir`

- Description: Gets the absolute directory path containing the currently running executable binary (equivalent to `filepath.Dir(gfile.SelfPath())`).
- Signature:

```go
func SelfDir() string
```

- Example:

```go
func ExampleSelfDir() {
	// Get absolute directory path of current running process
	fmt.Println(gfile.SelfDir())

	// May Output:
	// /path/to
}
```

## Type Judgment

### `IsDir`

- Description: Checks if the given path is a directory. Returns `false` if the path does not exist.
- Signature:

```go
func IsDir(path string) bool
```

- Example:

```go
func ExampleIsDir() {
	// init
	var (
		dirPath  = gfile.Temp("gfile_example_basic_dir")
		filePath = gfile.Join(dirPath, "file1")
	)
	gfile.PutContents(filePath, "hello goframe")

	// Checks whether given `path` is a directory.
	fmt.Println(gfile.IsDir(dirPath))
	fmt.Println(gfile.IsDir(filePath))

	// Output:
	// true
	// false
}
```

### `IsFile`

- Description: Checks if the given path is a file (not a directory). Returns `false` if the path does not exist.
- Signature:

```go
func IsFile(path string) bool
```

- Example:

```go
func ExampleIsFile() {
	// init
	var (
		dirPath  = gfile.Temp("gfile_example_basic_dir")
		filePath = gfile.Join(dirPath, "file1")
	)
	gfile.PutContents(filePath, "hello goframe")

	// Checks whether given `path` is a file, which means it's not a directory.
	fmt.Println(gfile.IsFile(filePath))
	fmt.Println(gfile.IsFile(dirPath))

	// Output:
	// true
	// false
}
```

## Permission Operations

### `IsReadable`

- Description: Checks if the given path is readable.
- Signature:

```go
func IsReadable(path string) bool
```

- Example:

```go
func ExampleIsReadable() {
	// init
	var (
		path = gfile.Join(gfile.Temp("gfile_example_perm"), "file.log")
	)
	gfile.PutContents(path, "hello goframe")

	// Checks whether given `path` is readable.
	fmt.Println(gfile.IsReadable(path))

	// Output:
	// true
}
```

### `IsWritable`

- Description: Checks if the specified path is writable. If the path is a directory, a temporary file is created and removed to verify write permission; if it is a file, it checks whether the file can be opened write-only.
- Signature:

```go
func IsWritable(path string) bool
```

- Example:

```go
func ExampleIsWritable() {
	// init
	var (
		path = gfile.Join(gfile.Temp("gfile_example_perm"), "file.log")
	)
	gfile.PutContents(path, "hello goframe")

	// Checks whether given `path` is writable.
	fmt.Println(gfile.IsWritable(path))

	// Output:
	// true
}
```

### `Chmod`

- Description: Changes the permission mode of the specified path (wraps `os.Chmod`).
- Signature:

```go
func Chmod(path string, mode os.FileMode) (err error)
```

- Example:

```go
func ExampleChmod() {
	// init
	var (
		path = gfile.Join(gfile.Temp("gfile_example_basic_dir"), "file1")
	)
	gfile.PutContents(path, "hello goframe")

	// Get a FileInfo describing the named file.
	stat, err := gfile.Stat(path)
	if err != nil {
		fmt.Println(err.Error())
	}
	// Show original mode
	fmt.Println(stat.Mode())

	// Change file mode to DefaultPermCopy (0755)
	gfile.Chmod(path, gfile.DefaultPermCopy)

	// Get a FileInfo describing the named file.
	stat, _ = gfile.Stat(path)
	// Show the modified mode
	fmt.Println(stat.Mode())

	// May Output:
	// -rw-r--r--
	// -rwxr-xr-x
}
```

## File/Directory Operations

### `Mkdir`

- Description: Recursively creates directories (absolute paths are recommended), calling `os.MkdirAll(path, os.ModePerm)` internally.
- Signature:

```go
func Mkdir(path string) (err error)
```

- Example:

```go
func ExampleMkdir() {
	// init
	var (
		path = gfile.Temp("gfile_example_basic_dir")
	)

	// Creates directory
	gfile.Mkdir(path)

	// Check if directory exists
	fmt.Println(gfile.IsDir(path))

	// Output:
	// true
}
```

### `Create`

- Description: Recursively creates a file. If the parent directory does not exist, it is created automatically before creating the file.
- Note: If the target file already exists, `os.Create` truncates and clears its existing content.
- Signature:

```go
func Create(path string) (*os.File, error)
```

- Example:

```go
func ExampleCreate() {
	// init
	var (
		path     = gfile.Join(gfile.Temp("gfile_example_create_dir"), "file1")
		dataByte = make([]byte, 50)
	)
	gfile.RemoveAll(path)

	// Check whether the file exists
	isFile := gfile.IsFile(path)
	fmt.Println(isFile)

	// Creates file with given `path` recursively
	fileHandle, _ := gfile.Create(path)
	defer fileHandle.Close()

	// Write some content to file
	n, _ := fileHandle.WriteString("hello goframe")

	// Check whether the file exists
	isFile = gfile.IsFile(path)
	fmt.Println(isFile)

	// Reads bytes from offset 0
	fileHandle.ReadAt(dataByte, 0)
	fmt.Println(string(dataByte[:n]))

	// Output:
	// false
	// true
	// hello goframe
}
```

### `Open`

- Description: Opens a file or directory in read-only mode.
- Signature:

```go
func Open(path string) (*os.File, error)
```

- Example:

```go
func ExampleOpen() {
	// init
	var (
		path     = gfile.Join(gfile.Temp("gfile_example_basic_dir"), "file1")
		dataByte = make([]byte, 4096)
	)
	gfile.PutContents(path, "hello goframe")

	// Open file or directory with READONLY mode
	file, _ := gfile.Open(path)
	defer file.Close()

	// Read data
	n, _ := file.Read(dataByte)
	fmt.Println(string(dataByte[:n]))

	// Output:
	// hello goframe
}
```

### `OpenFile`

- Description: Opens a file or directory with the specified `flag` and `perm` mode.
- Signature:

```go
func OpenFile(path string, flag int, perm os.FileMode) (*os.File, error)
```

- Example:

```go
func ExampleOpenFile() {
	// init
	var (
		path     = gfile.Join(gfile.Temp("gfile_example_basic_dir"), "file_open")
		dataByte = make([]byte, 4096)
	)
	gfile.Mkdir(gfile.Dir(path))

	// Opens file/directory with custom `flag` and `perm`
	// Create if file does not exist, in readable and writable mode with perm 0755
	openFile, _ := gfile.OpenFile(path, os.O_CREATE|os.O_RDWR|os.O_TRUNC, gfile.DefaultPermCopy)
	defer openFile.Close()

	// Write some content to file
	writeLength, _ := openFile.WriteString("hello goframe test open file")
	fmt.Println(writeLength)

	// Read data from offset 0
	n, _ := openFile.ReadAt(dataByte, 0)
	fmt.Println(string(dataByte[:n]))

	// Output:
	// 28
	// hello goframe test open file
}
```

### `OpenWithFlag`

- Description: Opens a file or directory with the specified `flag` and default permission `DefaultPermOpen` (`0666`).
- Signature:

```go
func OpenWithFlag(path string, flag int) (*os.File, error)
```

- Example:

```go
func ExampleOpenWithFlag() {
	// init
	var (
		path     = gfile.Join(gfile.Temp("gfile_example_basic_dir"), "file_flag")
		dataByte = make([]byte, 4096)
	)
	gfile.Mkdir(gfile.Dir(path))

	// Opens file/directory with custom `flag`
	// Create if file does not exist, in readable and writable mode with default `perm` 0666
	openFile, _ := gfile.OpenWithFlag(path, os.O_CREATE|os.O_RDWR|os.O_TRUNC)
	defer openFile.Close()

	// Write some content to file
	writeLength, _ := openFile.WriteString("hello goframe test open file with flag")
	fmt.Println(writeLength)

	// Read data from offset 0
	n, _ := openFile.ReadAt(dataByte, 0)
	fmt.Println(string(dataByte[:n]))

	// Output:
	// 38
	// hello goframe test open file with flag
}
```

### `OpenWithFlagPerm`

- Description: Opens a file or directory with the specified `flag` and `perm` mode.
- Signature:

```go
func OpenWithFlagPerm(path string, flag int, perm os.FileMode) (*os.File, error)
```

- Example:

```go
func ExampleOpenWithFlagPerm() {
	// init
	var (
		path     = gfile.Join(gfile.Temp("gfile_example_basic_dir"), "file_flag_perm")
		dataByte = make([]byte, 4096)
	)
	gfile.Mkdir(gfile.Dir(path))

	// Opens file/directory with custom `flag` and `perm`
	// Create if file does not exist, in readable and writable mode with `perm` 0755
	openFile, _ := gfile.OpenWithFlagPerm(path, os.O_CREATE|os.O_RDWR|os.O_TRUNC, gfile.DefaultPermCopy)
	defer openFile.Close()

	// Write some content to file
	writeLength, _ := openFile.WriteString("hello goframe test open file with flag and perm")
	fmt.Println(writeLength)

	// Read data from offset 0
	n, _ := openFile.ReadAt(dataByte, 0)
	fmt.Println(string(dataByte[:n]))

	// Output:
	// 47
	// hello goframe test open file with flag and perm
}
```

### `Stat`

- Description: Gets file metadata (`os.FileInfo`) for the given path.
- Signature:

```go
func Stat(path string) (os.FileInfo, error)
```

- Example:

```go
func ExampleStat() {
	// init
	var (
		path = gfile.Join(gfile.Temp("gfile_example_basic_dir"), "file1")
	)
	gfile.PutContents(path, "hello goframe")

	// Get a FileInfo describing the named file.
	stat, _ := gfile.Stat(path)

	fmt.Println(stat.Name())
	fmt.Println(stat.IsDir())
	fmt.Println(stat.Mode())
	fmt.Println(stat.ModTime())
	fmt.Println(stat.Size())
	fmt.Println(stat.Sys())

	// May Output:
	// file1
	// false
	// -rw-r--r--
	// 2021-12-02 11:01:27.261441694 +0800 CST
	// 13
	// &{...}
}
```

### `CopyOption`

`Copy`, `CopyFile`, and `CopyDir` all accept an optional `option ...CopyOption` parameter to control copy behavior:

```go
type CopyOption struct {
	// Automatically call Sync() on the destination file after copying completes.
	Sync bool

	// Preserve the source file's permission mode on the destination file.
	// When true, the Mode field is ignored.
	PreserveMode bool

	// Permission mode for the created destination file/directory.
	// Defaults to DefaultPermCopy (0755) when PreserveMode is false and Mode is 0.
	Mode os.FileMode
}
```

### `Copy`

- Description: Copies a file or directory from `src` to `dst`. If `src` is a file, it delegates to `CopyFile` (and if `dst` is an existing directory, copies the file into `dst` with the same basename); if `src` is a directory, it delegates to `CopyDir`. Accepts optional `option ...CopyOption`.
- Signature:

```go
func Copy(src string, dst string, option ...CopyOption) error
```

- Example:

```go
func ExampleCopy() {
	// init
	var (
		srcFileName = "gfile_example.txt"
		srcTempDir  = gfile.Temp("gfile_example_copy_src")
		srcTempFile = gfile.Join(srcTempDir, srcFileName)

		// copy file
		dstFileName = "gfile_example_copy.txt"
		dstTempFile = gfile.Join(srcTempDir, dstFileName)

		// copy dir
		dstTempDir = gfile.Temp("gfile_example_copy_dst")
	)

	// write contents
	gfile.PutContents(srcTempFile, "goframe example copy")

	// copy file with CopyOption
	gfile.Copy(srcTempFile, dstTempFile, gfile.CopyOption{
		Sync:         true,
		PreserveMode: true,
	})

	// read contents after copy file
	fmt.Println(gfile.GetContents(dstTempFile))

	// copy dir
	gfile.Copy(srcTempDir, dstTempDir)

	// list copy dir file
	fList, _ := gfile.ScanDir(dstTempDir, "*", false)
	for _, v := range fList {
		fmt.Println(gfile.Basename(v))
	}

	// Output:
	// goframe example copy
	// gfile_example.txt
	// gfile_example_copy.txt
}
```

### `CopyFile`

- Description: Copies a single file `src` to `dst`. Creates the destination file if it does not exist, or replaces its contents if it does. Accepts optional `option ...CopyOption` to control syncing and file permissions.
- Signature:

```go
func CopyFile(src, dst string, option ...CopyOption) (err error)
```

- Example:

```go
func ExampleCopyFile() {
	// init
	var (
		srcFileName = "gfile_example.txt"
		srcTempDir  = gfile.Temp("gfile_example_copy_src")
		srcTempFile = gfile.Join(srcTempDir, srcFileName)

		// copy file
		dstFileName = "gfile_example_copy.txt"
		dstTempFile = gfile.Join(srcTempDir, dstFileName)
	)

	// write contents
	gfile.PutContents(srcTempFile, "goframe example copy")

	// copy file
	gfile.CopyFile(srcTempFile, dstTempFile, gfile.CopyOption{Mode: 0644})

	// read contents after copy file
	fmt.Println(gfile.GetContents(dstTempFile))

	// Output:
	// goframe example copy
}
```

### `CopyDir`

- Description: Recursively copies the directory tree `src` to `dst` (skipping symbolic links), accepting optional `option ...CopyOption` for permission and sync settings. Returns an error if `src` is not a directory.
- Signature:

```go
func CopyDir(src string, dst string, option ...CopyOption) (err error)
```

- Example:

```go
func ExampleCopyDir() {
	// init
	var (
		srcTempDir = gfile.Temp("gfile_example_copydir_src")
		dstTempDir = gfile.Temp("gfile_example_copydir_dst")
	)
	gfile.PutContents(gfile.Join(srcTempDir, "file1.txt"), "content 1")
	gfile.PutContents(gfile.Join(srcTempDir, "file2.txt"), "content 2")

	// copy dir
	gfile.CopyDir(srcTempDir, dstTempDir, gfile.CopyOption{PreserveMode: true})

	// list copied files
	fList, _ := gfile.ScanDir(dstTempDir, "*", false)
	for _, v := range fList {
		fmt.Println(gfile.Basename(v))
	}

	// Output:
	// file1.txt
	// file2.txt
}
```

### `Move`

- Description: Moves or renames `src` to `dst`.
- Note: If `dst` already exists and is not a directory, it will be replaced, causing loss of its previous contents.
- Signature:

```go
func Move(src string, dst string) (err error)
```

- Example:

```go
func ExampleMove() {
	// init
	var (
		srcPath = gfile.Join(gfile.Temp("gfile_example_move_dir"), "file1")
		dstPath = gfile.Join(gfile.Temp("gfile_example_move_dir"), "file2")
	)
	gfile.RemoveAll(dstPath)
	gfile.PutContents(srcPath, "hello goframe")

	// Check is file
	fmt.Println(gfile.IsFile(dstPath))

	// Moves `src` to `dst` path.
	// If `dst` already exists and is not a directory, it'll be replaced.
	gfile.Move(srcPath, dstPath)

	fmt.Println(gfile.IsFile(srcPath))
	fmt.Println(gfile.IsFile(dstPath))

	// Output:
	// false
	// false
	// true
}
```

### `Rename`

- Description: Alias of `Move`, renaming `src` to `dst`.
- Note: If `dst` already exists and is not a directory, it will be replaced, causing loss of its previous contents.
- Signature:

```go
func Rename(src string, dst string) error
```

- Example:

```go
func ExampleRename() {
	// init
	var (
		srcPath = gfile.Join(gfile.Temp("gfile_example_rename_dir"), "file2")
		dstPath = gfile.Join(gfile.Temp("gfile_example_rename_dir"), "file1")
	)
	gfile.RemoveAll(dstPath)
	gfile.PutContents(srcPath, "hello goframe")

	// Check is file
	fmt.Println(gfile.IsFile(dstPath))

	// Renames (moves) `src` to `dst` path.
	// If `dst` already exists and is not a directory, it'll be replaced.
	gfile.Rename(srcPath, dstPath)

	fmt.Println(gfile.IsFile(srcPath))
	fmt.Println(gfile.IsFile(dstPath))

	// Output:
	// false
	// false
	// true
}
```

### `RemoveFile`

- Description: Removes a single named file or an empty directory (wraps `os.Remove`). Returns an error if the directory is non-empty or the path does not exist.
- Signature:

```go
func RemoveFile(path string) (err error)
```

- Example:

```go
func ExampleRemoveFile() {
	// init
	var (
		path = gfile.Join(gfile.Temp("gfile_example_remove_dir"), "file1")
	)
	gfile.PutContents(path, "hello goframe")

	fmt.Println(gfile.IsFile(path))

	// Removes a single file or an empty directory.
	gfile.RemoveFile(path)

	fmt.Println(gfile.IsFile(path))

	// Output:
	// true
	// false
}
```

### `RemoveAll`

- Description: Recursively removes `path` and any children it contains (wraps `os.RemoveAll`). If the path does not exist, returns `nil`.
- Signature:

```go
func RemoveAll(path string) (err error)
```

- Example:

```go
func ExampleRemoveAll() {
	// init
	var (
		dirPath  = gfile.Temp("gfile_example_remove_all_dir")
		filePath = gfile.Join(dirPath, "sub", "file1")
	)
	gfile.PutContents(filePath, "hello goframe")

	fmt.Println(gfile.Exists(dirPath))

	// Removes path and any children it contains.
	gfile.RemoveAll(dirPath)

	fmt.Println(gfile.Exists(dirPath))

	// Output:
	// true
	// false
}
```

### `Remove` (Deprecated)

:::warning Deprecated
`Remove` is marked `Deprecated` in the source code because its name is ambiguous between deleting a single file and recursively deleting a directory (it internally calls `os.RemoveAll`). Please explicitly use [`RemoveFile`](#removefile) (for a single file or empty directory) or [`RemoveAll`](#removeall) (for recursive deletion) instead.
:::

- Description: Deletes the file or recursively deletes the directory at `path`. Does nothing if `path` is empty or does not exist.
- Signature:

```go
func Remove(path string) (err error)
```

- Example:

```go
func ExampleRemove() {
	// init
	var (
		path = gfile.Join(gfile.Temp("gfile_example_basic_dir"), "file1")
	)
	gfile.PutContents(path, "hello goframe")

	// Checks whether given `path` is a file.
	fmt.Println(gfile.IsFile(path))

	// Deprecated: prefer gfile.RemoveFile or gfile.RemoveAll instead.
	gfile.Remove(path)

	// Check again
	fmt.Println(gfile.IsFile(path))

	// Output:
	// true
	// false
}
```

### `IsEmpty`

- Description: Checks if the given path is empty. For a directory, checks whether it contains no entries; for a file, checks whether its size is `0`. Returns `true` if the path does not exist.
- Signature:

```go
func IsEmpty(path string) bool
```

- Example:

```go
func ExampleIsEmpty() {
	// init
	var (
		path = gfile.Join(gfile.Temp("gfile_example_basic_dir"), "file1")
	)
	gfile.PutContents(path, "hello goframe")

	// Check whether the `path` is empty
	fmt.Println(gfile.IsEmpty(path))

	// Truncate file
	gfile.Truncate(path, 0)

	// Check whether the `path` is empty
	fmt.Println(gfile.IsEmpty(path))

	// Output:
	// false
	// true
}
```

### `DirNames`

- Description: Gets the list of direct child names (without directory prefixes) under the given directory path as a string slice.
- Signature:

```go
func DirNames(path string) ([]string, error)
```

- Example:

```go
func ExampleDirNames() {
	// init
	var (
		path = gfile.Temp("gfile_example_dirnames")
	)
	gfile.PutContents(gfile.Join(path, "file1"), "hello")

	// Get sub-file names of given directory `path`.
	dirNames, _ := gfile.DirNames(path)

	fmt.Println(dirNames)

	// May Output:
	// [file1]
}
```

### `Glob`

- Description: Finds files matching a shell filename wildcard pattern (wraps `filepath.Glob`, supporting `*`, `?`, `[...]`, **not** regular expressions). The optional `onlyNames` parameter controls whether to return only basenames (`true`) or full matching paths (default `false`).
- Signature:

```go
func Glob(pattern string, onlyNames ...bool) ([]string, error)
```

- Example:

```go
func ExampleGlob() {
	// init
	var (
		path = gfile.Pwd() + gfile.Separator + "*_example_basic_test.go"
	)
	// Only show file name
	matchNames, _ := gfile.Glob(path, true)
	fmt.Println(matchNames)

	// Show full path of the file
	matchNames, _ = gfile.Glob(path, false)
	fmt.Println(matchNames)

	// May Output:
	// [gfile_z_example_basic_test.go]
	// [xxx/gf/os/gfile/gfile_z_example_basic_test.go]
}
```

### `MatchGlob`

:::tip
Version requirement: `v2.10.0`
:::

- Description: `MatchGlob` reports whether `name` matches the specified shell wildcard pattern. It extends standard `filepath.Match` with `**` (`globstar`) support, similar to `bash`'s `globstar` and `.gitignore` pattern rules.
- Signature:

```go
func MatchGlob(pattern, name string) (bool, error)
```

- Parameters:
  - `pattern`: Wildcard pattern string.
  - `name`: File name or path to match.
  - Returns: First return value indicates whether it matched; second return value holds any error (such as a malformed pattern).

- Pattern Syntax:
  - `*` matches any sequence of non-separator characters
  - `**` matches any sequence of characters including path separators (`globstar`)
  - `?` matches any single non-separator character
  - `[abc]` matches any character in the brackets
  - `[a-z]` matches any character in the range
  - `[^abc]` matches any character not in the brackets (negation)
  - `[^a-z]` matches any character not in the range (negation)

- Globstar and Cross-Platform Rules:
  - `**` only has `globstar` semantics when it appears as a complete path component (e.g., `a/**/b`, `**/a`, `a/**`, `**`).
  - In patterns like `a**b` or `**a`, `**` is treated as regular `*` wildcards matching only within a single path segment (for example, `MatchGlob("a**b", "a/b")` returns `false` on both Unix and Windows).
  - When `pattern` contains `**`, both `pattern` and `name` normalize `\` to `/` and use `path.Match` internally so that `*` remains separator-aware on Windows as well as Unix (for example, `src/**/*.go` matches `src\foo\bar\main.go` consistently across platforms).
  - When `pattern` does not contain `**`, `MatchGlob` delegates directly to `filepath.Match(pattern, name)`.

- Error Handling:
  - Returns an error for malformed patterns (e.g., unclosed bracket `[abc`).
  - Errors from `path.Match` / `filepath.Match` are propagated directly.

- Example:

```go
func ExampleMatchGlob() {
	var pattern, name string
	var matched bool
	var err error

	// Basic wildcard matching
	pattern = "*.go"
	name = "main.go"
	matched, err = gfile.MatchGlob(pattern, name)
	fmt.Printf("Pattern: %s, Name: %s, Matched: %v, Error: %v\n", pattern, name, matched, err)

	// Using ? wildcard
	pattern = "test_?.go"
	name = "test_1.go"
	matched, err = gfile.MatchGlob(pattern, name)
	fmt.Printf("Pattern: %s, Name: %s, Matched: %v, Error: %v\n", pattern, name, matched, err)

	// Using ** to match directories of arbitrary depth
	pattern = "**/*.go"
	name = "src/foo/bar/main.go"
	matched, err = gfile.MatchGlob(pattern, name)
	fmt.Printf("Pattern: %s, Name: %s, Matched: %v, Error: %v\n", pattern, name, matched, err)

	// Using ** to match everything
	pattern = "**"
	name = "any/path/to/file.go"
	matched, err = gfile.MatchGlob(pattern, name)
	fmt.Printf("Pattern: %s, Name: %s, Matched: %v, Error: %v\n", pattern, name, matched, err)

	// Using ** in the middle of a pattern
	pattern = "src/**/test/*.go"
	name = "src/foo/bar/test/main.go"
	matched, err = gfile.MatchGlob(pattern, name)
	fmt.Printf("Pattern: %s, Name: %s, Matched: %v, Error: %v\n", pattern, name, matched, err)

	// Character range matching
	pattern = "[a-z].go"
	name = "x.go"
	matched, err = gfile.MatchGlob(pattern, name)
	fmt.Printf("Pattern: %s, Name: %s, Matched: %v, Error: %v\n", pattern, name, matched, err)

	// Output:
	// Pattern: *.go, Name: main.go, Matched: true, Error: <nil>
	// Pattern: test_?.go, Name: test_1.go, Matched: true, Error: <nil>
	// Pattern: **/*.go, Name: src/foo/bar/main.go, Matched: true, Error: <nil>
	// Pattern: **, Name: any/path/to/file.go, Matched: true, Error: <nil>
	// Pattern: src/**/test/*.go, Name: src/foo/bar/test/main.go, Matched: true, Error: <nil>
	// Pattern: [a-z].go, Name: x.go, Matched: true, Error: <nil>
}
```

:::tip
- The `**` wildcard is well-suited for build tools and recursive file filtering across arbitrary directory depths.
- Its semantics align with `.gitignore` pattern rules.
- If you only need standard single-segment wildcard matching (without `**`), `filepath.Match` can be called directly for minimal overhead.
:::

### `Exists`

- Description: Checks if the given path exists.
- Signature:

```go
func Exists(path string) bool
```

- Example:

```go
func ExampleExists() {
	// init
	var (
		path = gfile.Join(gfile.Temp("gfile_example_basic_dir"), "file1")
	)
	gfile.PutContents(path, "hello goframe")

	// Checks whether given `path` exists.
	fmt.Println(gfile.Exists(path))

	// Output:
	// true
}
```

### `Chdir`

- Description: Changes the current working directory of the process to `dir`.
- Signature:

```go
func Chdir(dir string) (err error)
```

- Example:

```go
func ExampleChdir() {
	// init
	var (
		dirPath = gfile.Temp("gfile_example_basic_dir")
	)
	gfile.Mkdir(dirPath)

	// Get current working directory
	fmt.Println(gfile.Pwd())

	// Changes the current working directory to the named directory.
	gfile.Chdir(dirPath)

	// Get current working directory
	fmt.Println(gfile.Pwd())

	// May Output:
	// xxx/gf/os/gfile
	// /tmp/gfile_example_basic_dir
}
```

## Path Operations

### `Join`

- Description: Joins multiple path segments using the current OS separator `gfile.Separator`.
- Signature:

```go
func Join(paths ...string) string
```

- Example:

```go
func ExampleJoin() {
	// init
	var (
		dirPath  = gfile.Temp("gfile_example_basic_dir")
		filePath = "file1"
	)

	// Joins string array paths with file separator of current system.
	joinString := gfile.Join(dirPath, filePath)

	fmt.Println(joinString)

	// May Output:
	// /tmp/gfile_example_basic_dir/file1
}
```

### `Abs`

- Description: Returns an absolute representation of `path` (does not check whether the path exists on disk).
- Signature:

```go
func Abs(path string) string
```

- Example:

```go
func ExampleAbs() {
	// init
	var (
		path = gfile.Join(gfile.Temp("gfile_example_basic_dir"), "file1")
	)

	// Get an absolute representation of path.
	fmt.Println(gfile.Abs(path))

	// May Output:
	// /tmp/gfile_example_basic_dir/file1
}
```

### `RealPath`

- Description: Converts `path` to its absolute path and verifies that it exists on disk.
- Note: Returns an empty string `""` if the file or directory does not exist.
- Signature:

```go
func RealPath(path string) string
```

- Example:

```go
func ExampleRealPath() {
	// init
	var (
		realPath  = gfile.Join(gfile.Temp("gfile_example_basic_dir"), "file1")
		wrongPath = gfile.Join(gfile.Temp("gfile_example_basic_dir"), "nonExistentFile")
	)
	gfile.PutContents(realPath, "hello goframe")

	// fetch an absolute representation of path.
	fmt.Println(gfile.RealPath(realPath))
	fmt.Println(gfile.RealPath(wrongPath))

	// May Output:
	// /tmp/gfile_example_basic_dir/file1
	//
}
```

### `SelfName`

- Description: Gets the filename of the currently running executable binary.
- Signature:

```go
func SelfName() string
```

- Example:

```go
func ExampleSelfName() {
	// Get file name of current running process
	fmt.Println(gfile.SelfName())

	// May Output:
	// app
}
```

### `Basename`

- Description: Gets the last element of `path`, including the file extension.
- Signature:

```go
func Basename(path string) string
```

- Example:

```go
func ExampleBasename() {
	// init
	var (
		path = gfile.Pwd() + gfile.Separator + "testdata/readline/file.log"
	)

	// Get the last element of path, which contains file extension.
	fmt.Println(gfile.Basename(path))

	// Output:
	// file.log
}
```

### `Name`

- Description: Gets the last element of `path`, excluding the file extension.
- Signature:

```go
func Name(path string) string
```

- Example:

```go
func ExampleName() {
	// init
	var (
		path = gfile.Pwd() + gfile.Separator + "testdata/readline/file.log"
	)

	// Get the last element of path without file extension.
	fmt.Println(gfile.Name(path))

	// Output:
	// file
}
```

### `Dir`

- Description: Gets the directory portion of `path`, excluding the final path element.
- Signature:

```go
func Dir(path string) string
```

- Example:

```go
func ExampleDir() {
	// init
	var (
		path = gfile.Join(gfile.Temp("gfile_example_basic_dir"), "file1")
	)

	// Get all but the last element of path, typically the path's directory.
	fmt.Println(gfile.Dir(path))

	// May Output:
	// /tmp/gfile_example_basic_dir
}
```

### `Ext`

- Description: Gets the file extension of `path`, including the leading `.` (strips any trailing URL query string starting with `?`).
- Signature:

```go
func Ext(path string) string
```

- Example:

```go
func ExampleExt() {
	// init
	var (
		path = gfile.Pwd() + gfile.Separator + "testdata/readline/file.log"
	)

	// Get the file name extension used by path.
	fmt.Println(gfile.Ext(path))

	// Output:
	// .log
}
```

### `ExtName`

- Description: Gets the file extension of `path`, excluding the leading `.`.
- Signature:

```go
func ExtName(path string) string
```

- Example:

```go
func ExampleExtName() {
	// init
	var (
		path = gfile.Pwd() + gfile.Separator + "testdata/readline/file.log"
	)

	// Get the file name extension used by path without leading '.'.
	fmt.Println(gfile.ExtName(path))

	// Output:
	// log
}
```

### `MainPkgPath`

- Description: Gets the absolute directory path of the `main` package (the entry-point source file).
- Note:
  - This method is only valid in source development environments; after compiling a binary, it still reports the source directory path from build time.
  - If called for the first time inside an asynchronous goroutine, it may be unable to determine the `main` package path.
- Signature:

```go
func MainPkgPath() string
```

- Example:

```go
func ExampleMainPkgPath() {
	fmt.Println("main pkg path on main :", gfile.MainPkgPath())
	done := make(chan int, 1)
	go func() {
		fmt.Println("main pkg path on goroutine :", gfile.MainPkgPath())
		done <- 1
	}()
	<-done

	// May Output:
	// main pkg path on main : /xxx/xx/xxx/xx
	// main pkg path on goroutine : /xxx/xx/xxx/xx
}
```

Output when running the compiled binary:

```bash
$ ./testDemo
main pkg path on main : /xxx/xx/xxx/xx
main pkg path on goroutine : /xxx/xx/xxx/xx
```
