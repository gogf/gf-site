---
title: "AI Docs Index & LLMs Support (llms.txt)"
url: "https://goframe.org/en/ai/llms-txt"
markdown_url: "https://goframe.org/en/ai/llms-txt.md"
locale: "en"
version: "2.10.x(Latest)"
section: "AI Assisted Development"
category: "AI Assisted Development / vibe-coding"
published: "2026-12-18"
updated: "2026-12-18"
description: "The GoFrame documentation website ships a complete AI-native, machine-readable documentation layer with bilingual llms.txt indexes, clean per-page Markdown via .md suffixes, 9 domain-scoped Topic Bundles, a structured search-index.json, and Atom/JSON feeds. This guide explains every endpoint and how to integrate them into Cursor, Claude Projects, and custom Agent or RAG pipelines."
keywords: ["GoFrame", "llms.txt", "AI documentation index", "LLMs", "Topic Bundles", "search-index.json", "Markdown", "Cursor", "Claude Projects", "RAG", "AI Agent", "MCP", "context bundles", "machine-readable docs", "Atom Feed", "JSON Feed", "GoFrame Skills"]
---

# AI Docs Index & LLMs Support (llms.txt)

## Overview

To help large language models (`LLM`s), `AI` coding editors, and custom `Agent` / `RAG` pipelines consume `GoFrame` documentation accurately with minimal noise, the official website generates a full `AI`-native, machine-readable layer at build time. It follows the open [llmstxt.org](https://llmstxt.org/) convention and is published in both **Chinese** and **English**.

Key design goals include:

- **Latest version only (`current`)**: Historical archived versions and draft pages are excluded from `AI` endpoints so models always reference current `API`s and best practices without stale context pollution.
- **Clean Markdown output**: Site chrome, `MDX` imports, and HTML comments are stripped; directory card lists are expanded into standard Markdown links, and internal doc/image links are rewritten to canonical absolute URLs.
- **Layered loading for any context budget**: Choose between the lightweight index (`llms.txt`), structured search metadata (`search-index.json`), 9 domain-scoped full-text bundles (`Topic Bundles`), or individual `.md` pages.

## Machine-Readable Endpoints

| Endpoint Type | Chinese Site URL | English Site URL | Purpose |
| --- | --- | --- | --- |
| `LLMs` Entry Index | `https://goframe.org/llms.txt` | `https://goframe.org/en/llms.txt` | Primary `AI` entry point listing machine-readable endpoints, 9 topic bundles, curated starting docs, and full directory links |
| Clean Page Markdown | `https://goframe.org/<slug>.md` | `https://goframe.org/en/<slug>.md` | Append `.md` to any latest public doc URL to retrieve its cleaned Markdown source |
| Topic Bundles | `https://goframe.org/llms/<bundle-id>.txt` | `https://goframe.org/en/llms/<bundle-id>.txt` | 9 semantically cohesive full-text bundles sized for `LLM` context windows |
| Structured Search Index | `https://goframe.org/search-index.json` | `https://goframe.org/en/search-index.json` | `schemaVersion: 1.0` JSON metadata with heading outlines, keywords, and estimated token counts |
| Documentation Feeds | `https://goframe.org/feed.xml` / `feed.json` | `https://goframe.org/en/feed.xml` / `feed.json` | `Atom 1.0` and `JSON Feed 1.1` feeds for tracking documentation updates and release notes |

## LLMs.txt Entry Index

Access the bilingual entry indexes directly:

- Chinese index: [https://goframe.org/llms.txt](https://goframe.org/llms.txt)
- English index: [https://goframe.org/en/llms.txt](https://goframe.org/en/llms.txt)

Each `llms.txt` file is organized into five parts:

1. **Machine-Readable Endpoints**: Links to `search-index.json`, `Atom` / `JSON Feed`, the alternate locale's `llms.txt`, the `GoFrame Skills` repository, and the `.md` URL convention.
2. **Topic Bundles**: Fixed-order index of the 9 domain bundles with descriptions, document counts, and byte sizes.
3. **Start Here**: 8 curated foundational documents (Preface, Installation, Hello World, `g` Object Manager, `gdb` Database ORM, Strict Routing, `gf gen` Codegen, and `GoFrame Skills`) that quickly orient an agent to `GoFrame`'s architecture.
4. **Core Documentation Sections**: Categorized `.md` links and one-line descriptions across Quick Start, Project Scaffold, Core Components, Web Server, Microservices, Observability, Components, Framework Design, Development Tools, Deployment, AI Assisted Development, Examples, References, and FAQ.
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

## 9 Topic Bundles

Combining the entire documentation site into a single monolithic file can exceed model context limits and dilute retrieval quality. Instead, `GoFrame` partitions the latest docs into **9 semantically cohesive Topic Bundles**:

| Bundle ID | English Bundle URL | Coverage |
| --- | --- | --- |
| `getting-started` | `https://goframe.org/en/llms/getting-started.txt` | Framework preface, installation, Hello World, project scaffolding, and `AI` coding guides |
| `orm` | `https://goframe.org/en/llms/orm.txt` | `gdb` database configuration, chaining queries, transactions, associations, sharding, soft delete, hooks, and performance tuning |
| `core-components` | `https://goframe.org/en/llms/core-components.txt` | `g` object manager, `gcfg` config, `glog` logging, `gvalid` validation, `gerror` error handling, `gconv` type conversion, `gcache`, `gview`, `gcmd`, and `i18n` |
| `web-server` | `https://goframe.org/en/llms/web-server.txt` | `ghttp` strict routing, middleware, request parsing & validation, uniform responses, `OpenAPIv3`/`Swagger`, sessions, pagination, and `HTTPClient` |
| `microservice-and-observability` | `https://goframe.org/en/llms/microservice-and-observability.txt` | `gRPC` microservices (`contrib/rpc/grpcx`), service discovery, load balancing, and `OpenTelemetry` tracing, metrics, and logging |
| `components` | `https://goframe.org/en/llms/components.txt` | Concurrency-safe containers (`garray`/`gmap`/`gset`/`gtree`), OS/file/cron utilities, codecs, `gredis`, TCP/UDP networking, cryptography, and testing utilities |
| `design-cli-and-ops` | `https://goframe.org/en/llms/design-cli-and-ops.txt` | Architecture & engineering design, `gf CLI` codegen/build tools (`gen dao`/`service`/`ctrl`/`pb`), deployment, environment setup, and FAQ |
| `examples` | `https://goframe.org/en/llms/examples.txt` | Official runnable examples for HTTP Server, gRPC, ORM, Redis, config centers, service registries, load balancers, and observability |
| `tutorials-and-community` | `https://goframe.org/en/llms/tutorials-and-community.txt` | StarBook & ProximaBook tutorials, community engineering articles, and version release notes |

:::tip Chinese Bundle URLs
Use `/llms/<bundle-id>.txt` (without `/en`) for the Chinese bundles, e.g. `https://goframe.org/llms/orm.txt`. Inside every bundle, each document is delimited by a uniform header carrying `TITLE`, `URL`, `MARKDOWN`, `CATEGORY`, `PUBLISHED`, `UPDATED`, and `KEYWORDS` for straightforward chunking and citation.
:::

## Structured Search Index (search-index.json)

`https://goframe.org/en/search-index.json` (Chinese: `https://goframe.org/search-index.json`) exposes a machine-friendly `schemaVersion: "1.0"` JSON contract for autonomous agents, `MCP` servers, and custom search backends:

- **`site` metadata**: Site title, base URL, locale, HTML language, docs version, `llms.txt` URL, alternate locale links, `Atom`/`JSON` feeds, source/skills repositories, `topicBundles` summaries (`docCount`, `bytes`), generation timestamp, and total document count.
- **`documents` entries**: Each public document includes:
  - Identity: `id`, `slug`, `title`, `description`, `url`, `markdownUrl`
  - Taxonomy: `section`, `categoryPath`, `topicBundle`, `keywords`, `isCategoryIndex`
  - Structure & budget: `headings` (`H2`/`H3` outline with anchor `id`s), `charCount`, `estimatedTokens`, `hasMermaid`
  - Freshness: `publishedAt`, `updatedAt`

This enables an efficient **two-stage retrieval pattern**: filter candidates locally using `title`, `keywords`, `headings`, `topicBundle`, and `estimatedTokens`, then fetch only the exact `markdownUrl` pages needed.

## Integrating with AI Tools

### Cursor (`@Docs` and Direct Fetch)

1. Open `Cursor Settings` -> `Features` / `Indexing & Docs` -> `Docs` and add a new documentation source.
2. Add `https://goframe.org/en/llms.txt` (or add focused domain bundles such as `https://goframe.org/en/llms/web-server.txt` and `https://goframe.org/en/llms/orm.txt`).
3. Reference the indexed docs via `@Docs` in chat. For pinpoint lookups on a specific component, append `.md` to the page URL and pass it directly in your prompt.

### Claude Projects & Knowledge Bases

When configuring a `Claude Project` or long-context knowledge base for a `GoFrame` codebase, download and attach only the relevant `Topic Bundles`:

- **Web backend services**: `getting-started.txt`, `core-components.txt`, `web-server.txt`, and `orm.txt`.
- **Microservices**: Also include `microservice-and-observability.txt` and `design-cli-and-ops.txt`.

```bash
curl -sSLO https://goframe.org/en/llms/orm.txt
curl -sSLO https://goframe.org/en/llms/web-server.txt
```

Because bundle files are pre-cleaned Markdown with intact Go code blocks and source URLs, they deliver far higher signal-to-noise ratio than raw HTML exports.

### Custom Agents, RAG & MCP Pipelines

You can query `search-index.json` with `curl` and `jq` to discover relevant `.md` URLs and check token cost before fetching:

```bash
# Find ORM docs mentioning "transaction" along with estimated tokens and Markdown URLs
curl -sSL https://goframe.org/en/search-index.json \
  | jq -r '.documents[]
    | select(.topicBundle == "orm" and (((.title + " " + .description) | ascii_downcase) | contains("transaction")))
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
		TopicBundle     string `json:"topicBundle"`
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
		if doc.TopicBundle == "web-server" && strings.Contains(strings.ToLower(doc.Title), "strict") {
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
- **`llms.txt` / `.md` / `Topic Bundles` / `search-index.json`**: Authoritative, always-up-to-date access to the full official documentation for lookup, long-context projects, and custom `Agent`/`RAG` pipelines.
