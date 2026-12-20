---
title: "版本查看-version"
url: "https://goframe.org/docs/cli/version"
markdown_url: "https://goframe.org/docs/cli/version.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "开发工具"
category: "开发工具"
published: "2024-10-21"
updated: "2026-12-18"
description: "GoFrame 框架命令行工具的版本信息查看命令使用指南，通过 gf -v 或 gf version 快速查看当前本地运行环境、项目依赖与 gf 二进制工具自身的详细版本信息。输出结果包含环境详情（当前 Go 编译器版本以及自动解析 go.mod 列出的 GoFrame 主框架与全部 contrib 社区组件版本 GF Version(go.mod)）、工具编译详情（安装路径、Built Go Version、Built GF Version、Git Commit 与 Built Time）及其他信息，帮助开发者准确区分项目依赖版本与命令行工具编译版本，快速排查版本兼容问题。"
keywords: ["GoFrame", "GoFrame框架", "gf命令行", "版本查看", "gf version", "gf -v", "CLI工具", "Env Detail", "CLI Detail", "GF Version(go.mod)", "Built GF Version", "Built Go Version", "go.mod", "contrib", "Golang版本", "环境配置"]
---

# 版本查看-version

## 使用方式

- `gf -v`
- `gf version`

用以查看当前运行环境、项目 `GoFrame` 依赖版本以及 `gf` 命令行工具自身的编译版本信息。

## 使用示例

### `>= v2.5.7`

```text
$ gf version
v2.7.2
Welcome to GoFrame!
Env Detail:
  Go Version: go1.22.2 linux/amd64
  GF Version(go.mod):
    github.com/gogf/gf/contrib/drivers/mysql/v2@v2.7.2
    github.com/gogf/gf/v2@v2.7.2
CLI Detail:
  Installed At: /data/home/v_hlaghuang/go/bin/gf
  Built Go Version: go1.20.8
  Built GF Version: v2.7.2
  Git Commit: 2024-06-26 10:08:04 b11caba5b03ed54fbb1415151f7d62b6d913179d
  Built Time: 2024-06-26 10:09:50
Others Detail:
  Docs: https://goframe.org
  Now : 2024-07-17T15:48:57+08:00
```

### `< v2.5.6`

```text
$ gf version
GoFrame CLI Tool v2.0.0, https://goframe.org
GoFrame Version: v2.0.0-beta.0.20211214160159-19c9f0a48845 in current go.mod
CLI Installed At: /Users/john/Workspace/Go/GOPATH/src/github.com/gogf/gf-cli/main
CLI Built Detail:
  Go Version:  go1.16.3
  GF Version:  v2.0.0-beta
  Git Commit:  2021-12-15 22:43:12 7884058b5df346d34ebab035224e415afb556c19
  Build Time:  2021-12-15 23:00:43
```

## 注意事项

在 `>= v2.5.7` 的版本输出中，信息按以下三个分组展示：

- **`Env Detail`（当前环境与项目依赖）**：展示本地 `Go` 版本（`Go Version`），并通过 `go list -m all` 自动解析当前项目 `go.mod` 中引用的 `GoFrame` 版本，在 `GF Version(go.mod)` 下逐行打印主框架（`github.com/gogf/gf/v2`）以及所有 `contrib` 社区组件及其版本号；如果当前目录不在 `Go` 模块项目中，则会提示 `cannot find go.mod`。
- **`CLI Detail`（当前 `gf` 工具编译详情）**：展示当前 `gf` 二进制的安装路径（`Installed At`）、编译时使用的 `Go` 版本（`Built Go Version`）与 `GoFrame` 版本（`Built GF Version`），以及通过 `gf build` 构建发行包时注入的 `Git` 提交记录（`Git Commit`）与编译时间（`Built Time`）。（若通过 `go install` 本地直接编译安装且未注入构建元数据，则仅显示 `Installed At`、`Built Go Version` 与 `Built GF Version`。）
- **`Others Detail`（其他信息）**：展示官方文档地址（`Docs`）与当前 `RFC3339` 格式时间（`Now`）。

:::warning
请勿将 `Env Detail` 中的 `GF Version(go.mod)`（当前项目实际使用的 `GoFrame` 主库及 `contrib` 组件版本）与 `CLI Detail` 中的 `Built GF Version`（当前 `gf` 二进制工具编译时所用的 `GoFrame` 版本）混淆。在 `< v2.5.6` 的旧版输出中，这两项分别对应 `GoFrame Version` 与 `CLI Built Detail` 中的 `GF Version`。
:::
