---
slug: '/docs/cli/agents'
title: '编码助手-agents'
sidebar_position: 14
hide_title: true
keywords: [GoFrame, GoFrame框架, gf agents, AI编码助手, AI Agent, CLI工具, AGENTS.md, .agents, 符号链接, symlink, Claude Code, Cursor, Codex, Gemini CLI, Antigravity, Windsurf, Trae, Qwen Code, Roo Code]
description: 'GoFrame CLI 工具自 v2.10.4 版本起提供 gf agents 命令，用于将 Claude Code、Cursor、Codex、Gemini CLI、Antigravity、Windsurf、Trae、Qwen Code、Kimi Code CLI、Cline、Roo Code 等 67 款主流本地 AI 编码助手的私有配置路径通过相对符号链接统一映射到项目的 .agents/ 与 AGENTS.md 规范源。本文详细介绍项目根目录自动探测约定、TTY 交互式菜单与单次非交互两种模式、全部命令行选项、工具分组与别名以及安全保护机制。'
---

:::tip
该命令从 `GoFrame v2.10.4`（[#4877](https://github.com/gogf/gf/pull/4877)）版本开始提供。
:::

## 命令概述

`gf agents` 用于统一管理项目中的本地 `AI` 编码助手配置路径。在多人协作项目中，不同工具各自约定不同的规则文件名与技能目录（例如 `CLAUDE.md`、`GEMINI.md`、`.windsurfrules`、`.claude/skills/`、`.trae/skills/`），`gf agents` 通过**相对符号链接（symlink）**将这些工具私有路径映射到项目统一的单一规范源——`.agents/`（`skills/`、`prompts/`）与 `AGENTS.md`，避免维护多份重复配置。

截至 `GoFrame v2.10.6`，`gf agents` 内置注册表共收录了 **67** 款主流 `AI` 编码工具，覆盖 `Claude Code`、`Cursor`、`Codex`、`Gemini CLI`、`Antigravity`、`Windsurf`、`Trae`、`Qwen Code`、`Kimi Code CLI`、`Cline`、`Roo Code`、`GitHub Copilot`、`Continue`、`Augment`、`OpenClaw` 等常见生态工具。

## 项目根目录探测约定

`gf agents` 运行时会调用 `DiscoverProjectRoot`，从**当前工作目录向上逐级查找**，定位同时满足以下两个条件的最近目录作为项目根目录：

1. 存在 `.agents/` **目录**；
2. 存在 `AGENTS.md` 文件。

标准目录结构如下：

```text
.
├── AGENTS.md
└── .agents/
    ├── skills/
    └── prompts/
```

| 路径 | 要求 | 说明 |
| --- | --- | --- |
| `AGENTS.md` | 必需 | 项目级 `AI` 规范文件，`CLAUDE.md`、`GEMINI.md`、`QWEN.md`、`.windsurfrules` 等私有规则文件会软链到此文件。 |
| `.agents/` | 必需（目录） | 规范的 `AI` 资源根目录。 |
| `.agents/skills/` | 共享技能目录 | 项目共享技能目录，会软链到 `.claude/skills`、`.windsurf/skills`、`.trae/skills` 等路径。 |
| `.agents/prompts/` | 可选 | 共享斜杠命令 / Prompt 目录，会软链到 `.claude/commands`、`.cursor/commands`、`.codex/prompts`、`.gemini/commands`、`.grok/commands` 等路径。 |

:::info 缺失规范源时的安全空操作
如果当前目录及其所有上级目录均不同时包含 `.agents/` 目录与 `AGENTS.md`，`gf agents` 会输出以下提示并**正常返回（退出码为 0）**，不会创建、重建或删除任何文件：

```text
skip: current project is missing .agents/ or AGENTS.md; gf agents did nothing
```
:::

:::tip 一键初始化业务项目
如果业务项目尚未建立 `AGENTS.md` 与 `.agents/`，可直接使用官方 [项目 AGENTS.md 模板与初始化提示词](../../ai/vibe-coding/项目AGENTS模板与初始化提示词.md) 完成规范创建、技能安装、工具绑定与编译验证。
:::

## 使用方式

查看帮助信息：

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

### 选项说明

| 选项 | 短选项 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `--agent` | `-a` | 空（进入交互模式） | 指定**单个**受支持的 `agent` 名称或其别名（如 `claude`、`claude-code`、`antigravity-cli`、`kimi-code-cli`、`trae-cn`、`qoder-cn`、`zenflow`）。支持自动规范化大小写、空格与下划线（例如 `ClaudeCode`、`Claude Code`、`claude_code` 均可识别为 `claude`）。出于安全保护，**不支持** `all` 或逗号分隔列表。 |
| `--action` | 无 | `link` | 指定执行动作，支持 `link`（创建或校验软链）与 `unlink`（移除指向项目规范源的受管软链），不区分大小写。 |
| `--force` | `-f` | `false` | 强制重建指向错误目标的软链，并自动将 `Git` 在未开启 `core.symlinks` 环境下检出的降级软链存根（degraded symlink stub）替换为真实软链；在底层软链引擎中同时作为 `openclaw` 等根目录冲突绑定（`rootCollision`）的显式开启开关。 |

### 内置工具别名一览

以下别名会自动解析为对应的规范标识，避免在菜单中重复出现同一工具：

| 规范标识 | 显示名称 | 支持别名 |
| --- | --- | --- |
| `antigravity` | `Antigravity` | `antigravity-cli` |
| `claude` | `Claude Code` | `claude-code` |
| `kimi-cli` | `Kimi Code CLI` | `kimi-code-cli` |
| `qoder` | `Qoder` | `qoder-cn` |
| `trae` | `Trae` | `trae-cn` |
| `zencoder` | `Zencoder` | `zenflow` |

## 两种执行模式

### 1. TTY 交互式菜单模式

在支持交互的终端（`TTY`）中直接运行不带 `--agent` 的命令：

```bash
gf agents
```

命令会按以下两步引导完成操作：

1. **分组选择工具**：依据 `skills`（`.agents/skills`）与 `md`（`AGENTS.md`）两类核心资源的接入方式，将全部 67 款注册工具按字母顺序分为两组展示：
   - **原生支持组（`── Built-in support (no setup needed) ──`，共 18 款，绿色高亮）**：原生直接读取 `.agents/skills` 与 `AGENTS.md`，无需创建核心软链，包括 `amp`、`antigravity`、`cline`、`codex`、`cursor`、`deepagents`、`dexto`、`firebender`、`github-copilot`、`grok`、`kimi-cli`、`loaf`、`opencode`、`promptscript`、`replit`、`universal`、`warp`、`zed`。
   - **需软链配置组（`── Needs setup (symlink) ──`，共 49 款，黄色高亮）**：在 `skills` 或 `md` 上依赖私有路径，需要建立软链，包括 `claude`、`gemini-cli`、`windsurf`、`trae`、`roo`、`qwen-code`、`continue`、`augment`、`junie`、`goose`、`openhands`、`codebuddy`、`kilo`、`kiro-cli`、`qoder`、`zencoder`、`openclaw` 等。
2. **执行对应流程**：
   - 选择**需软链配置组**的工具后，进一步选择 `link`（创建/重建软链）或 `unlink`（移除受管软链）；
   - 选择**原生支持组**的工具后，直接输出就绪状态摘要并退出，不修改文件系统；
   - 按取消键退出时输出 `Cancelled.` 并正常返回。

:::tip 关于可选的 `prompts` 资源与非 TTY 环境
- `prompts`（`.agents/prompts`）属于可选增强资源，**不会**影响工具的分组归类（例如 `Codex`、`Cursor`、`Grok` 虽可软链 `prompts`，但在 `skills` 与 `md` 上均为原生支持，因此仍归类为原生支持组）。
- 在非交互环境（如 `CI` 流水线或标准输入重定向）中无参执行 `gf agents` 时，命令会自动打印使用说明并正常退出。
:::

### 2. 单次非交互模式

在任意环境（包括脚本、`Makefile` 或 `CI`）中通过 `--agent` / `-a` 直接指定单个工具执行：

```bash
# 为 Claude Code 创建 skills / prompts / md 软链（支持别名 claude-code）
gf agents --agent=claude

# 使用短选项为 Windsurf 创建软链
gf agents -a windsurf

# 显式指定原生工具 Codex，也会为其创建可选的 .codex/prompts 软链
gf agents --agent=codex

# 移除 Claude Code 的受管软链
gf agents --agent=claude --action=unlink

# 重建目标不匹配的软链或替换 Git 降级软链存根
gf agents --agent=claude --force
```

执行完成后，命令会输出紧凑的资源处理汇总表（列包含 `RESOURCE`、`STATUS`、`DETAIL`，状态值为 `applied`、`skipped` 或 `failed`）：

```text
Agent: Claude Code
Action: link

RESOURCE  STATUS   DETAIL
skills    applied  created: -> ../.agents/skills
prompts   applied  created: -> ../.agents/prompts
md        applied  created: -> AGENTS.md
```

在 `GoFrame` 源码仓库中，根目录 `Makefile` 也提供了同名封装：

```bash
make agents
make agents agent=claude
```

## 安全保护机制与注意事项

1. **禁止批量选择器**：`gf agents` 明确拒绝 `--agent=all` 以及逗号分隔列表（如 `--agent=claude,cursor`），防止误操作在项目中生成大量无关编辑器的配置目录。
2. **绝不删除真实文件或目录**：无论执行 `link`、`--force` 还是 `unlink`，引擎都不会自动删除普通文件或真实目录。当目标路径已存在真实文件/目录时，会报告 `conflict`（`link`）或跳过保留（`unlink`），由开发者自行处理。
3. **精准识别 `Git` 降级软链存根**：在未开启 `core.symlinks` 的 `Git` 环境中，软链可能被检出为普通文本文件（大小不超过 `512` 字节且内容恰好等于目标相对路径）。传入 `--force` 时，引擎仅自动替换此类存根文件为真实软链，绝不触碰普通文件。
4. **`unlink` 仅移除受管软链**：`--action=unlink` 会先校验软链当前指向是否等于项目规范源路径，指向其他外部路径的自定义软链会被跳过（`skipped-foreign-target`）而不被删除。
5. **根目录冲突保护（`rootCollision`）**：如 `openclaw` 的技能路径为项目根目录下的 `skills`，可能与项目自身业务目录同名冲突，因此在注册表中标记为 `rootCollision`。在底层链接引擎中该类路径默认跳过、需显式 `--force` 开启；在 `v2.10.6` 的聚合 `gf agents` 调度中，出于安全保护默认仅执行 `link` 类型绑定，并对 `rootCollision` 项输出 `rootCollision (no symlink work)` 跳过提示。
6. **`Windows` 权限提示**：在 `Windows` 系统中创建符号链接需要开启**开发者模式（Developer Mode）**或以**管理员身份**运行终端。

## 相关文档

- [项目 AGENTS.md 模板与初始化提示词](../../ai/vibe-coding/项目AGENTS模板与初始化提示词.md)
- [本地Agent配置 (gf agents)](../../ai/vibe-coding/本地Agent配置-gf%20agents.md)（含完整工具对照表与团队协作工作流）
- [GoFrame Skills](../../ai/vibe-coding/GoFrame%20Skills.md)
- [开发工具](./开发工具.md)
