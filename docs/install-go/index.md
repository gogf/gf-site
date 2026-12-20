---
title: "环境安装"
url: "https://goframe.org/docs/install-go/index"
markdown_url: "https://goframe.org/docs/install-go/index.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "其他资料"
category: "其他资料 / 准备开发环境"
published: "2024-10-27"
updated: "2026-12-18"
description: "手把手的 Golang 开发环境与 IDE 配置入门教程，明确说明 GoFrame v2.10.5+ 对 Go 1.25.0+ 及 gf CLI 源码编译对 Go 1.26.0+ 的最低版本要求，涵盖 Go SDK 下载安装、GoLand 与 VSCode 快速上手第一个程序，以及 Cursor、Trae、Windsurf 等 AI IDE 配合 GoFrame Skills 与 gf agents 的高效开发指引。"
keywords: ["GoFrame", "GoFrame框架", "Go开发", "Golang安装", "Go环境配置", "Go 1.25", "Go 1.26", "GoLand", "VSCode", "Cursor", "Trae", "Windsurf", "AI IDE", "GoFrame Skills", "gf agents", "Hello World"]
---

# 环境安装

该章节为手把手安装 `Golang` 开发环境及 `IDE` 配置教程，主要面向刚接触 `Go` 的开发者，已有完善环境的同学可以直接跳过。

## `Go` 开发环境安装

:::tip 最低 `Go` 版本要求
- **`GoFrame` 框架主库（`v2.10.5+`，当前最新 `v2.10.6`）**：要求 **`Go >= 1.25.0`**（对应仓库根目录 `go.mod` 中的 `go 1.25.0`）。
- **`gf` CLI 命令行工具源码编译安装**：通过 `go install github.com/gogf/gf/cmd/gf/v2@latest` 从源码编译 `v2.10.6` CLI 工具时，要求 **`Go >= 1.26.0`**（对应 `cmd/gf/go.mod` 中的 `go 1.26.0`）。如果本地为 `Go 1.25.x`，可直接下载官方预编译二进制包使用，详见 [工具安装-install](https://goframe.org/docs/cli/install)。
:::

### Step1 - 下载 `Go` 开发包

访问 `Go` 国内镜像站下载页面 [https://golang.google.cn/dl/](https://golang.google.cn/dl/)（或官网 [https://go.dev/dl/](https://go.dev/dl/)），在页面最上方选择满足版本要求（建议直接安装最新稳定版，如 `Go 1.26.x` 或 `Go 1.25.x`）且匹配当前操作系统与 CPU 架构（如 `amd64` / `arm64`）的安装包：

![Go 官方下载页面](https://goframe.org/markdown/d3ce7f0e43ebf678adea8db4c46662d5.png)

### Step2 - 安装引导

访问官方安装介绍页面 [https://golang.google.cn/doc/install](https://golang.google.cn/doc/install)，按照当前操作系统执行对应的安装流程即可。

`Windows`（`.msi`）和 `macOS`（`.pkg`）推荐使用图形化安装包进行安装。`macOS` 安装包（`.pkg`）安装过程示例如下：

![macOS 安装步骤 1](https://goframe.org/markdown/80729ac6360ac646a39b696d32778d66.png)

![macOS 安装步骤 2](https://goframe.org/markdown/afc21d8598a0bef86c1a53c8e6784bb6.png)

![macOS 安装步骤 3](https://goframe.org/markdown/f3f59daf118e34e16a920bcdcf6391de.png)

安装完成后，打开终端执行以下命令验证版本是否正确：

```bash
go version
```

`Go` 开发包的后续升级也是同样的流程。

## `IDE` 开发环境安装

目前 `Go` 开发常用的集成开发环境涵盖传统专业 `IDE` 与新一代 `AI IDE`：

- **专业 `Go` IDE**：`JetBrains GoLand`（收费，专业度与重构体验极佳；`JetBrains` 也是 `GoFrame` 框架的赞助商，访问官网：[https://www.jetbrains.com](https://www.jetbrains.com/?from=GoFrame)）与 `VSCode + Go 扩展`（免费开源、生态丰富）。
- **主流 `AI IDE` 与编码助手**：如 `Cursor`、`Trae`、`Windsurf`、`Antigravity`、`Claude Code` 等，均原生支持或兼容 `VSCode` `Go` 扩展，能够结合项目上下文大幅提升 `GoFrame` 工程开发效率。

### `AI IDE` 与 `GoFrame Skills`

如果您使用 `Cursor`、`Trae`、`Windsurf`、`Antigravity`、`Claude Code`、`GitHub Copilot` 等 `AI` 编辑器或编码工具开发 `GoFrame` 项目，强烈建议同时配置官方 `AI` 辅助开发工具链：

1. **安装 [GoFrame Skills](https://goframe.org/ai/goframe-skills)**：执行 `npx skills add github.com/gogf/skills` 安装官方 `goframe-v2` 技能集，让 `AI` 深度理解 `GoFrame` 目录规范、接口化设计、ORM 与组件最佳实践，生成符合工程标准的高质量代码。
2. **统一团队配置 [本地Agent配置 (gf agents)](https://goframe.org/ai/local-agents)**：使用 `gf agents` 命令将不同 `AI` 编码工具的私有配置目录通过相对软链统一映射到项目的 `AGENTS.md` 与 `.agents/` 规范源，方便多人多编辑器协同开发。

更多 `AI` 辅助开发资源（包括 `llms.txt` 与机器可读文档）可参考 [AI Vibe Coding](https://goframe.org/ai/vibe-coding)。

### `GoLand` 的使用

下载及安装 `GoLand` 请参考网上教程（[百度](https://www.baidu.com/s?wd=goland%20安装) 或 [Google](https://www.google.com/search?q=goland+安装)）。下面我们来创建第一个 `Go` 程序，老规矩，从 `hello world` 开始。

#### Step1. 打开 `IDE`

![打开 GoLand](https://goframe.org/markdown/53e952d14b92225b865b2bca6aab7cd2.png)

#### Step2. 创建项目

这里需要注意的是 `Go` 安装文件的路径（`SDK`），[官方安装文档](https://golang.google.cn/doc/install) 有详细说明，请确认所选 `Go SDK` 版本不低于 `1.25.0`。

其中的 `Location` 随意选择一个本地路径即可。

![创建 GoLand 项目](https://goframe.org/assets/images/QQ_1733020124554-f03a566143ecc642f52d6a9f9ff1e029.png)

#### Step3. 创建程序

编辑 `main.go`，并输入以下代码：

```go
package main

import "fmt"

func main() {
    fmt.Println("hello world!")
}
```

![编写 main.go](https://goframe.org/assets/images/QQ_1733020331260-6dcfc230cebdbebe770e98e1285b830a.png)

#### Step4. 执行运行

菜单栏选择 `Run` -> `Run` -> `go build main.go`（或点击 `main` 函数左侧的绿色运行图标）：

![运行菜单](https://goframe.org/assets/images/QQ_1733020422698-820b07c1fd7f976e2597bd28db0c0701.png)

![选择运行配置](https://goframe.org/assets/images/QQ_1733020474019-d84d57ae83bf72822dea0e8b2f515a56.png)

![运行输出结果](https://goframe.org/assets/images/QQ_1733020511081-641e796b85aafd28e7bd493db1312910.png)

恭喜你，第一个 `Go` 程序便运行成功了！

### `VSCode` 的使用

1. [Step1 - 下载安装 VSCode](https://code.visualstudio.com/)
2. [Step2 - 安装 Go 扩展（Microsoft Learn）](https://learn.microsoft.com/zh-cn/training/modules/go-get-started/4-install-visual-studio-code)
3. [Step3 - 编写并运行 Hello World（Microsoft Learn）](https://learn.microsoft.com/zh-cn/training/modules/go-get-started/5-hello-world)
