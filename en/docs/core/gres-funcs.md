---
title: "Resource - Methods"
url: "https://goframe.org/en/docs/core/gres-funcs"
markdown_url: "https://goframe.org/en/docs/core/gres-funcs.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Core Components"
category: "Core Components / Resource Management"
published: "2024-11-24"
updated: "2026-12-18"
description: "Comprehensive reference for structs, package-level functions, and object methods in the GoFrame gres resource management package. Covers manager instantiation (Instance, New), packing and unpacking APIs (Option, PackWithOption, PackToFileWithOption, PackToGoFileWithOption, Unpack, UnpackContent, and deprecated notices), resource access methods (Add, Load, Get, GetWithIndex, GetContent, Contains, IsEmpty, ScanDir, ScanDirFile, Export with ExportOption, Dump), and all gres.File and http.File methods with runnable examples."
keywords: ["GoFrame", "GoFrame Framework", "Resource Management", "Methods", "gres", "Instance", "New", "PackWithOption", "PackToFileWithOption", "PackToGoFileWithOption", "Unpack", "UnpackContent", "ExportOption", "gres.File", "Add", "Load", "Get", "GetWithIndex", "GetContent", "Contains", "IsEmpty", "ScanDir", "ScanDirFile", "Export", "Dump"]
---

# Resource - Methods

:::tip
This method reference is verified against `GoFrame v2.10` source code. For full package documentation and the latest updates, see: [https://pkg.go.dev/github.com/gogf/gf/v2/os/gres](https://pkg.go.dev/github.com/gogf/gf/v2/os/gres)
:::

The `gres` package maintains a built-in default resource manager singleton (retrieved via `gres.Instance()`). The package-level functions `Add`, `Load`, `Get`, `GetWithIndex`, `GetContent`, `Contains`, `IsEmpty`, `ScanDir`, `ScanDirFile`, `Export`, and `Dump` operate directly on this default instance, and `*gres.Resource` exposes the exact same set of methods. Path separators inside the resource manager are always unified as `gres.Separator` (`"/"`).

:::note Internal Resource Path Format
Paths stored in the resource manager are virtual paths determined at packing time (always separated by `/`, such as `demo/hello.txt`, `config/config.yaml`, or prefixed paths like `/public/index.html`) — not relative filesystem paths like `../res/myfile`. Call `gres.Dump()` to inspect the exact internal paths of all loaded resources.
:::

## Resource Manager Instances

### `Instance`

- Description: `Instance` returns a named `*Resource` singleton. When called without arguments or with an empty string, it uses `gres.DefaultName` (`"default"`) and returns the default resource manager instance.
- Signature:

```go
func Instance(name ...string) *Resource
```

### `New`

- Description: `New` creates and returns a brand-new standalone `*Resource` instance, useful when you need isolated resource trees.
- Signature:

```go
func New() *Resource
```

- Example:

```go
package main

import (
    "fmt"

    "github.com/gogf/gf/v2/os/gres"
)

func main() {
    // Obtain named singleton resource managers
    resDefault := gres.Instance()
    resCustom := gres.Instance("custom")

    // Create an independent resource manager object
    resIsolated := gres.New()

    fmt.Println(resDefault.IsEmpty(), resCustom.IsEmpty(), resIsolated.IsEmpty())
    // Output:
    // true true true
}
```

## Packing and Unpacking Methods

### `Option` Struct

- Description: `Option` configures path handling for the `Pack*WithOption` packing functions.

```go
type Option struct {
    Prefix   string // The file path prefix for each file item in the resource manager; supports "/" as root prefix.
    KeepPath bool   // Keep the passed source path when packing (usually for relative paths, effective when Prefix is empty).
}
```

### `PackWithOption`

- Description: Packs and `gzip`-compresses files or directories specified by `srcPaths` into a `[]byte` slice. `srcPaths` supports multiple paths joined with `,`.
- Signature:

```go
func PackWithOption(srcPaths string, option Option) ([]byte, error)
```

### `PackToFileWithOption`

- Description: Packs files or directories specified by `srcPaths` and writes the binary archive to `dstPath`. `srcPaths` supports multiple paths joined with `,`.
- Signature:

```go
func PackToFileWithOption(srcPaths, dstPath string, option Option) error
```

### `PackToGoFileWithOption`

- Description: Packs files or directories specified by `srcPath` and generates a `Go` source file at `goFilePath` using package name `pkgName`. `srcPath` supports multiple paths joined with `,`.
- Signature:

```go
func PackToGoFileWithOption(srcPath, goFilePath, pkgName string, option Option) error
```

:::warning Deprecated Packing Methods
The following older packing functions are marked `Deprecated` in source code and kept only for backward compatibility. Migrate to the corresponding `*WithOption` functions instead:
- `func Pack(srcPaths string, keyPrefix ...string) ([]byte, error)` — use `PackWithOption` instead
- `func PackToFile(srcPaths, dstPath string, keyPrefix ...string) error` — use `PackToFileWithOption` instead
- `func PackToGoFile(srcPath, goFilePath, pkgName string, keyPrefix ...string) error` — use `PackToGoFileWithOption` instead
:::

### `Unpack`

- Description: `Unpack` reads and unpacks the packed file at `path` into a `[]*File` slice.
- Signature:

```go
func Unpack(path string) ([]*File, error)
```

### `UnpackContent`

- Description: `UnpackContent` unpacks packed `content` (supporting raw `gzip` bytes converted to `string`, `BASE64`-encoded strings, and legacy hex strings) into a `[]*File` slice.
- Signature:

```go
func UnpackContent(content string) ([]*File, error)
```

- Combined Packing & Unpacking Example:

```go
package main

import (
    "fmt"

    "github.com/gogf/gf/v2/os/gres"
)

func main() {
    // 1. Pack a directory into compressed bytes (assuming a local "public" directory exists)
    content, err := gres.PackWithOption("public", gres.Option{
        Prefix: "/",
    })
    if err != nil {
        panic(err)
    }

    // 2. Unpack content directly into []*gres.File
    files, err := gres.UnpackContent(string(content))
    if err != nil {
        panic(err)
    }
    for _, f := range files {
        fmt.Println(f.Name(), f.FileInfo().Size())
    }

    // 3. Pack to a binary file and unpack with Unpack
    if err = gres.PackToFileWithOption("public", "data.bin", gres.Option{KeepPath: true}); err != nil {
        panic(err)
    }
    if _, err = gres.Unpack("data.bin"); err != nil {
        panic(err)
    }

    // 4. Pack to a Go source file
    if err = gres.PackToGoFileWithOption("public", "internal/packed/data.go", "packed", gres.Option{
        KeepPath: true,
    }); err != nil {
        panic(err)
    }
}
```

## Resource Loading and Retrieval Methods

In the runnable examples below, `packedContent` is a valid `BASE64`-encoded packed archive containing directory `demo` and file `demo/hello.txt` (with content `"hello goframe"`).

### `Add`

- Description: `Add` decompresses and adds packed `content` to the default resource object. The optional `prefix` parameter prepends a uniform path prefix to every added file.
- Signature:

```go
func Add(content string, prefix ...string) error
```

- Example:

```go
package main

import (
    "fmt"

    "github.com/gogf/gf/v2/os/gres"
)

const packedContent = "H4sIAAAAAAAC/wvwZmYRYYAAxSgGJMACxCmpufkBKCr2z1l6hBfIAmE+qAr9jNScnHy9kooSMEMhPT+tKDE3NcCbkUmEGbfhMPDWkQFuFaoOdMtgYEmjEobVAd6sbCA5JiDMA9LRYJUA0L07fd8AAAA="

func main() {
    if err := gres.Add(packedContent); err != nil {
        panic("add binary content to resource manager failed: " + err.Error())
    }
    fmt.Println(string(gres.GetContent("demo/hello.txt")))
    // Output:
    // hello goframe
}
```

### `Load`

- Description: `Load` reads packed file data from local filesystem path `path`, unpacks it, and adds it to the default resource object. The optional `prefix` parameter specifies a path prefix for each loaded file.
- Signature:

```go
func Load(path string, prefix ...string) error
```

- Example:

```go
package main

import "github.com/gogf/gf/v2/os/gres"

func main() {
    if err := gres.Load("data.bin"); err != nil {
        panic("load binary content to resource manager failed: " + err.Error())
    }
    gres.Dump()
}
```

### `Get`

- Description: `Get` returns the `*File` at the specified `path` in the default resource object, or `nil` if not found.
- Signature:

```go
func Get(path string) *File
```

- Example:

```go
package main

import (
    "fmt"

    "github.com/gogf/gf/v2/os/gres"
)

const packedContent = "H4sIAAAAAAAC/wvwZmYRYYAAxSgGJMACxCmpufkBKCr2z1l6hBfIAmE+qAr9jNScnHy9kooSMEMhPT+tKDE3NcCbkUmEGbfhMPDWkQFuFaoOdMtgYEmjEobVAd6sbCA5JiDMA9LRYJUA0L07fd8AAAA="

func main() {
    if err := gres.Add(packedContent); err != nil {
        panic(err)
    }
    file := gres.Get("demo/hello.txt")
    if file == nil {
        fmt.Println("file not found")
        return
    }
    fmt.Println("File Name:", file.Name())
    // Output:
    // File Name: demo/hello.txt
}
```

### `GetWithIndex`

- Description: `GetWithIndex` searches for the resource at `path`. If it is a directory, it searches for the first matching file from `indexFiles` under that directory. `GetWithIndex` is commonly used for `HTTP` static file serving.
- Signature:

```go
func GetWithIndex(path string, indexFiles []string) *File
```

- Example:

```go
package main

import (
    "fmt"

    "github.com/gogf/gf/v2/os/gres"
)

const packedContent = "H4sIAAAAAAAC/wvwZmYRYYAAxSgGJMACxCmpufkBKCr2z1l6hBfIAmE+qAr9jNScnHy9kooSMEMhPT+tKDE3NcCbkUmEGbfhMPDWkQFuFaoOdMtgYEmjEobVAd6sbCA5JiDMA9LRYJUA0L07fd8AAAA="

func main() {
    if err := gres.Add(packedContent); err != nil {
        panic(err)
    }
    file := gres.GetWithIndex("demo", []string{"index.html", "hello.txt"})
    if file == nil {
        fmt.Println("file not found")
        return
    }
    fmt.Println("Matched File:", file.Name())
    // Output:
    // Matched File: demo/hello.txt
}
```

### `GetContent`

- Description: `GetContent` directly returns the byte content at `path` from the default resource object, or `nil` if not found.
- Signature:

```go
func GetContent(path string) []byte
```

- Example:

```go
package main

import (
    "fmt"

    "github.com/gogf/gf/v2/os/gres"
)

const packedContent = "H4sIAAAAAAAC/wvwZmYRYYAAxSgGJMACxCmpufkBKCr2z1l6hBfIAmE+qAr9jNScnHy9kooSMEMhPT+tKDE3NcCbkUmEGbfhMPDWkQFuFaoOdMtgYEmjEobVAd6sbCA5JiDMA9LRYJUA0L07fd8AAAA="

func main() {
    if err := gres.Add(packedContent); err != nil {
        panic(err)
    }
    fileContent := gres.GetContent("demo/hello.txt")
    fmt.Println("File Content:", string(fileContent))
    // Output:
    // File Content: hello goframe
}
```

### `Contains`

- Description: `Contains` checks whether `path` exists in the default resource object.
- Signature:

```go
func Contains(path string) bool
```

- Example:

```go
package main

import (
    "fmt"

    "github.com/gogf/gf/v2/os/gres"
)

const packedContent = "H4sIAAAAAAAC/wvwZmYRYYAAxSgGJMACxCmpufkBKCr2z1l6hBfIAmE+qAr9jNScnHy9kooSMEMhPT+tKDE3NcCbkUmEGbfhMPDWkQFuFaoOdMtgYEmjEobVAd6sbCA5JiDMA9LRYJUA0L07fd8AAAA="

func main() {
    if err := gres.Add(packedContent); err != nil {
        panic(err)
    }
    fmt.Println(gres.Contains("demo/hello.txt"))
    fmt.Println(gres.Contains("demo/not-exist.txt"))
    // Output:
    // true
    // false
}
```

### `IsEmpty`

- Description: `IsEmpty` checks and returns whether the default resource manager is empty.
- Signature:

```go
func IsEmpty() bool
```

- Example:

```go
package main

import (
    "fmt"

    "github.com/gogf/gf/v2/os/gres"
)

const packedContent = "H4sIAAAAAAAC/wvwZmYRYYAAxSgGJMACxCmpufkBKCr2z1l6hBfIAmE+qAr9jNScnHy9kooSMEMhPT+tKDE3NcCbkUmEGbfhMPDWkQFuFaoOdMtgYEmjEobVAd6sbCA5JiDMA9LRYJUA0L07fd8AAAA="

func main() {
    fmt.Println(gres.IsEmpty())

    if err := gres.Add(packedContent); err != nil {
        panic(err)
    }

    fmt.Println(gres.IsEmpty())

    // Output:
    // true
    // false
}
```

### `ScanDir`

- Description: `ScanDir` scans child files and directories under directory `path` (the result does not include `path` itself). The `pattern` parameter supports multiple filename patterns separated by `,` (e.g., `"*.txt,*.go"`). When `recursive` is `true`, subdirectories are scanned recursively.
- Signature:

```go
func ScanDir(path string, pattern string, recursive ...bool) []*File
```

- Example:

```go
package main

import (
    "fmt"

    "github.com/gogf/gf/v2/os/gres"
)

const packedContent = "H4sIAAAAAAAC/wvwZmYRYYAAxSgGJMACxCmpufkBKCr2z1l6hBfIAmE+qAr9jNScnHy9kooSMEMhPT+tKDE3NcCbkUmEGbfhMPDWkQFuFaoOdMtgYEmjEobVAd6sbCA5JiDMA9LRYJUA0L07fd8AAAA="

func main() {
    if err := gres.Add(packedContent); err != nil {
        panic(err)
    }
    files := gres.ScanDir("demo", "*.txt,*.go", true)
    for _, file := range files {
        fmt.Println("ScanDir Result:", file.Name())
    }
    // Output:
    // ScanDir Result: demo/hello.txt
}
```

### `ScanDirFile`

- Description: `ScanDirFile` scans all sub-files under directory `path`. When `recursive` is `true`, subdirectories are scanned recursively.
- Note: Returns files only, excluding directories.
- Signature:

```go
func ScanDirFile(path string, pattern string, recursive ...bool) []*File
```

- Example:

```go
package main

import (
    "fmt"

    "github.com/gogf/gf/v2/os/gres"
)

const packedContent = "H4sIAAAAAAAC/wvwZmYRYYAAxSgGJMACxCmpufkBKCr2z1l6hBfIAmE+qAr9jNScnHy9kooSMEMhPT+tKDE3NcCbkUmEGbfhMPDWkQFuFaoOdMtgYEmjEobVAd6sbCA5JiDMA9LRYJUA0L07fd8AAAA="

func main() {
    if err := gres.Add(packedContent); err != nil {
        panic(err)
    }
    files := gres.ScanDirFile("demo", "*", true)
    for _, file := range files {
        fmt.Println("ScanDirFile Result:", file.Name())
    }
    // Output:
    // ScanDirFile Result: demo/hello.txt
}
```

### `Export` and `ExportOption`

- Description: `Export` recursively exports and saves resource path `src` (file or directory) and all its sub-files to local filesystem path `dst`. You can pass an optional `ExportOption` to strip a leading prefix from exported filenames:

```go
type ExportOption struct {
    RemovePrefix string // Remove the prefix of file name from resource when exporting.
}
```

- Signature:

```go
func Export(src, dst string, option ...ExportOption) error
```

- Example:

```go
package main

import (
    "fmt"

    "github.com/gogf/gf/v2/os/gres"
)

const packedContent = "H4sIAAAAAAAC/wvwZmYRYYAAxSgGJMACxCmpufkBKCr2z1l6hBfIAmE+qAr9jNScnHy9kooSMEMhPT+tKDE3NcCbkUmEGbfhMPDWkQFuFaoOdMtgYEmjEobVAd6sbCA5JiDMA9LRYJUA0L07fd8AAAA="

func main() {
    if err := gres.Add(packedContent); err != nil {
        panic(err)
    }
    // Export the "demo" directory to local "./exported" and strip the "demo" prefix (creates ./exported/hello.txt)
    err := gres.Export("demo", "./exported", gres.ExportOption{
        RemovePrefix: "demo",
    })
    if err != nil {
        fmt.Println("gres.Export Error:", err)
    }
}
```

### `Dump`

- Description: `Dump` prints all files in the default resource object to standard output (including modification time, size, path, and `TOTAL FILES` count).
- Signature:

```go
func Dump()
```

- Example:

```go
package main

import (
    "github.com/gogf/gf/v2/os/gres"
)

const packedContent = "H4sIAAAAAAAC/wvwZmYRYYAAxSgGJMACxCmpufkBKCr2z1l6hBfIAmE+qAr9jNScnHy9kooSMEMhPT+tKDE3NcCbkUmEGbfhMPDWkQFuFaoOdMtgYEmjEobVAd6sbCA5JiDMA9LRYJUA0L07fd8AAAA="

func main() {
    if err := gres.Add(packedContent); err != nil {
        panic(err)
    }
    gres.Dump()
}
```

## `File` Object Methods

The `*gres.File` object returned by `Get`, `GetWithIndex`, `ScanDir`, `ScanDirFile`, `Unpack`, and `UnpackContent` represents an in-memory resource entry. It provides convenient resource access methods and implements the standard library `http.File` (including `io.ReadSeeker` and `io.Closer`) and `json.Marshaler` interfaces.

### Core Methods

| Signature | Description |
| --- | --- |
| `func (f *File) Name() string` | Returns the full path name of the file inside the resource manager. |
| `func (f *File) Open() (io.ReadCloser, error)` | Opens the file and returns an `io.ReadCloser`; multiple files may be read concurrently. |
| `func (f *File) Content() []byte` | Reads and returns the full byte content of the file, or `nil` on error. |
| `func (f *File) FileInfo() os.FileInfo` | Returns the `os.FileInfo` metadata (name, size, modification time, directory flag, etc.). |
| `func (f *File) Export(dst string, option ...ExportOption) error` | Recursively exports this file or directory and all its sub-files to local filesystem path `dst`. |
| `func (f File) MarshalJSON() ([]byte, error)` | Implements `json.Marshaler`, serializing to a `JSON` object with `name`, `size`, `time`, and `file` fields. |

### `http.File` and `io.ReadSeeker` Interface Methods

| Signature | Description |
| --- | --- |
| `func (f *File) Read(b []byte) (n int, err error)` | Implements `io.Reader`, reading bytes sequentially using the internal reader offset. |
| `func (f *File) Seek(offset int64, whence int) (n int64, err error)` | Implements `io.Seeker`, moving the internal read offset. |
| `func (f *File) Stat() (os.FileInfo, error)` | Implements `http.File`, returning `f.FileInfo()`. |
| `func (f *File) Readdir(count int) ([]os.FileInfo, error)` | Implements `http.File`, returning immediate child entries of a directory (returns all entries if `count <= 0` or exceeds the total). |
| `func (f *File) Close() error` | Implements `io.Closer` / `http.File` (no-op for in-memory files; always returns `nil`). |

- Example:

```go
package main

import (
    "encoding/json"
    "fmt"
    "io"

    "github.com/gogf/gf/v2/os/gres"
)

const packedContent = "H4sIAAAAAAAC/wvwZmYRYYAAxSgGJMACxCmpufkBKCr2z1l6hBfIAmE+qAr9jNScnHy9kooSMEMhPT+tKDE3NcCbkUmEGbfhMPDWkQFuFaoOdMtgYEmjEobVAd6sbCA5JiDMA9LRYJUA0L07fd8AAAA="

func main() {
    if err := gres.Add(packedContent); err != nil {
        panic(err)
    }

    file := gres.Get("demo/hello.txt")
    if file == nil {
        return
    }
    defer file.Close()

    // 1. Inspect metadata and read full content
    info, _ := file.Stat()
    fmt.Printf("Name: %s, Size: %d, IsDir: %v\n", file.Name(), info.Size(), info.IsDir())
    fmt.Printf("Content: %s\n", string(file.Content()))

    // 2. Read incrementally and seek via io.ReadSeeker
    buf := make([]byte, 5)
    n, _ := file.Read(buf)
    fmt.Printf("Read first 5 bytes: %s\n", string(buf[:n]))
    _, _ = file.Seek(0, io.SeekStart)

    // 3. Marshal to JSON
    jsonBytes, _ := json.Marshal(file)
    fmt.Printf("JSON: %s\n", string(jsonBytes))

    // 4. Open an independent io.ReadCloser
    rc, err := file.Open()
    if err != nil {
        panic(err)
    }
    defer rc.Close()
    allBytes, _ := io.ReadAll(rc)
    fmt.Printf("Open+ReadAll: %s\n", string(allBytes))
}
```
