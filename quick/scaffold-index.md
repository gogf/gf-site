---
title: "基本介绍"
url: "https://goframe.org/quick/scaffold-index"
markdown_url: "https://goframe.org/quick/scaffold-index.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "项目脚手架"
category: "项目脚手架"
published: "2024-11-04"
updated: "2026-12-18"
description: "介绍如何使用 GoFrame 官方脚手架工具构建标准化业务项目，涵盖 CLI 工具的源码安装（含 Go 1.26.0 版本要求）与预编译安装、版本验证、gf init 单仓/大仓/交互式/远程模板初始化、单仓目录结构说明、gf run 热编译启动与 OpenAPI/Swagger 接口文档访问，以及框架版本一键升级。"
keywords: ["GoFrame", "GoFrame框架", "项目脚手架", "gf工具", "CLI安装", "go install", "gf init", "gf run", "gf up", "单仓模式", "大仓模式", "Mono-Repo", "工程目录", "OpenAPI", "Swagger", "热编译"]
---

# 基本介绍

从本章节开始，我们主要以完整的业务项目为主，介绍如何使用框架提供的脚手架完成一个简单的接口项目。

:::warning
**在进一步开始之前请您注意**，由于 `GoFrame` 算得上真正意义的 `Golang` 企业级、工程化的开发框架，她设计严谨、易于使用、文档丰富且社区活跃，**一旦您学习并掌握了框架的使用，您将难以回到过去刀耕火种的开发年代**。

如果您在快速开始的任何章节中遇到任何问题，欢迎在评论区留言💬，我们将尽可能及时为您提供解答🌟🌟。
:::

## 安装框架工具

框架提供的 `gf` 开发工具为开发者提供了便捷的开发指令以简化日常开发工作，包含工程脚手架初始化、代码自动生成、热编译运行、工具及框架升级等实用命令。

### 方式一：源码安装

通过下载源码到本地编译生成二进制后安装到系统目录，使用的是 `go install` 命令，这是最通用的安装方式：

```bash
go install github.com/gogf/gf/cmd/gf/v2@latest
```

:::note Go 版本要求
- 从源码编译安装 `v2.10.6` 版本的 `gf` CLI 工具要求 **`Go 1.26.0` 及以上版本**（`cmd/gf/go.mod` 中声明的 `go` 版本为 `1.26.0`，高于主框架 `go.mod` 要求的 `1.25.0`）。
- 若您的本地环境为 `Go 1.25.x` 或更低版本，且设置了 `GOTOOLCHAIN=local` 禁用了自动工具链下载，执行 `go install` 时将触发编译报错。您可以将本地 `Go` 升级至 `1.26.0+`、保持默认的 `GOTOOLCHAIN=auto`，或改用下方的【预编译安装】方式。
- 请确保已将 `$(go env GOPATH)/bin` 加入系统环境变量 `PATH`，以便在任意目录直接执行 `gf` 命令。
:::

### 方式二：预编译安装

预编译安装是由开源社区提前编译好的可执行二进制文件，托管在 `GitHub Releases` 中供开发者直接下载使用。工具下载地址：[https://github.com/gogf/gf/releases](https://github.com/gogf/gf/releases)

#### `Mac` 环境

```bash
wget -O gf "https://github.com/gogf/gf/releases/latest/download/gf_$(go env GOOS)_$(go env GOARCH)" && chmod +x gf && ./gf install -y && rm ./gf
```

您可能会遇到以下常见问题：

- 如果当前系统没有安装 `wget` 命令，请先使用 `brew install wget` 安装后再继续执行该命令。
- 🔥 如果您使用的是 `zsh` 终端，可能会存在 `gf` 别名冲突（`git fetch` 快捷指令），安装后（至少执行一次）请 **重启终端软件** 来继续使用。
- 如果您的 `Golang` 开发环境未准备好，缺少 `GOOS` 或 `GOARCH` 环境变量，建议先查阅环境安装文档：[环境安装](https://goframe.org/docs/install-go)。
- 若遇到其他无法解决的问题，可使用前文的【源码安装】方式。

#### `Linux` 环境

```bash
wget -O gf "https://github.com/gogf/gf/releases/latest/download/gf_$(go env GOOS)_$(go env GOARCH)" && chmod +x gf && ./gf install -y && rm ./gf
```

如果系统没有安装 `wget` 命令：

- `Ubuntu/Debian` 系统请使用 `apt-get install wget -y`
- `CentOS/RedHat` 系统请使用 `yum install wget -y`

#### `Windows` 环境

前往 `GitHub Releases` 页面手动下载对应架构的预编译二进制文件，双击并按照终端提示完成安装即可。如果双击安装失败，请采用前文的【源码安装】方式。

### 验证安装

执行 `gf -v` 指令，如果能打印出类似以下信息，表示您已成功安装好框架脚手架工具 👍

```text
$ gf -v
v2.10.6
Welcome to GoFrame!
Env Detail:
  Go Version: go1.26.0 darwin/arm64
  GF Version(go.mod): cannot find go.mod
CLI Detail:
  Installed At: /Users/john/go/bin/gf
  Built Go Version: go1.26.0
  Built GF Version: v2.10.6
Others Detail:
  Docs: https://goframe.org
  Now : 2026-04-15T10:30:00+08:00
```

其中，`CLI Detail` 下的 `Built Go Version` 与 `Built GF Version` 分别表示编译当前 `gf` 二进制文件所使用的 `Golang` 与 `GoFrame` 版本；`Env Detail` 下的 `GF Version(go.mod)` 则会自动检测当前工作目录 `go.mod` 中项目所使用的 `GoFrame` 框架版本。

:::info
常见问题注意事项：🔥 如果您使用的是 `zsh` 终端，可能会存在 `gf` 别名冲突（`git fetch` 快捷指令），安装后（至少执行一次）请 **重启终端软件** 来继续使用。
:::

## 创建项目模板

执行以下命令，使用默认的单仓脚手架模板（`template-single`）创建一个名为 `demo` 的项目：

```bash
gf init demo -u
```

该命令会在当前目录下创建 `demo` 工程目录，其中的 `-u` 参数用于自动将项目依赖的 `GoFrame` 框架更新至最新版本。`GoFrame` 框架采用清晰的工程化分层目录设计，各目录的职责与设计原则请参考：[工程目录设计](https://goframe.org/docs/design/project-structure)。

生成的单仓模板默认提供一个开箱即用的 `HTTP Web Server` 示例工程，目录结构如下：

```text
demo/
├── Makefile                    # 常用开发与构建快捷命令入口
├── README.MD
├── go.mod                      # Go Module 与依赖管理文件
├── go.sum
├── main.go                     # 程序入口文件
├── api/                        # 对外接口定义（请求/响应结构体与接口契约）
│   └── hello/
│       ├── hello.go
│       └── v1/
│           └── hello.go
├── hack/                       # 本地开发工具配置与构建脚本
│   ├── config.yaml
│   ├── hack-cli.mk
│   └── hack.mk
├── internal/                   # 项目内部核心代码（外部包无法导入）
│   ├── cmd/                    # 命令行引导与服务启动入口
│   │   └── cmd.go
│   ├── consts/                 # 项目常量定义
│   ├── controller/             # 接口控制器实现
│   │   └── hello/
│   ├── dao/                    # 数据访问对象（由 gf gen dao 自动生成）
│   ├── model/                  # 数据模型（do / entity）
│   │   ├── do/
│   │   └── entity/
│   └── service/                # 业务服务接口定义
├── manifest/                   # 配置、部署、Docker、国际化与协议文件
│   ├── config/
│   │   └── config.yaml
│   ├── deploy/                 # Kubernetes Kustomize 部署编排文件
│   ├── docker/                 # Dockerfile 与镜像构建脚本
│   ├── i18n/                   # 国际化多语言资源目录
│   └── protobuf/               # Protobuf 协议定义目录
├── resource/                   # 静态资源与模板文件目录
│   ├── public/
│   └── template/
└── utility/                    # 项目公共工具包
```

框架的脚手架目录按照通用性设计，能够满足 `Web`、命令行工具、微服务等多种业务开发场景。在理解各目录职责后，您可以按需精简或删除不需要的目录。

### 更多初始化方式与大仓模式

除最常用的 `gf init demo -u` 之外，`gf init` 还支持交互式引导、大仓模式（`Mono-Repo`）、自定义 `Go Module` 路径以及从远程仓库拉取模板等能力：

| 选项 | 缩写 | 说明 |
| --- | --- | --- |
| `--mono` | `-m` | 初始化大仓模式项目（`template-mono`），适用于多服务协作与微服务架构 |
| `--monoApp` | `-a` | 在已有大仓中初始化一个新的子应用（`template-mono-app`） |
| `--update` | `-u` | 创建完成后自动更新 `GoFrame` 依赖至最新版本 |
| `--module` | `-g` | 自定义 `go.mod` 中的 `Go Module` 路径（默认使用项目名） |
| `--repo` | `-r` | 从指定远程仓库 URL 拉取模板（支持仓库子目录与 `@version` 标签） |
| `--select` | `-s` | 配合 `-r` 使用，开启远程仓库模板的交互式版本选择 |
| `--interactive` | `-i` | 进入交互式远程模板选择向导（直接执行无参 `gf init` 亦可进入交互式创建向导） |

常见使用示例：

```bash
# 无参进入交互式引导，按提示选择内置/远程模板、单仓/大仓、模块名与是否升级依赖
gf init

# 初始化单仓项目并自定义 Go Module 路径
gf init demo -g "github.com/myorg/demo" -u

# 初始化大仓（Mono-Repo）项目及大仓子应用
gf init my-mono -m
gf init app/my-svc -a

# 从远程仓库或指定子目录拉取模板，并支持交互式选择版本
gf init -r github.com/gogf/examples/httpserver/jwt my-jwt
gf init -r github.com/gogf/template-single my-project -s
gf init -i
```

:::tip 大仓模式与完整命令说明
- 如果您需要在一个仓库中统一管理多个 `HTTP API`、后端微服务和定时任务，推荐阅读 [大仓模式脚手架](https://goframe.org/quick/scaffold-mono) 了解 `template-mono` 与 `template-mono-app` 的完整工作流。
- 关于 `gf init` 的全部参数和远程仓库模板机制，请参考 [项目创建-init](https://goframe.org/docs/cli/init)。
:::

## 运行项目模板

进入项目目录并执行以下命令即可启动项目模板：

```bash
cd demo && gf run main.go
```

其中的 `gf run` 是框架开发工具提供的热编译运行命令（代码变更时自动重新编译并重启），也可以直接替换为标准 `go run main.go` 命令。

执行后，终端输出类似如下信息：

```text
$ cd demo && gf run main.go
build: main.go
go build -o ./main  main.go
./main
build running pid: 76159
2026-04-15 10:35:12.058 [INFO] pid[76159]: http server started listening on [:8000]
2026-04-15 10:35:12.058 [INFO] {a01c3191691508185404e6627370bd00} swagger ui is serving at address: http://127.0.0.1:8000/swagger/
2026-04-15 10:35:12.058 [INFO] {a01c3191691508185404e6627370bd00} openapi specification is serving at address: http://127.0.0.1:8000/api.json

  ADDRESS | METHOD |   ROUTE    |                        HANDLER                        |           MIDDLEWARE
----------|--------|------------|-------------------------------------------------------|----------------------------------
  :8000   | ALL    | /api.json  | github.com/gogf/gf/v2/net/ghttp.(*Server).openapiSpec |
----------|--------|------------|-------------------------------------------------------|----------------------------------
  :8000   | GET    | /hello     | demo/internal/controller/hello.(*ControllerV1).Hello  | ghttp.MiddlewareHandlerResponse
----------|--------|------------|-------------------------------------------------------|----------------------------------
  :8000   | ALL    | /swagger/* | github.com/gogf/gf/v2/net/ghttp.(*Server).swaggerUI   | HOOK_BEFORE_SERVE
----------|--------|------------|-------------------------------------------------------|----------------------------------
```

默认情况下，项目会监听 `8000` 端口、自动开启 `OpenAPI` 接口规范文档（`/api.json`）与 `Swagger UI` 页面（`/swagger/`），并在启动时将所有已注册的路由表打印到终端。模板中内置了一个示例路由：`GET /hello`。

访问默认示例接口：[http://127.0.0.1:8000/hello](http://127.0.0.1:8000/hello)

![](https://goframe.org/markdown/b5926140d8b840d44e15996bd019677a.png)

访问 `Swagger UI` 接口文档页面：[http://127.0.0.1:8000/swagger/](http://127.0.0.1:8000/swagger/)

![](https://goframe.org/markdown/e59aa12576f6d575b2abf0fb8ebbf19d.png)

## 升级框架版本

随时可以在项目根目录下（包含 `go.mod` 的目录），执行以下命令一键升级项目所依赖的 `GoFrame` 框架与 `gf` 工具至最新版本：

```bash
gf up -a
```

## 学习小结

通过本章节的学习，我们了解了如何安装和验证 `GoFrame CLI` 工具，以及如何通过 `gf init` 快速创建并运行标准化的脚手架项目。

在下一章节 [项目启动](https://goframe.org/quick/scaffold-boost) 中，我们将结合脚手架源码详细介绍项目的启动与路由注册流程；如果您计划构建多服务工程，也可以直接查看 [大仓模式脚手架](https://goframe.org/quick/scaffold-mono)。
