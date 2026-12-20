---
title: "模板解析-tpl"
url: "https://goframe.org/docs/cli/tpl"
markdown_url: "https://goframe.org/docs/cli/tpl.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "开发工具"
category: "开发工具"
published: "2026-12-18"
updated: "2026-12-18"
description: "GoFrame CLI 工具提供的 gf tpl 命令基于框架内置的 gview 模板引擎，支持对单个模板文件或整个模板目录进行多格式变量解析与产物生成。通过 gf tpl parse 子命令，开发者可加载 JSON、XML、YAML、TOML、INI 等多种格式的变量文件或目录，灵活配置匹配模式、递归解析、自定义定界符、输出路径或原地替换，并支持在 hack/config.yaml 中通过 gfcli.tpl.parse 节点统一管理参数。"
keywords: ["GoFrame", "GoFrame框架", "gf tpl", "gf tpl parse", "模板解析", "模板引擎", "gview", "CLI工具", "代码生成", "配置文件", "hack/config.yaml", "JSON", "YAML", "TOML", "XML", "INI", "定界符"]
---

# 模板解析-tpl

## 命令概述

`gf tpl` 命令用于模板文件的解析与构建，底层基于 `GoFrame` 内置的 `gview` 模板引擎实现。它支持对**单个模板文件**或**整个模板目录**执行变量渲染，并能够直接加载 `JSON`、`XML`、`YAML`、`TOML`、`INI` 等多种格式的变量文件（或目录），适用于批量生成配置文件、部署清单（如 `Kubernetes YAML`、`Dockerfile`）、多环境配置或通用代码模板等场景。

关于 `gview` 模板语法与内置模板函数的详细介绍，请参考 [模板引擎](https://goframe.org/docs/core/gview) 章节。

## 使用方式

查看顶级命令及子命令帮助信息：

```text
$ gf tpl -h
USAGE
    gf tpl COMMAND [OPTION]

COMMAND
    parse    parse either template file or folder with multiple types of values

OPTION
    -h, --help   more information about this command

DESCRIPTION
    The "tpl" command is used for template parsing and building purpose.
    It can parse either template file or folder with multiple types of values support,
    like json/xml/yaml/toml/ini.
```

查看 `gf tpl parse` 详细选项与示例：

```text
$ gf tpl parse -h
USAGE
    gf tpl parse [OPTION]

OPTION
    -p, --path         template file or folder path
    -n, --pattern      template file pattern when path is a folder, default is:*
    -c, --recursive    recursively parsing files if path is folder, default is:true
    -v, --values       template values file/folder, support file types like: json/xml/yaml/toml/ini
    -o, --output       output file/folder path
    -d, --delimiters   delimiters for template content parsing, default is:{{,}}
    -r, --replace      replace original files
    -h, --help         more information about this command

EXAMPLE
    gf tpl parse -p ./template -v values.json -r
    gf tpl parse -p ./template -v values.json -n *.tpl -r
    gf tpl parse -p ./template -v values.json -d '${{,}}' -r
    gf tpl parse -p ./template -v values.json -o ./template.parsed
```

## 选项说明

`gf tpl parse` 支持以下全部命令行参数：

| 选项 | 短选项 | 必填 | 默认值 | 说明 |
| --- | --- | --- | --- | --- |
| `--path` | `-p` | 是 | 无 | 待解析的模板文件路径或模板目录路径。路径不存在时会返回错误。 |
| `--pattern` | `-n` | 否 | `*` | 当 `--path` 为目录时，用于筛选待解析文件的文件名匹配模式（支持多个模式，逗号分隔），例如 `*.tpl` 或 `*.yaml,*.yml`。 |
| `--recursive` | `-c` | 否 | `true` | 当 `--path` 为目录时，是否递归扫描并解析子目录中的文件。如需关闭递归，可传入 `-c=false` 或 `--recursive=false`。 |
| `--values` | `-v` | 是 | 无 | 模板变量文件或目录路径，支持 `*.json`、`*.xml`、`*.yaml`、`*.yml`、`*.toml`、`*.ini` 格式。 |
| `--output` | `-o` | 否 | 空 | 解析结果的输出文件路径（单文件模式）或输出目录路径（目录模式，自动保留相对目录结构）。 |
| `--delimiters` | `-d` | 否 | `{{,}}` | 模板内容解析的左右定界符，使用英文逗号 `,` 分隔左右定界符，例如 `${{,}}` 或 `<%,%>`。 |
| `--replace` | `-r` | 否 | `false` | 是否直接原地替换原模板文件（开关选项，传入 `-r` 即启用）。 |

:::warning 注意事项
1. **`--output` 与 `--replace` 不可同时为空**：若既未指定 `--output` 也未启用 `--replace`，命令会报错退出（`parameter output and replace should not be both empty`）。若同时指定两者，则优先输出到 `--output` 路径，不会覆盖原文件。
2. **变量内容不可为空**：如果 `--values` 指向的文件或目录最终加载出的变量映射为空，命令会返回错误提示。
3. **定界符格式校验**：`--delimiters` 经逗号拆分并去除首尾空格后必须恰好包含 `2` 个元素（左定界符与右定界符），否则会返回 `invalid delimiters` 错误。
:::

## 变量加载规则

`--values` 参数既可指定单个变量文件，也可指定包含多个变量文件的目录：

- **单文件模式**：通过 `gjson.Load` 自动识别文件格式（`JSON`、`XML`、`YAML`、`TOML`、`INI`）并加载为模板变量映射（`g.Map`）。
- **目录模式**：递归扫描目标目录下所有匹配 `*.json,*.xml,*.yaml,*.yml,*.toml,*.ini` 的文件，逐个解析并通过 `gutil.MapMerge` 合并为一份完整的变量集合，便于按模块拆分变量配置。

## 配置文件支持

:::tip
自 `GoFrame v2.8` 版本起，`gf tpl parse` 新增配置文件支持，对应的配置节点为 `gfcli.tpl.parse`。
:::

与 `gf` 工具的其他命令一致，`gf tpl parse` 优先读取命令行参数，未在命令行中传递的参数会自动从项目配置目录 `hack/config.yaml`（或框架默认配置路径）中读取。详细配置查找规则请参考 [开发工具](https://goframe.org/docs/cli) 与 [配置管理](https://goframe.org/docs/core/gcfg)。

在 `hack/config.yaml` 中配置 `gfcli.tpl.parse` 示例：

```yaml
gfcli:
  tpl:
    parse:
      path:       "./manifest/template"
      pattern:    "*.yaml,*.tpl"
      recursive:  true
      values:     "./manifest/values"
      output:     "./manifest/deploy"
      delimiters: "${{,}}"
      replace:    false
```

配置完成后，直接在项目根目录执行以下命令即可使用配置文件中的参数完成解析：

```bash
gf tpl parse
```

也可以在配置文件的基础上通过命令行临时覆盖个别参数，例如临时切换变量文件：

```bash
gf tpl parse -v ./manifest/values.prod.yaml
```

## 使用示例

### 示例 1：解析单个模板文件到指定输出路径

假设存在模板文件 `deploy.yaml.tpl`：

```yaml
apiVersion: apps/v1
kind: Deployment
metadata:
  name: {{.app.name}}
  namespace: {{.app.namespace}}
spec:
  replicas: {{.app.replicas}}
  template:
    spec:
      containers:
        - name: {{.app.name}}
          image: {{.app.image}}:{{.app.tag}}
```

准备 `YAML` 格式的变量文件 `values.yaml`：

```yaml
app:
  name: "order-service"
  namespace: "prod"
  replicas: 3
  image: "registry.example.com/team/order-service"
  tag: "v2.10.6"
```

执行解析命令：

```bash
gf tpl parse -p ./deploy.yaml.tpl -v ./values.yaml -o ./deploy.yaml
```

终端输出示例：

```text
parse file "/path/to/deploy.yaml.tpl" to "./deploy.yaml"
done!
```

### 示例 2：目录批量解析与自定义定界符

当模板文件本身包含 `{{ ... }}` 语法（例如 `Helm Chart`、`GitHub Actions` 工作流或 `Go` 模板源码）时，可通过 `-d` 选项自定义定界符避免冲突：

```bash
# 仅解析 ./template 目录下匹配 *.tpl 的文件，使用 ${{ 和 }} 作为定界符，输出到 ./dist 目录
gf tpl parse -p ./template -n "*.tpl" -v ./values -d '${{,}}' -o ./dist

# 仅解析当前目录第一层文件（关闭递归），并原地替换模板文件
gf tpl parse -p ./template -c=false -v ./values.json -r
```

:::tip 提示
在 `Unix`/`macOS` 的 `Shell` 中，如果 `-d` 参数包含 `$` 符号（如 `${{,}}`），请务必使用**单引号**包裹（`-d '${{,}}'`），防止被 `Shell` 提前展开变量。
:::

## 相关文档

- [开发工具](https://goframe.org/docs/cli)
- [模板引擎](https://goframe.org/docs/core/gview)
- [配置管理](https://goframe.org/docs/core/gcfg)
