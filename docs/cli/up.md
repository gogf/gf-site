---
title: "框架升级-up"
url: "https://goframe.org/docs/cli/up"
markdown_url: "https://goframe.org/docs/cli/up.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "开发工具"
category: "开发工具"
published: "2024-10-21"
updated: "2026-12-18"
description: "GoFrame CLI 工具提供的 gf up 命令从 v2.3 版本开始支持一键升级当前项目中的 GoFrame 主框架及社区组件依赖至最新版本，并可选同步升级 gf CLI 工具及自动执行代码兼容修复。支持通过 -m/--cli-download-method 在 HTTP 预编译下载（http）与 go install 源码编译安装（install）两种 CLI 升级模式间切换，支持 -p/--cli-module-path 自定义模块路径及 hack/config.yaml 中的 gfcli.up 配置节点。"
keywords: ["GoFrame", "GoFrame框架", "gf up", "CLI工具", "框架升级", "版本更新", "自动修复", "gf fix", "cli-download-method", "cli-module-path", "go install", "HTTP下载", "hack/config.yaml", "gfcli.up", "社区组件"]
---

# 框架升级-up

:::tip
该命令从框架 `v2.3` 版本开始提供。
:::

## 使用方式

```text
$ gf up -h
USAGE
    gf up [OPTION]

OPTION
    -a, --all                   upgrade both version and cli, auto fix codes
    -c, --cli                   also upgrade CLI tool
    -f, --fix                   auto fix codes(it only make sense if cli is to be upgraded)
    -m, --cli-download-method   cli upgrade method: http=download binary via HTTP GET, install=upgrade via go install
    -p, --cli-module-path       custom cli module path for upgrade CLI tool with go install method
    -h, --help                  more information about this command

EXAMPLE
    gf up
    gf up -a
    gf up -c
    gf up -cf
    gf up -a -m=install
    gf up -a -m=install -p=github.com/gogf/gf/cmd/gf/v2@latest
```

`gf up` 会从当前目录向上查找最近的 `go.mod` 文件，扫描其中所有以 `github.com/gogf/gf/` 开头的依赖（包含主框架与社区组件 `contrib` 包），依次执行 `go get <pkg>@latest` 与 `go mod tidy` 完成依赖升级；并根据选项决定是否同步升级 `gf` 命令行工具及执行兼容修复。

### 选项说明

| 名称 | 短选项 | 默认值 | 含义 |
| --- | --- | --- | --- |
| `all` | `-a` | `false` | 同时升级项目中的 `GoFrame` 依赖与 `CLI` 工具版本，并自动执行代码兼容修复（等价于同时开启 `-c` 和 `-f`）。 |
| `cli` | `-c` | `false` | 升级依赖的同时升级本地 `gf` `CLI` 工具二进制。 |
| `fix` | `-f` | `false` | 升级完成后自动调用 `gf fix` 修复本地代码的不兼容变更。**注意：该选项仅在同时开启 `-c`/`--cli`（或 `-a`/`--all`）时才会触发执行**（源码条件为 `in.Cli && in.Fix`），单独执行 `gf up -f` 不会触发修复。 |
| `cli-download-method` | `-m` | `http` | `CLI` 工具升级方式。可选值：<br />- `http`（默认）：通过 `HTTP GET` 从 `GitHub Releases` 下载最新预编译二进制文件并原地更新当前 `gf` 工具；<br />- `install`：通过 `go install <cli-module-path>` 从源码编译安装并原地更新当前 `gf` 工具（适合无法直连 `GitHub Releases` 或需要自定义版本/仓库的场景）。 |
| `cli-module-path` | `-p` | `github.com/gogf/gf/cmd/gf/v2@latest` | 当 `cli-download-method` 为 `install` 时传递给 `go install` 的模块路径，可指定特定版本标签或自定义镜像路径。 |

## 配置文件支持

`gf up` 支持在 `hack/config.yaml` 中通过 `gfcli.up` 节点持久化配置默认升级参数：

```yaml
gfcli:
  up:
    all: false
    cli: true
    fix: true
    cli-download-method: "install"
    cli-module-path: "github.com/gogf/gf/cmd/gf/v2@latest"
```

## 使用示例

### 一键升级框架、CLI 并自动修复代码

```text
$ gf up -a
start upgrading version...
upgrading "github.com/gogf/gf/contrib/drivers/mysql/v2" from "v2.9.0" to "latest"
running command: go get github.com/gogf/gf/contrib/drivers/mysql/v2@latest
go: upgraded github.com/gogf/gf/contrib/drivers/mysql/v2 v2.9.0 => v2.10.6
go: upgraded github.com/gogf/gf/v2 v2.9.0 => v2.10.6
...
start upgrading cli...
 cli upgrade method: http
start upgrading cli with http get download...
...
auto fixing directory path "/path/to/my-app" from version "v2.9.0" ...
done!

👏congratulations! you've upgraded to the latest version of GoFrame! enjoy it!👏
```

### 使用 `go install` 方式升级 CLI

如果当前网络访问 `GitHub Releases` 较慢或受限，可结合 `GOPROXY` 使用 `-m=install` 通过 `go install` 编译安装新版 `CLI`：

```bash
# 使用默认模块路径通过 go install 升级 CLI，并同时升级框架与自动修复
gf up -a -m=install

# 指定特定版本的 CLI 模块路径进行安装
gf up -a -m=install -p=github.com/gogf/gf/cmd/gf/v2@v2.10.6
```

## 注意事项

1. **备份代码**：命令执行前请先使用 `git` 提交本地修改内容或做好目录备份。
2. **`-f`/`--fix` 生效条件**：自动代码修复仅在同时升级 `CLI`（`-c`/`--cli` 或 `-a`/`--all`）时触发；若仅升级了框架依赖而未升级 `CLI`，可按需手动执行 [兼容修复-fix](https://goframe.org/docs/cli/fix)。
3. **`install` 模式依赖 `GOPATH`**：使用 `-m=install` 时，系统环境变量中必须已配置 `GOPATH`（工具会在 `$GOPATH/bin/gf` 或 `Windows` 下的 `$GOPATH/bin/gf.exe` 读取编译产物并执行原地替换）。
