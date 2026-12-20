---
title: "GoFrame Skills"
url: "https://goframe.org/en/ai/goframe-skills"
markdown_url: "https://goframe.org/en/ai/goframe-skills.md"
locale: "en"
version: "2.10.x(Latest)"
section: "AI Assisted Development"
category: "AI Assisted Development / vibe-coding"
published: "2026-02-28"
updated: "2026-12-18"
description: "GoFrame Skills (skill identifier: goframe-v2) is a curated AI skill set tailored for the GoFrame v2 framework, enabling AI editors to deeply understand GoFrame conventions and best practices to produce high-quality, production-ready code. This guide covers installation and updates, supported AI editors, multi-editor team workflows with gf agents, common usage scenarios, and troubleshooting."
keywords: ["GoFrame", "GoFrame Skills", "goframe-v2", "Skills", "AI programming", "AI editor", "gf agents", "AGENTS.md", "code generation", "code optimization", "Claude Code", "Cursor", "GitHub Copilot", "Windsurf", "Antigravity", "Codex", "Gemini CLI", "agent-skills", "npx skills", "best practices"]
---

# GoFrame Skills

## About GoFrame Skills

`GoFrame Skills` (skill identifier: `goframe-v2`) is a curated `AI` skill set tailored specifically for the `GoFrame v2` framework. It enables `AI` editors to deeply understand `GoFrame`'s development conventions and best practices so they can generate high-quality, production-ready code. It provides:

- **Comprehensive documentation coverage**: Covers core components including `CLI` management, configuration, logging, error handling, data validation, type conversion, caching, template engine, database `ORM`, and `I18N`, complete with design overviews, usage guides, best practices, and caveats.
- **Rich real-world examples**: Includes full code examples covering `HTTP` services, `gRPC` microservices, service discovery, configuration centers, observability, `JWT` authentication, file uploads, rate limiting, reverse proxies, and more.
- **`AI`-driven development**: Empowers `AI` assistants to follow `GoFrame` conventions (such as `gf init` layering, `DO`-based database mutations, and automatic soft delete / timestamp maintenance) to produce idiomatic, production-ready code.

:::info Note
- The canonical skill identifier declared in `SKILL.md` is **`goframe-v2`** (`name: goframe-v2`). After installation, you can check for `goframe-v2` in your editor's installed skills list, or invoke `/goframe-v2` explicitly in editors that support skill slash commands.
- `GoFrame Skills` is currently in `Beta`. Contributions via [Issues](https://github.com/gogf/skills/issues) and [Pull Requests](https://github.com/gogf/skills/pulls) are warmly welcome.
:::

## Supported AI Editors

`GoFrame Skills` is built on the open [Agent Skills](https://agentskills.io/) specification and supports mainstream `AI` editors and terminal coding assistants. Here are some of the supported tools:

| Editor / Tool | Editor / Tool | Editor / Tool | Editor / Tool |
|---|---|---|---|
| `Claude Code` | `Cursor` | `GitHub Copilot` | `Windsurf` |
| `Antigravity` | `Codex` | `Gemini CLI` | `OpenCode` |
| `Cline` | `Continue` | `Roo Code` | `Augment` |
| `Trae` | `Kimi Code CLI` | `Qoder` | `Lingma` |
| `CodeBuddy` | `iFlow CLI` | `Warp` | `Zed` |
| `Amp` | `Goose` | `OpenHands` | `Kilo Code` |
| `Qwen Code` | `Zencoder` | `Replit` | `Junie` |

For the complete installer compatibility list, see [Supported Agents](https://github.com/vercel-labs/skills?tab=readme-ov-file#supported-agents). For local multi-editor repository linking, the built-in [gf agents](https://goframe.org/en/ai/local-agents) command in `GoFrame CLI` (`v2.10.6`) supports **67** registered `AI` coding tools.

The installation tool automatically detects the `AI` editors installed on your system and installs the skill into the appropriate directories.

## Installing GoFrame Skills

`GoFrame Skills` is installed via the `npx skills` command-line tool. Simply run:

```bash
npx skills add github.com/gogf/skills
```

After execution, the tool automatically detects the `AI` editors installed on your machine and interactively guides you through installing the `goframe-v2` skill.

### Installation Scope

You can choose between **project-level** or **global** installation:

| Scope | Flag | Installation Path | Description |
|---|---|---|---|
| Project-level (default) | None | `./.agents/skills/` or `./<agent>/skills/` | Committed with the project, shared across the team |
| Global | `-g` | `~/<agent>/skills/` | Applies to all projects on your machine |

Global installation example:

```bash
npx skills add github.com/gogf/skills -g
```

### Multi-Editor Team Collaboration (with `gf agents`)

In collaborative repositories, teammates often use different `AI` editors (for example, `Claude Code`, `Cursor`, `Codex`, `Gemini CLI`, `Windsurf`, `Trae`, or `Antigravity`). Committing separate `./<agent>/skills/` copies for every tool quickly introduces duplication and configuration drift.

We recommend pairing `GoFrame Skills` with the `gf agents` CLI command using a **single canonical source**:

1. Install shared skills such as `goframe-v2` into the canonical `.agents/skills/` directory, maintain project guidelines in `AGENTS.md` at the repository root, and commit both to `Git`:

```text
.
├── AGENTS.md
└── .agents/
    └── skills/
        └── goframe-v2/
```

2. After cloning the repository, each developer connects their preferred editor on demand:
   - Teammates using tools with **built-in support** (`Cursor`, `Codex`, `GitHub Copilot`, `Antigravity`, `Cline`, `OpenCode`, `Warp`, `Zed`, etc.) can start coding immediately—`.agents/skills/` and `AGENTS.md` are discovered automatically;
   - Teammates using editors that expect tool-specific paths (`Claude Code`, `Gemini CLI`, `Windsurf`, `Trae`, `Roo Code`, `Qwen Code`, `Qoder`, `CodeBuddy`, etc.) run `gf agents` (interactive) or pass `--agent` once to create local relative symlinks:

```bash
# Interactively pick your local AI coding tool
gf agents

# Or directly create local relative symlinks for a specific tool (e.g. Claude Code)
gf agents --agent=claude
```

For full directory conventions, safety guards, and the complete 67-tool registry, see [Local Agent Setup (gf agents)](https://goframe.org/en/ai/local-agents).

## Updating GoFrame Skills

### Check for Updates

Run the following command to check whether a new version of `GoFrame Skills` is available:

```bash
npx skills check
```

### Apply Updates

Once updates are available, run the following command to update all installed skills to the latest version:

```bash
npx skills update
```

## Common Usage Scenarios

After installing `GoFrame Skills`, your `AI` editor will have an in-depth understanding of the `GoFrame` framework. Here are some typical usage scenarios:

### Code Generation

Based on natural language descriptions, `AI` can automatically generate project structures and code snippets that conform to `GoFrame` conventions, helping developers scaffold projects quickly.

**Example Prompt:**

```text
Build a user service using GoFrame with RESTful API endpoints covering basic CRUD operations.
```

### Feature Development

Building on an existing project, `AI` can understand `GoFrame`'s module organization and dependency injection patterns to quickly add new feature modules to your project.

**Example Prompt:**

```text
Add JWT authentication to the project. Only users who log in with valid credentials should be able to access protected endpoints such as /user/profile.
```

### Code Optimization

`AI` can analyze existing project code and provide optimization suggestions based on framework best practices, improving code performance, readability, and maintainability.

**Example Prompt:**

```text
Please review the database query code in the current project and suggest optimizations based on GoFrame ORM best practices.
```

### Problem Solving

When developers encounter issues while using `GoFrame`, `AI` can combine framework documentation and best practices to provide professional and accurate answers and solutions.

**Example Prompt:**

```text
Why can't I access the same transaction object inside a nested function when executing a transaction with GoFrame ORM?
How should I correctly pass a transaction context in GoFrame?
```

### Code Migration and Upgrades

When upgrading an older `GoFrame` project to a new version, or migrating from another framework to `GoFrame`, `AI` can provide targeted migration plans and code rewrite suggestions.

**Example Prompt:**

```text
I have an HTTP service written with the Gin framework.
Please help me migrate it to GoFrame while preserving the original routing structure and middleware logic.
```

### Unit Test Generation

`AI` can automatically generate unit test cases that comply with `GoFrame`'s testing conventions based on existing business code, improving the project's test coverage.

**Example Prompt:**

```text
Please generate unit tests for the user registration logic under the internal/service/user directory,
using GoFrame's recommended testing approach and covering both the happy path and error cases.
```

## FAQ

### GoFrame Skills Is Not Triggered by My AI Editor?

- Ask your `AI` editor in chat: "What skills are currently installed?" and verify that **`goframe-v2`** appears in the list. If it is not detected, check the skill directory expected by your editor (see [Supported Agents](https://github.com/vercel-labs/skills?tab=readme-ov-file#supported-agents)), or run `gf agents --agent=<your-tool>` when your repository stores skills in `.agents/skills/`.
- In editors that support slash-command skill invocation, type **`/goframe-v2`** directly in your prompt to trigger the skill explicitly.
- Automatic triggering relies on project signals (such as `github.com/gogf/gf/v2` in `go.mod`) and keywords in your prompt. Instead of a generic request like "Help me build a user service", try "Build a user service with `GoFrame`" or "Use `/goframe-v2` to build a user service".

### Generated Code Quality Does Not Meet Expectations?

- `GoFrame Skills` is built directly from official documentation and production best practices. If the output falls short of expectations, refine your prompt with clearer API contracts, table schemas, error codes, or architectural constraints.
- Different foundation models vary substantially in reasoning depth and skill adherence; prefer stronger coding/reasoning models for complex engineering tasks.

## Related Links

- `GoFrame Skills` repository: [https://github.com/gogf/skills](https://github.com/gogf/skills)
- General `skills` installer: [https://github.com/vercel-labs/skills](https://github.com/vercel-labs/skills)
- Supported editors list: [Supported Agents](https://github.com/vercel-labs/skills?tab=readme-ov-file#supported-agents)
- [Local Agent Setup (gf agents)](https://goframe.org/en/ai/local-agents)
- [AI Docs Index & LLMs Support (llms.txt)](https://goframe.org/en/ai/llms-txt)
