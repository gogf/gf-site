---
title: "AI Vibe Coding"
url: "https://goframe.org/en/ai/vibe-coding"
markdown_url: "https://goframe.org/en/ai/vibe-coding.md"
locale: "en"
version: "2.10.x(Latest)"
section: "AI Assisted Development"
category: "AI Assisted Development / vibe-coding"
published: "2026-02-28"
updated: "2026-12-21"
description: "The future of software development is deeply integrated with AI. GoFrame delivers a complete AI-assisted development toolchain combining GoFrame Skills (the goframe-v2 skill set), the gf agents CLI command for symlinking AGENTS.md and .agents/ across 67 local AI coding tools, and AI-native website documentation endpoints (llms.txt, hierarchical per-section .llms.txt indexes, per-page .md sources, and search-index.json)."
keywords: ["AI", "GoFrame", "AI Vibe Coding", "AI programming", "GoFrame Skills", "goframe-v2", "gf agents", "AGENTS.md", "llms.txt", "Section Indexes", "search-index.json", "AI editor", "code generation", "best practices", "AI toolchain", "MCP", "RAG", "LLM"]
---

# AI Vibe Coding

## About This Section

The future of software development is defined by deep integration with `AI`. As large language models continue to evolve, `AI` is fundamentally transforming how developers work — from code generation and architecture design to troubleshooting, `AI` has become an indispensable productivity partner.

The `GoFrame` open-source team continuously invests in native `AI` compatibility so assistants can understand `GoFrame` engineering conventions accurately with minimal context overhead and produce production-grade code. This section brings together `GoFrame`'s `AI` developer toolchain, local editor setup guides, and best practices.

## GoFrame AI Toolchain Overview

`GoFrame` provides three complementary `AI` pillars spanning **coding convention injection**, **multi-editor team configuration**, and **machine-readable official documentation**:

| Pillar | Focus | Primary Entry / Command | Best For |
| --- | --- | --- | --- |
| **[GoFrame Skills](https://goframe.org/en/ai/goframe-skills)** | Official `Agent Skills` package (identifier: `goframe-v2`) | `npx skills add github.com/gogf/skills` | Teaching mainstream `AI` editors `GoFrame v2` conventions, component idioms, and real-world patterns for token-efficient code generation, refactoring, migration, and unit testing |
| **[Local Agent Setup (`gf agents`)](https://goframe.org/en/ai/local-agents)** | Built-in `gf CLI` symlink manager (`v2.10.4+`) | `gf agents` / `gf agents --agent=<tool>` | Binding a repository's canonical `AGENTS.md` and `.agents/` directory to **67** local `AI` coding tools (`v2.10.6`) via relative symlinks, eliminating multi-editor config drift across teams |
| **[AI Docs Index & LLMs Support (`llms.txt`)](https://goframe.org/en/ai/llms-txt)** | Build-time `AI`-native machine-readable docs layer | `/en/llms.txt`, `/en/<column>.llms.txt`, `/en/<slug>.md`, `/en/search-index.json` | Feeding authoritative, noise-free documentation into `Cursor @Docs`, `Claude Projects`, `MCP` servers, and custom `Agent` / `RAG` pipelines via hierarchical per-section `.llms.txt` indexes and clean `.md` endpoints |

## Recommended Workflow

1. **Install the official skill set**: Run `npx skills add github.com/gogf/skills` to install `goframe-v2` so your `AI` editor follows `GoFrame` conventions out of the box.
2. **Standardize team repositories**: Maintain `AGENTS.md` and `.agents/skills/` as your repository's single source of truth. Teammates using built-in tools (`Cursor`, `Codex`, `GitHub Copilot`, `Antigravity`, `Warp`, `Zed`, etc.) get immediate discovery, while teammates using editors with private paths (`Claude Code`, `Gemini CLI`, `Windsurf`, `Trae`, `Roo Code`, etc.) run `gf agents` once locally to link everything automatically.
3. **Connect authoritative docs on demand**: For deep component lookups, long-context projects, or custom `RAG` pipelines, point your tool to `https://goframe.org/en/llms.txt`, copy any section's `.llms.txt` index from its top-right button (such as `https://goframe.org/en/docs/core/gdb.llms.txt`), or append `.md` to any documentation URL for clean Markdown source.

## Related Content

## Directory Index

- [GoFrame Skills](https://goframe.org/en/ai/goframe-skills.md): GoFrame Skills (skill identifier: goframe-v2) is a curated AI skill set tailored for the GoFrame v2 framework, enabling…
- [Local Agent Setup (gf agents)](https://goframe.org/en/ai/local-agents.md): gf agents is a built-in GoFrame CLI command introduced in v2.10.4 that maps local AI coding-assistant paths to…
- [AI Docs Index & LLMs Support (llms.txt)](https://goframe.org/en/ai/llms-txt.md): The GoFrame documentation website ships a complete AI-native, machine-readable documentation layer with bilingual llms.…
