---
title: "资源管理-方法介绍"
url: "https://goframe.org/docs/core/gres-funcs"
markdown_url: "https://goframe.org/docs/core/gres-funcs.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "核心组件"
category: "核心组件 / 资源管理"
published: "2024-10-21"
updated: "2026-12-18"
description: "全面介绍 GoFrame 框架资源管理组件 gres 的核心结构体、包级函数与对象方法。涵盖资源管理器实例获取与创建（Instance、New）、打包与解包方法（Option、PackWithOption、PackToFileWithOption、PackToGoFileWithOption、Unpack、UnpackContent 及废弃方法说明）、默认资源操作方法（Add、Load、Get、GetWithIndex、GetContent、Contains、IsEmpty、ScanDir、ScanDirFile、Export 与 ExportOption、Dump）以及 gres.File 对象和 http.File 接口的全部方法说明与可运行示例。"
keywords: ["GoFrame", "GoFrame框架", "资源管理", "方法介绍", "gres", "Instance", "New", "PackWithOption", "PackToFileWithOption", "PackToGoFileWithOption", "Unpack", "UnpackContent", "ExportOption", "gres.File", "Add", "Load", "Get", "GetWithIndex", "GetContent", "Contains", "IsEmpty", "ScanDir", "ScanDirFile", "Export", "Dump"]
---

# 资源管理-方法介绍

:::tip
以下常用方法基于 `GoFrame v2.10` 源码整理，更多完整细节与最新变更可参考接口文档：[https://pkg.go.dev/github.com/gogf/gf/v2/os/gres](https://pkg.go.dev/github.com/gogf/gf/v2/os/gres)
:::

`gres` 包内置了默认资源管理器单例（通过 `gres.Instance()` 获取），包级函数 `Add`、`Load`、`Get`、`GetWithIndex`、`GetContent`、`Contains`、`IsEmpty`、`ScanDir`、`ScanDirFile`、`Export`、`Dump` 均直接操作该默认实例，且 `*gres.Resource` 对象上也提供了同名的实例方法。资源管理器内部路径分隔符统一为 `gres.Separator`（即 `"/"`）。

:::note 资源内部路径格式说明
资源管理器中存储的路径与本地文件系统的相对路径（如 `../res/myfile`）不同，均是以打包时确定的虚拟路径为准（统一使用 `/` 分隔符，如 `demo/hello.txt`、`config/config.yaml` 或带前缀的 `/public/index.html`）。可通过 `gres.Dump()` 查看所有已加载资源的准确内部路径。
:::

## 资源管理器实例

### `Instance`

- 说明：`Instance` 按实例名称获取对应的 `*Resource` 单例对象。不传参数或传入空字符串时，默认使用 `gres.DefaultName`（即 `"default"`），返回默认资源管理器实例。
- 格式：

```go
func Instance(name ...string) *Resource
```

### `New`

- 说明：`New` 创建并返回一个全新的独立 `*Resource` 资源管理器实例，适用于需要隔离多套资源树的场景。
- 格式：

```go
func New() *Resource
```

- 示例：

```go
package main

import (
    "fmt"

    "github.com/gogf/gf/v2/os/gres"
)

func main() {
    // 获取命名单例资源管理器
    resDefault := gres.Instance()
    resCustom := gres.Instance("custom")

    // 创建独立的资源管理器对象
    resIsolated := gres.New()

    fmt.Println(resDefault.IsEmpty(), resCustom.IsEmpty(), resIsolated.IsEmpty())
    // Output:
    // true true true
}
```

## 打包与解包方法

### `Option` 结构体

- 说明：`Option` 用于配置 `Pack*WithOption` 系列打包方法的路径行为。

```go
type Option struct {
    Prefix   string // 存储到资源管理器中每个文件路径的前缀；支持自定义 "/" 作为根前缀
    KeepPath bool   // 打包时保留传入的源路径结构（通常用于相对路径，在 Prefix 为空时生效）
}
```

### `PackWithOption`

- 说明：将 `srcPaths` 指定的文件或目录打包并 `gzip` 压缩为 `[]byte` 字节切片。`srcPaths` 支持多个路径，使用英文逗号 `,` 分隔。
- 格式：

```go
func PackWithOption(srcPaths string, option Option) ([]byte, error)
```

### `PackToFileWithOption`

- 说明：将 `srcPaths` 指定的文件或目录打包并写入目标二进制文件 `dstPath`。`srcPaths` 支持英文逗号 `,` 分隔多个路径。
- 格式：

```go
func PackToFileWithOption(srcPaths, dstPath string, option Option) error
```

### `PackToGoFileWithOption`

- 说明：将 `srcPath` 指定的文件或目录打包并生成包名为 `pkgName` 的 `Go` 源码文件 `goFilePath`。`srcPath` 支持英文逗号 `,` 分隔多个路径。
- 格式：

```go
func PackToGoFileWithOption(srcPath, goFilePath, pkgName string, option Option) error
```

:::warning 已废弃的打包方法
以下旧版打包函数已在源码中标记为 `Deprecated`，仅保留向下兼容，建议统一迁移至对应的 `*WithOption` 方法：
- `func Pack(srcPaths string, keyPrefix ...string) ([]byte, error)` — 请改用 `PackWithOption`
- `func PackToFile(srcPaths, dstPath string, keyPrefix ...string) error` — 请改用 `PackToFileWithOption`
- `func PackToGoFile(srcPath, goFilePath, pkgName string, keyPrefix ...string) error` — 请改用 `PackToGoFileWithOption`
:::

### `Unpack`

- 说明：`Unpack` 从指定文件路径 `path` 读取打包内容并解包返回 `[]*File` 文件列表。
- 格式：

```go
func Unpack(path string) ([]*File, error)
```

### `UnpackContent`

- 说明：`UnpackContent` 将打包后的字符串内容 `content`（支持原始 `gzip` 二进制字节转换的字符串、`BASE64` 字符串及历史兼容的十六进制字符串）解包为 `[]*File` 文件列表。
- 格式：

```go
func UnpackContent(content string) ([]*File, error)
```

- 打包与解包综合示例：

```go
package main

import (
    "fmt"

    "github.com/gogf/gf/v2/os/gres"
)

func main() {
    // 1. 打包目录为压缩字节切片（示例假设当前目录存在 public 目录）
    content, err := gres.PackWithOption("public", gres.Option{
        Prefix: "/",
    })
    if err != nil {
        panic(err)
    }

    // 2. 直接解包内容为 []*gres.File
    files, err := gres.UnpackContent(string(content))
    if err != nil {
        panic(err)
    }
    for _, f := range files {
        fmt.Println(f.Name(), f.FileInfo().Size())
    }

    // 3. 打包为二进制文件并通过 Unpack 解包
    if err = gres.PackToFileWithOption("public", "data.bin", gres.Option{KeepPath: true}); err != nil {
        panic(err)
    }
    if _, err = gres.Unpack("data.bin"); err != nil {
        panic(err)
    }

    // 4. 打包为 Go 源码文件
    if err = gres.PackToGoFileWithOption("public", "internal/packed/data.go", "packed", gres.Option{
        KeepPath: true,
    }); err != nil {
        panic(err)
    }
}
```

## 资源加载与检索方法

以下示例中的 `packedContent` 均为包含目录 `demo` 和文件 `demo/hello.txt`（内容为 `"hello goframe"`）的合法 `BASE64` 打包内容，可直接编译运行。

### `Add`

- 说明：`Add` 将打包内容 `content` 解压并添加到默认资源对象中。可选参数 `prefix` 用于为本次添加的每个文件路径追加统一前缀。
- 格式：

```go
func Add(content string, prefix ...string) error
```

- 示例：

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

- 说明：`Load` 从本地文件路径 `path` 读取打包数据，解压并添加到默认资源对象中。可选参数 `prefix` 表示为加载的每个文件追加的路径前缀。
- 格式：

```go
func Load(path string, prefix ...string) error
```

- 示例：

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

- 说明：`Get` 返回默认资源对象中指定路径 `path` 对应的 `*File` 对象；若路径不存在，返回 `nil`。
- 格式：

```go
func Get(path string) *File
```

- 示例：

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

- 说明：`GetWithIndex` 按给定路径 `path` 搜索资源；如果命中的是目录，则会依次在该目录下查找 `indexFiles` 列表中的索引文件并返回首个命中的文件。`GetWithIndex` 通常用于 `HTTP` 静态文件服务。
- 格式：

```go
func GetWithIndex(path string, indexFiles []string) *File
```

- 示例：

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

- 说明：`GetContent` 直接返回默认资源对象中路径 `path` 对应的文件内容字节切片；若路径不存在，返回 `nil`。
- 格式：

```go
func GetContent(path string) []byte
```

- 示例：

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

- 说明：`Contains` 检查路径 `path` 是否存在于默认资源对象中。
- 格式：

```go
func Contains(path string) bool
```

- 示例：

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

- 说明：`IsEmpty` 检查并返回默认资源管理器是否为空。
- 格式：

```go
func IsEmpty() bool
```

- 示例：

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

- 说明：`ScanDir` 扫描给定目录路径 `path` 下的子文件与子目录（返回结果不包含 `path` 本身）。参数 `pattern` 支持多个文件名匹配模式，使用英文逗号 `,` 分隔（如 `"*.txt,*.go"`）。如果参数 `recursive` 为 `true`，则递归扫描子目录。
- 格式：

```go
func ScanDir(path string, pattern string, recursive ...bool) []*File
```

- 示例：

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

- 说明：`ScanDirFile` 扫描给定目录路径 `path` 下的所有子文件，如果参数 `recursive` 为 `true`，则会递归扫描子目录。
- 注意：只返回文件，不包含目录。
- 格式：

```go
func ScanDirFile(path string, pattern string, recursive ...bool) []*File
```

- 示例：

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

### `Export` 与 `ExportOption`

- 说明：`Export` 将资源管理器中的指定路径 `src`（文件或目录）及其所有子文件递归导出保存到本地文件系统路径 `dst`。可通过可选参数 `ExportOption` 移除导出路径中的指定前缀：

```go
type ExportOption struct {
    RemovePrefix string // 导出时从资源文件名左侧移除的前缀
}
```

- 格式：

```go
func Export(src, dst string, option ...ExportOption) error
```

- 示例：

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
    // 将资源中的 demo 目录导出到本地 ./exported 目录，并移除 "demo" 前缀（最终生成 ./exported/hello.txt）
    err := gres.Export("demo", "./exported", gres.ExportOption{
        RemovePrefix: "demo",
    })
    if err != nil {
        fmt.Println("gres.Export Error:", err)
    }
}
```

### `Dump`

- 说明：`Dump` 在标准输出中打印默认资源对象里的所有文件列表（含修改时间、大小、路径及文件总数 `TOTAL FILES`）。
- 格式：

```go
func Dump()
```

- 示例：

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

## `File` 对象方法

通过 `Get`、`GetWithIndex`、`ScanDir`、`ScanDirFile`、`Unpack`、`UnpackContent` 等方法返回的 `*gres.File` 对象封装了内存中的资源条目，既提供便捷的资源访问方法，也完整实现了标准库 `http.File`（含 `io.ReadSeeker`、`io.Closer`）及 `json.Marshaler` 接口。

### 基础方法

| 方法签名 | 说明 |
| --- | --- |
| `func (f *File) Name() string` | 返回文件在资源管理器中的完整路径名称。 |
| `func (f *File) Open() (io.ReadCloser, error)` | 打开文件并返回 `io.ReadCloser`，支持并发读取多个文件。 |
| `func (f *File) Content() []byte` | 读取并返回文件的全部字节内容；若读取失败返回 `nil`。 |
| `func (f *File) FileInfo() os.FileInfo` | 返回该文件对应的 `os.FileInfo` 元数据信息（名称、大小、修改时间、是否目录等）。 |
| `func (f *File) Export(dst string, option ...ExportOption) error` | 将当前文件或目录及其全部子文件递归导出到本地系统路径 `dst`。 |
| `func (f File) MarshalJSON() ([]byte, error)` | 实现 `json.Marshaler` 接口，序列化为包含 `name`、`size`、`time`、`file` 字段的 `JSON` 对象。 |

### `http.File` 与 `io.ReadSeeker` 接口方法

| 方法签名 | 说明 |
| --- | --- |
| `func (f *File) Read(b []byte) (n int, err error)` | 实现 `io.Reader` 接口，按内部读指针顺序读取文件内容。 |
| `func (f *File) Seek(offset int64, whence int) (n int64, err error)` | 实现 `io.Seeker` 接口，移动文件内部读指针位置。 |
| `func (f *File) Stat() (os.FileInfo, error)` | 实现 `http.File` 接口，返回 `f.FileInfo()`。 |
| `func (f *File) Readdir(count int) ([]os.FileInfo, error)` | 实现 `http.File` 接口，读取当前目录下的直接子项信息（`count <= 0` 或超过总数时返回全部子项）。 |
| `func (f *File) Close() error` | 实现 `io.Closer` / `http.File` 接口（内存文件关闭为空操作，固定返回 `nil`）。 |

- 示例：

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

    // 1. 获取基本信息与全部内容
    info, _ := file.Stat()
    fmt.Printf("Name: %s, Size: %d, IsDir: %v\n", file.Name(), info.Size(), info.IsDir())
    fmt.Printf("Content: %s\n", string(file.Content()))

    // 2. 通过 io.ReadSeeker 接口分块读取与重置偏移
    buf := make([]byte, 5)
    n, _ := file.Read(buf)
    fmt.Printf("Read first 5 bytes: %s\n", string(buf[:n]))
    _, _ = file.Seek(0, io.SeekStart)

    // 3. 序列化为 JSON
    jsonBytes, _ := json.Marshal(file)
    fmt.Printf("JSON: %s\n", string(jsonBytes))

    // 4. 通过 Open 获取独立的 io.ReadCloser
    rc, err := file.Open()
    if err != nil {
        panic(err)
    }
    defer rc.Close()
    allBytes, _ := io.ReadAll(rc)
    fmt.Printf("Open+ReadAll: %s\n", string(allBytes))
}
```
