---
title: "AI文档索引与LLMs支持 (llms.txt)"
url: "https://goframe.org/ai/llms-txt"
markdown_url: "https://goframe.org/ai/llms-txt.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "AI 辅助开发"
category: "AI 辅助开发 / vibe-coding"
published: "2026-12-18"
updated: "2026-12-21"
description: "GoFrame 官网内置了完整的 AI 原生机器可读文档体系，支持中英文 llms.txt 入口索引、按文档层级自动生成的全站多级栏目 .llms.txt 轻量索引、任意文档 URL 追加 .md 获取纯净 Markdown 原文，以及结构化的 search-index.json 与 Atom/JSON 订阅源。本文详细介绍各入口约定及在 Cursor、Claude Projects 与自定义 Agent/RAG 中的接入方法。"
keywords: ["GoFrame", "llms.txt", "AI文档索引", "LLMs", "栏目索引", "search-index.json", "Markdown", "Cursor", "Claude Projects", "RAG", "AI Agent", "MCP", "GEO", "机器可读文档", "Atom Feed", "JSON Feed", "GoFrame Skills"]
---

# AI文档索引与LLMs支持 (llms.txt)

## 概述

为了让大语言模型（`LLM`）、`AI` 编码编辑器以及自定义 `Agent` / `RAG` 系统能够低噪声、高精度地读取 `GoFrame` 官方文档，官网在构建阶段自动生成了一套完整的 `AI` 原生机器可读文档体系，遵循 [llmstxt.org](https://llmstxt.org/) 开放规范，并同时提供**中文**与**英文**双语支持。

这套文档体系具备以下核心特性：

- **仅索引最新稳定版（`current`）**：自动过滤历史归档版本与草稿页面，确保 `AI` 始终参考最新版本的 `API` 与最佳实践，避免旧版写法污染上下文。
- **纯净 Markdown 输出**：自动去除页面导航栏、`MDX` 组件导入和多余注释，展开目录卡片并规范化所有内部文档与图片链接为完整绝对地址。
- **分层按需加载**：从轻量的全站目录索引（`llms.txt`）、覆盖全站各层级栏目的轻量栏目索引（`<column-slug>.llms.txt`）、结构化检索元数据（`search-index.json`）到单页 `.md` 原文，覆盖从快速问答到深度代码生成的不同上下文预算。

## 机器可读入口总览

| 入口类型 | 中文站点地址 | 英文站点地址 | 用途说明 |
| --- | --- | --- | --- |
| `LLMs` 入口索引 | `https://goframe.org/llms.txt` | `https://goframe.org/en/llms.txt` | `AI` 总入口，包含机器可读端点、核心栏目 `.llms.txt` 导航、推荐入门路径与全站文档清单 |
| 栏目轻量索引 | `https://goframe.org/<column-slug>.llms.txt` | `https://goframe.org/en/<column-slug>.llms.txt` | 为全站每个多级栏目自动生成的轻量级目录索引（含文档摘要、核心章节大纲与估算 Token，不含正文），支持递归下钻子栏目 |
| 单页纯净 Markdown | `https://goframe.org/<slug>.md` | `https://goframe.org/en/<slug>.md` | 任意当前版本公开文档 URL 追加 `.md` 获取清洗后的纯净 Markdown 原文 |
| 全站结构化检索索引 | `https://goframe.org/search-index.json` | `https://goframe.org/en/search-index.json` | `schemaVersion: 1.0` 结构化元数据，含章节大纲、关键词、栏目索引映射与估算 Token 数 |
| 文档更新订阅源 | `https://goframe.org/feed.xml` / `feed.json` | `https://goframe.org/en/feed.xml` / `feed.json` | `Atom 1.0` 与 `JSON Feed 1.1` 格式，便于增量追踪最新文档与版本发布 |

## LLMs.txt 入口索引

访问中英文入口即可浏览全站面向 `AI` 的结构化目录：

- 中文入口：[https://goframe.org/llms.txt](https://goframe.org/llms.txt)
- 英文入口：[https://goframe.org/en/llms.txt](https://goframe.org/en/llms.txt)

每个 `llms.txt` 文件按以下逻辑组织：

1. **机器可读入口（`Machine-Readable Endpoints`）**：列出 `search-index.json`、`Atom` / `JSON Feed`、另一语言站点的 `llms.txt`、`GoFrame Skills` 仓库地址，以及 `.md` 与栏目 `.llms.txt` 访问约定。
2. **按栏目划分的轻量索引（`Column Indexes`）**：按官网目录层级展示核心顶级栏目及主要子栏目的 `.llms.txt` 入口、文档篇数与估算 Token 数，可继续递归下钻全站各多级子栏目。
3. **从这里开始（`Start Here`）**：精选 8 篇高频基础入口文档（前言、安装、Hello World、`g` 对象管理、`gdb` 数据库 ORM、规范路由、`gf gen` 代码生成、`GoFrame Skills`），帮助 `Agent` 快速建立对 `GoFrame` 架构的整体认知。
4. **核心文档分栏目录**：按快速开始、项目脚手架、核心组件、WEB 服务开发、微服务开发、服务可观测性、组件列表、框架设计、开发工具、项目部署、AI 辅助开发、示例项目、其他资料与 FAQ 分类列出各板块的 `.llms.txt` 入口及所有页面的 `.md` 链接与摘要。
5. **可选参考（`Optional`）**：遵循 `llmstxt.org` 规范，将实战教程、社区深度文章、版本发布记录与外部资源归入 `Optional` 分区，便于上下文受限的 `Agent` 按优先级裁剪。

## 单页纯净 Markdown 访问 (.md)

官网约定：**对当前版本任意公开文档页面的 URL 直接追加 `.md` 后缀，即可获取其纯净 Markdown 原文**。例如：

```bash
# 获取中文「框架安装」纯净 Markdown
curl -sSL https://goframe.org/quick/install.md

# 获取中文「数据库 ORM」纯净 Markdown
curl -sSL https://goframe.org/docs/core/gdb.md

# 获取英文「框架安装」纯净 Markdown
curl -sSL https://goframe.org/en/quick/install.md
```

与直接抓取网页 HTML 相比，`.md` 端点提供以下处理优化：

- **统一 YAML Frontmatter**：头部附带 `title`、`url`、`markdown_url`、`locale`、`version`、`section`、`category`、`published`、`updated`、`description`、`keywords` 等元信息。
- **组件与链接标准化**：自动移除 `MDX` 导入与 HTML 注释，将目录索引组件（`DocCardList`）展开为标准 Markdown 链接列表，将标签页（`Tabs` / `TabItem`）转换为清晰的纯文本小节，并将所有站内相对链接与图片路径转换为以 `https://goframe.org` 开头的绝对地址。

## 栏目轻量索引 (.llms.txt) 与页面快捷入口

相比把整站或大类目塞进固定的巨型全文文本文件，官网严格按照文档目录结构，为**全站每一个层级栏目**自动生成对应的轻量级 `.llms.txt` 导航索引（中英文双语各自独立生成），例如：

```bash
# 获取「核心组件」栏目轻量索引
curl -sSL https://goframe.org/docs/core.llms.txt

# 获取「数据库 ORM」栏目轻量索引
curl -sSL https://goframe.org/docs/core/gdb.llms.txt

# 获取「WEB 服务开发 / 路由管理」栏目轻量索引
curl -sSL https://goframe.org/docs/web/router.llms.txt

# 获取英文版「Database ORM」栏目轻量索引
curl -sSL https://goframe.org/en/docs/core/gdb.llms.txt
```

每个栏目 `.llms.txt` 文件仅包含轻量导航元数据（不含全文正文），包括：栏目路径、栏目导读 `.md`、总文档数与估算 Token、上级栏目索引、下属子栏目 `.llms.txt` 列表，以及按目录分组的每篇文档 `.md` 链接、摘要、核心 `H2` 章节大纲与关键词。`AI Agent` 可以极低的 Token 消耗先定位目标文档，再按需精准拉取对应 `.md` 原文。

同时，官网在当前版本的每个文档页与栏目页右上角、以及目录卡片中均提供了开箱即用的 `GEO` 快捷按钮：

- **文档页与栏目页右上角**：全站当前版本页面统一提供一体化的紧凑胶囊工具栏，依次支持一键「复制 Markdown」、新标签查看原始 `.md`，以及展开「栏目 AI 索引」下拉菜单（在文章页展示所属栏目及各级上级栏目的 `.llms.txt`，在栏目页额外展示全部下属子栏目索引）。
- **子栏目卡片快捷按钮**：栏目目录页内的每个子栏目卡片右上角均提供快捷 `llms.txt` 复制与打开按钮，无需进入子页面即可直接复制对应栏目索引链接。
- **HTML 元数据自动发现**：每个当前版本文档与栏目页的 `<head>` 均自动注入 `<link rel="alternate" type="text/markdown">` 与 `<link rel="alternate" type="text/plain" href="...llms.txt">`，方便浏览器插件与 `AI` 爬虫自动发现。

## 结构化检索索引 (search-index.json)

`https://goframe.org/search-index.json`（英文：`https://goframe.org/en/search-index.json`）面向自动化 `Agent`、`MCP Server` 与自定义检索引擎提供结构化目录契约（`schemaVersion: "1.0"`）：

- **`site` 对象**：包含站点名称、语言、文档版本号、中英文 `llms.txt` 与 `search-index.json` 链接、`Atom`/`JSON Feed` 地址、全站所有栏目的 `columnIndexes` 树形清单、生成时间与总文档数。
- **`documents` 数组**：每篇公开文档均提供以下关键字段：
  - 基本标识：`id`、`slug`、`title`、`description`、`url`、`markdownUrl`
  - 分类归属：`section`、`categoryPath`、`columnLlmsUrl`、`keywords`、`isCategoryIndex`
  - 结构与成本估算：`headings`（包含所有 `H2`/`H3` 标题文本与锚点 `id`）、`charCount`、`estimatedTokens`、`hasMermaid`
  - 时效信息：`publishedAt`、`updatedAt`

借助 `search-index.json`，`Agent` 可以采用高效的**两阶段检索模式**：先在索引中依据 `title`、`keywords`、`headings`、`section` 与 `categoryPath` 精确定位 1~5 篇目标文档，并根据 `estimatedTokens` 控制上下文预算，再并发拉取对应条目的 `markdownUrl` 获取完整正文。

## 在主流 AI 工具中接入

### Cursor（`@Docs` 与即时查证）

1. 打开 `Cursor Settings` -> `Features` / `Indexing & Docs` -> `Docs`，点击新增文档源。
2. 填入 `https://goframe.org/llms.txt`（或直接从对应栏目页右上角复制精确的栏目 `.llms.txt` 链接，例如 `https://goframe.org/docs/web.llms.txt` 与 `https://goframe.org/docs/core/gdb.llms.txt`）。
3. 在对话中通过 `@Docs` 引用已索引的 `GoFrame` 文档；针对单一组件细节排查，也可以直接将对应页面 URL 追加 `.md` 贴入对话中供模型精准阅读。

### Claude Projects / 知识库

在创建围绕 `GoFrame` 开发的 `Claude Project` 或其他长上下文知识库时，建议先将相关栏目的 `.llms.txt` 索引（如 `https://goframe.org/docs/core/gdb.llms.txt`、`https://goframe.org/docs/web.llms.txt`）提供给 `AI`，或根据索引按需下载对应的单篇 `.md` 原文上传：

```bash
# 下载「数据库 ORM」与「WEB 服务开发」栏目轻量索引
curl -sSLO https://goframe.org/docs/core/gdb.llms.txt
curl -sSLO https://goframe.org/docs/web.llms.txt
```

相比直接导入网页截图或 HTML 文件，纯净 `.md` 与栏目 `.llms.txt` 无导航噪声、保留完整 Go 代码块并自带出处链接，显著提升回答准确率。

### 自定义 Agent / RAG / MCP 集成

使用 `curl` + `jq` 即可快速基于 `search-index.json` 筛选目标文档并抓取纯净 Markdown：

```bash
# 检索数据库 ORM 栏目下包含 "事务" 的文档及其 Markdown 链接与估算 Token
curl -sSL https://goframe.org/search-index.json \
  | jq -r '.documents[]
    | select((.slug | startswith("/docs/core/gdb")) and ((.title + " " + .description) | contains("事务")))
    | "\(.title) (\(.estimatedTokens) tokens) -> \(.markdownUrl)"'
```

也可以在 Go 程序中直接使用 `GoFrame` 的 `g.Client()` 拉取结构化索引与正文，用于构建内部知识库或 `MCP` 工具：

```go
package main

import (
	"encoding/json"
	"fmt"
	"strings"

	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/os/gctx"
)

type SearchIndex struct {
	SchemaVersion string `json:"schemaVersion"`
	Documents     []struct {
		Title           string `json:"title"`
		Slug            string `json:"slug"`
		ColumnLlmsURL   string `json:"columnLlmsUrl"`
		MarkdownURL     string `json:"markdownUrl"`
		EstimatedTokens int    `json:"estimatedTokens"`
	} `json:"documents"`
}

func main() {
	ctx := gctx.New()
	raw := g.Client().GetContent(ctx, "https://goframe.org/search-index.json")

	var idx SearchIndex
	if err := json.Unmarshal([]byte(raw), &idx); err != nil {
		g.Log().Fatalf(ctx, "unmarshal search-index failed: %v", err)
	}

	for _, doc := range idx.Documents {
		if strings.HasPrefix(doc.Slug, "/docs/web") && strings.Contains(doc.Title, "规范路由") {
			fmt.Printf("%s (%d tokens): %s\n", doc.Title, doc.EstimatedTokens, doc.MarkdownURL)
			// 按需获取纯净 Markdown 原文
			md := g.Client().GetContent(ctx, doc.MarkdownURL)
			fmt.Printf("Loaded %d bytes of Markdown\n", len(md))
			break
		}
	}
}
```

如需构建定时增量同步的 `RAG` 管线，可定期轮询 `https://goframe.org/feed.json`（或比对 `search-index.json` 中每条记录的 `updatedAt`），仅重新拉取发生变更的 `markdownUrl` 并更新向量分块。

## 与 GoFrame Skills 及 gf agents 的配合

`GoFrame` 的三项 `AI` 基础设施各有侧重、相互补充：

- **[GoFrame Skills](https://goframe.org/ai/goframe-skills)**：面向日常编码提炼的框架规范、代码分层约定与高频最佳实践，以较低 Token 占用主动指导代码生成。
- **[本地Agent配置 (gf agents)](https://goframe.org/ai/local-agents)**：将项目本地的 `AGENTS.md` 与 `.agents/` 统一软链到团队成员各自使用的 `AI` 编辑器。
- **`llms.txt` / 栏目 `.llms.txt` / `.md` / `search-index.json`**：提供官网最新全量文档的权威查证、分级导航与自定义 `RAG`/`Agent` 检索入口。
