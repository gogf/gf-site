---
title: "1.4.环境准备"
url: "https://goframe.org/course/starbook/about-environment"
markdown_url: "https://goframe.org/course/starbook/about-environment.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "实战教程"
category: "实战教程 / starbook / 第一章-基础信息"
published: "2024-11-16"
updated: "2024-12-17"
description: "GoFrame 是一个基于 Go 语言的 Web 后端框架，要求 Go 版本至少为 1.20。项目开发需要数据库支持，例子中使用 MySQL，并且兼容 MariaDB、TiDB 等多种数据库。推荐使用 Postman 或其他工具进行接口测试。还介绍了 GoFrame 的 GF CLI 安装和项目初始化过程，并提供了详细的项目目录结构说明。"
keywords: ["GoFrame", "Go", "MySQL", "数据库", "接口测试", "Postman", "项目初始化", "项目目录", "GF CLI", "IDEA插件"]
---

# 1.4.环境准备

## 基础环境
---
### Go 环境
`GoFrame`是基于`Go`语言的 Web 后端框架，首先，我们需要拥有一个`Go`语言的开发环境，才能进行后续的学习。确保您的`Go`版本在`1.20`以上即可。
```bash
$ go version
go version go1.22.2 windows/amd64
```

### 数据库
软件程序在使用过程中会产生许多数据，这些数据最后需要存储到数据库中。所以您需要准备好一个数据库，本书以`MySQL`为例，示例项目的数据库名称为`star`。

除`MySQL`外，`GoFrame`还支持`MariaDB`、`TiDB`、`PostgreSQL`、`SQL Server`、`SQLite`、`Oracle`、`ClickHouse`、`DM`多种数据库。只需要简单的修改配置、引入相关的驱动即可，这点会在使用时详细说明。

### 接口测试工具
接口开发完成后，我会使用`curl`命令来测试接口是否符合预期。但是命令行总是不方便的，所以推荐您准备一个接口测试工具，将`curl`命令转换到工具中进行测试。比较流行的测试工具有`Postman`、`Apifox`、`Apipost`等，它们大同小异，您可以根据自己的喜好选择一个。

## 安装 GF CLI 工具
---
`GoFrame` 框架提供了功能强大的开发辅助工具，是框架的一个重要组成部分。用于创建项目、生成代码、运行项目等。我们可以通过以下命令安装最新的`GF CLI`：
```bash
$ go install github.com/gogf/gf/cmd/gf/v2@latest
```

结束后运行以下命令检查是否安装成功：
```bash
$ gf version
v2.8.0
Welcome to GoFrame!
Env Detail:
  Go Version: go1.22.2 windows/amd64
  GF Version(go.mod): cannot find go.mod
...
```

> 本书的开发环境是`Go 1.22.2`和`GoFrame v2.8.0`，如果您的版本和我不一致，也无需担心，`Go`和`GoFrame`都有着强大的向下兼容性。

### Github 不能访问
在国内由于网络原因，访问`Github`可能会失败，这是国内程序员必然会遇到的问题，您可以在网上找寻一个可用的`Github`镜像来解决此问题或使用其他代理工具。

## 初始化项目
---
准备好环境后，我们就可以正式初始化项目了。找好您要存放程序的目录，执行以下命令：
```bash
$ gf init star
initializing...
initialization done!
you can now run "cd star && gf run main.go" to start your journey, enjoy!
```

`star`是项目名称，代表星辰英语本的意思，您也可以取一个您喜欢的名字。接下来进入目录并运行项目。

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
因为演示使用的是`Windows`系统，所以生成的是`main.exe`文件，如果您使用的是`Mac/Linux`系统，生成的是`main`文件。

然后我们在浏览器中输入[http://127.0.0.1:8000/hello](http://127.0.0.1:8000/hello)，或者使用接口测试工具访问，看到`Hello, GoFrame!`即表示您已经成功启动了一个`GoFrame`项目。恭喜您走出了伟大编程的第一步！

> 如果您使用的编辑器是`IntelliJ IDEA`或者`GoLand`，可以安装[GoFrame Helper](https://plugins.jetbrains.com/plugin/23324-goframe-helper)插件，以提供更友善的代码提示和自动补全功能等功能。

### 升级项目
默认安装的`GoFrame`不一定是最新版本，您可以在项目目录下执行`up`命令升级：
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

看起来似乎一头雾水啊，不必担心，重要的目录都会在后面陆续用到。

然后我们把初始的示例文件全部删除，留下一个空白的环境，用作后续开发。先按`CTRL+C`终止项目运行，删除如下目录内的所有文件：
```text
api/*
internal/controller/*
```

编辑`cmd`文件，去掉不必要的代码。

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
