---
title: "I18N国际化"
url: "https://goframe.org/docs/core/gi18n"
markdown_url: "https://goframe.org/docs/core/gi18n.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "核心组件"
category: "核心组件 / I18N国际化"
published: "2024-10-21"
updated: "2026-12-18"
description: "介绍 GoFrame 框架的 I18N 国际化组件 gi18n，支持多种配置文件格式与基于文件扩展名的自动解码识别、单文件与语言子目录双模式组织、本地文件自动热重载、gres 资源打包、基于 Context 的并发安全语言切换，以及与 gview 模板引擎和 gerror 国际化错误消息的无缝集成。"
keywords: ["GoFrame", "GoFrame框架", "I18N", "国际化", "多语言", "本地化", "gi18n", "gi18n模块", "Go语言", "热更新", "资源管理", "Context", "模板引擎", "gerror", "ITextArgs", "多语言支持"]
---

# I18N国际化

## 基本介绍

`GoFrame` 框架提供了功能完善、使用简便的 `I18N` 国际化（本地化）组件，由 `gi18n` 模块实现。`gi18n.Manager` 的转译与读取方法均为并发安全设计，支持懒加载初始化与本地文件热重载，帮助开发者在 `Go` 项目中快速构建多语言应用。

**使用方式：**

```go
import "github.com/gogf/gf/v2/i18n/gi18n"
```

**接口文档：**

[https://pkg.go.dev/github.com/gogf/gf/v2/i18n/gi18n](https://pkg.go.dev/github.com/gogf/gf/v2/i18n/gi18n)

## 组件特性

`gi18n` 组件具有以下显著特性：

- **多格式支持与扩展名自动识别**：底层复用 `gjson` 解析器，支持 `toml`、`yaml`、`yml`、`json`、`js`、`xml`、`ini`、`properties` 等常见数据格式；自 `v2.10.1` 起，对本地文件与 `gres` 资源中的语言文件均优先按文件扩展名自动选择解码器解析，避免词条中含 `;` 等特殊字符时导致格式误识别。
- **单文件与语言子目录双模式组织**：支持在国际化目录下直接使用按语言命名的单文件（如 `en.toml`、`zh-CN.toml`），也支持按语言划分一级子目录并拆分多个业务模块文件（如 `zh-CN/user.toml`、`zh-CN/order.yaml`），且允许不同语言混用不同文件格式。
- **默认路径自动检索与本地热更新**：默认按 `manifest/i18n`、`manifest/config/i18n`、`i18n` 优先级自动定位语言目录；当使用本地文件系统目录时，内置基于 `gfsnotify` 的文件变更监听，修改、新增或删除语言文件后自动清空缓存并在下次转译时热重载，无需重启服务。
- **内置 `gres` 资源打包支持**：原生集成框架资源管理器（详见 [资源管理](https://goframe.org/docs/core/gres)），支持将多语言文件打包进二进制可执行文件，优先从 `gres` 中检索加载，便于单文件部署分发。
- **基于 `Context` 的并发安全语言切换**：支持通过 `gi18n.WithLanguage(ctx, lang)` 在请求级上下文中动态指定转译语言，并通过 `gi18n.LanguageFromCtx(ctx)` 读取，天然并发安全，适用于 `Web`/`RPC` 多语言并发请求场景。
- **丰富的转译能力与灵活定界符**：同时支持关键字直接转译（`T` / `Translate`）、模板变量替换（默认定界符为 `{#` 与 `}`，支持通过 `SetDelimiters` 自定义）、`fmt.Sprintf` 风格格式化转译（`Tf` / `TranslateFormat`）以及严格键值查询（`GetContent`）。
- **单例与独立对象双模式**：既可通过 `g.I18n()`、`gi18n.Instance()` 获取全局命名单例或直接调用包级快捷函数，也可通过 `gi18n.New(options...)` 创建独立 `Manager` 实例隔离不同业务域的词条配置。
- **框架生态无缝集成**：默认集成至 `gview` 模板引擎中（详见 [模板引擎](https://goframe.org/docs/core/gview)），可在模板中直接使用国际化标签；同时可结合 `gerror.ITextArgs` 接口实现错误消息模板与参数分离的多语言转译（详见 [错误处理-国际化支持](https://goframe.org/docs/core/gerror-i18n)）。

## 相关文档

## 目录导航

- [I18N国际化-配置管理](https://goframe.org/docs/core/gi18n-config.md)：详细介绍 GoFrame 框架 gi18n 国际化组件的配置管理机制，包括支持的全量文件格式及 v2.10.1 起按文件扩展名自动检测解码特性、默认搜索路径优先级（manifest/i18n、manifest/config/i18n、i1…
- [I18N国际化-使用介绍](https://goframe.org/docs/core/gi18n-example.md)：全面介绍在 GoFrame 框架中使用 gi18n 国际化组件的方法，涵盖单例对象（g.I18n / gi18n.Instance）、独立对象（gi18n.New）与包级快捷函数，SetLanguage/WithLanguage/Lang…
