---
title: "大仓模式脚手架 (Mono-Repo)"
url: "https://goframe.org/quick/scaffold-mono"
markdown_url: "https://goframe.org/quick/scaffold-mono.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "项目脚手架"
category: "项目脚手架"
published: "2026-12-18"
updated: "2026-12-18"
description: "介绍如何使用 GoFrame 官方大仓模式脚手架（template-mono）与 gf init -m / -a 命令快速搭建多服务 Mono-Repo 工程。内容涵盖大仓目录结构、api-template、svc-template、job-template 与共享 utility 模块说明，以及新增子应用、独立管理各子服务 hack/config.yaml 与 manifest/、代码生成和容器化构建的完整工作流。"
keywords: ["GoFrame", "Mono-Repo", "大仓模式", "项目脚手架", "template-mono", "template-mono-app", "gf init", "微服务", "多服务开发", "api-template", "svc-template", "job-template", "hack/config.yaml", "manifest", "Kustomize", "Docker", "Makefile"]
---

# 大仓模式脚手架 (Mono-Repo)

## 概述

前面章节介绍的脚手架默认基于**单仓模式（Single-Repo，`template-single`）**，适合独立的单体应用或服务。当业务逐渐演进为多个协作紧密的 `HTTP API`、后端微服务与定时任务时，采用**大仓模式（Mono-Repo）**可以让所有服务共享同一个 `Go Module` 与依赖版本，复用根目录公共工具包，同时借助 Go 语言的 `internal` 可见性机制严格隔离各服务内部实现。

`GoFrame CLI` 在二进制中直接内置了 `template-mono`（大仓工程模板）与 `template-mono-app`（大仓子应用模板）两套脚手架，无需联网即可快速初始化。关于大仓模式的架构治理原则与团队协作规范，可结合阅读 [微服务大仓管理模式](https://goframe.org/docs/design/project-mono-repo)。

## 初始化大仓项目 (`gf init -m`)

执行以下命令创建一个名为 `my-mono` 的大仓工程：

```bash
gf init my-mono -m
```

常用的组合参数包括：

```bash
# 创建大仓并自动将 GoFrame 依赖升级到最新版本
gf init my-mono -m -u

# 创建大仓并自定义 go.mod 中的模块路径
gf init my-mono -m -g "github.com/myorg/my-mono"
```

也可以直接运行 `gf init`（不带参数）进入交互式引导界面，依次选择 `[1] Built-in template` -> `[2] Mono-repo project`，按提示填写项目名、模块路径及是否更新依赖。

### 大仓目录结构

执行完成后，生成的 `template-mono` 工程结构如下：

```text
my-mono/
├── Makefile                    # 根目录统一入口，引入 hack/hack-cli.mk
├── README.MD
├── go.mod                      # 全仓唯一的 Go Module 与依赖版本声明
├── go.sum
├── hack/
│   ├── hack-cli.mk             # gf CLI 自动检测与升级目标
│   └── hack.mk                 # 全仓复用的 build / dao / ctrl / service / pb / image / deploy 规则
├── utility/                    # 跨服务共享的公共工具包
└── app/
    ├── api-template/           # 对外 HTTP API 服务模板（默认 :8000）
    │   ├── Makefile
    │   ├── main.go
    │   ├── api/hello/v1/
    │   ├── hack/config.yaml
    │   ├── internal/{cmd,consts,controller,dao,model,service}/
    │   ├── manifest/{config,deploy,docker,i18n}/
    │   └── resource/{public,template}/
    ├── svc-template/           # 后端内部服务模板（默认 :8199，预置 protobuf 与 sql）
    │   ├── Makefile
    │   ├── main.go
    │   ├── api/echo/v1/
    │   ├── hack/config.yaml
    │   ├── internal/{cmd,consts,controller,dao,model,service}/
    │   ├── manifest/{config,deploy,docker,i18n,protobuf,sql}/
    │   └── resource/
    └── job-template/           # 后台定时/常驻任务模板
        ├── Makefile
        ├── main.go
        ├── hack/config.yaml
        ├── internal/{cmd,consts,dao,model,service}/
        └── manifest/{config,deploy,docker}/
```

## 内置模块与子服务模板说明

| 目录 | 定位与职责 | 默认能力 |
| --- | --- | --- |
| `app/api-template` | 对外 `HTTP API` / 网关服务模板 | 通过 `g.Server()` 监听 `:8000`，注册 `GET /hello` 规范路由，开启 `/api.json` 与 `/swagger` 接口文档，包含 `resource/` 静态与模板资源目录 |
| `app/svc-template` | 后端内部业务服务 / 微服务底座 | 通过 `g.Server()` 监听 `:8199`，提供 `GET /echo/say` 示例接口，预置 `manifest/protobuf/` 与 `manifest/sql/user.sql`，可直接结合 `gf gen pb` 与 `contrib/rpc/grpcx` 演进为 `gRPC` 微服务 |
| `app/job-template` | 后台定时调度与常驻任务服务 | 无对外 `api/` 目录；使用 `gcron.Add` 注册定时任务，并通过 `gproc.AddSigHandlerShutdown` 与 `g.Listen()` 监听优雅停机信号 |
| `utility/` | 全仓公共基础工具库 | 存放多个子服务复用的通用工具或公共封装，要求严格保持接口向后兼容 |
| `hack/` | 全仓共享工程化脚本 | 提供 `make build`、`make dao`、`make ctrl`、`make service`、`make enums`、`make pb`、`make pbentity`、`make image`、`make deploy` 等标准化规则 |

:::tip 裁剪示例模板
`api-template`、`svc-template` 和 `job-template` 是官方提供的三类典型参考模板。熟悉各自结构后，可以直接按业务重命名，或者在创建自己的子服务后删除不再需要的示例目录。
:::

## 在大仓中新增子应用 (`gf init -a`)

当需要在已有大仓中新增一个子服务（例如 `app/my-svc`）时，在大仓根目录下执行：

```bash
cd my-mono
gf init app/my-svc -a
```

或者先进入 `app/` 目录后再执行：

```bash
cd my-mono/app
gf init my-svc -a
```

`-a`（`--monoApp`）选项会使用内置的 `template-mono-app` 模板完成以下自动化处理：

1. **共享大仓 `go.mod`**：不在子应用目录生成独立的 `go.mod`，所有子服务共用大仓根目录的依赖声明与版本锁定。
2. **自动推导并重写导入路径**：自动读取大仓根目录 `go.mod` 的模块名，通过相对路径推导出子应用的完整包路径（如 `my-mono/app/my-svc`），并替换子应用内所有 `.go` 文件的 `import` 路径（例如 `my-mono/app/my-svc/internal/cmd`）。
3. **生成完整的独立工程结构**：自动包含子服务专属的 `main.go`、`api/`、`internal/`、`hack/config.yaml`、`manifest/config/config.yaml`、`manifest/docker/`、`manifest/deploy/kustomize/`、`manifest/protobuf/`、`resource/`、`utility/` 以及 `Makefile`。

:::info 新增子应用后的建议调整
1. 修改 `app/my-svc/manifest/config/config.yaml` 中的 `server.address`（如改为 `:8001`），避免本地同时启动多个服务时与默认的 `:8000` 端口冲突。
2. 修改 `app/my-svc/Makefile` 中的 `DEPLOY_NAME` 与 `DOCKER_NAME` 为实际服务名称（如 `my-svc`）；如果希望统一复用大仓根目录的构建规则，可将 `Makefile` 中的 `include ./hack/...` 改为 `include ../../hack/hack-cli.mk` 与 `include ../../hack/hack.mk` 并清理子目录内冗余的 `hack/*.mk`。
:::

## 子服务独立运行、配置与构建工作流

大仓模式下，**代码仓库与依赖管理在根目录统一维护，而运行、配置、代码生成与容器化部署则在各自子服务目录下独立进行**。

### 1. 独立启动任意子服务

进入目标子服务目录执行 `gf run main.go`（或 `go run main.go`）：

```bash
# 启动 HTTP API 示例服务（http://127.0.0.1:8000/hello）
cd my-mono/app/api-template && gf run main.go

# 启动后端服务示例（http://127.0.0.1:8199/echo/say?content=hi）
cd my-mono/app/svc-template && gf run main.go

# 启动后台定时任务示例
cd my-mono/app/job-template && gf run main.go
```

### 2. 独立管理 `hack/config.yaml` 与 `manifest/`

每个子服务都维护自己独立的开发配置与交付清单，互不干扰：

- **`app/<service>/hack/config.yaml`**：仅供本地开发和 CI 阶段 `gf CLI` 使用，配置当前子服务专属的数据库代码生成连接（`gfcli.gen.dao`）以及 Docker 镜像构建参数与镜像仓库前缀（`gfcli.docker`）：

  ```yaml
  gfcli:
    gen:
      dao:
        - link: "mysql:root:12345678@tcp(127.0.0.1:3306)/my_svc_db"
          descriptionTag: true

    docker:
      build: "-a amd64 -s linux -p temp -ew"
      tagPrefixes:
        - my.image.pub/my-mono
  ```

- **`app/<service>/manifest/config/config.yaml`**：管理当前子服务运行时的监听地址、日志级别、数据库连接等配置。
- **`app/<service>/manifest/docker/` 与 `manifest/deploy/kustomize/`**：分别维护当前子服务的 `Dockerfile`、`docker.sh` 以及 `Kubernetes` `Kustomize`（`base/` 与 `overlays/develop/`）部署编排清单。

### 3. 子服务目录内执行代码生成与交付

所有 `make` 与 `gf gen` 命令均应在**目标子服务目录**下执行，以确保配置和产物精准落到对应服务中：

```bash
cd my-mono/app/my-svc

# 代码生成
make dao        # 等价于 gf gen dao（读取当前子服务的 hack/config.yaml）
make ctrl       # 等价于 gf gen ctrl（解析当前子服务的 api/）
make service    # 等价于 gf gen service（解析当前子服务的 internal/logic/）
make pb         # 等价于 gf gen pb（编译当前子服务的 manifest/protobuf/）

# 编译与容器化部署
make build              # 编译当前子服务二进制
make image TAG=v1.0.0   # 构建当前子服务 Docker 镜像
make image.push         # 构建并推送镜像至配置的镜像仓库
make deploy TAG=develop # 基于 Kustomize 部署至当前 Kubernetes 集群
```

### 4. 服务间协作与依赖升级

- **严格通过 `api/` 暴露契约**：大仓内其他服务可以直接 `import` 目标服务的 `api/` 包（例如 `my-mono/app/svc-template/api/echo/v1`）复用请求/响应结构定义，而目标服务的 `internal/` 业务逻辑在 Go 编译期即对外不可见。
- **扩展为 `gRPC` 微服务**：若 `app/my-svc` 需要提供 `gRPC` 接口，将 `.proto` 文件放入 `app/my-svc/manifest/protobuf/`，在子服务目录运行 `make pb` 生成契约代码，并结合 `github.com/gogf/gf/contrib/rpc/grpcx/v2` 注册启动 `gRPC` 服务即可。
- **全仓统一升级框架版本**：在大仓根目录执行一次升级命令即可让所有子服务同步升级到最新 `GoFrame` 版本：

  ```bash
  cd my-mono
  gf up -a
  ```

## 下一步学习

- 深入了解大仓协作规范与治理策略：[微服务大仓管理模式](https://goframe.org/docs/design/project-mono-repo)
- 查看 `gf init` 全部参数（含远程模板与交互模式）：[项目创建-init](https://goframe.org/docs/cli/init)
- 构建基于 `grpcx` 的微服务：[微服务开发](https://goframe.org/docs/micro-service)
- 学习标准分层接口开发流程：[接口开发](https://goframe.org/quick/scaffold-api)
