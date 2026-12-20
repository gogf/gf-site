---
title: "镜像编译-docker"
url: "https://goframe.org/docs/cli/docker"
markdown_url: "https://goframe.org/docs/cli/docker.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "开发工具"
category: "开发工具"
published: "2024-10-21"
updated: "2026-12-18"
description: "GoFrame CLI 工具提供的 gf docker 命令用于将 GoFrame 项目打包为 Docker 镜像并支持自动推送至单个或多个镜像仓库。自 v2.5 版本起默认不执行二进制编译（仅在显式配置 -b/--build 且入口文件非空时触发 gf build），默认使用 manifest/docker/Dockerfile 构建镜像，并在存在 manifest/docker/docker.sh 时于构建前自动执行前置脚本；支持通过命令行参数或 hack/config.yaml 中的 gfcli.docker 节点灵活配置。"
keywords: ["GoFrame", "GoFrame框架", "Docker镜像编译", "gf docker", "Makefile构建", "二进制构建", "gf build", "Dockerfile", "docker.sh", "多仓库推送", "tagPrefixes", "tagName", "自动推送", "hack/config.yaml", "gfcli.docker"]
---

# 镜像编译-docker

:::tip
从 `v2.5` 版本开始，为提高命令解耦性，`gf docker` 默认**不再自动执行**二进制编译（`-b`/`--build` 默认值为空字符串）。推荐使用 `Makefile` 构建脚本组合 `gf build`、`gf gen enums`、`gf docker` 等命令（官方项目模板已内置 `make build`、`make enums`、`make docker`），流程更清晰且易于维护。
:::

## 使用方式

```text
$ gf docker -h
USAGE
    gf docker [MAIN] [OPTION]

ARGUMENT
    MAIN    main file path for "gf build", it's "main.go" in default. empty string for no binary build

OPTION
    -f, --file           file path of the Dockerfile. it's "manifest/docker/Dockerfile" in default
    -s, --shell          path of the shell file which is executed before docker build
    -b, --build          binary build options before docker image build, it's "-a amd64 -s linux" in default
    -t, --tag            full tag for this docker, pattern like "xxx.xxx.xxx/image:tag"
    -tn, --tagName       tag name for this docker, pattern like "image:tag". this option is required with TagPrefixes
    -tp, --tagPrefixes   tag prefixes for this docker, which are used for docker push. this option is required with
                         TagName
    -p, --push           auto push the docker image to docker registry if "-t" option passed
    -e, --extra          extra build options passed to "docker image"
    -h, --help           more information about this command

EXAMPLE
    gf docker
    gf docker -t hub.docker.com/john/image:tag
    gf docker -p -t hub.docker.com/john/image:tag
    gf docker main.go
    gf docker main.go -t hub.docker.com/john/image:tag
    gf docker main.go -t hub.docker.com/john/image:tag
    gf docker main.go -p -t hub.docker.com/john/image:tag
    gf docker main.go -p -tp ["hub.docker.com/john","hub.docker.com/smith"] -tn image:tag

DESCRIPTION
    The "docker" command builds the GF project to a docker images.
    It runs "gf build" firstly to compile the project to binary file.
    It then runs "docker build" command automatically to generate the docker image.
    You should have docker installed, and there must be a Dockerfile in the root of the project.
```

### 执行流程与前提条件

`gf docker` 实际按以下顺序执行：

1. **可选执行二进制编译**：仅当 `MAIN` 非空（默认 `main.go`）**且**显式指定了 `-b`/`--build` 时，才会先执行 `gf build <MAIN> <build> --exitWhenError` 编译二进制文件；如果未传入 `-b`/`--build`，则跳过二进制编译阶段。
2. **可选执行构建前置脚本**：检查 `-s`/`--shell` 指定的脚本文件（默认 `manifest/docker/docker.sh`）是否存在。若存在则在 `docker build` 之前自动执行其内容（在 `Windows` 系统下会自动跳过 `.sh` 后缀脚本）。
3. **执行 `docker build` 构建镜像**：基于 `-f`/`--file` 指定的 `Dockerfile`（默认 `manifest/docker/Dockerfile`）在当前工作目录 `.` 下执行镜像构建。如果配置了多个 `tagPrefixes` 与 `tagName`，先为第一个标签执行 `docker build`，再通过 `docker tag` 为其余标签打标。
4. **可选执行 `docker push` 推送镜像**：当传入 `-p`/`--push` 且镜像标签非空时，自动将生成的所有镜像标签依次推送到镜像仓库。

前提条件：

- 系统已安装 `docker` 并可在命令行中调用；
- `-f`/`--file` 指定的 `Dockerfile` 文件存在（默认路径为 `manifest/docker/Dockerfile`，而非项目根目录）。

### 参数说明

| 参数 | 短选项 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `MAIN` | - | `main.go` | 传递给 `gf build` 的入口 `Go` 文件路径；仅当同时配置了 `-b`/`--build` 时生效。 |
| `file` | `-f` | `manifest/docker/Dockerfile` | `Dockerfile` 文件路径。 |
| `shell` | `-s` | `manifest/docker/docker.sh` | 在 `docker build` 之前自动执行的前置脚本路径；文件不存在时跳过，`Windows` 平台会自动跳过 `.sh` 脚本。 |
| `build` | `-b` | 空字符串 `""` | 镜像构建前传递给 `gf build` 的编译选项。默认值为空，即**默认不执行二进制编译**；仅显式设置（例如 `"-a amd64 -s linux -p ./temp"`）时才会执行 `gf build`（工具会自动追加 `--exitWhenError`）。 |
| `tag` | `-t` | 空 | 单个完整的镜像标签，格式如 `hub.docker.com/john/image:tag`。 |
| `tagName` | `-tn` | 空 | 镜像名称与标签后缀，格式如 `image:tag`。**必须与 `tagPrefixes` 成对使用**（源码校验规则 `required-with:TagPrefixes`），单独传入 `-tn` 会触发校验报错。 |
| `tagPrefixes` | `-tp` | 空 | 镜像仓库前缀列表（数组），用于同时构建/推送多个镜像仓库。**必须与 `tagName` 成对使用**（源码校验规则 `required-with:TagName`）。 |
| `push` | `-p` | `false` | 构建完成后是否自动执行 `docker push` 推送已打标的镜像。 |
| `extra` | `-e` | 空 | 额外传递给 `docker build` 命令的参数（例如 `"--platform linux/amd64 --no-cache"`）。 |

:::note
`gf docker -h` 中 `-b` 的提示文案与 `DESCRIPTION` 保留了早期版本描述，实际行为以上方参数表与执行流程为准：默认 `-b` 为空不执行 `gf build`，默认 `-f` 为 `manifest/docker/Dockerfile`，默认 `-s` 为 `manifest/docker/docker.sh`。
:::

## 使用示例

### 构建并推送单个镜像标签

单标签场景请使用 `-t`/`--tag`（不要单独使用 `-tn`）：

```bash
# 仅基于 manifest/docker/Dockerfile 构建并推送镜像（默认不执行 gf build）
gf docker -p -t loads/gf-demos:test

# 先通过 gf build 交叉编译 Linux 二进制，再构建并推送镜像
gf docker main.go -b "-a amd64 -s linux -p ./bin" -p -t loads/gf-demos:test
```

执行输出示例：

```text
$ gf docker main.go -b "-a amd64 -s linux -p ./bin" -p -t loads/gf-demos:test
2026-01-15 10:47:28.207 start building...
2026-01-15 10:47:28.207 go build -o ./bin/linux_amd64/main main.go
2026-01-15 10:47:35.894 done!
Sending build context to Docker daemon  37.63MB
Step 1/8 : FROM loads/alpine:3.8
 ---> f9fb622e6db2
Step 2/8 : ENV WORKDIR /app
 ---> Using cache
 ---> 3e7129c087c9
Step 3/8 : ADD ./bin/linux_amd64/main $WORKDIR/main
 ---> 3661a9dea494
Step 4/8 : RUN chmod +x $WORKDIR/main
 ---> Running in 1d49d5d91080
Removing intermediate container 1d49d5d91080
 ---> a03ee04e3380
...
Successfully built fbbc05842901
Successfully tagged loads/gf-demos:test
The push refers to repository [docker.io/loads/gf-demos]
b4025b95a79f: Preparing
...
```

### 推送到多个镜像仓库

结合 `-tp`/`--tagPrefixes` 与 `-tn`/`--tagName` 一次构建并推送到多个镜像仓库：

```bash
gf docker -p -tp '["hub.docker.com/john","ccr.ccs.tencentyun.com/john"]' -tn my-app:v1.0.0
```

## 配置文件示例

推荐在 `hack/config.yaml` 中通过 `gfcli.docker` 节点统一维护镜像构建参数：

```yaml
gfcli:
  docker:
    build: "-a amd64 -s linux -p temp"
    file: "manifest/docker/Dockerfile"
    shell: "manifest/docker/docker.sh"
    tagPrefixes:
      - ccr.ccs.tencentyun.com/my-namespace
      - hkccr.ccs.tencentyun.com/my-namespace
```

在配置文件中预置 `tagPrefixes` 后，日常发布只需传入 `-tn` 与 `-p` 即可构建并推送至全部仓库：

```bash
gf docker -p -tn my-app:v1.0.0
```
