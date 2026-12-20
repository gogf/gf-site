---
title: "Resource - Packing With Tool"
url: "https://goframe.org/en/docs/core/gres-pack-using-cli"
markdown_url: "https://goframe.org/en/docs/core/gres-pack-using-cli.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Core Components"
category: "Core Components / Resource Management"
published: "2024-11-24"
updated: "2026-12-18"
description: "Detailed guide on using the GoFrame gf CLI tool to pack resource files. Explains how to use gf pack to package configuration, static assets, and template directories into internal/packed in a standard GoFrame v2 project, how the generated Go file loads compressed BASE64 content via gres.Add in init(), how to import internal/packed first in main.go, and how to verify packed files with gres.Dump()."
keywords: ["GoFrame", "GoFrame Framework", "gf CLI Tool", "gf pack", "Resource Packing", "gres Module", "Go File Generation", "internal/packed", "Project Directory Structure", "Resource Management", "Command Line Tool", "gres.Add", "gres.Dump", "keepPath", "GoLand"]
---

# Resource - Packing With Tool

We can pack any files or directories using the `pack` command of the `gf` CLI tool. For installation and detailed flag options, please refer to the [Resource Packing](https://goframe.org/en/docs/cli/pack) chapter. Because packing with the CLI tool is simple and clean, it is the recommended approach.

## Generating a `Go` File with `gf pack`

In the standard `GoFrame v2` project layout, the recommended practice is to generate the packed `Go` file into the `internal/packed` directory with package name `packed`. For example, to pack the project's `manifest/config`, `resource/public`, and `resource/template` directories into `internal/packed/data.go`:

```bash
gf pack manifest/config,resource/public,resource/template internal/packed/data.go -n packed --keepPath
```

:::tip
1. When the destination path has a `.go` extension, even if `-n` is omitted, `gf pack` automatically uses the destination file's parent directory name (`packed`) as the `package` name.
2. Passing `--keepPath` (or `-k`) preserves the relative directory hierarchy of source paths (e.g., `manifest/config/config.yaml`, `resource/public/...`). Without it, the base name of each source directory is used as the root path (e.g., `config/...`, `public/...`, `template/...`).
:::

The generated `Go` file looks similar to:

```go
package packed

import "github.com/gogf/gf/v2/os/gres"

func init() {
    if err := gres.Add("H4sIAAAAAAAC/5y8c5Bl0Zbuu9O2bVaq0rZZ6Urbtm3bNnfatipto9"); err != nil {
        panic("add binary content to resource manager failed: " + err.Error())
    }
}
```

As shown above, the generated `Go` file calls `gres.Add` inside `init()` to register the packed binary content into the default resource manager. Its argument is a compressed `BASE64` string that is automatically decompressed at program startup to build an in-memory file tree for fast runtime access.

## Using the Packed `Go` File

In a standard `GoFrame v2` project (such as one scaffolded with `gf init`), packed resource files live under `internal/packed`, and `main.go` imports the package **first** in its `import` block (assuming the `module` name in `go.mod` is `my-app`):

```go
package main

import (
    _ "my-app/internal/packed"

    "github.com/gogf/gf/v2/os/gctx"

    "my-app/internal/cmd"
)

func main() {
    cmd.Main.Run(gctx.GetInitCtx())
}
```

Placing `_ "my-app/internal/packed"` first in the `import` block ensures that packed resources are already loaded into the default `gres` resource manager before any other package runs its `init()` function. Keep a blank line between `_ "my-app/internal/packed"` and subsequent imports so IDE import sorters (such as `GoLand`) will not reorder it.

Once imported, packed resource files can be accessed anywhere in the project via the `gres` package (and core components such as `WebServer`, configuration, template engine, and i18n automatically integrate with `gres`).

:::note
In the recommended `GoFrame v2` standard project layout, the `internal/packed` directory (with a placeholder `packed.go` file) and the top-level `_ "my-app/internal/packed"` import in `main.go` are already set up by default. When running `gf build` with `packSrc` configured, the CLI automatically packs resources into a temporary `internal/packed/build_pack_data.go` file and cleans it up after compilation. See [Resource - Best Practices](https://goframe.org/en/docs/core/gres-practice) for details.
:::

## Printing the Resource File List

You can call `gres.Dump()` to print all files currently stored in the default resource manager. The output looks similar to:

```text
2025-01-15T13:36:28+00:00   0.00B manifest/config
2025-01-15T07:26:12+00:00   1.34K manifest/config/config.yaml
2025-01-15T13:36:28+00:00   0.00B resource/public
2025-01-15T12:50:16+00:00   0.00B resource/public/css
2025-01-15T12:54:26+00:00   4.20K resource/public/css/style.css
2025-01-15T03:51:24+00:00   0.00B resource/public/image
2025-01-15T05:02:08+00:00  24.01K resource/public/image/logo.png
2025-01-15T13:36:28+00:00   0.00B resource/template
2025-01-15T01:52:56+00:00   3.42K resource/template/index.html
TOTAL FILES: 9
```

Note that when retrieving files from the resource manager, you must match the exact internal paths printed by `gres.Dump()` (always using `/` as the path separator).
