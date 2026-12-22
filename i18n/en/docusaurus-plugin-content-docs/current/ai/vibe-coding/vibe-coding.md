---
slug: '/ai/vibe-coding'
title: 'AI Vibe Coding'
sidebar_position: 0
hide_title: true
description: 'The future of software development is deeply integrated with AI. GoFrame delivers a complete AI-assisted development toolchain: a business-project AGENTS.md template and one-shot initialization prompt that chain GoFrame Skills (the goframe-v2 skill set), the gf agents CLI command for symlinking AGENTS.md and .agents/ across 67 local AI coding tools, AI-native website documentation endpoints (llms.txt, hierarchical per-section .llms.txt indexes, per-page .md sources, and search-index.json), and a local MCP server via gf mcp that exposes allowlisted CLI commands, composite workflows, and gf run runtime control as MCP tools.'
keywords: ['AI', 'GoFrame', 'AI Vibe Coding', 'AI programming', 'AGENTS.md', 'initialization prompt', 'project template', 'GoFrame Skills', 'goframe-v2', 'gf agents', 'llms.txt', 'Section Indexes', 'search-index.json', 'AI editor', 'code generation', 'best practices', 'AI toolchain', 'MCP', 'RAG', 'LLM']
---

## About This Section

The future of software development is defined by deep integration with `AI`. As large language models continue to evolve, `AI` is fundamentally transforming how developers work — from code generation and architecture design to troubleshooting, `AI` has become an indispensable productivity partner.

The `GoFrame` open-source team continuously invests in native `AI` compatibility so assistants can understand `GoFrame` engineering conventions accurately with minimal context overhead and produce production-grade code. This section brings together `GoFrame`'s `AI` developer toolchain, local editor setup guides, and best practices.

## GoFrame AI Toolchain Overview

`GoFrame` provides five complementary `AI` pillars spanning **project convention bootstrap**, **coding convention injection**, **multi-editor team configuration**, **machine-readable official documentation**, and **local tool invocation**:

| Pillar | Focus | Primary Entry / Command | Best For |
| --- | --- | --- | --- |
| **[Project AGENTS.md Template & Init Prompt](./项目AGENTS模板与初始化提示词.md)** | Business-project rules template and one-shot initialization prompt | `curl -fsSL https://goframe.org/AGENTS.md -o AGENTS.md` / copy the official prompt | Bootstrapping `AGENTS.md` and `.agents/` for any project depending on `github.com/gogf/gf/v2`, chaining Skills, `gf agents`, `llms.txt`, and `gf mcp`, then verifying the build |
| **[GoFrame Skills](./GoFrame%20Skills.md)** | Official `Agent Skills` package (identifier: `goframe-v2`) | `npx skills add github.com/gogf/skills` | Teaching mainstream `AI` editors `GoFrame v2` conventions, component idioms, and real-world patterns for token-efficient code generation, refactoring, migration, and unit testing |
| **[Local Agent Setup (`gf agents`)](./本地Agent配置-gf%20agents.md)** | Built-in `gf CLI` symlink manager (`v2.10.4+`) | `gf agents` / `gf agents --agent=<tool>` | Binding a repository's canonical `AGENTS.md` and `.agents/` directory to **67** local `AI` coding tools (`v2.10.6`) via relative symlinks, eliminating multi-editor config drift across teams |
| **[AI Docs Index & LLMs Support (`llms.txt`)](./AI文档索引与LLMs支持.md)** | Build-time `AI`-native machine-readable docs layer | `/en/llms.txt`, `/en/<column>.llms.txt`, `/en/<slug>.md`, `/en/search-index.json` | Feeding authoritative, noise-free documentation into `Cursor @Docs`, `Claude Projects`, `MCP` servers, and custom `Agent` / `RAG` pipelines via hierarchical per-section `.llms.txt` indexes and clean `.md` endpoints |
| **[MCP Server (`gf mcp`)](../../docs/开发工具/MCP服务器-mcp.md)** | Local `MCP Server` over `stdio` | `gf mcp --root /path/to/your/project` | Mapping reviewed allowlisted `gf CLI` commands, composite workflows, and `gf run` runtime control to `MCP Tools`, with risk annotations, `dryRun`/`overwrite` write guards, and hot-reload observation |

## Recommended Workflow

1. **Bootstrap with one prompt**: Open an `AI` coding assistant at the project root and use the [Project AGENTS.md Template & Init Prompt](./项目AGENTS模板与初始化提示词.md) to confirm the `github.com/gogf/gf/v2` dependency, create `AGENTS.md` and `.agents/`, install the `goframe-v2` skill, run `gf agents` for your local tool, output a `gf mcp` configuration snippet, and verify with `go build ./...`.
2. **Standardize team repositories**: Commit the refined `AGENTS.md` and `.agents/skills/` as your repository's single source of truth. Teammates using built-in tools (`Cursor`, `Codex`, `GitHub Copilot`, `Antigravity`, `Warp`, `Zed`, etc.) get immediate discovery, while teammates using editors with private paths (`Claude Code`, `Gemini CLI`, `Windsurf`, `Trae`, `Roo Code`, etc.) run `gf agents` once locally to link everything automatically. Use `npx skills add github.com/gogf/skills` or `npx skills update` to maintain the skill version.
3. **Connect authoritative docs on demand**: For deep component lookups, long-context projects, or custom `RAG` pipelines, point your tool to `https://goframe.org/en/llms.txt`, copy any section's `.llms.txt` index from its top-right button (such as `https://goframe.org/en/docs/core/gdb.llms.txt`), or append `.md` to any documentation URL for clean Markdown source.
4. **Expose local CLI tools on demand**: Configure `gf mcp` in an `MCP`-capable coding agent so it can invoke allowlisted `gf` commands and composite workflows, and observe hot-reload runtime state through `gf_run_*`, such as `gf gen dao`, `gf_workflow_sync_api`, and `gf_run_start`.

## Related Content

import DocCardList from '@theme/DocCardList';

<DocCardList />
