---
slug: '/ai/vibe-coding'
title: 'AI Vibe Coding'
sidebar_position: 0
hide_title: true
description: '未来软件开发的大趋势是与 AI 的深度结合，GoFrame 框架提供完整的 AI 辅助开发工具链：通过项目 AGENTS.md 模板与一条式初始化提示词一键串联 GoFrame Skills（goframe-v2 技能集）、gf agents 本地多编辑器软链配置（支持 67 款工具）、官网 AI 原生文档服务（llms.txt、多级栏目 .llms.txt 轻量索引、单页 .md 原文与 search-index.json）以及通过 gf mcp 将白名单 CLI 命令、复合工作流与 gf run 运行态控制映射为 MCP Tools 的本地 MCP Server，助力开发者高效完成代码生成、架构设计与工程排查。'
keywords: ['AI', 'GoFrame', 'AI Vibe Coding', 'AI编程', 'AGENTS.md', '初始化提示词', '项目模板', 'GoFrame Skills', 'goframe-v2', 'gf agents', 'llms.txt', '栏目索引', 'search-index.json', 'AI编辑器', '代码生成', '最佳实践', 'AI工具链', 'MCP', 'RAG', '大模型']
---

## 关于本栏目

未来软件开发的大趋势是与 `AI` 的深度结合。随着大模型能力的持续演进，`AI` 正在深刻改变开发者的工作方式——从代码生成、架构设计到问题排查，`AI` 已成为不可或缺的生产力工具。

`GoFrame` 开源团队持续投入框架对 `AI` 的原生适配能力，让 `AI` 能够以更低的上下文成本、更准确地理解 `GoFrame` 工程规范并产出生产级代码。本栏目集中汇总 `GoFrame` 的 `AI` 辅助开发工具链、编辑器配置方案与最佳实践。

## GoFrame AI 能力全景

`GoFrame` 目前围绕**项目规范初始化**、**编码规范注入**、**团队本地环境协同**、**官网全量文档机器可读**与**本地工具调用**五个层面，构建了彼此互补的 `AI` 基础设施：

| 能力模块 | 核心定位 | 关键入口 / 命令 | 适用场景 |
| --- | --- | --- | --- |
| **[项目 AGENTS.md 模板与初始化提示词](./项目AGENTS模板与初始化提示词.md)** | 面向业务项目的规范模板与一条式初始化提示词 | `curl -fsSL https://goframe.org/AGENTS.md -o AGENTS.md` / 复制官方提示词 | 为依赖 `github.com/gogf/gf/v2` 的项目一键创建 `AGENTS.md` 与 `.agents/`，串联 Skills、`gf agents`、`llms.txt` 与 `gf mcp` 并完成编译验证 |
| **[GoFrame Skills](./GoFrame%20Skills.md)** | 官方 `Agent Skills` 技能集（标识名：`goframe-v2`） | `npx skills add github.com/gogf/skills` | 让主流 `AI` 编辑器主动遵循 `GoFrame v2` 工程规范、组件约定与实战模式，低 Token 占用指导代码生成、重构、迁移与单测编写 |
| **[本地Agent配置 (`gf agents`)](./本地Agent配置-gf%20agents.md)** | `gf CLI` 内置的多编辑器配置同步工具（`v2.10.4+`） | `gf agents` / `gf agents --agent=<tool>` | 将项目单一规范源（`AGENTS.md` 与 `.agents/`）通过相对符号链接统一映射到 **67** 款本地 `AI` 编程工具（`v2.10.6`），彻底消除多人多编辑器配置漂移 |
| **[AI文档索引与LLMs支持 (`llms.txt`)](./AI文档索引与LLMs支持.md)** | 官网构建期生成的 `AI` 原生机器可读文档体系 | `/llms.txt`、`/<column>.llms.txt`、`/<slug>.md`、`/search-index.json` | 面向 `Cursor @Docs`、`Claude Projects`、`MCP` 与自定义 `Agent`/`RAG` 管线，提供中英文双语、按文档目录层级划分的栏目 `.llms.txt` 轻量索引与纯净 `.md` 原文端点 |
| **[MCP服务器 (`gf mcp`)](../../docs/开发工具/MCP服务器-mcp.md)** | 基于 `stdio` 的本地 `MCP Server` | `gf mcp --root /path/to/your/project` | 将经过核对的白名单 `gf CLI` 命令、复合工作流与 `gf run` 运行态控制映射为 `MCP Tools`，支持风险注解、`dryRun`/`overwrite` 写入守卫与热编译观察 |

## 推荐上手路径

1. **一条提示词完成初始化**：在项目根目录打开 `AI` 编码助手，使用 [项目 AGENTS.md 模板与初始化提示词](./项目AGENTS模板与初始化提示词.md) 自动确认 `github.com/gogf/gf/v2` 依赖、创建 `AGENTS.md` 与 `.agents/`、安装 `goframe-v2` 技能、执行 `gf agents` 绑定本地工具、给出 `gf mcp` 配置示例并运行 `go build ./...` 验证。
2. **统一团队仓库规范**：将生成并完善后的 `AGENTS.md` 与 `.agents/skills/` 提交至 `Git`；使用原生工具（如 `Cursor`、`Codex`、`GitHub Copilot`、`Antigravity`、`Warp`、`Zed` 等）的成员开箱即用，使用私有路径工具（如 `Claude Code`、`Gemini CLI`、`Windsurf`、`Trae`、`Roo Code` 等）的成员在本地运行一次 `gf agents` 即可完成软链绑定，也可用 `npx skills add github.com/gogf/skills` 或 `npx skills update` 维护技能版本。
3. **按需接入官网权威文档**：当需要深度查证特定组件细节或搭建长上下文知识库 / `RAG` 时，直接接入 `https://goframe.org/llms.txt`、在任意栏目页右上角一键复制对应栏目的 `.llms.txt`（如 `https://goframe.org/docs/core/gdb.llms.txt`），或在任意文档 URL 后追加 `.md` 拉取纯净 Markdown 原文。
4. **按需开放本地 CLI 工具**：在支持 `MCP` 的编码助手中配置 `gf mcp`，让助手通过工具调用执行白名单内的 `gf` 命令、复合工作流，并使用 `gf_run_*` 观察热编译运行状态，例如 `gf gen dao`、`gf_workflow_sync_api` 与 `gf_run_start`。

## 相关内容

import DocCardList from '@theme/DocCardList';

<DocCardList />
