---
title: "资源管理-方法打包"
url: "https://goframe.org/docs/core/gres-pack-using-funcs"
markdown_url: "https://goframe.org/docs/core/gres-pack-using-funcs.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "核心组件"
category: "核心组件 / 资源管理"
published: "2024-10-21"
updated: "2026-12-18"
description: "详细讲解如何通过 GoFrame 框架资源管理组件 gres 的打包与解包方法实现自定义文件打包和解包功能。重点介绍推荐使用的 PackWithOption、PackToFileWithOption、PackToGoFileWithOption 方法及 gres.Option 的 Prefix、KeepPath 配置（含自定义根目录 / 前缀支持），并标注已废弃的 Pack、PackToFile、PackToGoFile 方法。同时通过完整可编译示例演示如何结合 gaes 对打包后的二进制资源内容进行加密保存、解密并调用 gres.Add(string(binContent)) 加载到资源管理器中。"
keywords: ["GoFrame", "GoFrame框架", "资源管理", "方法打包", "文件打包", "二进制文件", "加密解密", "PackWithOption", "PackToFileWithOption", "PackToGoFileWithOption", "gres.Option", "Unpack", "UnpackContent", "gres.Add", "ScanDir", "ScanDirFile", "gaes"]
---

# 资源管理-方法打包

:::tip
本章节的示例在演示打包/解包的同时也演示了对数据的加密/解密。大部分业务项目其实并不需要加密/解密操作，因此直接使用 `gf pack` 工具或 `gf build` 打包即可。
:::

在上一章节我们介绍了通过 `gf` 工具链进行文件/目录打包，并生成 `Go` 文件编译到可执行文件中。在本章节中，我们介绍资源管理中涉及的核心方法，并通过一个打包/解包二进制资源文件的示例，展示如何通过方法实现自定义的打包/解包功能，以及如何通过自定义加解密来保护资源文件内容。

**接口文档：**

[https://pkg.go.dev/github.com/gogf/gf/v2/os/gres](https://pkg.go.dev/github.com/gogf/gf/v2/os/gres)

**简要介绍：**

1. 通过 `PackWithOption` / `PackToFileWithOption` / `PackToGoFileWithOption` 以及 `Unpack` / `UnpackContent` 方法可以实现对任意文件或目录的打包与解包功能，支持打包为字节切片、独立二进制文件或 `Go` 源码文件。
2. 资源管理由 `Resource` 对象实现，支持对打包内容的添加、文件的检索查找以及目录的遍历与导出等功能。
3. 资源文件由 `File` 对象实现，该文件对象和 `os.File` 类似，并且实现了 `http.File` 接口。
4. `ScanDir` 用于针对特定目录下的文件与子目录检索，支持递归检索。
5. `ScanDirFile` 用于针对特定目录下的文件检索（不包含目录），支持递归检索。
6. 通过 `Dump` 方法可在终端打印出 `Resource` 资源对象中的所有文件列表，资源管理器中的路径分隔符统一为 `/`。
7. 此外，`gres` 资源管理模块提供了默认的 `Resource` 单例对象，并通过包级函数直接提供对该默认对象的操作。

## 打包方法与 `gres.Option`

`gres` 提供了一组带选项参数的推荐打包方法，支持通过 `gres.Option` 灵活控制打包后的资源路径结构：

```go
type Option struct {
    Prefix   string // 存储到资源管理器中每个文件路径的前缀
    KeepPath bool   // 打包时保留传入的源路径结构（通常用于相对路径）
}
```

### 推荐使用的打包方法

| 方法签名 | 说明 |
| --- | --- |
| `PackWithOption(srcPaths string, option Option) ([]byte, error)` | 将 `srcPaths`（支持英文逗号 `,` 分隔多个路径）打包并 `gzip` 压缩为 `[]byte` 字节切片。 |
| `PackToFileWithOption(srcPaths, dstPath string, option Option) error` | 将 `srcPaths` 打包并写入目标二进制文件 `dstPath`。 |
| `PackToGoFileWithOption(srcPath, goFilePath, pkgName string, option Option) error` | 将 `srcPath` 打包并生成包名为 `pkgName` 的 `Go` 源码文件 `goFilePath`。 |

### `Option` 路径规则说明

- **`Prefix`**：为打包后的每个资源路径添加统一前缀。
  - 当 `Prefix` 为空且 `KeepPath` 为 `false`（默认）时，资源路径以源路径的最后一级名称（`gfile.Basename`）作为根目录，例如打包 `resource/public` 后资源路径为 `public/...`。
  - 当 `Prefix` 设置为 `"/"` 时，支持直接以根路径 `/` 作为前缀，打包目录内的子目录和文件将直接挂载在 `/` 下（例如将 `files` 目录以 `Prefix: "/"` 打包后，其下的 `root/index.html` 在资源管理器中的路径为 `/root/index.html`，而非 `files/root/index.html`）。
  - 当 `Prefix` 为其他自定义前缀（如 `"/var/www/app"`）时，所有打包条目均位于该前缀路径之下。
- **`KeepPath`**：当 `Prefix` 为空且 `KeepPath` 为 `true` 时，保留传入 `srcPaths` 的路径层级（通常用于相对路径，例如打包 `resource/public` 时保留为 `resource/public/...`）。

:::warning 已废弃方法说明
旧版无选项参数的 `gres.Pack`、`gres.PackToFile`、`gres.PackToGoFile` 方法已在源码中标记为 `Deprecated`，请统一使用对应的 `gres.PackWithOption`、`gres.PackToFileWithOption`、`gres.PackToGoFileWithOption` 方法替代。
:::

## 自定义打包示例

我们将项目根目录下的 `public` 和 `config` 目录通过 `gres.PackWithOption` 打包为压缩字节内容，通过 `gaes` 加密算法对生成的二进制内容进行加密后写入 `data.bin` 文件：

```go
package main

import (
    "github.com/gogf/gf/v2/crypto/gaes"
    "github.com/gogf/gf/v2/os/gfile"
    "github.com/gogf/gf/v2/os/gres"
)

var (
    CryptoKey = []byte("x76cgqt36i9c863bzmotuf8626dxiwu0")
)

func main() {
    // 通过 PackWithOption 打包多个目录，可按需配置 Prefix 或 KeepPath
    binContent, err := gres.PackWithOption("public,config", gres.Option{})
    if err != nil {
        panic(err)
    }
    binContent, err = gaes.Encrypt(binContent, CryptoKey)
    if err != nil {
        panic(err)
    }
    if err := gfile.PutBytes("data.bin", binContent); err != nil {
        panic(err)
    }
}
```

如果无需加密，也可以直接通过 `PackToFileWithOption` 打包到二进制文件，或通过 `PackToGoFileWithOption` 打包为 `Go` 源码文件：

```go
package main

import (
    "github.com/gogf/gf/v2/os/gres"
)

func main() {
    // 打包为二进制文件，保留源相对路径结构
    if err := gres.PackToFileWithOption("resource/public,manifest/config", "data.bin", gres.Option{
        KeepPath: true,
    }); err != nil {
        panic(err)
    }

    // 打包为 Go 源码文件，并指定自定义根路径前缀 "/"
    if err := gres.PackToGoFileWithOption("resource/public", "internal/packed/data.go", "packed", gres.Option{
        Prefix: "/",
    }); err != nil {
        panic(err)
    }
}
```

## 自定义解包示例

加载刚才加密打包生成的 `data.bin` 需要先读取并解密，再将解密后的内容转换为 `string` 传入 `gres.Add` 进行解包和注册：

```go
package main

import (
    "github.com/gogf/gf/v2/crypto/gaes"
    "github.com/gogf/gf/v2/os/gfile"
    "github.com/gogf/gf/v2/os/gres"
)

var (
    CryptoKey = []byte("x76cgqt36i9c863bzmotuf8626dxiwu0")
)

func main() {
    binContent := gfile.GetBytes("data.bin")
    binContent, err := gaes.Decrypt(binContent, CryptoKey)
    if err != nil {
        panic(err)
    }
    // 注意：gres.Add 接收 string 类型参数，需要将 []byte 转换为 string
    if err := gres.Add(string(binContent)); err != nil {
        panic(err)
    }
    gres.Dump()
}
```

最后，我们使用 `gres.Dump()` 打印出添加成功的文件列表，确认资源文件是否已正确加载到默认资源管理器中。
