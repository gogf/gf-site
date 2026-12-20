---
title: "资源管理-工具打包"
url: "https://goframe.org/docs/core/gres-pack-using-cli"
markdown_url: "https://goframe.org/docs/core/gres-pack-using-cli.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "核心组件"
category: "核心组件 / 资源管理"
published: "2024-10-21"
updated: "2026-12-18"
description: "详细介绍如何使用 GoFrame 框架的 gf 命令行工具进行资源文件打包。通过 gf pack 命令可将项目的配置、静态文件、模板等目录打包到 GoFrame v2 标准工程的 internal/packed 目录中生成 Go 源码文件，生成文件在 init 函数中通过 gres.Add 将压缩后的 BASE64 字符串加载到默认资源管理器。同时说明如何在 main.go 顶部优先引入 internal/packed 包，以及使用 gres.Dump 打印资源文件列表进行验证。"
keywords: ["GoFrame", "GoFrame框架", "gf命令行工具", "gf pack", "资源打包", "gres模块", "Go文件生成", "internal/packed", "项目目录结构", "资源管理", "命令行工具", "gres.Add", "gres.Dump", "keepPath", "GoLand"]
---

# 资源管理-工具打包

我们可以通过 `gf` 命令行工具的 `pack` 命令实现对任意文件/目录的打包，关于 `gf` 命令行工具的安装和详细参数请查看 [资源打包-pack](https://goframe.org/docs/cli/pack) 章节。由于通过命令行工具进行打包非常简便，因此也是推荐的打包方式。

## `gf pack` 生成 `Go` 文件

在 `GoFrame v2` 标准工程目录结构中，推荐将打包生成的 `Go` 文件统一存放到 `internal/packed` 目录，并设置包名为 `packed`。例如，将项目的 `manifest/config`、`resource/public`、`resource/template` 目录打包到 `internal/packed/data.go` 文件中，打包命令为：

```bash
gf pack manifest/config,resource/public,resource/template internal/packed/data.go -n packed --keepPath
```

:::tip
1. 当目标文件路径扩展名为 `.go` 时，即使省略 `-n` 参数，`gf pack` 也会自动使用目标文件所在父目录名（即 `packed`）作为 `package` 名称。
2. 附加 `--keepPath`（或 `-k`）选项会保留源目录的相对路径层级（如 `manifest/config/config.yaml`、`resource/public/...`）；如不加该选项，则以源目录最后一级名称作为根路径（如 `config/...`、`public/...`、`template/...`）。
:::

生成的 `Go` 文件内容类似于：

```go
package packed

import "github.com/gogf/gf/v2/os/gres"

func init() {
    if err := gres.Add("H4sIAAAAAAAC/5y8c5Bl0Zbuu9O2bVaq0rZZ6Urbtm3bNnfatipto9"); err != nil {
        panic("add binary content to resource manager failed: " + err.Error())
    }
}
```

可以看到，生成的 `Go` 文件在 `init()` 函数中通过 `gres.Add` 方法将资源文件的二进制内容添加到默认的资源管理器中。该方法的参数是经过压缩编码的 `BASE64` 字符串，将会在程序启动时自动解压并在内存中构建文件树对象，便于在运行时高效访问文件。

## 使用打包的 `Go` 文件

在 `GoFrame v2` 标准工程中（例如通过 `gf init` 创建的项目），统一使用 `internal/packed` 目录存放打包资源文件，并在入口文件 `main.go` 中将其作为**第一个引入的包**（假设 `go.mod` 中的 `module` 名称为 `my-app`）：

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

将 `_ "my-app/internal/packed"` 置于 `import` 列表首位，可以确保在后续其他包执行 `init()` 初始化逻辑之前，打包资源已经加载到 `gres` 默认资源管理器中。建议在 `_ "my-app/internal/packed"` 与其他 `import` 之间保留一个空行，避免 `GoLand` 等 IDE 的自动排序功能将其移动顺序。

引入后，便可在项目的任何位置使用 `gres` 模块访问打包的资源文件（`WebServer`、配置管理、模板引擎及国际化等核心组件也会自动对接 `gres`）。

:::note
如果使用 `GoFrame v2` 推荐的标准工程目录结构，项目中默认已包含 `internal/packed` 目录（内含占位 `packed.go` 文件），且 `main.go` 顶部默认已引入 `_ "my-app/internal/packed"`。在使用 `gf build` 并配置 `packSrc` 时，工具也会自动将资源临时打包至 `internal/packed/build_pack_data.go`，编译完成后自动删除，详见 [资源管理-最佳实践](https://goframe.org/docs/core/gres-practice)。
:::

## 打印资源管理文件列表

可以通过 `gres.Dump()` 方法打印出当前默认资源管理器中所有的文件列表，输出内容类似于：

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

需要注意的是，在使用资源管理器中的资源文件时，需要严格按照 `gres.Dump()` 打印出的内部路径（统一以 `/` 作为路径分隔符）进行检索获取。
