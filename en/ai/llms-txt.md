---
title: "AI Docs Index & LLMs Support (llms.txt)"
url: "https://goframe.org/en/ai/llms-txt"
markdown_url: "https://goframe.org/en/ai/llms-txt.md"
locale: "en"
version: "2.10.x(Latest)"
section: "AI Assisted Development"
category: "AI Assisted Development / vibe-coding"
published: "2026-12-18"
updated: "2026-12-21"
description: "The GoFrame documentation website ships a complete AI-native, machine-readable documentation layer with bilingual llms.txt indexes, hierarchical per-section .llms.txt indexes matching the docs structure, clean per-page Markdown via .md suffixes, a structured search-index.json, and Atom/JSON feeds. This guide explains every endpoint and how to integrate them into Cursor, Claude Projects, and custom Agent or RAG pipelines."
keywords: ["GoFrame", "llms.txt", "AI documentation index", "LLMs", "Section Indexes", "search-index.json", "Markdown", "Cursor", "Claude Projects", "RAG", "AI Agent", "MCP", "GEO", "machine-readable docs", "Atom Feed", "JSON Feed", "GoFrame Skills"]
---

# AI Docs Index & LLMs Support (llms.txt)

## Overview

To help large language models (`LLM`s), `AI` coding editors, and custom `Agent` / `RAG` pipelines consume `GoFrame` documentation accurately with minimal noise, the official website generates a full `AI`-native, machine-readable layer at build time. It follows the open [llmstxt.org](https://llmstxt.org/) convention and is published in both **Chinese** and **English**.

Key design goals include:

- **Latest version only (`current`)**: Historical archived versions and draft pages are excluded from `AI` endpoints so models always reference current `API`s and best practices without stale context pollution.
- **Clean Markdown output**: Site chrome, `MDX` imports, and HTML comments are stripped; directory card lists are expanded into standard Markdown links, and internal doc/image links are rewritten to canonical absolute URLs.
- **Layered loading for any context budget**: Choose between the full-site index (`llms.txt`), per-section lightweight indexes (`<column-slug>.llms.txt`), structured search metadata (`search-index.json`), and individual `.md` pages.

## Machine-Readable Endpoints

| Endpoint Type | Chinese Site URL | English Site URL | Purpose |
| --- | --- | --- | --- |
| `LLMs` Entry Index | `https://goframe.org/llms.txt` | `https://goframe.org/en/llms.txt` | Primary `AI` entry point listing machine-readable endpoints, core section `.llms.txt` indexes, curated starting docs, and full directory links |
| Per-Section Index | `https://goframe.org/<column-slug>.llms.txt` | `https://goframe.org/en/<column-slug>.llms.txt` | Lightweight hierarchical index generated for every documentation section (summaries, heading outlines, token counts, and sub-section links, without full bodies) |
| Clean Page Markdown | `https://goframe.org/<slug>.md` | `https://goframe.org/en/<slug>.md` | Append `.md` to any latest public doc URL to retrieve its cleaned Markdown source |
| Structured Search Index | `https://goframe.org/search-index.json` | `https://goframe.org/en/search-index.json` | `schemaVersion: 1.0` JSON metadata with heading outlines, keywords, section index links, and estimated token counts |
| Documentation Feeds | `https://goframe.org/feed.xml` / `feed.json` | `https://goframe.org/en/feed.xml` / `feed.json` | `Atom 1.0` and `JSON Feed 1.1` feeds for tracking documentation updates and release notes |

## LLMs.txt Entry Index

Access the bilingual entry indexes directly:

- Chinese index: [https://goframe.org/llms.txt](https://goframe.org/llms.txt)
- English index: [https://goframe.org/en/llms.txt](https://goframe.org/en/llms.txt)

Each `llms.txt` file is organized into five parts:

1. **Machine-Readable Endpoints**: Links to `search-index.json`, `Atom` / `JSON Feed`, the alternate locale's `llms.txt`, the `GoFrame Skills` repository, and both `.md` and per-section `.llms.txt` URL conventions.
2. **Section Indexes (`.llms.txt`)**: Hierarchical list of core top-level and primary sub-section `.llms.txt` entry points with document counts and estimated token totals, recursively linking into every nested sub-section.
3. **Start Here**: 8 curated foundational documents (Preface, Installation, Hello World, `g` Object Manager, `gdb` Database ORM, Strict Routing, `gf gen` Codegen, and `GoFrame Skills`) that quickly orient an agent to `GoFrame`'s architecture.
4. **Core Documentation Sections**: Categorized section `.llms.txt` pointers, `.md` links, and one-line descriptions across Quick Start, Project Scaffold, Core Components, Web Server, Microservices, Observability, Components, Framework Design, Development Tools, Deployment, AI Assisted Development, Examples, References, and FAQ.
5. **Optional**: Following the `llmstxt.org` specification, hands-on tutorials, community articles, release notes, and external resources are grouped under `Optional` so context-constrained agents can trim them first.

## Clean Single-Page Markdown (.md)

Convention: **append `.md` to any latest public documentation URL to fetch its clean Markdown source**. For example:

```bash
# Fetch the English installation guide as clean Markdown
curl -sSL https://goframe.org/en/quick/install.md

# Fetch the English Database ORM overview as clean Markdown
curl -sSL https://goframe.org/en/docs/core/gdb.md

# Fetch the Chinese installation guide as clean Markdown
curl -sSL https://goframe.org/quick/install.md
```

Compared with scraping HTML pages, the `.md` endpoints provide:

- **Standardized YAML Frontmatter**: Includes `title`, `url`, `markdown_url`, `locale`, `version`, `section`, `category`, `published`, `updated`, `description`, and `keywords`.
- **Normalized Markdown body**: Strips `MDX` imports and HTML comments, expands `DocCardList` components into clean bullet lists, converts `Tabs` / `TabItem` blocks into plain Markdown headings, and resolves relative doc links and image paths to full `https://goframe.org` URLs.

## Per-Section Lightweight Indexes (.llms.txt) & Page GEO Actions

Instead of packaging the site into a handful of oversized full-text topic files, the website automatically generates a lightweight `.llms.txt` index mirroring the documentation hierarchy for **every nested section** in both English and Chinese. For example:

```bash
# Fetch the English Core Components section index
curl -sSL https://goframe.org/en/docs/core.llms.txt

# Fetch the English Database ORM section index
curl -sSL https://goframe.org/en/docs/core/gdb.llms.txt

# Fetch the English Web Routing section index
curl -sSL https://goframe.org/en/docs/web/router.llms.txt

# Fetch the Chinese Database ORM section index
curl -sSL https://goframe.org/docs/core/gdb.llms.txt
```

Each section `.llms.txt` contains lightweight navigation metadata only (no full document bodies): section path, overview `.md` link, document and token counts, parent section index, child sub-section `.llms.txt` indexes, and grouped `.md` links with summaries, `H2` section outlines, and keywords. AI agents can pick the exact 1–3 relevant pages with minimal token overhead before fetching their `.md` sources.

To make these endpoints effortless to share with AI assistants, latest-version pages include built-in top-right GEO controls:

- **Top-right toolbar on article & section pages**: Every latest-version page shares the same compact capsule pill with one-click **Copy Markdown**, a raw `.md` link, and the **Section AI Index** (`llms.txt`) popover (showing the current and parent sections on articles, plus all child sub-section indexes on section landing pages).
- **Sub-section directory cards**: Each sub-section card inside a category page displays a quick `llms.txt` copy/open badge in its top-right corner so you can grab any sub-section index directly.
- **Automatic `<head>` discovery**: Every latest-version doc and section page exposes both `<link rel="alternate" type="text/markdown">` and `<link rel="alternate" type="text/plain" href="...llms.txt">` metadata tags.

## Structured Search Index (search-index.json)

`https://goframe.org/en/search-index.json` (Chinese: `https://goframe.org/search-index.json`) exposes a machine-friendly `schemaVersion: "1.0"` JSON contract for autonomous agents, `MCP` servers, and custom search backends:

- **`site` metadata**: Site title, base URL, locale, HTML language, docs version, `llms.txt` URL, alternate locale links, `Atom`/`JSON` feeds, source/skills repositories, the full hierarchical `columnIndexes` list, generation timestamp, and total document count.
- **`documents` entries**: Each public document includes:
  - Identity: `id`, `slug`, `title`, `description`, `url`, `markdownUrl`
  - Taxonomy: `section`, `categoryPath`, `columnLlmsUrl`, `keywords`, `isCategoryIndex`
  - Structure & budget: `headings` (`H2`/`H3` outline with anchor `id`s), `charCount`, `estimatedTokens`, `hasMermaid`
  - Freshness: `publishedAt`, `updatedAt`

This enables an efficient **two-stage retrieval pattern**: filter candidates locally using `title`, `keywords`, `headings`, `section`, `categoryPath`, and `estimatedTokens`, then fetch only the exact `markdownUrl` pages needed.

## Integrating with AI Tools

### Cursor (`@Docs` and Direct Fetch)

1. Open `Cursor Settings` -> `Features` / `Indexing & Docs` -> `Docs` and add a new documentation source.
2. Add `https://goframe.org/en/llms.txt` (or copy the exact section `.llms.txt` URL from any section page's top-right button, such as `https://goframe.org/en/docs/web.llms.txt` or `https://goframe.org/en/docs/core/gdb.llms.txt`).
3. Reference the indexed docs via `@Docs` in chat. For pinpoint lookups on a specific component, append `.md` to the page URL and pass it directly in your prompt.

### Claude Projects & Knowledge Bases

When configuring a `Claude Project` or long-context knowledge base for a `GoFrame` codebase, attach the relevant section `.llms.txt` indexes (such as `https://goframe.org/en/docs/core/gdb.llms.txt` and `https://goframe.org/en/docs/web.llms.txt`) or fetch the exact `.md` files needed:

```bash
# Download the Database ORM and Web Service Development section indexes
curl -sSLO https://goframe.org/en/docs/core/gdb.llms.txt
curl -sSLO https://goframe.org/en/docs/web.llms.txt
```

Because `.md` mirrors and section `.llms.txt` files are pre-cleaned Markdown with intact Go code blocks and source URLs, they deliver far higher signal-to-noise ratio than raw HTML exports.

### Custom Agents, RAG & MCP Pipelines

You can query `search-index.json` with `curl` and `jq` to discover relevant `.md` URLs and check token cost before fetching:

```bash
# Find ORM docs mentioning "transaction" along with estimated tokens and Markdown URLs
curl -sSL https://goframe.org/en/search-index.json \
  | jq -r '.documents[]
    | select((.slug | startswith("/docs/core/gdb")) and (((.title + " " + .description) | ascii_downcase) | contains("transaction")))
    | "\(.title) (\(.estimatedTokens) tokens) -> \(.markdownUrl)"'
```

In Go services or custom `MCP` servers, you can fetch the index and individual Markdown pages directly with `GoFrame`'s `g.Client()`:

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
	raw := g.Client().GetContent(ctx, "https://goframe.org/en/search-index.json")

	var idx SearchIndex
	if err := json.Unmarshal([]byte(raw), &idx); err != nil {
		g.Log().Fatalf(ctx, "unmarshal search-index failed: %v", err)
	}

	for _, doc := range idx.Documents {
		if strings.HasPrefix(doc.Slug, "/docs/web") && strings.Contains(strings.ToLower(doc.Title), "strict") {
			fmt.Printf("%s (%d tokens): %s\n", doc.Title, doc.EstimatedTokens, doc.MarkdownURL)
			// Fetch clean Markdown source on demand
			md := g.Client().GetContent(ctx, doc.MarkdownURL)
			fmt.Printf("Loaded %d bytes of Markdown\n", len(md))
			break
		}
	}
}
```

For incremental `RAG` indexing, poll `https://goframe.org/en/feed.json` (or diff `updatedAt` timestamps in `search-index.json`) and re-ingest only modified `markdownUrl` documents.

## Working Together with GoFrame Skills and gf agents

The three `AI` pillars in `GoFrame` complement each other:

- **[GoFrame Skills](https://goframe.org/en/ai/goframe-skills)**: Curated, token-efficient engineering skills encoding framework conventions and best practices for day-to-day code generation.
- **[Local Agent Setup (gf agents)](https://goframe.org/en/ai/local-agents)**: Symlinks your repository's canonical `AGENTS.md` and `.agents/` directory into each developer's preferred local `AI` tool.
- **`llms.txt` / per-section `.llms.txt` / `.md` / `search-index.json`**: Authoritative, always-up-to-date access to the full official documentation for lookup, hierarchical navigation, and custom `Agent`/`RAG` pipelines.
