---
title: "Go Module"
url: "https://goframe.org/docs/install-go/go-module"
markdown_url: "https://goframe.org/docs/install-go/go-module.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "其他资料"
category: "其他资料 / 准备开发环境"
published: "2024-10-27"
updated: "2026-12-18"
description: "详细介绍 Go Module 包管理工具的使用方法，涵盖 go.mod 与 go.sum 文件的作用、Go 1.25+ 环境要求、常见公共 GOPROXY 代理配置，以及通过 GoLand IDE 和命令行拉取最新 GoFrame v2.10.6 框架依赖的完整实践步骤，帮助开发者高效管理项目依赖并提升工程开发效率。"
keywords: ["Go Module", "GoFrame", "GoFrame框架", "包管理工具", "依赖管理", "go.mod", "go.sum", "GoLand", "GOPROXY", "GO111MODULE", "go get", "go mod init", "go mod tidy", "Go 1.25", "v2.10.6", "Golang"]
---

# Go Module

`Go Module` 是从 `Go 1.11` 开始官方提供的包管理工具（自 `Go 1.16` 起默认启用），用于解决 `Go` 项目的包管理与版本依赖问题，类似于 `PHP` 的 `composer`、`Node.js` 的 `npm`。

本章节会对 `Go Module` 常用的命令与配置进行介绍，更详细的说明请参考官方参考手册：[https://go.dev/ref/mod](https://go.dev/ref/mod) 与官方 Wiki：[https://go.dev/wiki/Modules](https://go.dev/wiki/Modules)。

:::tip
`GoFrame v2.10.5+`（当前最新版本为 `v2.10.6`）框架主库要求 **`Go >= 1.25.0`**（对应框架 `go.mod` 中的 `go 1.25.0`）。开始前请确认本地 `go version` 满足最低版本要求。
:::

## 关于 `go.mod`

`go.mod` 是 `Go` 项目的依赖描述文件，主要用来描述三类信息：

1. **当前项目的模块路径（`module`）**：每个项目都应该设置一个模块名称，当前项目中的各个 `package` 可以使用该路径相互导入调用。
2. **项目声明的最低 `Go` 语言版本（`go`）**：例如 `go 1.25.0`，用于约束编译器语义与依赖模块的兼容性检查。
3. **当前项目依赖的第三方模块列表（`require`）**：在执行 `go get`、`go mod tidy` 或编译构建时，`Go` 工具链会自动分析依赖并生成 `go.sum` 校验文件，随后拉取依赖模块完成编译运行。

在新建的 `hello` 项目根目录下，可以通过 `go mod init hello` 生成初始 `go.mod` 文件（在 `GoLand IDE` 中创建项目时也会自动生成），其内容示例如下：

```go
module hello

go 1.25.0
```

其中，`hello` 为当前项目的模块名称，默认情况下与目录名一致，也可以设置为仓库路径（例如 `github.com/your-org/hello`）。

## 关于 `GOPROXY`

`GOPROXY` 是一个环境变量，用于设置模块代理地址以加速下载公开依赖，或在企业内网中对接私有模块代理。

详见 `Go` 官方说明：[https://go.dev/wiki/Modules#are-there-always-on-module-repositories-and-enterprise-proxies](https://go.dev/wiki/Modules#are-there-always-on-module-repositories-and-enterprise-proxies)。

常见的公共 `GOPROXY` 反向代理地址有：

- [`https://goproxy.cn`](https://goproxy.cn)
- [`https://goproxy.io`](https://goproxy.io)
- [`https://mirrors.aliyun.com/goproxy/`](https://developer.aliyun.com/mirror/goproxy)

## 使用 `go.mod`

### 使用 `GoLand IDE`

1. 在 `GoLand` 中确认已启用 `Go Modules` 集成并配置 `GOPROXY`：

   ![GoLand Go Modules 设置](https://goframe.org/assets/images/QQ_1733020920028-06c5fb0792d9b510ea12c9dd406d80b1.png)

   在国内网络环境下，建议配置 `GOPROXY` 环境变量加速依赖拉取，并附加 `,direct` 后缀以便代理未命中时回源直连：

   ```bash
   GOPROXY=https://goproxy.cn,direct
   ```

   如果您本地网络环境已可直接访问 `proxy.golang.org` 或使用企业内网代理，也可以保持默认或按需调整。

2. 手动修改 `go.mod` 文件如下：

   ```go
   module hello

   go 1.25.0

   require github.com/gogf/gf/v2 latest
   ```

   增加 `GoFrame` 框架依赖后，其中 `latest` 表示使用 `github.com/gogf/gf/v2` 的最新稳定版本，`IDE` 将自动同步并下载框架代码。同步完成后，`IDE` 会自动更新 `go.mod` 文件并生成 `go.sum` 校验文件。`go.sum` 记录了项目所有依赖模块的加密校验和，通常应当与 `go.mod` 一起提交到版本控制仓库中。

3. 随后 `go.mod` 文件被自动更新为（`indirect` 依赖在代码实际引用框架包并执行 `go mod tidy` 后会转为直接依赖）：

   ```go
   module hello

   go 1.25.0

   require github.com/gogf/gf/v2 v2.10.6
   ```

   其中 `v2.10.6` 表示 `Go Module` 解析到的最新框架版本。

### 使用命令行

1. 打开终端（`Terminal`），在项目根目录下执行：

   ```bash
   # GO111MODULE=on 在 Go 1.16+ 版本中已默认开启，此处仅作旧版本兼容说明，通常可省略
   go env -w GO111MODULE=on
   go env -w GOPROXY=https://goproxy.cn,direct
   go get -v github.com/gogf/gf/v2@latest
   ```

   推荐使用 `go env -w` 持久化设置 `Go` 环境变量（更多配置方式请参考 [goproxy.cn 使用说明](https://goproxy.cn/#usage)）。上述 `go get -v github.com/gogf/gf/v2@latest` 命令会通过代理拉取最新稳定版本的 `GoFrame` 框架；在编写业务代码后，可执行 `go mod tidy` 自动整理依赖。

   :::note
   在现代 `Go` 版本（`Go 1.16` 及以上）中，`GO111MODULE` 默认值已为 `on`，无需再手动开启；只需确保 `GOPROXY` 配置正确即可。
   :::

2. 随后 `go.mod` 文件内容被自动更新为：

   ```go
   module hello

   go 1.25.0

   require github.com/gogf/gf/v2 v2.10.6
   ```

   同时项目根目录下会生成或更新 `go.sum` 依赖校验文件。
