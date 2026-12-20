---
title: "自动编译-run"
url: "https://goframe.org/docs/cli/run"
markdown_url: "https://goframe.org/docs/cli/run.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "开发工具"
category: "开发工具"
published: "2024-10-21"
updated: "2026-12-18"
description: "GoFrame CLI 工具提供的 gf run 命令用于以类热编译方式自动编译并运行 Go 程序。该命令默认递归监听当前工作目录中的 .go 文件变更（写入、创建、删除、重命名），自动防抖后重新编译并重启进程，退出时自动清理临时二进制文件。支持通过命令行选项或 hack/config.yaml 中的 gfcli.run 节点配置输出目录 path、编译选项 extra、进程启动参数 args、监听目录 watchPaths 以及忽略目录名 glob 模式 ignorePatterns，大幅提升本地开发调试效率。"
keywords: ["GoFrame", "GoFrame框架", "gf run", "自动编译", "热编译", "文件监听", "watchPaths", "ignorePatterns", "go build", "命令行参数", "编译运行", "配置文件", "hack/config.yaml", "gfcli.run", "本地开发", "优雅退出"]
---

# 自动编译-run

## 注意事项

由于 `Go` 语言本身不支持真正的热编译特性，每次代码变更后通常都需要手动停止、重新编译并运行程序。`gf run` 命令提供了自动编译运行能力：当监听目录下的 `.go` 文件发生变更时，命令会自动重新编译当前程序，停止旧进程并启动新进程。

:::tip
1. `gf run` **仅监听 `.go` 扩展名文件**的写入、创建、删除、重命名事件（带 `1500ms` 防抖延迟），修改 `.yaml`、`.json`、模板等非 `.go` 文件**不会**触发重新编译。
2. 默认递归监听当前工作目录 `.`，并自动跳过 `node_modules`、`vendor`、以 `.` 开头的隐藏目录（如 `.git`、`.idea`、`.vscode`）以及以 `_` 开头的目录。
3. 进程退出（如按下 `Ctrl+C`）时，非 `Windows` 平台会先向子进程转发退出信号并最多等待 `30` 秒优雅退出，随后自动删除生成的临时二进制文件。
:::

## 使用帮助

```text
$ gf run -h
USAGE
    gf run FILE [OPTION]

ARGUMENT
    FILE    building file path.

OPTION
    -p, --path             output directory path for built binary file. it's "./" in default
    -e, --extra            the same options as "go run"/"go build" except some options as follows defined
    -a, --args             custom arguments for your process
    -w, --watchPaths       watch additional paths for live reload, separated by ",". i.e. "internal,api"
    -i, --ignorePatterns   custom ignore patterns for watch, separated by ",". i.e. ".git,node_modules". default patterns:
                           node_modules, vendor, .*, _*. Glob syntax: "*" matches any chars, "?" matches single char,
                           "[abc]" matches char class. Note: patterns match directory names only, not paths
    -h, --help             more information about this command

EXAMPLE
    gf run main.go
    gf run main.go --args "server -p 8080"
    gf run main.go -mod=vendor
    gf run main.go -w internal,api
    gf run main.go -i ".git,node_modules"

DESCRIPTION
    The "run" command is used for running go codes with hot-compiled-like feature,
    which compiles and runs the go codes asynchronously when codes change.
```

### 参数说明

| 参数 | 短选项 | 默认值 | 含义 | 示例 |
| --- | --- | --- | --- | --- |
| `FILE` | - | 无（必填） | 待编译运行的入口 `Go` 文件路径。 | `main.go` |
| `path` | `-p` | `./` | 指定编译生成的临时二进制文件存放目录。 | `./bin` |
| `extra` | `-e` | 空 | 传递给底层 `go build` 命令的额外编译参数。 | `"-tags=dev"` |
| `args` | `-a` | 空 | 启动编译后的二进制进程时传递的自定义命令行参数。 | `"server -p 8080"` |
| `watchPaths` | `-w` | `.`（当前目录） | 指定需要监听的**真实存在的目录路径**，命令行中多个目录使用 `,` 分隔，配置文件中支持数组格式。**指定该参数时会替换默认的当前目录 `.` 作为监听根路径**。 | `internal,api` |
| `ignorePatterns` | `-i` | `node_modules, vendor, .*, _*` | 自定义监听忽略的**目录名** `glob` 模式，命令行中使用 `,` 分隔，配置文件中支持数组格式。支持 `filepath.Match` 语法（`*`、`?`、`[abc]`、`[a-z]`、`[^abc]`/`[!abc]`）。**仅匹配目录名本身，不匹配完整路径（不可包含 `/`）**。 | `".git,node_modules,tmp"` |

:::warning 关于 `watchPaths` 与 `ignorePatterns` 的重要说明
- **`watchPaths` 必须是真实存在的目录路径，不支持通配符**：`gf run` 内部通过 `gfile.RealPath` 解析每个监听目录。如果传入类似 `api/*.go` 或 `manifest/config/*.yaml` 的通配符，工具会输出 `watch path 'api/*.go' not found, skipping` 并直接跳过；若所有路径均无效，则回退监听当前目录 `.`。
- **`watchPaths` 会替换默认根目录 `.`**：未配置 `watchPaths` 时监听当前目录 `.`；一旦指定 `-w internal,api`，则仅监听 `internal` 与 `api` 目录（及其非忽略子目录），不再监听根目录下的其他目录。
- **`ignorePatterns` 会覆盖默认忽略规则**：一旦自定义 `-i`/`ignorePatterns`，将替换默认的 `node_modules, vendor, .*, _*`，因此建议在自定义规则中保留需要继续忽略的目录名（例如 `-i ".git,node_modules,vendor,.*,tmp"`）。
:::

### 配置文件示例

`gf run` 支持在 `hack/config.yaml` 中通过 `gfcli.run` 节点管理参数：

```yaml
gfcli:
  run:
    path: "./bin"
    extra: ""
    args: "server -p 8080"
    watchPaths:
      - internal
      - api
    ignorePatterns:
      - node_modules
      - vendor
      - ".*"
      - "_*"
      - tmp
```

## 使用示例

### 基础用法

直接运行入口文件，默认监听当前目录的 `.go` 文件变更：

```text
$ gf run main.go
watching 3 paths
build: main.go
go build -o main  main.go
main 
build running pid: 40954
2026-01-15 10:20:32.410 [INFO] pid[40954]: http server started listening on [:8000]
...
watched file changes: "/path/to/my-app/internal/controller/hello/hello_v1_hello.go": WRITE
build: main.go
go build -o main  main.go
main 
build running pid: 41208
2026-01-15 10:21:06.485 [INFO] pid[41208]: http server started listening on [:8000]
```

### 传递应用启动参数与编译选项

在 `GoFrame v2` 中，需要传递给应用程序的自定义启动参数应通过 `-a`/`--args` 指定，传递给 `go build` 的额外编译参数通过 `-e`/`--extra` 指定：

```bash
# 向应用程序传递自定义启动参数
gf run main.go --args "server -p 8080"

# 指定运行期配置文件等 GoFrame 命令行选项
gf run main.go -a "--gf.gcfg.file=config.dev.yaml"

# 向底层 go build 传递额外构建标签或参数
gf run main.go -e "-tags=dev -race"
```

### 自定义监听目录与忽略模式

当项目目录较大或包含大量静态资源与临时目录时，可通过 `-w` 与 `-i` 缩小监听范围，减少文件句柄占用：

```bash
# 仅监听 internal 和 api 目录下的 .go 文件变更
gf run main.go -w internal,api

# 自定义忽略目录名（注意保留 .git、node_modules 等常用忽略项）
gf run main.go -i ".git,node_modules,vendor,.*,tmp,dist"
```

## 常见问题

### macOS 下提示 `too many open files`

当监听目录包含大量子目录时，在 `macOS` 下可能会触发文件描述符上限问题，可参考以下方式处理：

1. 使用 `-w`（如 `gf run main.go -w internal,api`）仅监听核心业务代码目录，或使用 `-i` 排除大型构建产物目录（如 `dist`、`web`、`tmp`）。
2. 适当调大系统 `ulimit -n` 限制，详见 [too many open files on macOS](https://github.com/fsnotify/fsnotify/issues/129)。
