---
title: "文档下载-doc"
url: "https://goframe.org/docs/cli/doc"
markdown_url: "https://goframe.org/docs/cli/doc.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "开发工具"
category: "开发工具"
published: "2026-12-01"
updated: "2026-12-21"
description: "GoFrame命令行工具的文档下载命令，通过gf doc将pages.goframe.org官方文档下载到本地并启动本地HTTP服务离线阅读。支持中文、英文、中英双语，支持最新版本与历史版本快照，支持lite按语言下载与full完整下载两种形态。命令内置交互向导，可选择版本与下载源，自动探测GitHub官方与多个镜像的连通性，已下载文档会被复用，损坏的压缩包可以重新下载。"
keywords: ["GoFrame", "GoFrame框架", "gf命令行", "文档下载", "gf doc", "离线文档", "本地文档服务器", "交互式向导", "镜像加速", "代理下载", "多语言文档", "历史版本文档", "CLI工具", "GoFrame文档", "lite模式"]
---

# 文档下载-doc

`gf doc` 会把 [pages.goframe.org](https://pages.goframe.org/) 的官方文档下载到本地，并在本机启动 `HTTP` 服务预览，适合离线阅读以及在网络受限的环境中查阅文档。

命令内置交互向导：选择语言、文档版本、下载形态（`lite`/`full`）以及可达的下载源，然后下载并在 `127.0.0.1` 上提供服务。已下载的文档会被直接复用，因此重复执行很快；下载与解压过程会在失败时给出明确提示，损坏的压缩包可以重新下载。

:::info
从版本 `v2.10.7` 开始，`gf doc` 已重写并正式内置交互式下载向导、多语言/多版本离线文档与本地缓存复用能力。安装或升级 `gf` 工具请参考 [工具安装](https://goframe.org/docs/cli/install)。
:::

## 使用方式

- `gf doc`
- `gf doc [OPTION]`

不带任何参数时，向导依次询问语言、版本、下载形态和下载源，最后启动本地服务：

```text
GoFrame Docs
Project version: v2.9.2
? Documentation language  Chinese (recommended) / English / Chinese + English
? Documentation version   2.10.x (latest), ~210 MB / 2.9.x (matches project), ~184 MB / ...
? Download edition        Lite (recommended, ~210 MB) / Full (~1.7 GB, compatibility only)
Checking connectivity for gh-pages-lite-zh.zip ...
  GitHub official          0.42s
  ghfast.top               0.31s
  ...
? Download source         GitHub official (official, 0.42s) / ghfast.top (third-party, 0.31s) / Custom proxy...
? Start a local documentation server after download?  Yes
```

服务只监听 `http://127.0.0.1:8080`，打开该地址即可离线阅读。

## 交互向导

只有在没有任何显式选择、且标准输入是终端时才会进入向导。步骤依次为：

| 步骤 | 提示 | 说明 |
| --- | --- | --- |
| 1 | `Documentation language` | `Chinese (recommended)`、`English` 或 `Chinese + English`。 |
| 2 | `Documentation version` | 列出该语言的全部版本；最新版会被标记，与项目 `go.mod` 匹配的版本标记为 `(matches project)`，已知大小时一并显示。该语言只有一个版本时跳过此步。 |
| 3 | `Download edition` | `Lite`（按语言打包）或 `Full`（约 1.7 GB，仅用于兼容）。 |
| 4 | 连通性检测 | 针对解析出的分支对应的压缩包地址，并发探测 GitHub 官方与全部内置镜像，逐行打印可达源的延迟和不可达源的失败原因。 |
| 5 | `Download source` | 列出可达源（官方优先，其余按延迟排序），并附加 `Custom proxy...`。若全部不可达，直接要求输入代理前缀。 |
| 6 | `Start a local documentation server after download?` | 选 `Yes` 下载完成后启动服务，选 `No` 只下载。 |

按 `Esc` 或 `Ctrl+C` 会取消当前提示，打印 `Cancelled.` 并退出，不会改动本地缓存。

若所选语言和版本的文档已在缓存中，向导会先打印本地副本列表并询问 `Use existing local documentation?`，可选项包含每一份本地副本以及 `Download or update documentation...`。若随后选中的文档已经解压完成，还会再询问是直接启动服务、重新下载还是取消。

给定 `--lang`、`--edition`、`--doc-version`、`--proxy`、`--source` 中任意一个，或设置了 `--no-input`，或标准输入不是终端时，向导整体跳过，直接采用选项与默认值拼出的下载地址。

## 命令选项

| 选项 | 默认值 | 说明 |
| --- | --- | --- |
| `-p, --path` | 系统临时目录 | 下载根目录，文档实际存放在 `<path>/docs` 下。 |
| `-o, --port` | `8080` | 本地 `HTTP` 服务端口；服务始终只绑定 `127.0.0.1`。 |
| `-u, --update` | `false` | 清理当前所选压缩包的缓存后重新下载。 |
| `-c, --clean` | `false` | 清空整个文档缓存目录后退出。 |
| `-x, --proxy` | 无 | 下载代理前缀，例如 `https://gh-proxy.com/`。只接受单个前缀，会原样拼在 GitHub 压缩包地址之前。 |
| `-s, --source` | 无 | 以 `.zip` 结尾的自定义压缩包地址，跳过远端目录查询和所有镜像探测。 |
| `-l, --lang` | `zh` | 文档语言：`zh`、`en` 或 `both`。 |
| `-e, --edition` | `lite` | 下载形态：`lite` 或 `full`。 |
| `-V, --doc-version` | `auto` | 文档版本：`auto`、`latest`，或 `2.9.x` 这类具体标识。 |
| `-L, --list` | `false` | 打印可用文档清单后退出。 |
| `--no-serve` | `false` | 只下载，不启动 `HTTP` 服务。 |
| `--no-input` | `false` | 关闭所有交互提示。 |

`--clean`、`--update`、`--list`、`--no-serve`、`--no-input` 属于一次性开关，不参与交互流程，也不能和向导选择混用。

常规选项同样支持配置文件方式，写入项目根目录的 `hack/config.yaml` 即可：

```yaml
gfcli:
  doc:
    lang: zh
    edition: lite
    port: 9000
```

## 版本与形态

`--doc-version auto`（默认）会读取当前目录 `go.mod` 中的 `github.com/gogf/gf/v2` 版本，把 `v2.9.2` 折算为 `2.9.x`，存在对应文档时使用该版本；若项目版本没有匹配的文档，或找不到 `go.mod`，则使用最新文档并打印提示。

`latest` 指向当前最新文档版本 `2.10.x`。`2.9.x`、`2.8.x`、`1.16.x` 等具体标识选择固定的历史快照。组合不可用时命令直接报错，不会静默回退。

下载形态：

- `lite` 只下载单一语言、单一版本的压缩包，是推荐的形态，也是唯一支持 `--lang both` 的形态。
- `full` 下载 [gogf/gf-site](https://github.com/gogf/gf-site) 的完整 `gh-pages` 分支，约 1.7 GB，仅用于兼容场景；它固定同时包含中英文，会忽略 `--lang` 和 `--doc-version`，并在设置了这两项时打印提示。

`--lang both` 只有最新版本可用。历史版本只发布了 `zh` 和 `en` 快照，因此 `both` 搭配 `2.9.x` 会失败：

```text
language "both" only supports the latest documentation version, got "2.9.x"
```

可用清单在运行时按以下顺序获取：GitHub REST 分支接口（5 秒超时，可通过 `GITHUB_TOKEN` 或 `GH_TOKEN` 提高限额）、`git ls-remote`（10 秒超时），最后是编译进二进制的内置清单。因此新发布的版本无需升级 `gf` 就能被发现，GitHub 不可达时命令也仍可工作。

`gf doc -L` 输出解析后的清单，最新版本带 `*`，并以完整版收尾：

```text
$ gf doc -L
Documentation catalog source: git ls-remote
LANGUAGE  VERSION  BRANCH                   EDITION  SIZE
zh        2.10.x*  gh-pages-lite-zh         lite     ~210 MB
zh        2.9.x    gh-pages-lite-zh-2.9.x   lite     ~184 MB
zh        2.8.x    gh-pages-lite-zh-2.8.x   lite     ~182 MB
...
zh        1.16.x   gh-pages-lite-zh-1.16.x  lite     ~98 MB
en        2.10.x*  gh-pages-lite-en         lite     ~261 MB
en        2.9.x    gh-pages-lite-en-2.9.x   lite     ~181 MB
both      2.10.x*  gh-pages-lite            lite     ~472 MB
both      -        gh-pages                 full     ~1.7 GB
```

## 下载源与镜像

默认从 GitHub 直接下载。在网络受限的环境中，向导会先探测内置镜像，只展示可达的源：

`GitHub official`、`gh-proxy.com`、`ghfast.top`、`gh-proxy.org`、`gh.monlor.com`、`ghproxy.imciel.com`、`ghproxy.cn`、`cors.isteed.cc`、`ghproxy.net`、`mirror.ghproxy.com`、`hub.gitmirror.com`、`ghproxy.homeboyc.cn`、`github.akams.cn`。

每个探测都会针对真实的压缩包地址发起 `HEAD` 请求（镜像拒绝 `HEAD` 时回退到 `GET`），单个探测 4 秒超时。探测并发执行，可达源排在前面，官方源始终优先于第三方镜像，其余按延迟排序。

向导之外不会做探测：需要走某个镜像时用 `--proxy https://ghfast.top/`，需要完全自定义地址时用 `--source https://example.com/docs.zip`（必须是绝对 `http(s)` 地址）。两者互斥，且 `--source` 不能与 `--list` 同时使用。

## 缓存与下载

缓存根目录是 `<path>/docs`，默认为 `<系统临时目录>/goframe/docs`：

```text
<root>/
  lite/
    zh/
      2.10.x/
        gf-site-gh-pages-lite-zh.zip
        gf-site-gh-pages-lite-zh/        # 解压后的站点，入口文件为 index.html
    en/
      2.9.x/
        ...
  gf-site-gh-pages/                      # full 形态
```

命令在发起任何网络请求之前，会检查缓存中是否已有解压完成的 `index.html`，命中则直接复用，因此重复执行会立即启动服务。`--update` 只删除当前选中的压缩包（`full` 形态则删除其压缩包和目录）后重新下载；`--clean` 删除整个缓存根目录。

下载先写入 `<archive>.part`，传输完成后才重命名为 `<archive>.zip`，因此中途失败的传输不会被当作完整压缩包解压。中断的下载不会续传，重新执行命令会从头下载。

终端中会显示交互式进度条；输出被重定向时，改为每 5 秒或每 10% 打印一行进度。

压缩包先解压到 `.staging-<branch>` 临时目录，再原子移动到最终位置，因此解压中断不会留下内容残缺的文档目录。解压失败按压缩包损坏处理：交互模式下询问是否重新下载一次，非交互模式下直接失败并提示执行 `gf doc --update`。

## 本地服务

下载成功后，命令在 `127.0.0.1:<port>` 上提供解压后的站点：

```text
Access address http://127.0.0.1:8080 in /tmp/goframe/docs/lite/zh/2.10.x/gf-site-gh-pages-lite-zh
```

静态站点使用无扩展名路径，因此服务会预先索引目录下所有 `*.html` 页面，把 `/docs/cli` 映射到 `docs/cli.html`，未命中时再交给文件服务处理。服务只接受本机回环连接；如果只需要落在磁盘上的文档，用 `--no-serve`。

## 使用示例

```shell
# 交互式：选择语言、版本、形态和镜像
gf doc

# 中文最新版，只下载不启动服务，指定目录
gf doc -l zh -V latest --no-serve -p /data/docs

# 与项目 go.mod 匹配的英文文档，走镜像，端口 9000
gf doc -l en -x https://ghfast.top/ -o 9000

# 中英双语最新版
gf doc -l both

# 固定的中文 2.9.x 快照
gf doc -l zh -V 2.9.x

# 兼容用的完整版（同时包含中英文，忽略 -l 与 -V）
gf doc -e full --no-serve

# 受限网络下使用自定义压缩包
gf doc -s https://example.com/gf-site-gh-pages-lite-zh.zip

# 刷新当前所选文档
gf doc -l zh -u

# 只查看可用清单
gf doc -L

# 清空全部缓存
gf doc -c
```

## 常见问题

- **清单回退到内置版本。** GitHub API 被限流或阻断，且 `git ls-remote` 也失败。可设置 `GITHUB_TOKEN` 提高接口限额；下载本身仍可通过镜像完成。
- **所有下载源都不可达。** 当前网络无法访问 GitHub 及内置镜像。在向导中填写自定义代理，或用 `--source` 指定内网压缩包地址。
- **报错 `language "both" only supports the latest documentation version`。** 历史版本没有发布双语压缩包，改用 `zh` 或 `en`。
- **报错 `documentation for language "en" version "2.8.x" is not available`。** `2.9.x` 之前只有中文快照，请从 `gf doc -L` 中选择存在的版本。
- **端口被占用。** 通过 `-o` 换一个端口。
- **压缩包反复解压失败。** 执行 `gf doc --update` 丢弃缓存重新下载。
