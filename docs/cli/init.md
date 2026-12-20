---
title: "项目创建-init"
url: "https://goframe.org/docs/cli/init"
markdown_url: "https://goframe.org/docs/cli/init.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "开发工具"
category: "开发工具"
published: "2024-10-21"
updated: "2026-12-18"
description: "GoFrame 框架提供的项目初始化命令工具，通过 gf init 快速创建标准化的 GoFrame 项目脚手架。从 v2 版本开始，内置模板已打包至二进制文件中，支持 SingleRepo 单仓、MonoRepo 大仓及 MonoRepoApp 大仓子项目三种模式，无需联网即可极速初始化。同时支持通过 -r/-s 从远程 Go 模块或 Git 仓库子目录拉取模板，区分无参数 gf init 的双模式交互引导与 gf init -i 的远程模板交互选择流程，并支持 -g 自定义模块路径与 -u 自动升级依赖。"
keywords: ["GoFrame", "GoFrame框架", "项目创建", "gf init", "MonoRepo", "SingleRepo", "MonoRepoApp", "GoFrame空框架", "代码分层设计", "go module", "资源管理", "微服务大仓管理模式", "远程模板", "交互式模式", "项目脚手架", "template-single", "template-mono"]
---

# 项目创建-init

:::tip
从 `v2` 版本开始，内置模板项目创建不再依赖远端获取，仓库模板已经通过 [资源管理](https://goframe.org/docs/core/gres) 的方式内置到了工具二进制文件中，因此项目创建速度非常迅速，无需网络访问。
:::

## 使用方式

```text
$ gf init -h
USAGE
    gf init ARGUMENT [OPTION]

ARGUMENT
    NAME    name for the project. It will create a folder with NAME in current directory.
            The NAME will also be the module name for the project.

OPTION
    -m, --mono          initialize a mono-repo instead a single-repo
    -a, --monoApp       initialize a mono-repo-app instead a single-repo
    -u, --update        update to the latest goframe version
    -g, --module        custom go module
    -r, --repo          remote repository URL for template download
    -s, --select        enable interactive version selection for remote template
    -i, --interactive   enable interactive mode to select template
    -h, --help          more information about this command

EXAMPLE
    gf init my-project
    gf init my-mono-repo -m
    gf init my-mono-repo -a
    gf init my-project -u
    gf init my-project -g "github.com/myorg/myproject"
    gf init -r github.com/gogf/template-single my-project
    gf init -r github.com/gogf/examples/httpserver/jwt my-jwt
    gf init -r github.com/gogf/gf/cmd/gf/v2@v2.9.7 mygf
    gf init -r github.com/gogf/gf/cmd/gf/v2 mygf -s
    gf init -i
```

我们可以使用 `init` 命令在当前目录生成一个示例的 `GoFrame` 空框架项目，并可给定项目名称参数。生成的项目目录结构根据业务项目具体情况可自行调整，详细介绍请参考 [工程目录设计](https://goframe.org/docs/design/project-structure) 章节。

:::tip 提示
- `GoFrame` 框架开发推荐统一使用官方的 `go module` 特性进行依赖包管理，因此空项目根目录下会自带 `go.mod` 文件。
- 工程目录采用了通用化的设计，实际项目中可以根据业务需要适当增减模板给定的目录。例如，没有 `kubernetes` 部署需求的场景，直接删除对应 `deploy` 目录即可。
:::

## 选项说明

| 选项 | 缩写 | 说明 |
| --- | --- | --- |
| `--mono` | `-m` | 创建 `MonoRepo`（大仓）项目，而非默认的 `SingleRepo` 项目。 |
| `--monoApp` | `-a` | 在 `MonoRepo` 大仓中创建一个子应用项目（模块导入路径会根据大仓根目录自动推导）。 |
| `--update` | `-u` | 项目创建完成后升级依赖并执行 `go mod tidy`（内置模板模式下升级 `GoFrame` 至最新版本；远程模板模式下升级所有依赖）。 |
| `--module` | `-g` | 自定义 `Go` 模块路径，不指定时默认使用项目名称（`MonoRepoApp` 模式除外）。 |
| `--repo` | `-r` | 指定远程仓库 `URL` 作为项目模板来源（支持 `Go` 模块和 `Git` 仓库子目录）。 |
| `--select` | `-s` | 配合远程模板（`-r` 或 `-i`）使用，启用交互式版本选择。 |
| `--interactive` | `-i` | 直接进入**远程模板**交互式选择流程（选择预设远程模板或自定义仓库 `URL`）；如需在内置模板与远程模板之间选择，请直接执行无参数的 `gf init`。 |

## 内置模板类型

`gf init` 命令支持三种内置项目模板：

| 模板类型 | 选项 | 说明 |
| --- | --- | --- |
| `SingleRepo` | 默认 | 单仓项目，适用于大多数独立项目开发场景。 |
| `MonoRepo` | `-m` | 大仓项目，适用于微服务架构的统一仓库管理。 |
| `MonoRepoApp` | `-a` | 大仓子应用，在已有 `MonoRepo` 仓库中创建新的子服务。 |

## 使用示例

### 在当前目录下初始化项目

使用 `.` 作为项目名称，直接在当前目录下初始化项目，模块名称默认使用当前目录名称。

```bash
$ gf init .
initializing...
initialization done!
you can now run "gf run main.go" to start your journey, enjoy!
```

### 创建一个指定名称的项目

指定项目名称后，会在当前目录下创建一个同名文件夹，模块名称默认与项目名称一致。

```bash
$ gf init myapp
initializing...
initialization done!
you can now run "cd myapp && gf run main.go" to start your journey, enjoy!
```

### 创建一个 `MonoRepo` 项目

默认情况下创建的是 `SingleRepo` 项目，若有需要也可以创建一个 `MonoRepo`（大仓）项目，通过使用 `-m` 选项即可。

```bash
$ gf init mymono -m
initializing...
initialization done!
```

关于大仓的介绍请参考章节：[微服务大仓管理模式](https://goframe.org/docs/design/project-mono-repo)。

### 创建一个 `MonoRepoApp` 项目

若需要在 `MonoRepo`（大仓）下创建一个子应用，在大仓项目根目录下，给定需要生成的项目路径，并使用 `-a` 选项即可。

```bash
$ gf init app/user -a
initializing...
initialization done!
you can now run "cd app/user && gf run main.go" to start your journey, enjoy!
```

### 自定义 `Go` 模块路径

默认情况下项目的 `go.mod` 中的模块名称（`module`）与项目文件夹名称一致。如果需要自定义 `Go` 模块路径（例如使用完整的仓库地址），可以通过 `-g` 选项指定。

```bash
$ gf init myapp -g "github.com/myorg/myproject"
initializing...
initialization done!
you can now run "cd myapp && gf run main.go" to start your journey, enjoy!
```

执行后生成的 `go.mod` 文件中模块路径为 `github.com/myorg/myproject`，项目中所有相关的 `import` 路径也会自动替换为该模块路径。

### 创建项目并升级 `GoFrame` 版本

使用 `-u` 选项可以在项目创建完成后自动执行 `go get -u github.com/gogf/gf/v2@latest` 将 `GoFrame` 依赖升级到**最新版本**，并执行 `go mod tidy`。

```bash
$ gf init myapp -u
initializing...
update goframe...
...
initialization done!
you can now run "cd myapp && gf run main.go" to start your journey, enjoy!
```

## 远程模板

除了使用内置模板外，`gf init` 还支持从远程仓库拉取模板来创建项目，通过 `-r` 选项指定远程仓库地址。远程模板支持以下两种来源：

- **`Go` 模块**：通过 `Go` 模块代理下载，支持使用 `@version` 语法指定版本。
- **`Git` 仓库子目录**：通过 `git sparse checkout` 下载指定子目录，适合从示例仓库中提取特定项目。

:::tip 注意
使用远程模板时需要确保本地已安装 `Go` 环境。如果使用 `Git` 仓库子目录方式，还需要安装 `git` 工具。远程模板模式下，目标目录必须为空，否则会返回错误。若省略项目名 `NAME`，工具默认使用仓库路径的末段名称作为项目目录名。
:::

### 使用远程 `Go` 模块模板

```bash
gf init -r github.com/gogf/template-single my-project
```

### 使用远程仓库子目录模板

可以从一个 `Git` 仓库的子目录中提取模板，适合从示例仓库中获取特定类型的项目模板。

```bash
gf init -r github.com/gogf/examples/httpserver/jwt my-jwt
```

### 指定模板版本

可以通过 `@version` 语法指定远程 `Go` 模块模板的版本号。

```bash
gf init -r github.com/gogf/gf/cmd/gf/v2@v2.9.7 mygf
```

### 交互式选择模板版本

使用 `-s` 选项配合 `-r` 选项，可以在命令执行时列出可用版本供用户选择。工具会展示最新的版本列表（按版本号倒序排列，最多展示 `20` 个），用户可以通过编号选择或直接输入版本号。

```bash
gf init -r github.com/gogf/gf/cmd/gf/v2 mygf -s
```

## 交互式模式

`gf init` 提供两种不同的交互式入口，请根据需求选择：

### 方式一：无参数直接执行 `gf init`（双模式交互引导）

当**不带任何参数**（未指定项目名 `NAME`，且未传入 `-r` / `-i`）直接执行 `gf init` 时，工具会进入完整的双模式交互式引导流程：

```bash
gf init
```

交互流程分为两个阶段：

**第一步：选择初始化方式**

- `[1] Built-in template (default)`（内置模板）：使用工具内置模板快速创建项目，无需网络访问。
- `[2] Remote template`（远程模板）：转入远程模板交互选择流程（与执行 `gf init -i` 相同）。

**第二步（选择 `[1]` 内置模板时）：**

- 选择项目类型：`[1] Single project (default)` / `[2] Mono-repo project` / `[3] Mono-repo app`
- 输入项目名称
- 输入 `Go` 模块路径（可选，留空默认使用项目名称）
- 选择是否升级到最新 `GoFrame` 版本（`[y/N]`）

**第二步（选择 `[2]` 远程模板时）：**

- 进入下方“远程模板交互选择”流程。

### 方式二：执行 `gf init -i`（远程模板交互选择）

使用 `-i`（或 `--interactive`）选项会**直接进入远程模板交互选择流程**，跳过“内置模板 / 远程模板”模式选择菜单：

```bash
gf init -i
```

交互步骤依次为：

1. 选择预设远程模板（`[1] template-single`、`[2] template-mono`）或选择 `[3] Custom repository URL` 输入自定义仓库 `URL`
2. 输入项目名称
3. 输入 `Go` 模块路径（可选，留空默认使用项目名称）
4. 选择是否升级所有依赖到最新版本（`go get -u`，`[y/N]`）

如需在选定远程 `Go` 模块模板后继续交互选择版本号，可同时传入 `-s` 选项：

```bash
gf init -i -s
```

:::info
如果不确定各参数的用法或希望在内置模板与远程模板之间自由选择，推荐直接无参数执行 `gf init`；如果明确要从远程模板创建项目，可直接执行 `gf init -i`。
:::

## 注意事项

- 当目标目录已存在且非空时，使用内置模板会交互提示是否覆盖（传入全局参数 `-y` 可跳过确认直接覆盖）；使用远程模板则会直接报错，要求目标目录为空。
- 使用 `.` 作为项目名称时，会直接在当前目录下初始化项目，模块名默认取当前目录名称。
- `-u` 选项在内置模板模式下会执行 `go get -u github.com/gogf/gf/v2@latest` 与 `go mod tidy`；在远程模板模式下会升级所有依赖（`go get -u ./...`）并执行 `go mod tidy`（未指定 `-u` 时远程模板模式也会执行 `go mod tidy`）。
- 项目创建完成后，所有生成的 `.go` 文件中的 `import` 路径会自动替换为实际的模块路径。在 `MonoRepoApp`（`-a`）模式下，模块路径会根据大仓根目录下的 `go.mod` 自动推导。
