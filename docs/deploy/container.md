---
title: "容器部署"
url: "https://goframe.org/docs/deploy/container"
markdown_url: "https://goframe.org/docs/deploy/container.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "项目部署"
category: "项目部署"
published: "2024-10-21"
updated: "2026-12-18"
description: "详细介绍 GoFrame 应用的 Docker 容器化部署最佳实践，涵盖 go build 与 gf build 静态交叉编译、基于官方活跃多架构镜像（alpine:3.20 / debian:bookworm-slim）编写生产级 Dockerfile、使用 gf docker 与脚手架内置 Makefile（make build / make image / make image.push / make deploy）配合 Kustomize 完成标准化构建发布，以及配置中心分离（apollo、consul、kubecm、nacos、polaris）与容器运行运维说明。"
keywords: ["容器部署", "GoFrame", "GoFrame框架", "Docker", "Golang", "交叉编译", "静态编译", "gf build", "gf docker", "Makefile", "Alpine", "Debian", "Dockerfile", "Kustomize", "Kubernetes", "配置中心", "镜像分发"]
---

# 容器部署

容器部署即使用 `Docker` 容器化方式打包和运行 `GoFrame` 应用程序，这是云原生时代最流行、也是最推荐的生产部署方式。

> 以下示例以 `GoFrame v2` 标准项目脚手架为例，可执行文件默认命名为 `main`。

## 1. 编译程序

跨平台静态交叉编译是 `Go` 语言的核心优势之一，能够直接在本地或 `CI` 环境中编译出无外部动态库依赖的目标平台可执行文件。

### 方式一：使用原生 `go build`

使用以下指令静态编译 `Linux amd64`（或将 `GOARCH` 改为 `arm64` 编译 `ARM64` 架构）可执行文件：

```bash
CGO_ENABLED=0 GOOS=linux GOARCH=amd64 go build -o ./temp/linux_amd64/main main.go
```

生成的 `./temp/linux_amd64/main` 即可直接运行于 `Linux amd64` 容器环境中。

### 方式二：使用 `gf build`（推荐）

`GoFrame CLI` 提供的 `gf build` 是对 `go build` 的工程化封装，默认关闭 `CGO`，支持多平台多架构一键编译、自动注入构建元信息（`Go` 版本、`GoFrame` 版本、`Git Commit`、构建时间等，可通过 `gbuild` 组件读取）、支持 `--ps` 资源打包，并自动读取 `hack/config.yaml` 中的 `gfcli.build` 配置。

```bash
# 编译 Linux amd64 可执行文件到 ./temp/linux_amd64/main
gf build main.go -a amd64 -s linux -n main -p ./temp

# 或直接读取 hack/config.yaml 中的 gfcli.build 配置执行编译
gf build -ew
```

详细用法请参考 [交叉编译-build](https://goframe.org/docs/cli/build)。

## 2. 构建镜像

将静态编译后的可执行文件打包为 `Docker` 镜像即可用于分发和部署。基础运行镜像推荐使用官方持续维护且原生支持 `amd64`/`arm64` 多架构的镜像：

- **`alpine:3.20`**（推荐）：体积小巧，打包后的 `GoFrame` 应用镜像通常约 `20MB ~ 40MB`。如果应用需要发起外部 `HTTPS` 请求或依赖本地时区，建议在构建阶段安装 `ca-certificates` 与 `tzdata`。
- **`debian:bookworm-slim`**：当项目启用了 `CGO`、需要完整 `glibc` 兼容性或更丰富的系统排查工具时可选用。

:::warning
早期文档与历史模板中曾使用的 `loads/alpine:3.8` 对应的 `Alpine 3.8` 已于 2020 年停止安全维护（EOL）且缺乏现代 `arm64` 多架构支持，请勿在生产环境中继续使用，统一迁移至官方维护的 `alpine:3.20` 或 `debian:bookworm-slim` 等基础镜像。
:::

### 参考 `Dockerfile`

在 `GoFrame v2` 标准脚手架中，`Dockerfile` 默认位于 `manifest/docker/Dockerfile`，参考内容如下：

```dockerfile
FROM alpine:3.20

LABEL maintainer="john@goframe.org"

###############################################################################
#                                INSTALLATION
###############################################################################

# 安装基础根证书与时区数据（按需保留）
RUN apk add --no-cache ca-certificates tzdata

ENV TZ=Asia/Shanghai
ENV WORKDIR=/app

WORKDIR $WORKDIR

# 复制应用可执行文件并赋予执行权限
COPY ./temp/linux_amd64/main $WORKDIR/main
RUN chmod +x $WORKDIR/main

# 复制静态资源与配置文件（按项目实际需要调整）
COPY resource $WORKDIR/resource
COPY manifest/config $WORKDIR/manifest/config

###############################################################################
#                                   START
###############################################################################
EXPOSE 8000
CMD ["./main"]
```

:::tip
推荐使用 exec 形式的 `CMD ["./main"]` 而非 shell 形式的 `CMD ./main`，确保 `Go` 进程作为容器的 `PID 1` 直接接收 `SIGTERM` 信号，从而正常触发 `GoFrame` 服务的优雅关闭流程。
:::

### 使用 `docker build` 手动构建

在项目根目录执行：

```bash
docker build -t main:latest -f manifest/docker/Dockerfile .
```

### 使用 `gf docker` 构建与推送（推荐）

`GoFrame CLI` 提供了 `gf docker` 命令统一编排镜像构建与多仓库推送，默认读取 `manifest/docker/Dockerfile`，若存在 `manifest/docker/docker.sh` 会在 `docker build` 之前自动执行前置脚本：

```bash
# 基于 manifest/docker/Dockerfile 构建单个镜像标签（默认不自动执行 gf build）
gf docker -t main:latest

# 先执行 gf build 交叉编译 Linux 二进制，再构建并推送镜像
gf docker main.go -b "-a amd64 -s linux -n main -p ./temp" -p -t registry.example.com/my-ns/main:v1.0.0

# 同时推送到多个镜像仓库（-tp 与 -tn 必须成对使用）
gf docker -p -tp '["registry.example.com/my-ns","ccr.ccs.tencentyun.com/my-ns"]' -tn main:v1.0.0
```

:::note
自 `GoFrame v2.5` 起，`gf docker` 的 `-b`/`--build` 选项默认值为空，即**默认不再自动执行二进制编译**；需要同步编译时请显式传入 `-b` 参数，或通过下方介绍的 `Makefile` 流水线先执行 `make build` 再执行 `make image`。更多选项与 `hack/config.yaml` 配置说明请参考 [镜像编译-docker](https://goframe.org/docs/cli/docker)。
:::

### 注意事项

在实际生产架构中，**静态文件**与**配置文件**往往不会直接打入应用镜像，而是与代码解耦独立管理：

- **前后端分离项目**：前端静态资源（如 `Vue`、`React` 构建产物）通常由 `CDN` 或 `Nginx` 托管，镜像中一般无需打包 `resource/public` 目录。
- **接入配置中心或 `Kubernetes ConfigMap`**：当项目使用远程配置管理中心时，镜像中通常无需内置生产环境的 `manifest/config` 配置文件。`GoFrame` 官方社区仓库 `contrib/config/` 目前支持的配置中心与容器编排适配器包括：**`apollo`**、**`consul`**、**`kubecm`**（`Kubernetes ConfigMap`）、**`nacos`** 与 **`polaris`**，详见 [配置管理-配置中心适配器](https://goframe.org/docs/core/gcfg-interface-adapter-contrib)。

因此，上述 `Dockerfile` 中的 `COPY resource` 与 `COPY manifest/config` 请根据项目架构按需裁剪。

## 3. 标准工程化流程（`Makefile` 与 `Kustomize`）

使用 `gf init` 创建的标准 `GoFrame v2` 项目脚手架内置了 `Makefile`（引入 `hack/hack.mk`）、`hack/config.yaml`、`manifest/docker/Dockerfile` 以及 `manifest/deploy/kustomize` 清单，提供了开箱即用的构建、打包与 `Kubernetes` 部署流水线。

### 核心 `Makefile` 目标

| 命令 | 底层动作 | 说明 |
| --- | --- | --- |
| `make build` | `gf build -ew` | 读取 `hack/config.yaml` 中的 `gfcli.build` 配置执行交叉编译，遇到错误立即退出。 |
| `make image` | `gf docker -tn ...` | 自动读取当前 `Git` Commit 短哈希作为镜像标签（也可通过 `TAG=v1.0.0` 指定），基于 `manifest/docker/Dockerfile` 构建镜像。 |
| `make image.push` | `make image PUSH=-p` | 构建镜像并自动推送至 `hack/config.yaml` 中 `gfcli.docker.tagPrefixes` 配置的镜像仓库。 |
| `make deploy` | `kustomize build` + `kubectl apply` | 渲染 `manifest/deploy/kustomize/overlays/<env>` 下的清单并部署至当前 `kubectl` 上下文集群，触发 `Deployment` 滚动更新。 |

### `hack/config.yaml` 配置示例

在 `hack/config.yaml` 中统一维护编译与镜像仓库前缀配置：

```yaml
gfcli:
  build:
    name: "main"
    arch: "amd64"
    system: "linux"
    path: "./temp"
  docker:
    file: "manifest/docker/Dockerfile"
    shell: "manifest/docker/docker.sh"
    tagPrefixes:
      - registry.example.com/my-ns
```

日常构建、推送与部署只需依次执行：

```bash
# 1. 编译 Linux 可执行文件
make build

# 2. 构建并推送镜像（自动以 Git Commit 哈希或指定 TAG 打标）
make image.push TAG=v1.0.0

# 3. 结合 Kustomize 部署至 Kubernetes（按需指定环境 overlay，如 _ENV=develop）
make deploy _ENV=develop
```

## 4. 运行镜像

本地调试或单机容器运行时，需要通过 `-p` 参数将容器内服务端口映射到宿主机（`GoFrame v2` 脚手架默认监听 `:8000` 端口）：

```bash
docker run -d --name gf-app -p 8000:8000 main:latest
```

如果需要挂载宿主机生产配置文件并通过环境变量指定配置文件名，可以按如下方式运行（详见 [配置管理-文件配置](https://goframe.org/docs/core/gcfg-file)）：

```bash
docker run -d \
  --name gf-app \
  -p 8000:8000 \
  -v /etc/gf-app/config:/app/manifest/config:ro \
  -e GF_GCFG_FILE=config.prod.yaml \
  main:latest
```

## 5. 镜像分发

构建完成的容器镜像可推送至公共或私有镜像仓库进行分发：

- **Docker Hub**：[https://hub.docker.com/](https://hub.docker.com/)
- **阿里云容器镜像服务（ACR）**：[https://www.aliyun.com/product/acr](https://www.aliyun.com/product/acr)
- **GitHub Container Registry（GHCR）**：[https://ghcr.io](https://ghcr.io)
- **企业私有仓库（Harbor）**：[https://goharbor.io/](https://goharbor.io/)

## 6. 容器编排

在企业级生产环境中，`Docker` 容器通常需要结合 `Kubernetes`（推荐，官方脚手架已内置 `manifest/deploy/kustomize` 清单目录）或 `Docker Swarm` 等容器编排平台实现弹性扩缩容、服务发现、滚动升级与健康检查。更多内容可参考以下官方资料：

- [https://kubernetes.io/](https://kubernetes.io/)
- [https://kustomize.io/](https://kustomize.io/)
- [https://docs.docker.com/engine/swarm/](https://docs.docker.com/engine/swarm/)
