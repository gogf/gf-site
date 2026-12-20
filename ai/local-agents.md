---
title: "本地Agent配置 (gf agents)"
url: "https://goframe.org/ai/local-agents"
markdown_url: "https://goframe.org/ai/local-agents.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "AI 辅助开发"
category: "AI 辅助开发 / vibe-coding"
published: "2026-12-18"
updated: "2026-12-18"
description: "gf agents 是 GoFrame CLI 自 v2.10.4 起提供的本地 AI 编码助手配置工具，通过相对符号链接将各类编辑器的私有技能目录、斜杠命令目录与规则文件统一映射到项目的 AGENTS.md 与 .agents/ 规范源。本文详细介绍目录约定、67 款内置工具的原生支持与需配置分组机制、交互式与非交互用法，以及与 GoFrame Skills 结合的多人多编辑器协作工作流。"
keywords: ["GoFrame", "gf agents", "AI编程", "AI Agent", "AGENTS.md", ".agents", "符号链接", "symlink", "Claude Code", "Cursor", "Codex", "Gemini CLI", "Windsurf", "Trae", "Roo Code", "GoFrame Skills", "团队协作", "CLI工具"]
---

# 本地Agent配置 (gf agents)

## 关于 gf agents

在多人协作项目中，不同开发者往往使用不同的 `AI` 编码助手（如 `Claude Code`、`Cursor`、`Codex`、`GitHub Copilot`、`Gemini CLI`、`Windsurf`、`Trae`、`Roo Code` 等），而各工具约定的项目规则文件与技能目录并不统一（例如 `CLAUDE.md`、`GEMINI.md`、`.windsurfrules`、`.claude/skills/`、`.trae/skills/`）。如果为每款工具分别维护一份副本，很快就会出现配置漂移与同步负担。

自 `GoFrame v2.10.4` 起，`gf CLI` 正式新增了 `gf agents` 命令，用于将本地 `AI` 编码助手的私有路径通过**相对符号链接**统一映射到项目的单一规范源（`AGENTS.md` 与 `.agents/`），实现“一处维护，多工具共享”。

## 项目规范源目录约定

`gf agents` 运行时会从当前工作目录向上逐级查找（`DiscoverProjectRoot`），定位同时包含 `AGENTS.md` 与 `.agents/` 目录的最近目录作为项目根目录。标准目录布局如下：

```text
.
├── AGENTS.md
└── .agents/
    ├── skills/
    └── prompts/
```

| 路径 | 级别 | 作用 |
| --- | --- | --- |
| `AGENTS.md` | 必需 | 项目级 `AI` 规范文档。`CLAUDE.md`、`GEMINI.md`、`.windsurfrules`、`QWEN.md` 等工具私有规则文件会软链到此文件。 |
| `.agents/` | 必需（目录） | 规范的 `AI` 资源根目录。 |
| `.agents/skills/` | 共享技能目录 | 团队共享的 `Agent Skills` 目录，会软链到 `.claude/skills`、`.windsurf/skills`、`.trae/skills` 等路径。 |
| `.agents/prompts/` | 可选 | 共享的斜杠命令 / Prompt 目录，会软链到 `.claude/commands`、`.cursor/commands`、`.codex/prompts`、`.gemini/commands`、`.grok/commands` 等路径。 |

:::info 安全空操作约定
如果当前目录及其所有上级目录中缺少 `.agents/` 目录或 `AGENTS.md`，`gf agents` 会输出提示信息：

`skip: current project is missing .agents/ or AGENTS.md; gf agents did nothing`

随后以成功状态直接退出，不会创建、修改或删除任何文件。因此可以安全地集成到项目初始化脚本或通用 `Makefile` 中。
:::

## 支持的 AI 工具与分组机制

截至 `GoFrame v2.10.6`，`gf agents` 内置的统一注册表共收录了 **67** 款主流 `AI` 编码工具，并严格依据 `skills`（`.agents/skills`）与 `md`（`AGENTS.md`）两类核心资源的接入方式划分为两大分组：

- **原生支持组（`Built-in support`，共 18 款）**：工具原生直接读取 `.agents/skills` 与 `AGENTS.md`，无需创建技能或规则软链，克隆仓库后即可开箱使用。
- **需软链配置组（`Needs setup`，共 49 款）**：工具在 `skills` 或 `md` 上依赖私有路径，需要通过 `gf agents` 创建相对软链映射到规范源。

:::tip 关于可选的 prompts 资源
`prompts`（`.agents/prompts`）被视为可选增强能力，**不会**影响工具的分组归类。例如 `Cursor`、`Codex` 与 `Grok` 虽然支持将 `.agents/prompts` 软链到各自私有命令目录，但在 `skills` 与 `md` 上均为原生支持，因此仍归类在 **原生支持组**。如需同时为这些工具建立可选的 `prompts` 软链，只需通过 `--agent` 显式指定工具名执行一次即可。
:::

### 原生支持组（Built-in support）

以下工具原生读取 `.agents/skills` 与 `AGENTS.md`：

| 工具名称 | CLI 标识（含别名） | 可选 `prompts` 软链 |
| --- | --- | --- |
| `Amp` | `amp` | 无 |
| `Antigravity` | `antigravity`（别名：`antigravity-cli`） | 无 |
| `Cline` | `cline` | 无 |
| `Codex` | `codex` | `.codex/prompts` -> `.agents/prompts` |
| `Cursor` | `cursor` | `.cursor/commands` -> `.agents/prompts` |
| `Deep Agents` | `deepagents` | 无 |
| `Dexto` | `dexto` | 无 |
| `Firebender` | `firebender` | 无 |
| `GitHub Copilot` | `github-copilot` | 无 |
| `Grok` | `grok` | `.grok/commands` -> `.agents/prompts` |
| `Kimi Code CLI` | `kimi-cli`（别名：`kimi-code-cli`） | 无 |
| `Loaf` | `loaf` | 无 |
| `OpenCode` | `opencode` | 无 |
| `PromptScript` | `promptscript` | 无 |
| `Replit` | `replit` | 无 |
| `Universal` | `universal` | 无 |
| `Warp` | `warp` | 无 |
| `Zed` | `zed` | 无 |

### 需软链配置组（Needs setup，部分常用工具）

以下列出常用需软链工具的资源映射关系（完整 49 款清单可通过交互式选择器查看）：

| 工具名称 | CLI 标识（含别名） | `skills` 映射 | `prompts` 映射 | `md` 映射 |
| --- | --- | --- | --- | --- |
| `Claude Code` | `claude`（别名：`claude-code`） | `.claude/skills` | `.claude/commands` | `CLAUDE.md` |
| `Gemini CLI` | `gemini-cli` | 原生（`.agents/skills`） | `.gemini/commands` | `GEMINI.md` |
| `Windsurf` | `windsurf` | `.windsurf/skills` | 无 | `.windsurfrules` |
| `Trae` | `trae`（别名：`trae-cn`） | `.trae/skills` | 无 | 原生（`AGENTS.md`） |
| `Roo Code` | `roo` | `.roo/skills` | 无 | `.roo/rules/AGENTS.md` |
| `Qwen Code` | `qwen-code` | `.qwen/skills` | 无 | `QWEN.md` |
| `Continue` | `continue` | `.continue/skills` | 无 | `.continuerules` |
| `Augment` | `augment` | `.augment/skills` | 无 | `.augment-guidelines` |
| `Junie` | `junie` | `.junie/skills` | 无 | `.junie/guidelines.md` |
| `Goose` | `goose` | `.goose/skills` | 无 | 原生（`AGENTS.md`） |
| `OpenHands` | `openhands` | `.openhands/skills` | 无 | 原生（`AGENTS.md`） |
| `CodeBuddy` | `codebuddy` | `.codebuddy/skills` | 无 | 原生（`AGENTS.md`） |
| `Kilo Code` | `kilo` | `.kilocode/skills` | 无 | 未注册 |
| `Kiro CLI` | `kiro-cli` | `.kiro/skills` | 无 | 未注册 |
| `Qoder` | `qoder`（别名：`qoder-cn`） | `.qoder/skills` | 无 | 未注册 |
| `Zencoder` | `zencoder`（别名：`zenflow`） | `.zencoder/skills` | 无 | 未注册 |
| `OpenClaw` | `openclaw` | `skills`（根路径冲突保护，需 `--force`） | 无 | 原生（`AGENTS.md`） |

:::warning 关于根路径冲突保护（rootCollision）
`OpenClaw` 的技能路径位于仓库根目录 `skills/`，可能与项目自身业务目录冲突。默认执行 `link` 时会自动跳过该路径；仅在明确传入 `--force` 且目标路径不存在真实目录时才会创建该软链。
:::

## 命令选项与使用方式

### 选项说明

| 选项 | 短选项 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `--agent` | `-a` | 空（交互模式） | 指定单个受支持的工具标识或其别名，例如 `claude` 或 `claude-code`。 |
| `--action` | 无 | `link` | 执行动作，支持 `link`（创建或校验软链）与 `unlink`（移除受管软链）。 |
| `--force` | `-f` | `false` | 强制重建指向错误目标的软链、将 `Git` 检出的降级软链存根替换为真实软链，并启用 `rootCollision` 路径创建。 |

### 交互式选择（TTY 终端）

在交互式终端中直接运行：

```bash
gf agents
```

工具会分两步引导完成配置：

1. **选择工具**：按字母顺序分两组展示所有已注册工具——绿色分组 `── Built-in support (no setup needed) ──` 在前，黄色分组 `── Needs setup (symlink) ──` 在后。
2. **确认动作**：
   - 若选择了**需软链配置组**的工具，继续选择 `link`（创建/校验软链）或 `unlink`（移除受管软链）；
   - 若选择了**原生支持组**的工具，终端直接输出就绪状态摘要并退出，不会多余修改文件系统。

在非交互环境（如 CI 流水线或重定向标准输入）中无参执行 `gf agents` 时，命令会自动打印使用帮助并正常退出。

### 非交互单工具命令

适合写入本地初始化习惯、脚本文档或快捷指令：

```bash
# 为 Claude Code 创建 skills / prompts / md 相对软链（支持别名 claude-code）
gf agents --agent=claude

# 使用短选项为 Windsurf 创建软链
gf agents -a windsurf

# 为原生工具 Codex 显式创建可选的 .codex/prompts 软链
gf agents --agent=codex

# 移除 Claude Code 的受管软链（不会删除真实文件或指向其他目标的软链）
gf agents --agent=claude --action=unlink

# 强制重建指向错误目标的软链，或替换 Git 降级软链存根
gf agents --agent=claude --force
```

执行完成后，命令会以紧凑的 `RESOURCE / STATUS / DETAIL` 表格输出每类资源的处理结果，例如：

```text
Agent: Claude Code
Action: link

RESOURCE  STATUS   DETAIL
skills    applied  created: .claude/skills -> ../.agents/skills
prompts   applied  created: .claude/commands -> ../.agents/prompts
md        applied  created: CLAUDE.md -> AGENTS.md
```

在 `GoFrame` 源码仓库中，根目录 `Makefile` 也提供了同名封装：

```bash
make agents
make agents agent=claude
```

### 安全约束说明

为了避免误操作在项目中一次性生成几十个无关编辑器的隐藏目录与规则文件，`gf agents` 在设计上严格执行以下安全护栏：

- **禁止批量选择器**：`--agent=all` 或逗号分隔列表（如 `--agent=claude,windsurf`）会被直接拒绝并返回错误提示，每次仅处理单个明确指定的工具。
- **保护用户真实文件**：无论是 `link`、`--force` 还是 `unlink`，引擎都**不会**自动删除非软链的真实目录或普通文件内容。遇到真实文件冲突时会报告 `conflict` 状态由开发者手动处理。
- **精准处理 Git 降级存根**：在 Windows 等未开启 `core.symlinks` 的 `Git` 环境中，软链可能被检出为内容仅为目标相对路径的普通文本文件（degraded symlink stub）。传入 `--force` 时，`gf agents` 仅识别并替换此类存根文件为真实软链，绝不触碰普通文件。
- **安全解除绑定**：`--action=unlink` 仅移除确实指向项目规范源的受管软链；指向其他路径的自定义软链或真实文件会被完整保留。

## 与 GoFrame Skills 结合的团队协作工作流

将 `gf agents` 与 [GoFrame Skills](https://goframe.org/ai/goframe-skills) 配合使用，可以在多人多编辑器团队中建立标准化的 `AI` 辅助开发流程：

### 1. 维护项目单一规范源

在项目根目录创建 `AGENTS.md`（记录团队代码规范、目录约定、构建与测试命令），并建立 `.agents/skills/`（及可选的 `.agents/prompts/`）。使用 `npx skills` 安装官方 `GoFrame Skills` 并将其纳入规范源：

```bash
npx skills add github.com/gogf/skills
```

### 2. 规范版本控制策略

将 `AGENTS.md` 与 `.agents/` 提交至 `Git` 仓库作为团队唯一事实源；按需在 `.gitignore` 中忽略工具私有的本地软链路径（例如 `CLAUDE.md`、`.claude/skills`、`.claude/commands`、`GEMINI.md`、`.windsurf/skills`、`.windsurfrules`、`.trae/skills` 等），保持仓库根目录整洁。

### 3. 团队成员按需一键绑定

新成员拉取代码后，根据个人日常使用的工具执行对应步骤：

- 使用 `Cursor`、`Codex`、`GitHub Copilot`、`Antigravity`、`Cline`、`OpenCode`、`Warp`、`Zed` 等原生支持工具：直接打开项目即可生效；
- 使用 `Claude Code`、`Gemini CLI`、`Windsurf`、`Trae`、`Roo Code`、`Qwen Code` 等工具：在项目内任意目录运行一次 `gf agents`（交互选择）或 `gf agents --agent=<tool>` 即可完成本地软链绑定。

### 4. 持续演进与自动同步

当团队迭代 `AGENTS.md` 规范、补充内部业务技能，或执行 `npx skills update` 升级 `GoFrame Skills` 后，所有成员通过符号链接自动获取最新内容，无需逐一修改各编辑器配置文件。

## 相关文档

- [GoFrame Skills](https://goframe.org/ai/goframe-skills)
- [AI文档索引与LLMs支持 (llms.txt)](https://goframe.org/ai/llms-txt)
- [框架开发工具 CLI](https://goframe.org/docs/cli)
