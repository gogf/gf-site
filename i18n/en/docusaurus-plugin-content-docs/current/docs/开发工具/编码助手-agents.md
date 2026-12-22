---
slug: '/docs/cli/agents'
title: 'Coding Agents'
sidebar_position: 14
hide_title: true
keywords: [GoFrame, GoFrame framework, gf agents, AI coding agents, AI Agent, CLI tool, AGENTS.md, .agents, symlink, symbolic link, Claude Code, Cursor, Codex, Gemini CLI, Antigravity, Windsurf, Trae, Qwen Code, Roo Code]
description: 'Introduced in GoFrame v2.10.4, the gf agents CLI command links tool-specific configuration paths for 67 registered local AI coding agents—including Claude Code, Cursor, Codex, Gemini CLI, Antigravity, Windsurf, Trae, Qwen Code, Kimi Code CLI, Cline, and Roo Code—to the project canonical sources .agents/ and AGENTS.md via relative symlinks. This guide covers root discovery, TTY interactive and one-shot modes, all CLI flags, aliases, and safety guards.'
---

:::tip
This command is available starting from `GoFrame v2.10.4` ([#4877](https://github.com/gogf/gf/pull/4877)).
:::

## Overview

`gf agents` unifies local `AI` coding-agent configuration paths within a repository. Because different tools expect different rule filenames and skill directories (such as `CLAUDE.md`, `GEMINI.md`, `.windsurfrules`, `.claude/skills/`, and `.trae/skills/`), `gf agents` maps those tool-specific paths onto the project's canonical sources—`.agents/` (`skills/`, `prompts/`) and `AGENTS.md`—using **relative symbolic links (symlinks)**, eliminating duplicate maintenance.

As of `GoFrame v2.10.6`, the built-in registry covers **67** mainstream `AI` coding tools, including `Claude Code`, `Cursor`, `Codex`, `Gemini CLI`, `Antigravity`, `Windsurf`, `Trae`, `Qwen Code`, `Kimi Code CLI`, `Cline`, `Roo Code`, `GitHub Copilot`, `Continue`, `Augment`, and `OpenClaw`.

## Project Root Discovery

When invoked, `gf agents` calls `DiscoverProjectRoot`, walking **upward from the current working directory** to locate the nearest directory containing both:

1. A `.agents/` **directory**;
2. An `AGENTS.md` file.

Expected layout:

```text
.
├── AGENTS.md
└── .agents/
    ├── skills/
    └── prompts/
```

| Path | Requirement | Role |
| --- | --- | --- |
| `AGENTS.md` | Required | Canonical project rules file. Per-tool files such as `CLAUDE.md`, `GEMINI.md`, `QWEN.md`, and `.windsurfrules` symlink to it. |
| `.agents/` | Required (directory) | Canonical `AI` resource root directory. |
| `.agents/skills/` | Shared skills directory | Shared agent skills directory, symlinked to paths such as `.claude/skills`, `.windsurf/skills`, and `.trae/skills`. |
| `.agents/prompts/` | Optional | Shared slash-command / prompt directory, symlinked to paths such as `.claude/commands`, `.cursor/commands`, `.codex/prompts`, `.gemini/commands`, and `.grok/commands`. |

:::info Safe No-Op When Canonical Layout Is Missing
If neither the current directory nor any parent directory contains both `.agents/` and `AGENTS.md`, `gf agents` prints the following message and **exits cleanly with status 0** without creating, modifying, or deleting any files:

```text
skip: current project is missing .agents/ or AGENTS.md; gf agents did nothing
```
:::

:::tip One-Step Project Bootstrap
If a business project does not yet have `AGENTS.md` and `.agents/`, use the official [Project AGENTS.md Template & Init Prompt](../../ai/vibe-coding/项目AGENTS模板与初始化提示词.md) to create the rules, install skills, link your local tool, and verify the build.
:::

## Usage

Check command help:

```text
$ gf agents -h
USAGE
    gf agents [OPTION]

OPTION
    -a, --agent    single agent name, for example claude
        --action   link or unlink, default link
    -f, --force    rebuild mismatched links and git symlink stubs
    -h, --help     more information about this command

EXAMPLE
    gf agents
    gf agents --agent=claude
    gf agents --agent=claude --action=unlink
    gf agents --agent=claude --force
```

### Options

| Option | Short | Default | Description |
| --- | --- | --- | --- |
| `--agent` | `-a` | Empty (interactive mode) | Specifies a **single** supported agent name or alias (e.g., `claude`, `claude-code`, `antigravity-cli`, `kimi-code-cli`, `trae-cn`, `qoder-cn`, `zenflow`). Input is normalized across casing, spaces, and underscores (so `ClaudeCode`, `Claude Code`, and `claude_code` all resolve to `claude`). As a safety guard, `all` and comma-separated lists are **not** supported. |
| `--action` | None | `link` | Action to perform: `link` (create or verify symlinks) or `unlink` (remove managed symlinks pointing to canonical sources). Case-insensitive. |
| `--force` | `-f` | `false` | Rebuilds symlinks pointing to mismatched targets and automatically replaces degraded `Git` symlink stubs (created when `core.symlinks=false`) with real symlinks; in the underlying link engine, also serves as the explicit opt-in flag for root-path-colliding bindings (`rootCollision`) such as `openclaw`. |

### Supported Aliases

The following vendor alternate IDs automatically resolve to their canonical agent names so duplicate entries never appear in the picker:

| Canonical Name | Display Name | Accepted Aliases |
| --- | --- | --- |
| `antigravity` | `Antigravity` | `antigravity-cli` |
| `claude` | `Claude Code` | `claude-code` |
| `kimi-cli` | `Kimi Code CLI` | `kimi-code-cli` |
| `qoder` | `Qoder` | `qoder-cn` |
| `trae` | `Trae` | `trae-cn` |
| `zencoder` | `Zencoder` | `zenflow` |

## Execution Modes

### 1. TTY Interactive Menu Mode

Run `gf agents` without `--agent` inside an interactive terminal (`TTY`):

```bash
gf agents
```

The command guides you through two steps:

1. **Select an agent**: All 67 registered tools are sorted alphabetically and partitioned into two groups based strictly on `skills` (`.agents/skills`) and `md` (`AGENTS.md`):
   - **Built-in support (`── Built-in support (no setup needed) ──`, 18 tools, green)**: Natively read `.agents/skills` and `AGENTS.md` with no core symlinks needed, including `amp`, `antigravity`, `cline`, `codex`, `cursor`, `deepagents`, `dexto`, `firebender`, `github-copilot`, `grok`, `kimi-cli`, `loaf`, `opencode`, `promptscript`, `replit`, `universal`, `warp`, and `zed`.
   - **Needs setup (`── Needs setup (symlink) ──`, 49 tools, yellow)**: Require managed symlinks for `skills` and/or `md`, including `claude`, `gemini-cli`, `windsurf`, `trae`, `roo`, `qwen-code`, `continue`, `augment`, `junie`, `goose`, `openhands`, `codebuddy`, `kilo`, `kiro-cli`, `qoder`, `zencoder`, and `openclaw`.
2. **Confirm action**:
   - Choosing a **Needs setup** agent prompts you to pick `link` (create/rebuild symlinks) or `unlink` (remove managed symlinks).
   - Choosing a **Built-in support** agent prints a readiness summary and exits without modifying the filesystem.
   - Cancelling at either step prints `Cancelled.` and exits cleanly.

:::tip Optional `prompts` Resource and Non-TTY Behavior
- `prompts` (`.agents/prompts`) is treated as an optional enhancement and **never** pushes a native tool into the `Needs setup` group (for example, `Codex`, `Cursor`, and `Grok` remain in `Built-in support` because their `skills` and `md` paths are native).
- Running `gf agents` without `--agent` in a non-TTY environment (such as a `CI` pipeline or redirected stdin) prints usage instructions and exits cleanly.
:::

### 2. One-Shot Non-Interactive Mode

Pass `--agent` / `-a` to run directly in any environment (scripts, `Makefile`, or `CI`):

```bash
# Link skills / prompts / md for Claude Code (alias claude-code is also accepted)
gf agents --agent=claude

# Use the short flag for Windsurf
gf agents -a windsurf

# Explicitly naming a built-in tool like Codex also creates its optional .codex/prompts symlink
gf agents --agent=codex

# Remove managed symlinks for Claude Code
gf agents --agent=claude --action=unlink

# Rebuild mismatched symlinks or replace degraded Git symlink stubs
gf agents --agent=claude --force
```

After execution, a compact summary table (`RESOURCE`, `STATUS`, `DETAIL`, with status values `applied`, `skipped`, or `failed`) is printed:

```text
Agent: Claude Code
Action: link

RESOURCE  STATUS   DETAIL
skills    applied  created: -> ../.agents/skills
prompts   applied  created: -> ../.agents/prompts
md        applied  created: -> AGENTS.md
```

In the `GoFrame` repository itself, the root `Makefile` also provides a wrapper target:

```bash
make agents
make agents agent=claude
```

## Safety Guards and Precautions

1. **No batch selectors**: `gf agents` rejects `--agent=all` and comma-separated lists (such as `--agent=claude,cursor`) to prevent accidentally scattering dozens of unused editor directories across a project.
2. **Never deletes real files or directories**: Whether running `link`, `--force`, or `unlink`, the engine never automatically removes real non-symlink files or directories. Existing real paths produce a `conflict` status (on `link`) or are preserved untouched (on `unlink`) for manual resolution.
3. **Precise handling of degraded `Git` symlink stubs**: When `Git` checks out symlinks with `core.symlinks=false`, they become plain text files (at most `512` bytes whose trimmed content matches the expected relative target path). With `--force`, the engine safely replaces only verified stubs with real symlinks without touching ordinary files.
4. **Safe `unlink` verification**: `--action=unlink` verifies that an existing symlink actually resolves to the canonical source before removing it; symlinks pointing elsewhere are skipped (`skipped-foreign-target`).
5. **Root-path collision protection (`rootCollision`)**: Tools such as `openclaw` expect `skills` directly at the repository root, which could collide with a project's own directory, so it is classified as `rootCollision`. While the underlying link engine skips `rootCollision` entries unless `--force` is passed, the aggregate `gf agents` dispatcher in `v2.10.6` conservatively dispatches only `link`-category bindings and reports `rootCollision (no symlink work)` for `rootCollision` entries.
6. **`Windows` symlink permissions**: Creating symlinks on `Windows` requires **Developer Mode** or an **Administrator** terminal.

## Related Documentation

- [Project AGENTS.md Template & Init Prompt](../../ai/vibe-coding/项目AGENTS模板与初始化提示词.md)
- [Local Agent Setup (gf agents)](../../ai/vibe-coding/本地Agent配置-gf%20agents.md) (full tool mapping tables and team collaboration workflow)
- [GoFrame Skills](../../ai/vibe-coding/GoFrame%20Skills.md)
- [CLI Tool](./开发工具.md)
