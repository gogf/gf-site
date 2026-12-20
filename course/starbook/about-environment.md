---
title: "1.4.环境准备"
url: "https://goframe.org/course/starbook/about-environment"
markdown_url: "https://goframe.org/course/starbook/about-environment.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "实战教程"
category: "实战教程 / starbook / 第一章-基础信息"
published: "2024-11-16"
updated: "2026-12-18"
description: "详细介绍星辰英语本项目的环境准备流程，明确 GoFrame v2.10.6 要求 Go 1.25.0 及以上版本，涵盖 MySQL、MariaDB、TiDB、GaussDB、OceanBase 等官方支持数据库、接口测试工具、GF CLI 安装与升级、gf init 交互式向导与远程模板初始化能力，以及项目目录结构和本书省略 service 接口注入层的架构说明。"
keywords: ["GoFrame", "GoFrame框架", "Go 1.25", "Go语言", "MySQL", "MariaDB", "TiDB", "GaussDB", "OceanBase", "数据库", "接口测试", "Postman", "项目初始化", "gf init", "远程模板", "项目目录", "GF CLI", "gf up", "service层", "IDEA插件"]
---

# 1.4.环境准备

## 基础环境
---
### Go 环境
`GoFrame` 是基于 `Go` 语言的 Web 后端框架，首先我们需要拥有一个 `Go` 语言的开发环境，才能进行后续的学习。`GoFrame v2.10.6`（`go.mod` 中声明 `go 1.25.0`）要求您的 `Go` 版本在 **`1.25.0`** 及以上；如果本地使用的是 `Go 1.20` ~ `1.24`，后续执行 `go install github.com/gogf/gf/cmd/gf/v2@latest` 或 `gf up` 会因不满足最低 `Go` 版本要求而直接失败。

```bash
$ go version
go version go1.25.0 windows/amd64
```

### 数据库
软件程序在使用过程中会产生许多数据，这些数据最后需要存储到数据库中。所以您需要准备好一个数据库，本书以 `MySQL` 为例，示例项目的数据库名称为 `star`。

除 `MySQL` 外，`GoFrame` 官方还支持 `MariaDB`、`TiDB`、`GaussDB`、`OceanBase`、`PostgreSQL`、`SQL Server`、`SQLite`、`Oracle`、`ClickHouse`、`DM` 等多种数据库。只需要简单地修改配置、引入对应的官方数据库驱动即可，这点会在使用时详细说明。

### 接口测试工具
接口开发完成后，我会使用 `curl` 命令来测试接口是否符合预期。但是命令行总是不方便的，所以推荐您准备一个接口测试工具，将 `curl` 命令转换到工具中进行测试。比较流行的测试工具有 `Postman`、`Apifox`、`Apipost` 等，它们大同小异，您可以根据自己的喜好选择一个。

## 安装 GF CLI 工具
---
`GoFrame` 框架提供了功能强大的开发辅助工具，是框架的一个重要组成部分，用于创建项目、生成代码、运行项目等。我们可以通过以下命令安装最新的 `GF CLI`：

```bash
$ go install github.com/gogf/gf/cmd/gf/v2@latest
```

结束后运行以下命令检查是否安装成功：

```bash
$ gf version
v2.10.6
Welcome to GoFrame!
Env Detail:
  Go Version: go1.25.0 windows/amd64
  GF Version(go.mod): cannot find go.mod
...
```

:::tip
本书的推荐开发环境是 `Go 1.25.0+` 与 `GoFrame v2.10.6`。`Go` 与 `GoFrame` 均保持了良好的向下兼容性，但请务必确保本机 `Go` 版本不低于 `1.25.0`，以免安装最新版 `GF CLI` 或执行 `gf up` 升级框架依赖时因工具链版本过低而报错。
:::

### Github 不能访问
在国内由于网络原因，访问 `Github` 可能会失败，这是国内程序员必然会遇到的问题，您可以在网上找寻一个可用的 `Github` 镜像来解决此问题或使用其他代理工具。

## 初始化项目
---
准备好环境后，我们就可以正式初始化项目了。找好您要存放程序的目录，执行以下命令：

```bash
$ gf init star
initializing...
initialization done!
you can now run "cd star && gf run main.go" to start your journey, enjoy!
```

`star` 是项目名称，代表星辰英语本的意思，您也可以取一个您喜欢的名字。

:::tip
自 `GoFrame v2.9.7+` 起，`gf init` 新增了交互式向导与远程模板初始化能力，常用的进阶参数包括：

- **交互式向导（`-i`）**：执行 `gf init -i`（或直接运行不带项目名的 `gf init`），即可通过交互式菜单选择单仓模板（`template-single`）、多应用单仓模板（`template-mono`）或自定义远程模板；
- **远程模板（`-r` / `-s`）**：通过 `-r` 指定远程模板仓库地址（例如 `gf init -r github.com/gogf/template-single star`），配合 `-s` 可交互式选择远程模板版本标签；
- **自定义模块名与自动升级（`-g` / `-u`）**：通过 `-g` 指定自定义 `go.mod` 模块路径（如 `gf init star -g "github.com/myorg/star"`），通过 `-u` 在初始化完成后自动更新至最新版本的 `GoFrame`。
:::

接下来进入目录并运行项目：

```bash
$ cd star && gf run main.go
build: .\main.go
go build -o .\main.exe  .\main.go
.\main.exe 
build running pid: 13628
2024-11-06 16:45:46.015 [INFO] pid[13628]: http server started listening on [:8000]
2024-11-06 16:45:46.015 [INFO] {4c9b7c33a654051860769a5fdef82a84} swagger ui is serving at address: http://127.0.0.1:8000/swagger/
2024-11-06 16:45:46.015 [INFO] {4c9b7c33a654051860769a5fdef82a84} openapi specification is serving at address: http://127.0.0.1:8000/api.json

  ADDRESS | METHOD |   ROUTE    |                        HANDLER                        |           MIDDLEWARE
----------|--------|------------|-------------------------------------------------------|----------------------------------
  :8000   | ALL    | /api.json  | github.com/gogf/gf/v2/net/ghttp.(*Server).openapiSpec |
----------|--------|------------|-------------------------------------------------------|----------------------------------
  :8000   | GET    | /hello     | star/internal/controller/hello.(*ControllerV1).Hello  | ghttp.MiddlewareHandlerResponse
----------|--------|------------|-------------------------------------------------------|----------------------------------
  :8000   | ALL    | /swagger/* | github.com/gogf/gf/v2/net/ghttp.(*Server).swaggerUI   | HOOK_BEFORE_SERVE
----------|--------|------------|-------------------------------------------------------|----------------------------------
```

因为演示使用的是 `Windows` 系统，所以生成的是 `main.exe` 文件，如果您使用的是 `Mac/Linux` 系统，生成的是 `main` 文件。

然后我们在浏览器中输入 [http://127.0.0.1:8000/hello](http://127.0.0.1:8000/hello)，或者使用接口测试工具访问，看到 `Hello, GoFrame!` 即表示您已经成功启动了一个 `GoFrame` 项目。恭喜您走出了伟大编程的第一步！

> 如果您使用的编辑器是 `IntelliJ IDEA` 或者 `GoLand`，可以安装 [GoFrame Helper](https://plugins.jetbrains.com/plugin/23324-goframe-helper) 插件，以提供更友善的代码提示和自动补全等功能。

### 升级项目
默认初始化的 `GoFrame` 版本不一定是最新版本，您可以在项目目录下执行 `up` 命令升级（升级至 `v2.10.6` 需保证 `Go >= 1.25.0`）：

```bash
$ gf up
```

## 项目目录结构
---
项目初始化后，我们来看一下项目的目录结构：

| 目录/文件名称                                                  | 说明   | 描述                                                       |
| -------------------------------------------------------- | ---- | -------------------------------------------------------- |
| `api`                                                    | 对外接口 | 对外提供服务的输入/输出数据结构定义。考虑到版本管理需要，往往以 `api/xxx/v1...` 存在。     |
| `hack`                                                   | 工具脚本 | 存放项目开发工具、脚本等内容。例如，CLI 工具的配置，各种 shell/bat 脚本等文件。          |
| `internal`                                               | 内部逻辑 | 业务逻辑存放目录。通过 Golang `internal` 特性对外部隐藏可见性。                |
| &nbsp;&nbsp;&nbsp;&nbsp;`cmd`                            | 入口指令 | 命令行管理目录。可以管理维护多个命令行。                                     |
| &nbsp;&nbsp;&nbsp;&nbsp;`consts`                         | 常量定义 | 项目所有常量定义。                                                |
| &nbsp;&nbsp;&nbsp;&nbsp;`controller`                     | 接口处理 | 接收/解析用户输入参数的入口/接口层。                                      |
| &nbsp;&nbsp;&nbsp;&nbsp;`dao`                            | 数据访问 | 数据访问对象，这是一层抽象对象，用于和底层数据库交互，仅包含最基础的 CRUD 方法。              |
| &nbsp;&nbsp;&nbsp;&nbsp;`logic`                          | 业务封装 | 业务逻辑封装管理，特定的业务逻辑实现和封装。往往是项目中最复杂的部分。                      |
| &nbsp;&nbsp;&nbsp;&nbsp;`model`                          | 结构模型 | 数据结构管理模块，管理数据实体对象，以及输入与输出数据结构定义。                         |
| &nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;`do`     | 领域对象 | 用于 dao 数据操作中业务模型与实例模型转换，由工具维护，用户不能修改。                    |
| &nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;`entity` | 数据模型 | 数据模型是模型与数据集合的一对一关系，由工具维护，用户不能修改。                         |
| &nbsp;&nbsp;&nbsp;&nbsp;`service`                        | 业务接口 | 用于业务模块解耦的接口定义层。具体的接口实现在 logic 中进行注入。                     |
| `manifest`                                               | 交付清单 | 包含程序编译、部署、运行、配置的文件。常见内容如下：                               |
| &nbsp;&nbsp;&nbsp;&nbsp;`config`                         | 配置管理 | 配置文件存放目录。                                                |
| &nbsp;&nbsp;&nbsp;&nbsp;`docker`                         | 镜像文件 | Docker 镜像相关依赖文件，脚本文件等等。                                  |
| &nbsp;&nbsp;&nbsp;&nbsp;`deploy`                         | 部署文件 | 部署相关的文件。默认提供了 Kubernetes 集群化部署的 Yaml 模板，通过 kustomize 管理。 |
| &nbsp;&nbsp;&nbsp;&nbsp;`protobuf`                       | 协议文件 | GRPC 协议时使用的 protobuf 协议定义文件，协议文件编译后生成 go 文件到 api 目录。     |
| `resource`                                               | 静态资源 | 静态资源文件。这些文件往往可以通过资源打包/镜像编译的形式注入到发布文件中。                   |
| `go.mod`                                                 | 依赖管理 | 使用 Go Module 包管理的依赖描述文件。                                 |
| `main.go`                                                | 入口文件 | 程序入口文件。                                                  |

看起来似乎一头雾水，不必担心，重要的目录都会在后面陆续用到。

:::note 关于本书省略 `service` 接口注入层的说明
在 `GoFrame` 官方标准脚手架与中大型工程实践中，推荐通过 `gf gen service` 自动生成 `internal/service` 业务接口层，并在 `internal/logic` 中通过 `init()` 完成接口实现注入（再在 `main.go` 中空导入 `_ "star/internal/logic"` 触发注册），由 `Controller` 调用 `service` 接口从而实现业务模块之间的完全解耦，详见 [模块规范-gen service](https://goframe.org/docs/cli/gen-service)。

为了降低初学者的理解成本、让调用链路更加直观，**本书实战代码刻意省略了 `gf gen service` 及 `internal/service` 注入层**，改为在 `Controller` 中直接实例化并调用 `Logic` 结构体对象。当您熟练掌握本书流程后，在实际中大型项目中可按需启用标准的 `service` 接口注入规范。
:::

然后我们把初始的示例文件全部删除，留下一个空白的环境，用作后续开发。先按 `CTRL+C` 终止项目运行，删除如下目录内的所有文件：

```text
api/*
internal/controller/*
```

编辑 `cmd` 文件，去掉不必要的代码：

*internal/cmd/cmd.go*
```go
package cmd

import (
	"context"

	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/net/ghttp"
	"github.com/gogf/gf/v2/os/gcmd"
)

var (
	Main = gcmd.Command{
		Name:  "main",
		Usage: "main",
		Brief: "start http server",
		Func: func(ctx context.Context, parser *gcmd.Parser) (err error) {
			s := g.Server()
			s.Group("/", func(group *ghttp.RouterGroup) {
				group.Middleware(ghttp.MiddlewareHandlerResponse)
			})
			s.Run()
			return nil
		},
	}
)
```
