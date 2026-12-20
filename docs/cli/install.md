---
title: "工具安装-install"
url: "https://goframe.org/docs/cli/install"
markdown_url: "https://goframe.org/docs/cli/install.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "开发工具"
category: "开发工具"
published: "2024-10-21"
updated: "2026-12-18"
description: "GoFrame 框架命令行工具 gf 的安装指南，介绍预编译二进制文件下载安装与通过 go install 从源码编译安装两种方式，涵盖 macOS、Linux 与 Windows 平台。详细说明 install 命令将二进制安装到系统环境变量路径的用法、当前 v2.10.6 版本使用 go install 所需的 Go 1.26+ 环境要求、启用达梦数据库（dm）gen dao 支持的 -tags dm 编译选项，以及 zsh 环境下自动追加 ~/.zshrc 别名配置的冲突解决方案。"
keywords: ["工具安装", "GoFrame", "GoFrame框架", "gf工具", "命令行工具", "预编译二进制", "系统环境变量", "macOS", "Linux", "Windows安装", "go install", "Go 1.26", "zshrc", "alias", "达梦数据库", "dm"]
---

# 工具安装-install

该命令仅针对于预编译二进制下载安装。如果通过 `go install` 命令安装 `gf` 工具，则不需要手动再使用 `install` 命令进行安装。

## 下载安装

### 最新版下载

#### `macOS` & `Linux` 快捷下载命令

```bash
wget -O gf https://github.com/gogf/gf/releases/latest/download/gf_$(go env GOOS)_$(go env GOARCH) && chmod +x gf && ./gf install -y && rm ./gf
```

#### `Windows` 需手动下载

确定自己当前项目的 `GoFrame` 依赖版本，并查看自己的系统架构信息：

```bash
go env GOOS
go env GOARCH
```

下载地址：[releases](https://github.com/gogf/gf/releases)

### 通过 `go install` 安装

:::note 环境要求
1. 需要将 `$GOPATH/bin` 加入到系统环境变量 `PATH` 中，可通过 `go env GOPATH` 查看 `GOPATH` 路径。
2. 当前 `v2.10.6` 版本的 `cmd/gf/go.mod` 要求 `go 1.26.0`，使用 `go install github.com/gogf/gf/cmd/gf/v2@latest` 从源码编译安装需要本地安装 **`Go 1.26+`**（或在较新 `Go` 环境下保持 `GOTOOLCHAIN=auto` 自动切换工具链）。
:::

#### 最新版本

```bash
go install github.com/gogf/gf/cmd/gf/v2@latest
```

#### 指定版本（版本需要 `>= v2.5.5`）

```bash
go install github.com/gogf/gf/cmd/gf/v2@v2.10.6
```

#### 启用达梦（`dm`）数据库支持

`gf gen dao` 默认内置了 `mysql`、`pgsql`、`mssql`、`sqlite`、`oracle`、`clickhouse` 驱动；如需支持达梦（`dm`）数据库代码生成，编译安装时需要显式指定 `-tags dm` 构建标签：

```bash
go install -tags dm github.com/gogf/gf/cmd/gf/v2@latest
```

### 其它版本下载

#### `v2` 版本

- 预编译二进制下载：[releases](https://github.com/gogf/gf/releases)
- 源码：[gf/cmd/gf](https://github.com/gogf/gf/tree/master/cmd/gf)

#### `v1` 版本

- 预编译二进制下载：[releases](https://github.com/gogf/gf-cli/releases)
- 源码：[gogf/gf-cli](https://github.com/gogf/gf-cli)

## 使用方式

项目地址：[https://github.com/gogf/gf/tree/master/cmd/gf](https://github.com/gogf/gf/tree/master/cmd/gf)

使用方式：

```bash
./gf install
```

该命令通常在下载 `gf` 预编译二进制文件到本地后执行（`macOS`/`Linux` 下需先赋予可执行权限 `chmod +x`），用于检测 `$GOPATH/bin` 与 `$PATH` 中的可写目录，并将 `gf` 二进制安装到选定的系统目录中，以便在系统任意位置直接使用 `gf` 命令。

- 如需跳过交互式目录选择、直接安装到默认推荐路径，可附加全局参数 `-y`：`./gf install -y`。
- 首次下载后直接无参数运行 `./gf` 时，工具也会自动检测系统是否已安装当前二进制，并提示是否执行安装。

:::note
1. 安装到系统目录（如 `/usr/local/bin`）时，部分系统可能需要管理员权限（`sudo`）。
2. 在非 `Windows` 系统（如 `macOS`、`Linux`）下使用 `zsh`（例如安装了 `oh-my-zsh`，默认存在 `alias gf='git fetch'`）时，可能会遇到命令别名冲突。`gf` 工具运行时会自动检测 `~/.zshrc` 文件：若该文件存在且尚未包含 `alias gf=gf`，工具会自动向 `~/.zshrc` 追加 `alias gf=gf`。随后执行 `source ~/.zshrc` 或重新打开终端即可生效。
:::

## 使用示例

```text
$ ./gf_darwin_amd64 install
I found some installable paths for you(from $PATH):
  Id | Writable | Installed | Path
   0 |     true |      true | /usr/local/bin
   1 |     true |     false | /Users/john/Workspace/Go/GOPATH/bin
   2 |     true |     false | /Users/john/.gvm/bin
   3 |     true |     false | /Users/john/.ft
please choose one installation destination [default 0]:
gf binary is successfully installed to: /usr/local/bin/gf
```
