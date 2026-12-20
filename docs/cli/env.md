---
title: "环境变量-env"
url: "https://goframe.org/docs/cli/env"
markdown_url: "https://goframe.org/docs/cli/env.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "开发工具"
category: "开发工具"
published: "2026-12-18"
updated: "2026-12-18"
description: "GoFrame CLI 工具提供的 gf env 命令封装了原生 go env 命令，并基于 tablewriter 将当前 Golang 环境变量格式化为对齐清晰的 ASCII 表格输出。自 GoFrame v2.10.0（#4635）起，该命令增强了跨平台容错能力，支持自动剥离 Windows 下的 set 前缀，并在 go env 混杂警告文本或返回非零退出码时自动跳过非 KEY=VALUE 行并正常渲染；同时可与 gf build -de/--dumpEnv 联动，在构建前快速核查编译环境。"
keywords: ["GoFrame", "GoFrame框架", "gf env", "go env", "Golang环境变量", "CLI工具", "tablewriter", "ASCII表格", "交叉编译", "gf build", "dumpEnv", "Windows兼容", "容错解析", "调试模式", "构建环境"]
---

# 环境变量-env

## 命令概述

`gf env` 命令用于以更直观、易读的方式查看当前系统的 `Golang` 环境变量信息。其内部封装执行 `go env` 命令，并基于 `tablewriter` 将所有环境变量按键值两列格式化为左对齐的 `ASCII` 表格输出（启用列分隔符、禁用自动折行、单列最大宽度 `84` 字符），便于在终端或 `CI` 日志中快速排查 `GOPATH`、`GOROOT`、`GOPROXY`、`GOOS`、`GOARCH`、`CGO_ENABLED` 等关键配置。

## 使用方式

```text
$ gf env -h
USAGE
    gf env [OPTION]

OPTION
    -h, --help   more information about this command
```

直接执行 `gf env` 即可输出当前 `Golang` 环境变量表格：

```bash
gf env
```

输出示例：

```text
+---------------+--------------------------------------------------+
| GO111MODULE   | 'on'                                             |
| GOARCH        | 'arm64'                                          |
| GOBIN         | ''                                               |
| GOCACHE       | '/Users/john/Library/Caches/go-build'            |
| GOMODCACHE    | '/Users/john/go/pkg/mod'                         |
| GOOS          | 'darwin'                                         |
| GOPATH        | '/Users/john/go'                                 |
| GOPROXY       | 'https://proxy.golang.org,direct'                |
| GOROOT        | '/usr/local/go'                                  |
| GOVERSION     | 'go1.23.0'                                       |
+---------------+--------------------------------------------------+
```

:::note 前置条件
`gf env` 依赖本机已正确安装 `Go` 工具链且 `go` 可执行文件位于系统 `PATH` 中。如果 `go env` 未返回任何输出，命令会报错退出并提示检查是否已安装 `Golang`。
:::

## 跨平台解析与容错机制

在 `GoFrame v2.10.0`（[#4635](https://github.com/gogf/gf/pull/4635)）中，`gf env` 针对不同操作系统与异常环境变量场景进行了容错增强：

1. **兼容 `Windows` 的 `set ` 前缀**：在 `Windows` 环境下，原生 `go env` 输出行通常带有 `set ` 前缀（例如 `set GOPATH=C:\Users\test\go`）。`gf env` 会自动检测并剥离行首的 `set ` 前缀，确保各平台输出键名一致。
2. **容忍 `go env` 非零退出码与警告文本**：当系统个别环境变量包含不可打印字符或异常内容时，`go env` 可能输出类似 `go: stripping unprintable or unescapable characters from ...` 的警告文本并返回非零退出码，但同时仍会打印其余合法环境变量。`gf env` 采取以下容错策略：
   - 只要 `go env` 输出内容**非空**，就不会因为非零退出码直接中断执行；
   - 逐行使用正则 `(.+?)=(.*)` 匹配 `KEY=VALUE` 格式，自动跳过空行、注释行与警告信息，正常渲染所有有效环境变量；
   - 被跳过的非 `KEY=VALUE` 行会记录到调试日志中，可通过开启全局调试开关查看详情：

```bash
gf env --debug
```

## 与 `gf build` 的联动（`-de` / `--dumpEnv`）

在执行跨平台交叉编译或排查 `CI/CD` 构建环境差异时，`gf build` 命令提供了 `-de` / `--dumpEnv` 选项，用于在正式调用 `go build` 之前自动调用 `gf env` 输出当前生效的编译环境变量表格（包括已按 `--cgo` 选项设置好的 `CGO_ENABLED` 值）。

### 命令行方式

```bash
# 在交叉编译前打印当前 Go 编译环境变量
gf build main.go -de
# 或使用完整选项名
gf build main.go --dumpEnv
```

### 配置文件方式

也可以在项目配置文件 `hack/config.yaml` 的 `gfcli.build` 节点下永久开启 `dumpEnv`：

```yaml
gfcli:
  build:
    name:    "myapp"
    arch:    "amd64"
    system:  "linux"
    cgo:     false
    dumpEnv: true
```

更多编译选项请参考 [交叉编译-build](https://goframe.org/docs/cli/build) 章节。

## 相关文档

- [交叉编译-build](https://goframe.org/docs/cli/build)
- [开发工具](https://goframe.org/docs/cli)
