---
title: "AI Vibe Coding"
url: "https://goframe.org/ai/vibe-coding"
markdown_url: "https://goframe.org/ai/vibe-coding.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "AI 辅助开发"
category: "AI 辅助开发 / vibe-coding"
published: "2026-02-28"
updated: "2026-12-21"
description: "未来软件开发的大趋势是与 AI 的深度结合，GoFrame 框架提供完整的 AI 辅助开发工具链，串联 GoFrame Skills（goframe-v2 技能集）、gf agents 本地多编辑器软链配置（支持 67 款工具）以及官网 AI 原生文档服务（llms.txt、多级栏目 .llms.txt 轻量索引、单页 .md 原文与 search-index.json），助力开发者高效完成代码生成、架构设计与工程排查。"
keywords: ["AI", "GoFrame", "AI Vibe Coding", "AI编程", "GoFrame Skills", "goframe-v2", "gf agents", "AGENTS.md", "llms.txt", "栏目索引", "search-index.json", "AI编辑器", "代码生成", "最佳实践", "AI工具链", "MCP", "RAG", "大模型"]
---

# AI Vibe Coding

## 关于本栏目

未来软件开发的大趋势是与 `AI` 的深度结合。随着大模型能力的持续演进，`AI` 正在深刻改变开发者的工作方式——从代码生成、架构设计到问题排查，`AI` 已成为不可或缺的生产力工具。

`GoFrame` 开源团队持续投入框架对 `AI` 的原生适配能力，让 `AI` 能够以更低的上下文成本、更准确地理解 `GoFrame` 工程规范并产出生产级代码。本栏目集中汇总 `GoFrame` 的 `AI` 辅助开发工具链、编辑器配置方案与最佳实践。

## GoFrame AI 能力全景

`GoFrame` 目前围绕**编码规范注入**、**团队本地环境协同**与**官网全量文档机器可读**三个层面，构建了彼此互补的 `AI` 基础设施：

| 能力模块 | 核心定位 | 关键入口 / 命令 | 适用场景 |
| --- | --- | --- | --- |
| **[GoFrame Skills](https://goframe.org/ai/goframe-skills)** | 官方 `Agent Skills` 技能集（标识名：`goframe-v2`） | `npx skills add github.com/gogf/skills` | 让主流 `AI` 编辑器主动遵循 `GoFrame v2` 工程规范、组件约定与实战模式，低 Token 占用指导代码生成、重构、迁移与单测编写 |
| **[本地Agent配置 (`gf agents`)](https://goframe.org/ai/local-agents)** | `gf CLI` 内置的多编辑器配置同步工具（`v2.10.4+`） | `gf agents` / `gf agents --agent=<tool>` | 将项目单一规范源（`AGENTS.md` 与 `.agents/`）通过相对符号链接统一映射到 **67** 款本地 `AI` 编程工具（`v2.10.6`），彻底消除多人多编辑器配置漂移 |
| **[AI文档索引与LLMs支持 (`llms.txt`)](https://goframe.org/ai/llms-txt)** | 官网构建期生成的 `AI` 原生机器可读文档体系 | `/llms.txt`、`/<column>.llms.txt`、`/<slug>.md`、`/search-index.json` | 面向 `Cursor @Docs`、`Claude Projects`、`MCP` 与自定义 `Agent`/`RAG` 管线，提供中英文双语、按文档目录层级划分的栏目 `.llms.txt` 轻量索引与纯净 `.md` 原文端点 |

## 推荐上手路径

1. **安装官方技能集**：执行 `npx skills add github.com/gogf/skills` 安装 `goframe-v2` 技能，为日常编码注入 `GoFrame` 核心规范与示例。
2. **统一团队仓库规范**：在项目根目录维护 `AGENTS.md` 与 `.agents/skills/` 并提交至 `Git`；使用原生工具（如 `Cursor`、`Codex`、`GitHub Copilot`、`Antigravity`、`Warp`、`Zed` 等）的成员开箱即用，使用私有路径工具（如 `Claude Code`、`Gemini CLI`、`Windsurf`、`Trae`、`Roo Code` 等）的成员在本地运行一次 `gf agents` 即可完成软链绑定。
3. **按需接入官网权威文档**：当需要深度查证特定组件细节或搭建长上下文知识库 / `RAG` 时，直接接入 `https://goframe.org/llms.txt`、在任意栏目页右上角一键复制对应栏目的 `.llms.txt`（如 `https://goframe.org/docs/core/gdb.llms.txt`），或在任意文档 URL 后追加 `.md` 拉取纯净 Markdown 原文。

## 相关内容

## 目录导航

- [GoFrame Skills](https://goframe.org/ai/goframe-skills.md)：GoFrame Skills（技能标识名 goframe-v2）是专为 GoFrame v2 框架定制的 AI 技能集，帮助 AI 编辑器深度理解 GoFrame 的开发规范与最佳实践，从而生成高质量、生产就绪的代码。本文介绍技能安装与更…
- [本地Agent配置 (gf agents)](https://goframe.org/ai/local-agents.md)：gf agents 是 GoFrame CLI 自 v2.10.4 起提供的本地 AI 编码助手配置工具，通过相对符号链接将各类编辑器的私有技能目录、斜杠命令目录与规则文件统一映射到项目的 AGENTS.md 与 .agents/ 规范源…
- [AI文档索引与LLMs支持 (llms.txt)](https://goframe.org/ai/llms-txt.md)：GoFrame 官网内置了完整的 AI 原生机器可读文档体系，支持中英文 llms.txt 入口索引、按文档层级自动生成的全站多级栏目 .llms.txt 轻量索引、任意文档 URL 追加 .md 获取纯净 Markdown 原文，以及结…
