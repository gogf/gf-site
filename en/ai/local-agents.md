---
title: "Local Agent Setup (gf agents)"
url: "https://goframe.org/en/ai/local-agents"
markdown_url: "https://goframe.org/en/ai/local-agents.md"
locale: "en"
version: "2.10.x(Latest)"
section: "AI Assisted Development"
category: "AI Assisted Development / vibe-coding"
published: "2026-12-18"
updated: "2026-12-18"
description: "gf agents is a built-in GoFrame CLI command introduced in v2.10.4 that maps local AI coding-assistant paths to canonical project sources (AGENTS.md and .agents/) via relative symlinks. This guide covers the required directory layout, the 67 registered tools split into built-in and needs-setup groups, interactive and one-shot usage, safety guards, and team workflows combined with GoFrame Skills."
keywords: ["GoFrame", "gf agents", "AI programming", "AI Agent", "AGENTS.md", ".agents", "symlink", "Claude Code", "Cursor", "Codex", "Gemini CLI", "Windsurf", "Trae", "Roo Code", "GoFrame Skills", "team workflow", "CLI tool"]
---

# Local Agent Setup (gf agents)

## About gf agents

In collaborative repositories, developers often use different `AI` coding assistants—such as `Claude Code`, `Cursor`, `Codex`, `GitHub Copilot`, `Gemini CLI`, `Windsurf`, `Trae`, or `Roo Code`—each expecting its own project guide file or skills directory (for example, `CLAUDE.md`, `GEMINI.md`, `.windsurfrules`, `.claude/skills/`, or `.trae/skills/`). Maintaining separate copies for every tool quickly causes drift and duplication.

Starting from `GoFrame v2.10.4`, `gf CLI` includes the `gf agents` command to bind tool-specific local paths to a single canonical source (`AGENTS.md` and `.agents/`) through **relative symlinks**—write once, share across every supported assistant.

## Canonical Project Directory Layout

When invoked, `gf agents` walks upward from the current working directory (`DiscoverProjectRoot`) to locate the nearest directory containing both `AGENTS.md` and the `.agents/` directory:

```text
.
├── AGENTS.md
└── .agents/
    ├── skills/
    └── prompts/
```

| Path | Requirement | Purpose |
| --- | --- | --- |
| `AGENTS.md` | Required | Canonical project guidelines file. Tool-specific files such as `CLAUDE.md`, `GEMINI.md`, `.windsurfrules`, and `QWEN.md` symlink here. |
| `.agents/` | Required (directory) | Canonical root directory for shared `AI` assets. |
| `.agents/skills/` | Shared skills directory | Shared `Agent Skills` directory symlinked to paths such as `.claude/skills`, `.windsurf/skills`, and `.trae/skills`. |
| `.agents/prompts/` | Optional | Shared slash commands / prompts directory symlinked to paths such as `.claude/commands`, `.cursor/commands`, `.codex/prompts`, `.gemini/commands`, and `.grok/commands`. |

:::info Safe No-Op Behavior
If neither the current directory nor any ancestor contains both `.agents/` and `AGENTS.md`, `gf agents` prints:

`skip: current project is missing .agents/ or AGENTS.md; gf agents did nothing`

It then exits with status `0` without creating, modifying, or deleting any files, making it safe to include in shared bootstrap scripts or `Makefile` targets.
:::

## Supported AI Tools and Grouping

In `GoFrame v2.10.6`, the unified registry (`cmd/gf/internal/cmd/agents/registry/agents.go`) includes **67** `AI` coding tools, partitioned into two groups based strictly on how they consume `skills` (`.agents/skills`) and `md` (`AGENTS.md`):

- **Built-in support (18 tools)**: Natively reads `.agents/skills` and `AGENTS.md`. No symlink setup is required for skills or project rules—clone the repo and start coding.
- **Needs setup (49 tools)**: Uses tool-specific paths for `skills` and/or `md`, so `gf agents` creates relative symlinks pointing back to the canonical source.

:::tip Optional Prompts Resource
`prompts` (`.agents/prompts`) is treated as an optional enhancement and never moves a built-in tool into the **Needs setup** group. For example, `Cursor`, `Codex`, and `Grok` have optional prompt symlinks, yet remain in **Built-in support** because they natively read `.agents/skills` and `AGENTS.md`. Passing `--agent=<tool>` explicitly creates those optional prompt symlinks as well.
:::

### Built-in Support Group

The following tools natively consume `.agents/skills` and `AGENTS.md`:

| Tool | CLI Name (and Aliases) | Optional `prompts` Symlink |
| --- | --- | --- |
| `Amp` | `amp` | None |
| `Antigravity` | `antigravity` (alias: `antigravity-cli`) | None |
| `Cline` | `cline` | None |
| `Codex` | `codex` | `.codex/prompts` -> `.agents/prompts` |
| `Cursor` | `cursor` | `.cursor/commands` -> `.agents/prompts` |
| `Deep Agents` | `deepagents` | None |
| `Dexto` | `dexto` | None |
| `Firebender` | `firebender` | None |
| `GitHub Copilot` | `github-copilot` | None |
| `Grok` | `grok` | `.grok/commands` -> `.agents/prompts` |
| `Kimi Code CLI` | `kimi-cli` (alias: `kimi-code-cli`) | None |
| `Loaf` | `loaf` | None |
| `OpenCode` | `opencode` | None |
| `PromptScript` | `promptscript` | None |
| `Replit` | `replit` | None |
| `Universal` | `universal` | None |
| `Warp` | `warp` | None |
| `Zed` | `zed` | None |

### Needs Setup Group (Common Tools)

Below are commonly used tools requiring symlink setup (run the interactive picker to browse all 49 entries):

| Tool | CLI Name (and Aliases) | `skills` Mapping | `prompts` Mapping | `md` Mapping |
| --- | --- | --- | --- | --- |
| `Claude Code` | `claude` (alias: `claude-code`) | `.claude/skills` | `.claude/commands` | `CLAUDE.md` |
| `Gemini CLI` | `gemini-cli` | Native (`.agents/skills`) | `.gemini/commands` | `GEMINI.md` |
| `Windsurf` | `windsurf` | `.windsurf/skills` | None | `.windsurfrules` |
| `Trae` | `trae` (alias: `trae-cn`) | `.trae/skills` | None | Native (`AGENTS.md`) |
| `Roo Code` | `roo` | `.roo/skills` | None | `.roo/rules/AGENTS.md` |
| `Qwen Code` | `qwen-code` | `.qwen/skills` | None | `QWEN.md` |
| `Continue` | `continue` | `.continue/skills` | None | `.continuerules` |
| `Augment` | `augment` | `.augment/skills` | None | `.augment-guidelines` |
| `Junie` | `junie` | `.junie/skills` | None | `.junie/guidelines.md` |
| `Goose` | `goose` | `.goose/skills` | None | Native (`AGENTS.md`) |
| `OpenHands` | `openhands` | `.openhands/skills` | None | Native (`AGENTS.md`) |
| `CodeBuddy` | `codebuddy` | `.codebuddy/skills` | None | Native (`AGENTS.md`) |
| `Kilo Code` | `kilo` | `.kilocode/skills` | None | Unregistered |
| `Kiro CLI` | `kiro-cli` | `.kiro/skills` | None | Unregistered |
| `Qoder` | `qoder` (alias: `qoder-cn`) | `.qoder/skills` | None | Unregistered |
| `Zencoder` | `zencoder` (alias: `zenflow`) | `.zencoder/skills` | None | Unregistered |
| `OpenClaw` | `openclaw` | `skills` (root collision guard, requires `--force`) | None | Native (`AGENTS.md`) |

:::warning Root Collision Protection (`rootCollision`)
`OpenClaw` uses the bare repository-root path `skills/`, which could collide with an existing project directory. It is skipped by default during `link` and only created when `--force` is explicitly provided and no real directory occupies that path.
:::

## Flags and Usage

### Command Options

| Flag | Short | Default | Description |
| --- | --- | --- | --- |
| `--agent` | `-a` | Empty (interactive mode) | A single supported agent identifier or alias, such as `claude` or `claude-code`. |
| `--action` | None | `link` | Operation to run: `link` (create/verify symlinks) or `unlink` (remove managed symlinks). |
| `--force` | `-f` | `false` | Rebuild mismatched symlinks, replace degraded `Git` symlink stubs with real symlinks, and opt into `rootCollision` bindings. |

### Interactive Mode (TTY)

Run the command without flags inside an interactive terminal:

```bash
gf agents
```

The command guides you through two steps:

1. **Select a tool**: Displays all registered tools alphabetically in two color-coded groups—green `── Built-in support (no setup needed) ──` first, followed by yellow `── Needs setup (symlink) ──`.
2. **Select an action**:
   - For a **Needs setup** tool, choose between `link` (create or rebuild symlinks) and `unlink` (remove managed symlinks);
   - For a **Built-in support** tool, prints a readiness summary and exits without touching the filesystem.

When invoked without `--agent` in a non-TTY environment (such as CI or piped stdin), `gf agents` prints usage instructions and exits cleanly.

### Non-Interactive One-Shot Mode

Ideal for quick local setup or scripted onboarding:

```bash
# Link skills / prompts / md for Claude Code (alias claude-code also works)
gf agents --agent=claude

# Short flag example for Windsurf
gf agents -a windsurf

# Explicitly create the optional .codex/prompts symlink for Codex
gf agents --agent=codex

# Remove managed symlinks for Claude Code (leaves real files and custom symlinks intact)
gf agents --agent=claude --action=unlink

# Rebuild mismatched symlinks or replace degraded Git symlink stubs
gf agents --agent=claude --force
```

After execution, `gf agents` prints a compact `RESOURCE / STATUS / DETAIL` summary table covering `skills`, `prompts`, and `md`:

```text
Agent: Claude Code
Action: link

RESOURCE  STATUS   DETAIL
skills    applied  created: .claude/skills -> ../.agents/skills
prompts   applied  created: .claude/commands -> ../.agents/prompts
md        applied  created: CLAUDE.md -> AGENTS.md
```

In the `GoFrame` source repository itself, `make agents` wraps the same command:

```bash
make agents
make agents agent=claude
```

### Safety Guards

To prevent accidentally scattering dozens of unused editor config files across a repository, `gf agents` enforces strict safety guarantees:

- **Single-agent selector only**: `--agent=all` and comma-separated lists (such as `--agent=claude,windsurf`) are explicitly rejected with an error.
- **Never deletes real user files**: Neither `link`, `--force`, nor `unlink` removes real directories or regular user files. Existing non-symlink conflicts are reported as `conflict` for manual review.
- **Handles degraded Git symlink stubs cleanly**: On platforms or repos cloned with `git config core.symlinks false`, symlinks can be checked out as plain text files containing only the relative target path. With `--force`, `gf agents` replaces only verified degraded stubs with real symlinks and never touches regular files.
- **Safe unlinking**: `--action=unlink` removes only managed symlinks that point to the canonical project source; custom symlinks pointing elsewhere and real files remain untouched.

## Team Workflow with GoFrame Skills

Combining `gf agents` with [GoFrame Skills](https://goframe.org/en/ai/goframe-skills) establishes a clean multi-editor `AI` workflow for engineering teams:

### 1. Maintain One Canonical Source

Create `AGENTS.md` at the repository root (documenting coding conventions, module boundaries, build and test commands) alongside `.agents/skills/` (and optionally `.agents/prompts/`). Install the official `GoFrame Skills` into the shared skills source:

```bash
npx skills add github.com/gogf/skills
```

### 2. Keep Git Clean

Commit `AGENTS.md` and `.agents/` to version control as the single source of truth. Add tool-specific local symlink paths (such as `CLAUDE.md`, `.claude/skills`, `.claude/commands`, `GEMINI.md`, `.windsurf/skills`, `.windsurfrules`, `.trae/skills`) to `.gitignore` according to your team's preference.

### 3. Onboard Each Developer in One Command

After cloning the repository:

- Developers using built-in tools (`Cursor`, `Codex`, `GitHub Copilot`, `Antigravity`, `Cline`, `OpenCode`, `Warp`, `Zed`, etc.) can start coding immediately;
- Developers using `Claude Code`, `Gemini CLI`, `Windsurf`, `Trae`, `Roo Code`, `Qwen Code`, and other needs-setup tools run `gf agents` (interactive) or `gf agents --agent=<tool>` once from anywhere inside the repository.

### 4. Stay Automatically in Sync

Whenever the team updates `AGENTS.md`, adds project-specific skills, or runs `npx skills update`, every linked editor picks up the latest guidance automatically through the symlinks.

## Related Documentation

- [GoFrame Skills](https://goframe.org/en/ai/goframe-skills)
- [AI Docs Index & LLMs Support (llms.txt)](https://goframe.org/en/ai/llms-txt)
- [GoFrame CLI Tools](https://goframe.org/en/docs/cli)
