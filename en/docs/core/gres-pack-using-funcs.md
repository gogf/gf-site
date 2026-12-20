---
title: "Resource - Packing With Method"
url: "https://goframe.org/en/docs/core/gres-pack-using-funcs"
markdown_url: "https://goframe.org/en/docs/core/gres-pack-using-funcs.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Core Components"
category: "Core Components / Resource Management"
published: "2024-11-24"
updated: "2026-12-18"
description: "Detailed guide on implementing custom file packing and unpacking using the GoFrame gres resource management package. Covers the recommended PackWithOption, PackToFileWithOption, and PackToGoFileWithOption functions along with gres.Option (Prefix including root '/' prefix support, and KeepPath), notes deprecated Pack/PackToFile/PackToGoFile APIs, and provides complete compilable examples for AES encryption, decryption, and loading resources with gres.Add(string(binContent))."
keywords: ["GoFrame", "GoFrame Framework", "Resource Management", "Method Packing", "File Packing", "Binary File", "Encryption and Decryption", "PackWithOption", "PackToFileWithOption", "PackToGoFileWithOption", "gres.Option", "Unpack", "UnpackContent", "gres.Add", "ScanDir", "ScanDirFile", "gaes"]
---

# Resource - Packing With Method

:::tip
The examples in this chapter demonstrate encryption and decryption alongside packing and unpacking. Most business projects do not require encryption or decryption, so packing directly with the `gf pack` CLI tool or `gf build` is usually sufficient.
:::

In the previous chapter, we introduced how to use the `gf` toolchain to pack files and directories into `Go` source files compiled into the executable. In this chapter, we introduce the packing and unpacking methods in `gres`, and walk through an example of packing and unpacking a binary resource file with custom encryption and decryption to protect resource contents.

**API Documentation:**

[https://pkg.go.dev/github.com/gogf/gf/v2/os/gres](https://pkg.go.dev/github.com/gogf/gf/v2/os/gres)

**Brief Introduction:**

1. The `PackWithOption` / `PackToFileWithOption` / `PackToGoFileWithOption` and `Unpack` / `UnpackContent` methods pack and unpack arbitrary files or directories into byte slices, standalone binary files, or `Go` source files.
2. Resource management is implemented by the `Resource` object, which supports adding packed content, looking up files, traversing directories, and exporting files.
3. Resource files are represented by the `File` object, which is similar to `os.File` and implements the `http.File` interface.
4. `ScanDir` searches files and subdirectories under a specific directory, supporting recursive traversal.
5. `ScanDirFile` searches only files (excluding directories) under a specific directory, supporting recursive traversal.
6. The `Dump` method prints all files in a `Resource` object to the terminal; path separators inside the resource manager are always unified as `/`.
7. In addition, the `gres` package provides a default `Resource` singleton and package-level functions that operate directly on it.

## Packing Methods and `gres.Option`

`gres` provides a family of recommended packing functions that accept `gres.Option` for flexible control over the stored resource path layout:

```go
type Option struct {
    Prefix   string // The file path prefix for each file item in the resource manager.
    KeepPath bool   // Keep the passed source path when packing, usually for relative paths.
}
```

### Recommended Packing Methods

| Signature | Description |
| --- | --- |
| `PackWithOption(srcPaths string, option Option) ([]byte, error)` | Packs and `gzip`-compresses `srcPaths` (multiple paths separated by `,`) into a `[]byte` slice. |
| `PackToFileWithOption(srcPaths, dstPath string, option Option) error` | Packs `srcPaths` and writes the compressed binary data to `dstPath`. |
| `PackToGoFileWithOption(srcPath, goFilePath, pkgName string, option Option) error` | Packs `srcPath` and generates a `Go` source file at `goFilePath` with package name `pkgName`. |

### `Option` Path Rules

- **`Prefix`**: Sets a uniform path prefix for every packed resource item.
  - When `Prefix` is empty and `KeepPath` is `false` (default), the resource path starts with the base name (`gfile.Basename`) of the source path — for example, packing `resource/public` produces paths under `public/...`.
  - Setting `Prefix` to `"/"` is supported to mount the contents of the packed directory directly under the root `/` prefix (for example, packing a `files` directory with `Prefix: "/"` stores `files/root/index.html` as `/root/index.html` instead of `files/root/index.html`).
  - When `Prefix` is set to another custom path (such as `"/var/www/app"`), all packed entries are stored under that prefix.
- **`KeepPath`**: When `Prefix` is empty and `KeepPath` is `true`, the passed `srcPaths` path structure is preserved (commonly used for relative paths, e.g., packing `resource/public` preserves `resource/public/...`).

:::warning Deprecated Methods
The older optionless functions `gres.Pack`, `gres.PackToFile`, and `gres.PackToGoFile` are marked `Deprecated` in the source code. Use `gres.PackWithOption`, `gres.PackToFileWithOption`, and `gres.PackToGoFileWithOption` instead.
:::

## Custom Packing Example

In this example, we pack the `public` and `config` directories under the project root using `gres.PackWithOption`, encrypt the resulting binary bytes with `gaes`, and save them to `data.bin`:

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
    // Pack multiple directories with PackWithOption; configure Prefix or KeepPath as needed.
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

When encryption is not needed, you can pack directly to a binary file with `PackToFileWithOption` or to a `Go` source file with `PackToGoFileWithOption`:

```go
package main

import (
    "github.com/gogf/gf/v2/os/gres"
)

func main() {
    // Pack into a binary file while preserving relative source paths.
    if err := gres.PackToFileWithOption("resource/public,manifest/config", "data.bin", gres.Option{
        KeepPath: true,
    }); err != nil {
        panic(err)
    }

    // Pack into a Go source file with a custom root prefix "/".
    if err := gres.PackToGoFileWithOption("resource/public", "internal/packed/data.go", "packed", gres.Option{
        Prefix: "/",
    }); err != nil {
        panic(err)
    }
}
```

## Custom Unpacking Example

To load the encrypted `data.bin` created above, read and decrypt the bytes first, then convert the decrypted `[]byte` to `string` and pass it to `gres.Add`:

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
    // Note: gres.Add accepts a string parameter, so convert []byte to string.
    if err := gres.Add(string(binContent)); err != nil {
        panic(err)
    }
    gres.Dump()
}
```

Finally, we call `gres.Dump()` to print all added files and verify that the resources have been successfully loaded into the default resource manager.
