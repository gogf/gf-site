---
slug: '/docs/cli/doc'
title: '离线文档-doc'
sidebar_position: 13
hide_title: true
keywords: [GoFrame, GoFrame框架, gf doc, 离线文档, 本地文档, 文档服务, HTTP静态服务, CLI工具, gh-pages, gf-site, 下载代理, 镜像加速, hack/config.yaml, gfcli.doc, 弱网环境]
description: 'GoFrame CLI 工具提供的 gf doc 命令能够自动从 GitHub 下载 gogf/gf-site 仓库 gh-pages 分支的官方静态文档压缩包并在本地解压，随后启动本地 HTTP 静态文件服务（默认地址 http://127.0.0.1:8080）。开发者可通过命令行选项或 hack/config.yaml 中的 gfcli.doc 配置节点自定义存储目录、监听端口、GitHub 下载代理前缀，以及更新或清理本地缓存文档，方便在离线或弱网环境下查阅 GoFrame 官方文档。'
---

## 命令概述

`gf doc` 命令用于在本地快速部署并运行 `GoFrame` 官方离线文档站点，方便开发者在**离线环境**、**内网开发**或**弱网环境**下流畅查阅文档。

执行 `gf doc` 时，命令会自动完成以下流程：

1. 检查本地缓存目录是否已存在解压后的文档目录（`gf-site-gh-pages`）；若已存在，则直接跳过下载与解压。
2. 若尚未缓存，则从 `GitHub` 下载 `gogf/gf-site` 仓库 `gh-pages` 分支的静态站点压缩包（`https://github.com/gogf/gf-site/archive/refs/heads/gh-pages.zip`）并解压至本地目录。
3. 启动内置 `HTTP` 静态文件服务，默认监听 `8080` 端口，浏览器访问 `http://127.0.0.1:8080` 即可离线浏览完整文档。

## 使用方式

```text
$ gf doc -h
USAGE
    gf doc [OPTION]

OPTION
    -p, --path     download docs directory path, default is "%temp%/goframe"
    -o, --port     http server port, default is 8080
    -u, --update   clean docs directory and update docs
    -c, --clean    clean docs directory
    -x, --proxy    proxy for download, such as https://hub.gitmirror.com/;https://ghproxy.com/;https://ghproxy.net/;https://ghps.cc/
    -h, --help     more information about this command
```

## 选项说明

`gf doc` 支持以下全部命令行参数：

| 选项 | 短选项 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `--path` | `-p` | 系统临时目录下的 `goframe/docs` | 离线文档的下载与存储根目录。未指定时使用系统临时目录（`gfile.Temp("goframe/docs")`）；指定 `<path>` 时，实际存储路径为 `<path>/docs`，解压后的站点位于 `<path>/docs/gf-site-gh-pages`。 |
| `--port` | `-o` | `8080` | 本地 `HTTP` 静态服务的监听端口，服务地址为 `http://127.0.0.1:<port>`。 |
| `--update` | `-u` | `false` | 清理旧的本地文档缓存目录，重新下载并解压最新文档后启动服务。 |
| `--clean` | `-c` | `false` | 仅清理本地已下载的文档缓存目录并立即退出，不会触发下载或启动 `HTTP` 服务。 |
| `--proxy` | `-x` | 空 | `GitHub` 下载镜像代理前缀，会直接拼接在下载 `URL` 前方（`proxy + DocURL`），例如 `https://ghproxy.net/`。 |

:::tip 布尔选项传参说明
在 `GoFrame v2.10.6` 中，`--update`（`-u`）与 `--clean`（`-c`）未标记为无值开关选项，建议通过显式赋值方式传入，例如 `-u=true` / `--update=true`、`-c=true` / `--clean=true`，或在配置文件中设置为 `true`。
:::

:::note 关于 `--proxy` 镜像代理前缀
`--proxy` 采用直接字符串拼接的方式构造最终下载地址：

```text
最终下载地址 = <proxy> + "https://github.com/gogf/gf-site/archive/refs/heads/gh-pages.zip"
```

因此代理地址末尾通常需要携带斜杠 `/`（例如 `https://ghproxy.net/`）。公共镜像站的可用性可能随时间变化，请根据实际网络环境选择可用镜像地址。
:::

## 配置文件支持

`gf doc` 绑定了配置节点 `gfcli.doc`，支持在项目配置 `hack/config.yaml`（或框架默认配置文件）中持久化常用参数（如自定义文档存放路径、固定端口与代理前缀），命令行参数优先级高于配置文件。

配置示例（`hack/config.yaml`）：

```yaml
gfcli:
  doc:
    path:   "/data/goframe"
    port:   8090
    proxy:  "https://ghproxy.net/"
    update: false
    clean:  false
```

配置完成后，直接执行 `gf doc` 即可按配置文件中的目录、端口和代理启动本地文档服务。

## 使用示例

### 1. 默认启动本地离线文档

```bash
gf doc
```

首次执行终端输出示例：

```text
Directory where the document is downloaded: /tmp/goframe/docs
File does not exist, start downloading: https://github.com/gogf/gf-site/archive/refs/heads/gh-pages.zip
Download successful, time-consuming: 12.345s
Start unzipping the file...
Download and unzip successful
Access address http://127.0.0.1:8080 in /tmp/goframe/docs/gf-site-gh-pages
```

后续再次执行 `gf doc` 时，如果本地已存在解压目录，会直接复用缓存并瞬时启动服务：

```text
Directory where the document is downloaded: /tmp/goframe/docs
Document already exists, no need to download and unzip
Access address http://127.0.0.1:8080 in /tmp/goframe/docs/gf-site-gh-pages
```

### 2. 指定存储路径、端口与下载代理

```bash
# 指定将文档缓存到 ./local-docs（实际目录为 ./local-docs/docs），使用 9090 端口并通过代理下载
gf doc -p ./local-docs -o 9090 -x https://ghproxy.net/
```

### 3. 更新本地离线文档

```bash
# 清理旧文档目录并重新拉取最新版 gh-pages 文档后启动服务
gf doc -u=true
```

### 4. 仅清理本地文档缓存

```bash
# 清理默认缓存目录后直接退出
gf doc -c=true

# 清理自定义路径下的缓存目录（清理 ./local-docs/docs）
gf doc -p ./local-docs -c=true
```

:::info 解压失败自动清理机制
如果下载的压缩包因网络中断而不完整导致解压失败，`gf doc` 会自动删除损坏的 `.zip` 文件，以便下次执行时重新完整下载。
:::

## 相关文档

- [开发工具](./开发工具.md)
- [配置管理](../核心组件/配置管理/配置管理.md)
