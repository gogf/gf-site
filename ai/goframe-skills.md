---
title: "GoFrame Skills"
url: "https://goframe.org/ai/goframe-skills"
markdown_url: "https://goframe.org/ai/goframe-skills.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "AI 辅助开发"
category: "AI 辅助开发 / vibe-coding"
published: "2026-02-28"
updated: "2026-12-18"
description: "GoFrame Skills（技能标识名 goframe-v2）是专为 GoFrame v2 框架定制的 AI 技能集，帮助 AI 编辑器深度理解 GoFrame 的开发规范与最佳实践，从而生成高质量、生产就绪的代码。本文介绍技能安装与更新、支持的主流 AI 编辑器、结合 gf agents 的多人多编辑器团队协作方案、常见使用场景与问题排查。"
keywords: ["GoFrame", "GoFrame Skills", "goframe-v2", "Skills", "AI编程", "AI编辑器", "gf agents", "AGENTS.md", "代码生成", "代码优化", "Claude Code", "Cursor", "GitHub Copilot", "Windsurf", "Antigravity", "Codex", "Gemini CLI", "agent-skills", "npx skills", "最佳实践"]
---

# GoFrame Skills

## 关于 GoFrame Skills

`GoFrame Skills`（技能标识名：`goframe-v2`）是专为 `GoFrame v2` 框架量身定制的 `AI` 技能集，旨在让 `AI` 编辑器深度理解 `GoFrame` 的开发规范与最佳实践，从而生成高质量、生产就绪的代码。它提供：

- **完整的文档覆盖**：涵盖命令行管理、配置管理、日志组件、错误处理、数据校验、类型转换、缓存管理、模板引擎、数据库 `ORM`、`I18N` 国际化等核心组件的设计介绍、使用说明、最佳实践和注意事项。
- **丰富的实战示例**：包含 `HTTP` 服务、`gRPC` 微服务、服务注册发现、配置中心集成、可观测性、`JWT` 认证、文件上传、限流、反向代理等多种项目类型的完整代码示例。
- **`AI` 驱动开发**：赋能 `AI` 深度理解 `GoFrame` 约定与最佳实践（如 `gf init` 工程分层、`DO` 数据库操作规范、自动软删除与时间维护等），生成符合框架规范的高质量代码。

:::info 提示
- 技能包在 `SKILL.md` 中的规范标识名为 **`goframe-v2`**（`name: goframe-v2`）。安装完成后，可以在编辑器的已安装技能列表中确认是否存在 `goframe-v2`，或在支持技能斜杠命令的编辑器中直接输入 `/goframe-v2` 显式调用。
- 目前 `GoFrame Skills` 处于 `Beta` 阶段，欢迎通过 [Issues](https://github.com/gogf/skills/issues) 和 [Pull Requests](https://github.com/gogf/skills/pulls) 参与贡献。
:::

## 支持的 AI 编辑器

`GoFrame Skills` 基于开放的 [Agent Skills](https://agentskills.io/) 规范构建，支持市面上主流的 `AI` 编辑器与命令行编码助手。以下是部分已支持的工具：

| 编辑器 / 工具 | 编辑器 / 工具 | 编辑器 / 工具 | 编辑器 / 工具 |
|---|---|---|---|
| `Claude Code` | `Cursor` | `GitHub Copilot` | `Windsurf` |
| `Antigravity` | `Codex` | `Gemini CLI` | `OpenCode` |
| `Cline` | `Continue` | `Roo Code` | `Augment` |
| `Trae` | `Kimi Code CLI` | `Qoder` | `Lingma` |
| `CodeBuddy` | `iFlow CLI` | `Warp` | `Zed` |
| `Amp` | `Goose` | `OpenHands` | `Kilo Code` |
| `Qwen Code` | `Zencoder` | `Replit` | `Junie` |

完整的安装器支持列表请参考 [Supported Agents](https://github.com/vercel-labs/skills?tab=readme-ov-file#supported-agents)；在项目本地多工具软链场景下，`GoFrame CLI` 内置的 [gf agents](https://goframe.org/ai/local-agents) 命令（`v2.10.6`）已内置支持 **67** 款 `AI` 编码工具。

安装工具会自动检测当前系统中已安装的 `AI` 编辑器，并将技能安装到对应的目录。

## 安装 GoFrame Skills

`GoFrame Skills` 通过 `npx skills` 命令行工具进行安装，直接执行以下命令即可：

```bash
npx skills add github.com/gogf/skills
```

执行后，工具会自动检测本机已安装的 `AI` 编辑器，并交互式地引导完成 `goframe-v2` 技能安装。

### 安装范围

安装时可以选择**项目级**或**全局**安装：

| 范围 | 参数 | 安装路径 | 说明 |
|---|---|---|---|
| 项目级（默认） | 无 | `./.agents/skills/` 或 `./<agent>/skills/` | 随项目提交，团队共享 |
| 全局 | `-g` | `~/<agent>/skills/` | 对本机所有项目生效 |

全局安装示例：

```bash
npx skills add github.com/gogf/skills -g
```

### 多人多编辑器团队协作（配合 `gf agents`）

在多人协作项目中，团队成员往往使用不同的 `AI` 编辑器（例如有人使用 `Claude Code`，有人使用 `Cursor`、`Codex`、`Gemini CLI`、`Windsurf`、`Trae` 或 `Antigravity`）。如果为每款编辑器各自提交一份 `./<agent>/skills/` 副本，容易造成配置冗余和版本漂移。

推荐结合 `GoFrame CLI` 的 `gf agents` 命令采用**单一规范源**方案：

1. 将 `goframe-v2` 等团队共享技能统一安装到规范目录 `.agents/skills/`，并在项目根目录维护 `AGENTS.md`，将二者一并提交至 `Git` 仓库：

```text
.
├── AGENTS.md
└── .agents/
    └── skills/
        └── goframe-v2/
```

2. 团队成员克隆项目后按个人编辑器按需接入：
   - 使用 `Cursor`、`Codex`、`GitHub Copilot`、`Antigravity`、`Cline`、`OpenCode`、`Warp`、`Zed` 等**原生支持**工具的成员，直接打开项目即可自动识别 `.agents/skills/` 与 `AGENTS.md`；
   - 使用 `Claude Code`、`Gemini CLI`、`Windsurf`、`Trae`、`Roo Code`、`Qwen Code`、`Qoder`、`CodeBuddy` 等依赖私有目录工具的成员，只需在项目内运行一次 `gf agents`（交互式选择）或显式指定工具名创建本地相对软链：

```bash
# 交互式选择本地 AI 工具
gf agents

# 或直接为指定工具创建本地相对软链（例如 Claude Code）
gf agents --agent=claude
```

详细的目录约定、安全护栏与 67 款工具映射表请参考：[本地Agent配置 (gf agents)](https://goframe.org/ai/local-agents)。

## 更新 GoFrame Skills

### 检查更新

运行以下命令检查 `GoFrame Skills` 是否有可用的新版本：

```bash
npx skills check
```

### 安装更新

确认有更新后，执行以下命令将所有已安装的技能更新到最新版本：

```bash
npx skills update
```

## 常见使用场景

安装 `GoFrame Skills` 后，`AI` 编辑器将具备对 `GoFrame` 框架的深度理解能力。以下是一些典型的使用场景：

### 代码生成

根据自然语言描述，`AI` 可以自动生成符合 `GoFrame` 规范的项目结构和代码片段，帮助开发者快速搭建项目框架。

**示例 Prompt：**

```text
使用 GoFrame 构建一个用户服务，设计 RESTful API 接口，包含基本的增删改查操作。
```

### 功能开发

在现有项目基础上，`AI` 能够理解 `GoFrame` 的模块划分、依赖注入等设计模式，快速为项目添加新功能模块。

**示例 Prompt：**

```text
为项目添加 JWT 鉴权功能。只有使用有效凭证登录的用户才能访问 /user/profile 等受保护的接口。
```

### 代码优化

`AI` 可以分析现有的项目代码，结合框架最佳实践提供优化建议，改善代码的性能、可读性和可维护性。

**示例 Prompt：**

```text
请帮我审查当前项目的数据库查询代码，根据 GoFrame ORM 的最佳实践给出优化建议。
```

### 问题解答

针对开发者在使用 `GoFrame` 过程中遇到的问题，`AI` 能够结合框架文档和最佳实践提供专业、准确的解答与解决方案。

**示例 Prompt：**

```text
为什么我使用 GoFrame ORM 执行事务时，在嵌套函数中获取不到同一个事务对象？
应该如何正确地在 GoFrame 中传递事务上下文？
```

### 代码迁移与升级

当需要将旧版 `GoFrame` 项目升级到新版本，或从其他框架迁移到 `GoFrame` 时，`AI` 可以提供针对性的迁移方案和代码改写建议。

**示例 Prompt：**

```text
我有一个基于 Gin 框架编写的 HTTP 服务，
请帮我将其迁移到 GoFrame，保持原有的路由结构和中间件逻辑。
```

### 单元测试生成

`AI` 可以根据现有的 `GoFrame` 业务代码，自动生成符合 `GoFrame` 测试规范的单元测试用例，提升项目的测试覆盖率。

**示例 Prompt：**

```text
请为 internal/service/user 目录下的用户注册逻辑生成单元测试，
使用 GoFrame 推荐的测试方式，并覆盖正常流程和异常流程。
```

## 常见问题

### GoFrame Skills 没有被 AI 编辑器触发？

- 在 `AI` 编辑器的 `Chat` 窗口询问“当前已安装的技能有哪些？”，确认列表中包含 **`goframe-v2`** 技能标识。如果未被识别，请检查当前编辑器对应的技能目录（可参考 [Supported Agents](https://github.com/vercel-labs/skills?tab=readme-ov-file#supported-agents)），或当项目使用 `.agents/skills/` 规范源时运行 `gf agents --agent=<your-tool>` 建立本地软链。
- 在支持斜杠技能调用的编辑器中，可以直接在提示词中输入 **`/goframe-v2`** 显式触发该技能。
- 由于 `Skills` 的自动触发依赖项目上下文（如 `go.mod` 引用 `github.com/gogf/gf/v2`）与提示词关键字，建议在提示词中明确提及框架名称，例如相比“帮助我开发一个用户服务”，使用“使用 `GoFrame` 开发一个用户服务”或“使用 `/goframe-v2` 开发一个用户服务”能更可靠地触发技能。

### GoFrame Skills 生成的代码质量不符合预期？

- 通常来讲，不需要怀疑 `GoFrame Skills` 的内容质量，因为它是基于框架最佳实践和官方文档构建的。如果生成的代码不符合预期，往往是因为提示词不够明确或具体，建议补充接口契约、数据表结构、错误码等上下文信息。
- 使用不同的模型会产生不同的代码质量和技能遵循度，建议根据任务复杂度选择能力更强的推理或编程模型。

## 相关链接

- `GoFrame Skills` 仓库：[https://github.com/gogf/skills](https://github.com/gogf/skills)
- 通用 `skills` 安装工具：[https://github.com/vercel-labs/skills](https://github.com/vercel-labs/skills)
- [本地Agent配置 (gf agents)](https://goframe.org/ai/local-agents)
- [AI文档索引与LLMs支持 (llms.txt)](https://goframe.org/ai/llms-txt)
