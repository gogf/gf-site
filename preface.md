---
title: "写在最前"
url: "https://goframe.org/preface"
markdown_url: "https://goframe.org/preface.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "快速开始"
category: "快速开始 / preface"
published: "2025-05-06"
updated: "2026-12-21"
description: "GoFrame 官方入门导读与学习路线指南。面向 Go 新手与工程开发者整理 Go 语言推荐学习资料、框架选型对比、Hello World 快速上手、模块化组件与脚手架工具、AI Vibe Coding 辅助开发生态（GoFrame Skills、gf agents 与 llms.txt）以及 DeepWiki 等 AI 问答与社区交流入口。"
keywords: ["GoFrame", "GoFrame入门", "写在最前", "Go语言学习", "快速开始", "项目脚手架", "AI Vibe Coding", "GoFrame Skills", "gf agents", "llms.txt", "DeepWiki", "WEB服务开发", "微服务开发", "数据库ORM", "社区案例", "贡献指南"]
---

# 写在最前

朋友，你来晚了，不过没关系，我们的故事从现在开始，我们准备了一些使用指南，助你快速了解 `GoFrame`。

## 初次见面

### 语言入门

对于 `Go` 语言新手，我们强烈建议先学习 `Go` 语言的基础知识，所谓万丈高楼平地起，只有打好基础，才能少走弯路，事半功倍。

这里我们推荐一些学习资料，开发前可以参考[准备开发环境](https://goframe.org/docs/install-go)：

- [Go 官网](https://go.dev/)（[国内镜像](https://golang.google.cn/)）
  - [《Go 之旅》](https://tour.go-zh.org/) — 交互式教程，快速上手
- 书籍推荐
  - [《Go 语言圣经》](http://books.studygolang.com/gopl-zh/) — 必读
  - [《Go 语言设计与实现》](https://draven.co/golang/)
  - [《Go 语言高性能编程》](https://geektutu.com/post/high-performance-go.html)
  - [《Go 语言高级编程》](https://chai2010.cn/advanced-go-programming-book/)
  - [《Go 语言 101》](https://gfw.go101.org/)
  - [《Go 语言标准库》](https://books.studygolang.com/The-Golang-Standard-Library-by-Example/)
  - [《数据结构与算法》](https://github.com/yezihack/algo)
  - [《Go 语言设计模式》- senghoo](https://github.com/senghoo/golang-design-pattern)
  - [《Go 语言设计模式》- lee501](https://github.com/lee501/go-patterns)

### 技术选型

还在犹豫？推荐阅读来自用户投稿的[框架比较选型](https://goframe.org/articles/framework-comparison-goframe-beego-iris-gin)，我们也收集了一些[社区案例](https://goframe.org/showcase)。

## 开始使用

从这里开始我们默认你已经掌握 `Go` 语言基础，虽然上手 `GoFrame` 简直易如反掌，但说实话我们的文档太多太详细了，直接阅读估计头大。

所以我们建议你先阅读下面的文档，然后再根据自己的需求选择性地阅读对应的文档，下面让我们开始 `GoFrame` 的开发之旅！

### 入门

大家学习编程都是从 `Hello World` 开始的，`GoFrame` 也不例外，我们先从 [Hello World](https://goframe.org/quick/install) 开始。

接下来通过一个 [web 服务](https://goframe.org/quick/hello-world) 的例子，进一步了解 `GoFrame` 的使用。

### 模块使用

`GoFrame` 提供了很多独立的模块，在不使用框架的情况下也是可以单独使用，可以通过[模块列表](https://goframe.org/docs/components)了解。

:::info 注意
`Go` 语言是按需编译的，没有使用的模块不会被编译进去目标文件。
:::

### 工具

为了提高开发效率，我们也开发了一个[脚手架工具](https://goframe.org/quick/scaffold)，可以帮助你快速生成项目模板。

### AI 辅助开发

如果你日常使用 `Claude Code`、`Cursor`、`Codex`、`GitHub Copilot`、`Gemini CLI`、`Windsurf`、`Antigravity` 等 `AI` 编码工具开发 `GoFrame` 项目，推荐先浏览官方的 [AI Vibe Coding](https://goframe.org/ai/vibe-coding) 栏目：

- **[GoFrame Skills](https://goframe.org/ai/goframe-skills)**：官方 `goframe-v2` 技能集（`npx skills add github.com/gogf/skills`），让 `AI` 编辑器深度理解 `GoFrame` 开发规范与最佳实践；
- **[本地 Agent 配置 (`gf agents`)](https://goframe.org/ai/local-agents)**：`gf CLI` 内置命令，将项目的 `AGENTS.md` 与 `.agents/` 规范源通过相对软链统一接入 67 款本地 `AI` 编程工具；
- **[AI 文档索引与 LLMs 支持 (`llms.txt`)](https://goframe.org/ai/llms-txt)**：提供 `/llms.txt`、覆盖全站层级目录的栏目 `.llms.txt` 轻量索引与单页 `.md` 原文端点，便于 `AI` 编辑器与自定义 `Agent` / `RAG` 高精度查证官方文档。

### 进阶

在入门之后，根据你的开发需求选择性地阅读下面的文档：

- [WEB 服务开发](https://goframe.org/docs/web)
- [微服务开发](https://goframe.org/docs/micro-service)
- [数据库 ORM](https://goframe.org/docs/core/gdb)
- [功能示例](https://goframe.org/examples/grpc)

同时社区也贡献了一些完整项目的[社区教程](https://goframe.org/course)，另外我们收集了一些[社区案例](https://goframe.org/showcase)。

## 遇到问题

在使用的过程中遇到问题，可以通过以下方式获取帮助：

1. 问问 AI
   1. [DeepWiki](https://deepwiki.com/gogf/gf)（基于 `GoFrame` 源码索引的 `AI` 问答与架构解析）
   2. [腾讯元器](https://yuanqi.tencent.com/webim/#/chat/jfHhOV?appid=1961322209885207296)
   3. [codewiki.google](https://codewiki.google/github.com/gogf/gf)
   4. 在本地 `AI` 编辑器中直接引入官方 [llms.txt](https://goframe.org/llms.txt) 或配置 [GoFrame Skills](https://goframe.org/ai/goframe-skills)
2. 查看文档，在文档右上方进行搜索，每页文档的底部有留言板。
3. [社区交流](https://goframe.org/share/group)
4. [查看源码](https://github.com/gogf/gf)

## 参与改进

### 功能建议和 bug 提交

在使用过程中遇到问题或是有更好的建议，欢迎[提交](https://github.com/gogf/gf/issues)。

### 共同开发

想跟我们一起开发 `GoFrame` 框架吗？欢迎你的加入！在你开始之前，先阅读[贡献指南](https://goframe.org/supportus/pr)。
