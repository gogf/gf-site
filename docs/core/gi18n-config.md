---
title: "I18N国际化-配置管理"
url: "https://goframe.org/docs/core/gi18n-config"
markdown_url: "https://goframe.org/docs/core/gi18n-config.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "核心组件"
category: "核心组件 / I18N国际化"
published: "2024-10-21"
updated: "2026-12-18"
description: "详细介绍 GoFrame 框架 gi18n 国际化组件的配置管理机制，包括支持的全量文件格式及 v2.10.1 起按文件扩展名自动检测解码特性、默认搜索路径优先级（manifest/i18n、manifest/config/i18n、i18n）、单文件与多级目录组织方式、Options 配置结构体与 SetPath/SetLanguage/SetDelimiters 方法，以及 gres 资源管理器与本地文件热重载特性。"
keywords: ["I18N国际化", "配置管理", "GoFrame框架", "gi18n", "Options", "文件格式", "扩展名自动识别", "默认搜索路径", "manifest/config/i18n", "目录结构", "资源管理器", "gres", "热重载", "gfsnotify", "SetPath", "SetLanguage", "SetDelimiters"]
---

# I18N国际化-配置管理

作为框架的核心组件之一，传承 `GoFrame` 一贯的便捷化设计思想，`I18N` 国际化组件的配置管理非常简便，开箱即用，同时支持丰富的自定义配置选项。

## 文件格式

`gi18n` 国际化组件底层基于 `gjson` 加载和解析词条文件，支持 `gjson.IsValidDataType` 所支持的全部数据格式，共涵盖 **6 大类、8 种常见文件扩展名**：

- `toml`
- `yaml` / `yml`
- `json` / `js`
- `xml`
- `ini`
- `properties`

更详细的格式解析说明可参考 [配置管理](https://goframe.org/docs/core/gcfg)。与配置管理模块一样，框架推荐使用 `toml` 或 `yaml` 格式。

### 按文件扩展名自动解码（`v2.10.1+`）

自 `v2.10.1` 版本（`#4662`）起，`gi18n` 在加载**本地文件系统**（通过 `gjson.LoadPath`）以及 **`gres` 资源管理器**（通过 `gjson.LoadWithOptions` 传入 `gjson.Options{Type: gfile.ExtName(name)}`）中的语言文件时，均**优先根据文件扩展名**自动选择对应的解码器解析文件内容；仅当文件不包含扩展名信息时，才会回退至基于文件内容的格式自动检测。

该改进有效解决了早期版本中 `gres` 资源文件仅依赖内容特征推断格式时，若词条键名或译文内容中包含 `;` 等特殊字符（例如 `toml` 键名中带有英文分号）可能被误识别为 `ini` 注释从而导致解析失败的问题。

:::tip
`gi18n` 在扫描目录时会匹配 `*.*` 文件并依据扩展名解码，建议国际化目录中仅存放受支持格式的语言文件，避免混入 `.md`、`.txt` 等非语言文件。若某个文件扩展名不受支持或格式有误，该文件会在内部记录错误日志并跳过加载，不会影响其他合法语言文件的读取。
:::

## 读取路径

在无参调用 `gi18n.New()`（包括 `g.I18n()`、`gi18n.Instance()` 的默认初始化）时，`gi18n` 会按以下**优先级顺序**自动检索语言文件存储目录：

1. `manifest/i18n`
2. `manifest/config/i18n`
3. `i18n`

对上述每个候选目录，`gi18n` 会**先检查 `gres` 资源管理器**中是否存在该目录，若不存在再通过 `gfile.Search` 在当前项目源码根目录（或当前 `PWD` 运行目录）等本地路径中查找；命中第一个存在的目录后即将其作为当前国际化文件存储目录。

开发者也可以通过 `gi18n.Options{Path: "..."}` 或 `SetPath` 方法显式指定自定义的 `i18n` 目录路径。

## 文件存储

在 `i18n` 目录下，既可以直接放置按语言名称命名的单个文件（如 `en.toml`、`ja.toml`、`zh-CN.toml`），也可以按语言名称建立一级子目录并在子目录下拆分多个业务词条文件（如 `en/editor.toml`、`en/user.toml`、`zh-CN/editor.toml`、`zh-CN/user.toml`）。`gi18n` 会自动识别目录层级并加载合并：

- **单文件模式**：位于国际化根目录下的文件，去掉扩展名后的文件名即为语言名称（如 `zh-CN.toml` 对应语言 `zh-CN`）。
- **子目录模式**：位于语言子目录下的所有文件，以一级子目录名作为语言名称（如 `zh-CN/user.toml` 与 `zh-CN/order.yaml` 的词条均归入并合并至 `zh-CN` 语言映射中）。

:::tip
国际化的文件/目录名称由开发者自行定义和维护，该名称需与程序中 `SetLanguage` 或 `WithLanguage` 传入的语言标识保持一致。建议遵循标准化的国际化地区语言码命名规范，参考维基百科：[https://zh.wikipedia.org/wiki/ISO\_639-1](https://zh.wikipedia.org/wiki/ISO_639-1)。
:::

例如，以下 `i18n` 目录结构及多格式混用方式均完全支持：

**通过单独的 `i18n` 文件区分不同的语言**

```text
└── i18n
    ├── en.toml
    ├── ja.toml
    ├── ru.toml
    ├── zh-CN.toml
    └── zh-TW.toml
```

**通过不同的目录名称区分不同的语言**

```text
└── i18n
    ├── en
    │   ├── hello.toml
    │   └── world.toml
    ├── ja
    │   ├── hello.yaml
    │   └── world.yaml
    ├── ru
    │   ├── hello.ini
    │   └── world.ini
    ├── zh-CN
    │   ├── hello.json
    │   └── world.json
    └── zh-TW
        ├── hello.xml
        └── world.xml
```

**不同语言可以采用不同的文件格式**

```text
└── i18n
    ├── en.toml
    ├── ja.yaml
    ├── ru.ini
    ├── zh-CN.json
    └── zh-TW.xml
```

## `Options` 配置与配置方法

### `Options` 结构体

通过 `gi18n.New(options ...Options)` 创建独立的 `Manager` 实例时，可以传入 `gi18n.Options` 自定义各项配置：

```go
type Options struct {
	Path       string         // I18n files storage path.
	Language   string         // Default local language.
	Delimiters []string       // Delimiters for variable parsing.
	Resource   *gres.Resource // Resource for i18n files.
}
```

字段说明及默认值如下：

| 字段 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `Path` | `string` | 自动检索 `manifest/i18n` -> `manifest/config/i18n` -> `i18n` | 国际化文件存储目录路径（支持 `gres` 资源路径与本地文件系统路径）。注意：仅无参调用 `gi18n.New()` 时会自动搜索默认目录；若显式传入了 `Options{}` 且 `Path` 为空，则不会自动搜索默认目录，需后续调用 `SetPath` 指定 |
| `Language` | `string` | `"en"` | `Manager` 默认使用的转译语言名称 |
| `Delimiters` | `[]string` | `[]string{"{#", "}"}` | 模板内容中用于包裹词条键名的左右定界符切片（长度为 2，分别为左定界符与右定界符） |
| `Resource` | `*gres.Resource` | `gres.Instance()` | 自定义资源管理器实例，用于从中检索并加载打包后的国际化文件 |

使用示例：

```go
package main

import (
	"context"
	"fmt"

	"github.com/gogf/gf/v2/i18n/gi18n"
)

func main() {
	i18n := gi18n.New(gi18n.Options{
		Path:       "manifest/i18n",
		Language:   "zh-CN",
		Delimiters: []string{"${", "}"},
	})
	fmt.Println(i18n.T(context.Background(), "${hello} ${world}"))
}
```

### 运行前配置方法

除了在 `gi18n.New` 中通过 `Options` 初始化外，`gi18n.Manager`（以及作用于默认单例的包级快捷函数）还提供以下配置方法：

```go
// 设置国际化文件存储目录（支持 gres 路径与本地目录路径），路径不存在时返回错误，设置成功后自动重置缓存
func (m *Manager) SetPath(path string) error
func SetPath(path string) error

// 设置当前 Manager 的默认转译语言
func (m *Manager) SetLanguage(language string)
func SetLanguage(language string)

// 自定义模板变量解析的左右定界符
func (m *Manager) SetDelimiters(left, right string)
func SetDelimiters(left, right string)
```

:::warning
`SetPath`、`SetLanguage` 与 `SetDelimiters` 等配置修改方法**非并发安全**，仅应在程序启动初始化阶段调用，请勿在多协程运行时动态修改。如果需要在请求处理过程中按请求动态切换语言，请使用并发安全的 `gi18n.WithLanguage(ctx, language)`。
:::

## 资源管理器

`gi18n` 默认支持框架资源管理器（详情请参考章节：[资源管理](https://goframe.org/docs/core/gres)）。默认情况下会按顺序从 `gres.Instance()`（或通过 `Options.Resource` 指定的资源管理器）中检索 `manifest/i18n`、`manifest/config/i18n` 及 `i18n` 目录，或者检索开发者通过 `Options.Path` / `SetPath` 指定的目录路径。

在检索同一目录路径时，`gres` 资源管理器的优先级高于本地文件系统。

## 本地文件热重载

当 `gi18n` 从本地文件系统加载语言文件时，采用**懒加载 + 自动监听热重载**机制：

1. 语言文件在首次调用转译或读取方法（如 `T`、`Tf`、`GetContent`）时加载到内存中并缓存。
2. 加载完成后，`Manager` 会自动通过 `gfsnotify.Add` 对 `options.Path` 目录注册文件系统变更监听。
3. 当目录中的语言文件发生修改、新增或删除时，监听回调会自动清空内存中的词条缓存（`reset()`），下一次调用转译方法时将自动重新扫描并加载最新内容，实现无需重启服务的热更新。

:::note
自动文件热重载仅针对本地文件系统目录生效；从 `gres` 资源管理器加载的语言文件属于编译期静态打包数据，不注册文件监听。
:::
