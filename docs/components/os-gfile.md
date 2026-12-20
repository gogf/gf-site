---
title: "文件管理-gfile"
url: "https://goframe.org/docs/components/os-gfile"
markdown_url: "https://goframe.org/docs/components/os-gfile.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "组件列表"
category: "组件列表 / 系统相关"
published: "2024-10-21"
updated: "2026-12-18"
description: "GoFrame 框架 os/gfile 文件管理组件的完整使用指南，涵盖常用常量与变量、文件内容读写与带缓存读取、批量内容替换、文件时间与大小处理、路径排序与文件检索、目录递归扫描、常用系统目录获取、权限与文件目录增删改查、CopyOption 复制选项、RemoveFile 与 RemoveAll 显式删除、Glob 与 MatchGlob 通配符匹配及路径解析等全部核心方法。"
keywords: ["GoFrame", "GoFrame框架", "gfile", "文件管理", "文件操作", "文件读写", "文件缓存", "目录扫描", "文件复制", "CopyOption", "RemoveFile", "RemoveAll", "MatchGlob", "路径操作", "内容替换", "权限设置", "临时目录"]
---

# 文件管理-gfile

## 基本介绍

`gfile` 文件管理组件对标准库 `os`、`path/filepath` 等包进行了封装与扩展，提供了更加丰富、易用的文件与目录操作能力。

**使用方式**：

```go
import "github.com/gogf/gf/v2/os/gfile"
```

**接口文档**：

[https://pkg.go.dev/github.com/gogf/gf/v2/os/gfile](https://pkg.go.dev/github.com/gogf/gf/v2/os/gfile)

:::tip
以下为常用方法列表，更多细节与最新变更请参考接口文档：[https://pkg.go.dev/github.com/gogf/gf/v2/os/gfile](https://pkg.go.dev/github.com/gogf/gf/v2/os/gfile)
:::

## 常量与变量

`gfile` 导出了以下常用常量与包级变量：

| 名称 | 类型与默认值 | 说明 |
| --- | --- | --- |
| `Separator` | `const Separator = string(filepath.Separator)` | 当前操作系统的路径分隔符（Unix/Linux/macOS 下为 `/`，Windows 下为 `\`）。 |
| `DefaultPermOpen` | `const DefaultPermOpen = os.FileMode(0666)` | 打开或创建文件时的默认权限模式（受进程 `umask` 影响）。 |
| `DefaultPermCopy` | `const DefaultPermCopy = os.FileMode(0755)` | 复制文件或目录时的默认权限模式（`CopyOption.PreserveMode` 为 `false` 且未指定 `Mode` 时生效）。 |
| `DefaultReadBuffer` | `var DefaultReadBuffer = 1024` | `GetNextCharOffset` 等按偏移量扫描文件内容时使用的默认缓冲区大小（单位：字节），可按需修改。 |

## 内容管理

### `GetContents`

- 说明：读取指定路径的文件内容，以字符串形式返回；若读取失败（如文件不存在或无权限）则返回空字符串。
- 格式：

```go
func GetContents(path string) string
```

- 示例：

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

- 说明：带内存缓存获取文件内容，可指定缓存超时时间（默认读取配置项 `gf.gfile.cache`，缺省为 `1m`）。文件被修改时通过 `gfsnotify` 自动清除缓存；当缓存超时过期时会自动注销对应的文件监控回调，传入负数 `duration` 时不缓存且不注册文件监控。
- 格式：

```go
func GetContentsWithCache(path string, duration ...time.Duration) string
```

- 示例：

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

- 说明：带内存缓存获取文件内容，可设置缓存超时时间，文件发生变化时自动清除缓存，返回 `[]byte`。其缓存过期与文件监控清理行为与 `GetContentsWithCache` 一致。
- 格式：

```go
func GetBytesWithCache(path string, duration ...time.Duration) []byte
```

- 示例：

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

- 说明：读取指定路径的文件内容，以字节切片 `[]byte` 形式返回；若读取失败则返回 `nil`。
- 格式：

```go
func GetBytes(path string) []byte
```

- 示例：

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

- 说明：从指定偏移量 `start` 开始读取文件内容，直到遇到下一个指定字节 `char` 为止，以 `[]byte` 形式返回（返回值包含末尾的 `char`），同时返回 `char` 所在偏移量；未找到时返回 `nil, -1`。
- 格式：

```go
func GetBytesTilChar(reader io.ReaderAt, char byte, start int64) ([]byte, int64)
```

- 示例：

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

- 说明：读取指定左闭右开区间 `[start, end)` 内的文件内容并以 `[]byte` 返回（不包含 `end` 位置的字节）。
- 格式：

```go
func GetBytesByTwoOffsets(reader io.ReaderAt, start int64, end int64) []byte
```

- 示例：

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

- 说明：将字符串内容覆盖写入指定路径的文件。如果文件或其父目录不存在，将会以递归方式自动创建。
- 格式：

```go
func PutContents(path string, content string) error
```

- 示例：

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

- 说明：以字节切片形式覆盖写入指定文件，如果文件或其父目录不存在将会以递归方式自动创建。
- 格式：

```go
func PutBytes(path string, content []byte) error
```

- 示例：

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

- 说明：追加字符串内容到指定文件末尾，如果文件或其父目录不存在将会以递归方式自动创建。
- 格式：

```go
func PutContentsAppend(path string, content string) error
```

- 示例：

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

- 说明：追加字节切片内容到指定文件末尾，如果文件或其父目录不存在将会以递归方式自动创建。
- 格式：

```go
func PutBytesAppend(path string, content []byte) error
```

- 示例：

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

- 说明：从偏移量 `start` 开始扫描，返回指定字节 `char` 在 `reader` 中首次出现的偏移量下标；未找到时返回 `-1`。
- 格式：

```go
func GetNextCharOffset(reader io.ReaderAt, char byte, start int64) int64
```

- 示例：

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

- 说明：直接按文件路径打开文件，从偏移量 `start` 开始获取指定字节 `char` 所在下标；未找到或打开失败时返回 `-1`。
- 格式：

```go
func GetNextCharOffsetByPath(path string, char byte, start int64) int64
```

- 示例：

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

- 说明：按文件路径打开文件，从 `start` 开始读取直到遇到指定字节 `char` 为止的内容（包含 `char`），以字节切片形式返回，并返回该字符偏移量。
- 格式：

```go
func GetBytesTilCharByPath(path string, char byte, start int64) ([]byte, int64)
```

- 示例：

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

- 说明：按文件路径打开文件，用两个偏移量截取左闭右开区间 `[start, end)` 的文件内容，以字节切片形式返回。
- 格式：

```go
func GetBytesByTwoOffsetsByPath(path string, start int64, end int64) []byte
```

- 示例：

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

- 说明：以字符串形式逐行读取文件内容并传递给回调函数 `callback`（自动去除行尾 `\r`、`\n` 换行符）。内部已解除 `bufio.Scanner` 默认 `64KB` 的单行长度上限，可安全读取超长文本行；若 `callback` 返回非 `nil` 错误则提前终止并返回该错误。
- 格式：

```go
func ReadLines(file string, callback func(line string) error) error
```

- 示例：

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

- 说明：以字节切片 `[]byte` 形式逐行读取文件内容并传递给回调函数 `callback`，同样解除了单行 `64KB` 长度限制。
- 格式：

```go
func ReadLinesBytes(file string, callback func(bytes []byte) error) error
```

- 示例：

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

- 说明：将指定文件裁剪为给定字节大小 `size`。
- 注意：如果给定文件路径是软链接，将会修改所指向的源文件。
- 格式：

```go
func Truncate(path string, size int) (err error)
```

- 示例：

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

## 内容替换

### `ReplaceFile`

- 说明：将指定文件中的 `search` 子串替换为 `replace`。
- 格式：

```go
func ReplaceFile(search, replace, path string) error
```

- 示例：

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

- 说明：使用自定义回调函数 `f` 处理并替换指定文件内容（仅当返回值与原内容不同时才会重新写盘）。
- 格式：

```go
func ReplaceFileFunc(f func(path, content string) string, path string) error
```

- 示例：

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

- 说明：扫描指定目录，将文件名匹配 `pattern` 的文件中的 `search` 替换为 `replace`，可选参数 `recursive` 控制是否递归子目录。
- 格式：

```go
func ReplaceDir(search, replace, path, pattern string, recursive ...bool) error
```

- 示例：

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

- 说明：扫描指定目录，使用自定义回调函数 `f` 替换符合 `pattern` 的文件内容，可选参数 `recursive` 控制是否递归子目录。
- 格式：

```go
func ReplaceDirFunc(f func(path, content string) string, path, pattern string, recursive ...bool) error
```

- 示例：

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

## 文件时间

### `MTime`

- 说明：获取路径的最后修改时间；路径不存在时返回零值 `time.Time{}`。
- 格式：

```go
func MTime(path string) time.Time
```

- 示例：

```go
func ExampleMTime() {
	t := gfile.MTime(gfile.Temp())
	fmt.Println(t)

	// May Output:
	// 2021-11-02 15:18:43.901141 +0800 CST
}
```

### `MTimestamp`

- 说明：获取路径的最后修改时间戳（秒）；路径不存在时返回 `-1`。
- 格式：

```go
func MTimestamp(path string) int64
```

- 示例：

```go
func ExampleMTimestamp() {
	t := gfile.MTimestamp(gfile.Temp())
	fmt.Println(t)

	// May Output:
	// 1635838398
}
```

### `MTimestampMilli`

- 说明：获取路径的最后修改时间戳（毫秒）；路径不存在时返回 `-1`。
- 格式：

```go
func MTimestampMilli(path string) int64
```

- 示例：

```go
func ExampleMTimestampMilli() {
	t := gfile.MTimestampMilli(gfile.Temp())
	fmt.Println(t)

	// May Output:
	// 1635838529330
}
```

## 文件大小

### `Size`

- 说明：获取路径的文件字节大小，不进行格式化；路径不存在时返回 `0`。
- 格式：

```go
func Size(path string) int64
```

- 示例：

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

- 说明：获取路径大小，并格式化成易读的容量字符串。
- 格式：

```go
func SizeFormat(path string) string
```

- 示例：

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

- 说明：获取给定路径的容量大小，并格式化为人类易读的容量格式（内部调用 `FormatSize(Size(path))`）。
- 格式：

```go
func ReadableSize(path string) string
```

- 示例：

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

- 说明：将容量大小字符串（如 `"100MB"`、`"1.5G"` 等，单位不区分大小写）转换为字节整数；无法识别单位时返回 `-1`。
- 格式：

```go
func StrToSize(sizeStr string) int64
```

- 示例：

```go
func ExampleStrToSize() {
	size := gfile.StrToSize("100MB")
	fmt.Println(size)

	// Output:
	// 104857600
}
```

### `FormatSize`

- 说明：将字节整数格式化为易读容量字符串，支持单位 `B`、`K`、`M`、`G`、`T`、`P`、`E`、`Z`、`Y`、`BB`（超出范围时返回 `"TooLarge"`）。
- 格式：

```go
func FormatSize(raw int64) string
```

- 示例：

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

## 文件排序

### `SortFiles`

- 说明：对多个文件路径进行排序，返回新切片（不修改原切片）。排序规则为：**目录优先于文件**，同类型路径按字符串字典序（`strings.Compare`）升序排列；建议传入绝对路径以准确判断目录与文件类型。
- 格式：

```go
func SortFiles(files []string) []string
```

- 示例：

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

## 文件检索

### `Search`

- 说明：按优先级在指定目录中搜索文件并返回真实绝对路径（不会递归搜索子目录）。搜索顺序依次为：`prioritySearchPaths` -> `Pwd()`（当前工作目录） -> `SelfDir()`（可执行文件所在目录） -> `MainPkgPath()`（`main` 包源码目录）。若 `name` 本身就是已存在的路径则直接返回其绝对路径。
- 格式：

```go
func Search(name string, prioritySearchPaths ...string) (realPath string, err error)
```

- 示例：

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

## 目录扫描

### `ScanDir`

- 说明：扫描指定目录并返回匹配项的绝对路径列表（包含文件与目录，结果按升序排序）。`pattern` 支持多个以英文逗号 `,` 分隔的通配符模式（如 `"*.go,*.txt"`），可选参数 `recursive` 控制是否递归扫描（默认 `false`）。
- 格式：

```go
func ScanDir(path string, pattern string, recursive ...bool) ([]string, error)
```

- 示例：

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

- 说明：仅扫描指定目录下的文件（不包含目录），返回绝对路径列表，支持多个 `,` 分隔的通配符模式及递归扫描。
- 格式：

```go
func ScanDirFile(path string, pattern string, recursive ...bool) ([]string, error)
```

- 示例：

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

- 说明：扫描指定目录（包含文件与目录）并通过自定义回调 `handler` 进行过滤或路径变换；当 `handler` 返回空字符串 `""` 时忽略该项。
- 格式：

```go
func ScanDirFunc(path string, pattern string, recursive bool, handler func(path string) string) ([]string, error)
```

- 示例：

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

- 说明：仅扫描指定目录下的文件（不包含目录）并通过自定义回调 `handler` 进行过滤，支持递归扫描。
- 格式：

```go
func ScanDirFileFunc(path string, pattern string, recursive bool, handler func(path string) string) ([]string, error)
```

- 示例：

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

## 常用目录

### `Pwd`

- 说明：获取当前工作目录的绝对路径。
- 格式：

```go
func Pwd() string
```

- 示例：

```go
func ExamplePwd() {
	// Get absolute path of current working directory.
	fmt.Println(gfile.Pwd())

	// May Output:
	// xxx/gf/os/gfile
}
```

### `Home`

- 说明：获取当前运行用户的主目录绝对路径；可选参数 `names` 用于使用系统分隔符拼接子目录或子文件名。
- 格式：

```go
func Home(names ...string) (string, error)
```

- 示例：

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

- 说明：获取当前系统的临时目录绝对路径；可选参数 `names` 用于使用系统分隔符拼接子目录或子文件名。
- 格式：

```go
func Temp(names ...string) string
```

- 示例：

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

- 说明：获取当前运行程序（可执行二进制文件）的绝对路径。
- 格式：

```go
func SelfPath() string
```

- 示例：

```go
func ExampleSelfPath() {
	// Get absolute file path of current running process
	fmt.Println(gfile.SelfPath())

	// May Output:
	// /path/to/app
}
```

### `SelfDir`

- 说明：获取当前运行程序（可执行二进制文件）所在目录的绝对路径（等价于 `filepath.Dir(gfile.SelfPath())`）。
- 格式：

```go
func SelfDir() string
```

- 示例：

```go
func ExampleSelfDir() {
	// Get absolute directory path of current running process
	fmt.Println(gfile.SelfDir())

	// May Output:
	// /path/to
}
```

## 类型判断

### `IsDir`

- 说明：检查给定的路径是否为目录；如果路径不存在则返回 `false`。
- 格式：

```go
func IsDir(path string) bool
```

- 示例：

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

- 说明：检查给定的路径是否为文件（非目录）；如果路径不存在则返回 `false`。
- 格式：

```go
func IsFile(path string) bool
```

- 示例：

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

## 权限操作

### `IsReadable`

- 说明：检查给定的路径是否可读。
- 格式：

```go
func IsReadable(path string) bool
```

- 示例：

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

- 说明：检查指定路径是否可写。如果路径是目录，会尝试创建并删除临时文件判断可写性；如果是文件，则尝试以只写模式打开判断。
- 格式：

```go
func IsWritable(path string) bool
```

- 示例：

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

- 说明：更改指定路径的文件权限（封装标准库 `os.Chmod`）。
- 格式：

```go
func Chmod(path string, mode os.FileMode) (err error)
```

- 示例：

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

## 文件/目录操作

### `Mkdir`

- 说明：递归创建目录（建议采用绝对路径），内部使用 `os.MkdirAll(path, os.ModePerm)` 创建。
- 格式：

```go
func Mkdir(path string) (err error)
```

- 示例：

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

- 说明：递归创建文件。如果传入路径的父目录不存在，则会自动创建父目录后再创建文件。
- 注意：如果目标文件已存在，`os.Create` 会清空该文件原有内容！
- 格式：

```go
func Create(path string) (*os.File, error)
```

- 示例：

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

- 说明：以只读方式打开文件或目录。
- 格式：

```go
func Open(path string) (*os.File, error)
```

- 示例：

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

- 说明：以指定的 `flag` 和 `perm` 权限模式打开文件或目录。
- 格式：

```go
func OpenFile(path string, flag int, perm os.FileMode) (*os.File, error)
```

- 示例：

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

- 说明：以指定的 `flag` 以及默认权限 `DefaultPermOpen`（`0666`）打开文件或目录。
- 格式：

```go
func OpenWithFlag(path string, flag int) (*os.File, error)
```

- 示例：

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

- 说明：以指定的 `flag` 以及 `perm` 权限模式打开文件或目录。
- 格式：

```go
func OpenWithFlagPerm(path string, flag int, perm os.FileMode) (*os.File, error)
```

- 示例：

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

- 说明：获取给定路径的文件元数据信息（`os.FileInfo`）。
- 格式：

```go
func Stat(path string) (os.FileInfo, error)
```

- 示例：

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

`Copy`、`CopyFile`、`CopyDir` 均支持通过可选参数 `option ...CopyOption` 控制复制行为：

```go
type CopyOption struct {
	// 复制完成后自动调用目标文件的 Sync() 将数据刷新到磁盘
	Sync bool

	// 是否将源文件的权限模式保留到目标文件；为 true 时将忽略 Mode 字段
	PreserveMode bool

	// 目标文件的创建权限模式；当 PreserveMode 为 false 且 Mode 为 0 时默认使用 DefaultPermCopy (0755)
	Mode os.FileMode
}
```

### `Copy`

- 说明：复制文件或目录。若 `src` 是文件则内部调用 `CopyFile`（当 `dst` 是已存在的目录时会自动复制到 `dst` 目录下的同名文件）；若 `src` 是目录则内部调用 `CopyDir`。支持通过 `option ...CopyOption` 指定刷盘与权限策略。
- 格式：

```go
func Copy(src string, dst string, option ...CopyOption) error
```

- 示例：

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

- 说明：复制单个文件 `src` 到目标路径 `dst`。若目标文件不存在会自动创建，若已存在则覆盖内容；支持传入 `option ...CopyOption` 控制刷盘与目标文件权限。
- 格式：

```go
func CopyFile(src, dst string, option ...CopyOption) (err error)
```

- 示例：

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

- 说明：递归复制整个源目录树 `src` 到目标目录 `dst`（会跳过目录中的符号链接），支持传入 `option ...CopyOption` 控制目标目录与文件的权限及刷盘行为。若 `src` 不是目录则返回错误。
- 格式：

```go
func CopyDir(src string, dst string, option ...CopyOption) (err error)
```

- 示例：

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

- 说明：将 `src` 移动或重命名为 `dst`。
- 注意：如果 `dst` 已经存在并且不是目录，将会被直接替换并造成原文件数据丢失！
- 格式：

```go
func Move(src string, dst string) (err error)
```

- 示例：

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

- 说明：`Move` 的别名，将 `src` 重命名为 `dst`。
- 注意：如果 `dst` 已经存在并且不是目录，将会被直接替换并造成原文件数据丢失！
- 格式：

```go
func Rename(src string, dst string) error
```

- 示例：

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

- 说明：删除指定的单个文件或空目录（底层调用 `os.Remove`）。若删除非空目录或不存在的路径，会返回错误。
- 格式：

```go
func RemoveFile(path string) (err error)
```

- 示例：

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

- 说明：递归删除指定路径及其包含的所有子文件与子目录（底层调用 `os.RemoveAll`）。如果目标路径不存在，直接返回 `nil`。
- 格式：

```go
func RemoveAll(path string) (err error)
```

- 示例：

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

### `Remove`（已废弃）

:::warning 已废弃（Deprecated）
`Remove` 名称在删除单个文件与递归删除目录之间存在语义歧义（其底层实际执行 `os.RemoveAll`），在源码中已标注 `Deprecated`。请显式使用 [`RemoveFile`](#removefile)（删除单个文件或空目录）或 [`RemoveAll`](#removeall)（递归删除目录树）替代。
:::

- 说明：删除给定路径的文件或递归删除目录；当 `path` 为空字符串或路径不存在时不执行任何操作。
- 格式：

```go
func Remove(path string) (err error)
```

- 示例：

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

- 说明：检查给定路径是否为空。如果是目录则检查是否不包含任何子项，如果是文件则检查文件大小是否为 `0`；路径不存在时返回 `true`。
- 格式：

```go
func IsEmpty(path string) bool
```

- 示例：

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

- 说明：获取给定目录下的直接子项名称列表（不包含绝对路径前缀），返回一个字符串切片。
- 格式：

```go
func DirNames(path string) ([]string, error)
```

- 示例：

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

- 说明：根据 `shell` 文件名通配符模式（底层封装标准库 `filepath.Glob`，支持 `*`、`?`、`[...]` 等通配符语法，**非正则表达式**）搜索匹配的文件路径列表。第二个可选参数 `onlyNames` 控制是否仅返回文件名（默认 `false`，返回匹配到的完整路径；传 `true` 时仅返回 `Basename`）。
- 格式：

```go
func Glob(pattern string, onlyNames ...bool) ([]string, error)
```

- 示例：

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
版本要求：`v2.10.0`
:::

- 说明：`MatchGlob` 方法用于判断给定的文件名或路径是否匹配指定的 `shell` 通配符模式。它扩展了标准库的 `filepath.Match` 功能，支持 `**`（`globstar`）通配符模式，类似于 `bash` 的 `globstar` 和 `.gitignore` 的模式规则。
- 格式：

```go
func MatchGlob(pattern, name string) (bool, error)
```

- 参数说明：
  - `pattern`：匹配模式字符串，支持通配符。
  - `name`：要匹配的文件名或路径。
  - 返回值：第一个返回值表示是否匹配，第二个返回值表示可能的错误（例如模式格式错误）。

- 模式语法：
  - `*` 匹配任意非路径分隔符字符序列
  - `**` 匹配任意字符序列，包括路径分隔符（`globstar`）
  - `?` 匹配任意单个非路径分隔符字符
  - `[abc]` 匹配括号内的任意一个字符
  - `[a-z]` 匹配指定范围内的任意字符
  - `[^abc]` 匹配不在括号内的任意字符（取反）
  - `[^a-z]` 匹配不在指定范围内的任意字符（取反）

- `Globstar` 与跨平台规则：
  - `**` 仅当作为完整路径组件出现时才具有 `globstar` 语义（例如：`a/**/b`、`**/a`、`a/**`、`**`）
  - 像 `a**b` 或 `**a` 这类非完整路径组件的模式中，`**` 被视为普通 `*` 通配符，只匹配单个路径组件内的非分隔符字符（例如 `MatchGlob("a**b", "a/b")` 在 Unix 与 Windows 平台上均返回 `false`）
  - 当 `pattern` 包含 `**` 时，函数会将 `pattern` 与 `name` 中的 `\` 统一规范化为 `/` 并使用 `path.Match` 执行组件匹配，从而在 Windows 平台上同样保证路径分隔符感知与跨平台一致性（例如 `src/**/*.go` 可匹配 `src\foo\bar\main.go`）
  - 当 `pattern` 不包含 `**` 时，直接委托给标准库 `filepath.Match(pattern, name)` 执行匹配

- 错误处理：
  - 对于格式错误的模式（例如未闭合的括号 `[abc`）会返回错误
  - 来自 `path.Match` / `filepath.Match` 的错误会被原样传播

- 示例：

```go
func ExampleMatchGlob() {
	var pattern, name string
	var matched bool
	var err error

	// 基本通配符匹配
	pattern = "*.go"
	name = "main.go"
	matched, err = gfile.MatchGlob(pattern, name)
	fmt.Printf("Pattern: %s, Name: %s, Matched: %v, Error: %v\n", pattern, name, matched, err)

	// 使用 ? 通配符
	pattern = "test_?.go"
	name = "test_1.go"
	matched, err = gfile.MatchGlob(pattern, name)
	fmt.Printf("Pattern: %s, Name: %s, Matched: %v, Error: %v\n", pattern, name, matched, err)

	// 使用 ** 匹配任意深度的目录
	pattern = "**/*.go"
	name = "src/foo/bar/main.go"
	matched, err = gfile.MatchGlob(pattern, name)
	fmt.Printf("Pattern: %s, Name: %s, Matched: %v, Error: %v\n", pattern, name, matched, err)

	// 使用 ** 匹配所有内容
	pattern = "**"
	name = "any/path/to/file.go"
	matched, err = gfile.MatchGlob(pattern, name)
	fmt.Printf("Pattern: %s, Name: %s, Matched: %v, Error: %v\n", pattern, name, matched, err)

	// 使用中间的 ** 通配符
	pattern = "src/**/test/*.go"
	name = "src/foo/bar/test/main.go"
	matched, err = gfile.MatchGlob(pattern, name)
	fmt.Printf("Pattern: %s, Name: %s, Matched: %v, Error: %v\n", pattern, name, matched, err)

	// 字符范围匹配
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
- `**` 通配符特别适合在构建工具、文件搜索等场景中使用，可以灵活匹配任意深度的目录结构。
- 该方法与 `.gitignore` 文件的模式规则兼容，便于实现文件过滤功能。
- 如果只需要标准的通配符匹配（不包含 `**`），可以直接使用标准库的 `filepath.Match`，性能更优。
:::

### `Exists`

- 说明：检查给定的路径是否存在。
- 格式：

```go
func Exists(path string) bool
```

- 示例：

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

- 说明：将当前进程的工作目录更改为给定的目录路径 `dir`。
- 格式：

```go
func Chdir(dir string) (err error)
```

- 示例：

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

## 路径操作

### `Join`

- 说明：将多个字符串路径使用当前操作系统的路径分隔符 `gfile.Separator` 进行连接。
- 格式：

```go
func Join(paths ...string) string
```

- 示例：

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

- 说明：返回路径的绝对路径表示（不检查路径是否真实存在）。
- 格式：

```go
func Abs(path string) string
```

- 示例：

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

- 说明：获取给定路径的绝对路径地址，并检查该路径是否真实存在。
- 注意：如果文件或目录不存在，则返回空字符串 `""`。
- 格式：

```go
func RealPath(path string) string
```

- 示例：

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

- 说明：获取当前运行程序（可执行二进制文件）的文件名。
- 格式：

```go
func SelfName() string
```

- 示例：

```go
func ExampleSelfName() {
	// Get file name of current running process
	fmt.Println(gfile.SelfName())

	// May Output:
	// app
}
```

### `Basename`

- 说明：获取给定路径中的最后一个元素，包含文件扩展名。
- 格式：

```go
func Basename(path string) string
```

- 示例：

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

- 说明：获取给定路径中的最后一个元素，不包含文件扩展名。
- 格式：

```go
func Name(path string) string
```

- 示例：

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

- 说明：获取给定路径的目录部分（排除最后一个路径元素）。
- 格式：

```go
func Dir(path string) string
```

- 示例：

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

- 说明：获取给定路径的文件扩展名，包含 `.`（若含 URL 查询参数 `?` 会自动截断）。
- 格式：

```go
func Ext(path string) string
```

- 示例：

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

- 说明：获取给定路径的文件扩展名，不包含 `.`。
- 格式：

```go
func ExtName(path string) string
```

- 示例：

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

- 说明：获取 `main` 包（主入口文件）所在的绝对目录路径。
- 注意：
  - 该方法仅在源码开发环境中有效，编译为二进制文件后，其返回的仍是编译时源码所在的路径地址。
  - 首次调用该方法时，如果处于异步 `goroutine` 中，可能无法获取到 `main` 包的路径。
- 格式：

```go
func MainPkgPath() string
```

- 示例：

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

在编译后的二进制程序中运行输出示例如下：

```bash
$ ./testDemo
main pkg path on main : /xxx/xx/xxx/xx
main pkg path on goroutine : /xxx/xx/xxx/xx
```
