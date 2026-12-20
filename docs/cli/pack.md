---
title: "资源打包-pack"
url: "https://goframe.org/docs/cli/pack"
markdown_url: "https://goframe.org/docs/cli/pack.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "开发工具"
category: "开发工具"
published: "2024-10-21"
updated: "2026-12-18"
description: "GoFrame 框架提供的资源打包命令工具，通过 gf pack 将项目中的任意文件或目录（如静态资源、模板文件、配置文件等）打包为二进制资源文件或 Go 源码文件，便于随可执行文件一同发布。文档详细说明参数与选项含义、DST 为 .go 文件时自动推断包名的实际打包规则、v2.8 新增的 hack/config.yaml 中 gfcli.pack 配置文件支持，以及使用全局 -y 参数跳过非空目标文件覆盖确认的用法。"
keywords: ["GoFrame", "GoFrame框架", "资源打包", "CLI工具", "gf pack", "资源文件", "go代码文件", "二进制资源文件", "文件打包", "命令行工具", "源码管理", "gfcli.pack", "hack/config.yaml", "keepPath", "prefix", "gres"]
---

# 资源打包-pack

## 使用方式

```text
$ gf pack -h
USAGE
    gf pack SRC DST

ARGUMENT
    SRC    source path for packing, which can be multiple source paths.
    DST    destination file path for packed file. if extension of the filename is ".go" and "-n" option is given,
           it enables packing SRC to go file, or else it packs SRC into a binary file.

OPTION
    -n, --name       package name for output go file, it's set as its directory name if no name passed
    -p, --prefix     prefix for each file packed into the resource file
    -k, --keepPath   keep the source path from system to resource file, usually for relative path
    -h, --help       more information about this command

EXAMPLE
    gf pack public data.bin
    gf pack public,template data.bin
    gf pack public,template packed/data.go
    gf pack public,template,config packed/data.go
    gf pack public,template,config packed/data.go -n=packed -p=/var/www/my-app
    gf pack /var/www/public packed/data.go -n=packed
```

该命令用以将任意的文件或目录打包为二进制资源文件或者 `Go` 代码文件，可将任意文件打包后随着可执行文件一同发布。此外，在 [交叉编译-build](https://goframe.org/docs/cli/build) 命令中也支持打包与编译一步完成。关于资源管理的详细介绍请参考 [资源管理](https://goframe.org/docs/core/gres) 章节。

### 参数与选项说明

| 名称 | 类型 / 短选项 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `SRC` | 位置参数（必填） | 无 | 待打包的源路径（支持文件或目录），多个路径之间使用英文逗号 `,` 分隔，例如 `public,template,config`。 |
| `DST` | 位置参数（必填） | 无 | 打包输出的目标文件路径（不能为已存在的目录）。 |
| `name` | `-n`, `--name` | 空（`.go` 文件时自动取父目录名） | 输出 `Go` 代码文件的包名（`package`）。显式传入时固定打包为 `Go` 代码文件；未传入且 `DST` 扩展名为 `.go` 时，自动取 `DST` 所在父目录名作为包名。 |
| `prefix` | `-p`, `--prefix` | 空 | 为打包进资源文件的每个文件路径添加统一的前缀。 |
| `keepPath` | `-k`, `--keepPath` | `false` | 保留源路径在文件系统中的相对路径结构到资源文件中。 |
| 全局 `-y` | `-y` | `false` | 当目标文件 `DST` 已存在且非空时，默认会交互提示是否覆盖；附加全局参数 `-y`（或设置环境变量 `GF_CLI_ALL_YES=1`）可跳过覆盖确认提示直接覆盖。 |

:::note 关于打包为 `Go` 代码文件与覆盖确认的规则
1. **`.go` 文件打包判定**：尽管 `gf pack -h` 的简短提示文案写着“当 `DST` 后缀为 `.go` 且给定 `-n` 时打包为 `Go` 文件”，但源码实际行为是：**只要 `DST` 扩展名为 `.go`，即使未传入 `-n`/`--name`，工具也会自动取 `DST` 的父目录名作为 `package` 名并打包为 `Go` 代码文件**（例如 `gf pack public,template packed/data.go` 会自动生成 `package packed` 的 `Go` 文件）；此外，只要显式传入了 `-n`/`--name`，同样会打包为 `Go` 代码文件；仅当 `DST` 不是 `.go` 扩展名且未传入 `-n`/`--name` 时，才会打包为二进制资源文件（如 `data.bin`）。
2. **非空目标文件覆盖确认**：当 `DST` 文件已存在且内容非空时，命令会提示 `path '...' is not empty, files might be overwrote, continue? [y/n]:`。在 `CI/CD` 或自动化脚本场景中，请附加全局 `-y` 参数跳过交互确认。
:::

## 配置文件支持

:::tip
从 `v2.8` 版本开始，`gf pack` 支持在 `hack/config.yaml` 中通过 `gfcli.pack` 节点配置默认选项。
:::

配置文件示例：

```yaml
gfcli:
  pack:
    name:     "packed"
    prefix:   "/var/www/my-app"
    keepPath: false
```

命令行选项优先级高于配置文件：当命令行未传入 `name`、`prefix` 或 `keepPath` 时，工具会自动从 `gfcli.pack` 中读取对应值。注意 `SRC` 与 `DST` 为必填的位置参数，仍需在执行 `gf pack SRC DST` 时通过命令行传入。

## 使用示例

### 打包为 `Go` 代码文件（自动推断包名）

目标文件扩展名为 `.go` 且未传 `-n` 时，自动取父目录名 `packed` 作为包名：

```text
$ gf pack public,template packed/data.go
done!
$ ll packed
total 184
-rw-r--r--  1 john  staff    89K Dec 31 00:44 data.go
```

### 打包为二进制资源文件

目标文件非 `.go` 扩展名且未指定 `-n` 时，将生成二进制资源文件：

```bash
gf pack public,template data.bin
```

### 自定义包名、路径前缀并跳过覆盖确认

```bash
# 指定 Go 包名与资源前缀，并通过全局 -y 跳过已有非空文件的覆盖确认提示
gf pack public,template,config packed/data.go -n=packed -p=/var/www/my-app -y
```

## 延伸阅读

- [资源管理-最佳实践](https://goframe.org/docs/core/gres-practice)
- [交叉编译-build](https://goframe.org/docs/cli/build)
