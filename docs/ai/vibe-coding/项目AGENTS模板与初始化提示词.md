---
slug: '/ai/project-agents'
title: '项目 AGENTS.md 模板与初始化提示词'
sidebar_position: 1
hide_title: true
date: "2026-12-22"
last_update:
  date: "2026-12-22"
keywords: [GoFrame, AGENTS.md, 项目模板, 初始化提示词, AI Vibe Coding, gf agents, GoFrame Skills, goframe-v2, llms.txt, gf mcp, MCP, AI编程, AI编码助手, 工程规范, 项目初始化]
description: 'GoFrame 官方提供的业务项目 AGENTS.md 模板与一条式初始化提示词，帮助使用 github.com/gogf/gf/v2 依赖的项目一次性完成 AI Vibe Coding 配置，串联 GoFrame Skills、gf agents、llms.txt 官方文档与 gf mcp 本地 MCP Server。'
---

## 模板定位与目录约定

`GoFrame` 提供了一份面向**业务项目**的 `AGENTS.md` 模板，与框架源码仓库自身的协作规范相互独立。模板总结了 `GoFrame v2` 标准脚手架的目录职责、代码生成流程、分层约定、编码规范、AI 工具链与安全护栏，可直接用于任何依赖 `github.com/gogf/gf/v2` 的 `Go` 项目，也可根据团队实际情况增减内容。

`gf agents` 会从当前目录向上查找同时包含 `AGENTS.md` 与 `.agents/` 的目录作为项目根目录。因此，将模板与 `.agents/` 规范源一起放入项目后，再执行 `gf agents` 即可把同一份规范通过相对软链映射到 `Claude Code`、`Cursor`、`Codex`、`Gemini CLI` 等本地 `AI` 编码工具：

```text
.
├── AGENTS.md              # 项目级 AI 规范（使用本模板）
└── .agents/
    ├── skills/            # 共享技能，如 npx skills add github.com/gogf/skills 安装的 goframe-v2
    └── prompts/           # 可选的共享提示词 / 斜杠命令
```

模板使用英文编写，便于不同模型与工具稳定理解；团队可以按自身语言习惯本地化其中的说明文字，但应保留目录职责、生成命令与安全护栏等关键约束。官方模板文件可通过以下地址直接下载：

```bash
curl -fsSL https://goframe.org/AGENTS.md -o AGENTS.md
```

## 一条提示词完成初始化

如果项目已经依赖 `github.com/gogf/gf/v2`，可以直接把下面这段提示词粘贴到项目根目录打开的 `AI` 编码助手中，一次完成规范创建、技能安装、工具绑定、文档接入与编译验证。对于全新的空项目，建议先执行 `gf init demo -u` 创建标准脚手架。

```text
请按 GoFrame 官方 AI Vibe Coding 规范初始化当前项目，逐项执行并汇报结果：

1. 检查 go.mod 是否依赖 github.com/gogf/gf/v2；未引入则执行 go get github.com/gogf/gf/v2@latest，没有 go.mod 时先确认模块路径并执行 go mod init。
2. 从 https://goframe.org/AGENTS.md 获取官方模板并创建/合并项目根目录的 AGENTS.md，把模块名与目录说明替换为当前项目实际情况；已有团队规范不得被覆盖。
3. 创建 .agents/skills 与 .agents/prompts 目录，执行 npx skills add github.com/gogf/skills 将 goframe-v2 技能安装到 .agents/skills；无 npx 或无法联网时保留目录并提示我手动安装。
4. 按我使用的 AI 工具执行 gf agents --agent=<tool> 绑定本地软链；不确定工具标识时先运行 gf agents -h 或询问我，不要创建无关目录。
5. 检查 .gitignore：忽略 gf agents 管理的私有软链路径，同时让 AGENTS.md 与 .agents/ 可以被 Git 跟踪。
6. 若当前编辑器支持 MCP，输出 gf mcp --root . 的配置示例（不要覆盖已有配置，写入前先征求同意）；后续查证 GoFrame API 时优先使用 https://goframe.org/llms.txt 与对应页面 .md 原文。
7. 执行 go mod tidy 与 go build ./... 验证编译通过，并汇总改动文件与后续步骤。
```

英文团队可以将以下提示词交给 `AI` 助手使用：

```text
Initialize this GoFrame project for the official GoFrame AI Vibe Coding workflow, step by step, and report results after each step:

1. Verify that go.mod depends on github.com/gogf/gf/v2; if it is missing, run go get github.com/gogf/gf/v2@latest. If go.mod does not exist yet, confirm the module path with me before running go mod init.
2. Fetch the official template from https://goframe.org/AGENTS.md and create or merge AGENTS.md at the project root, replacing placeholders with this project's actual module path and layout. Never overwrite existing team conventions.
3. Create .agents/skills and .agents/prompts, then run npx skills add github.com/gogf/skills to install the goframe-v2 skill into .agents/skills. If npx or network access is unavailable, keep the directories and tell me how to install it manually.
4. Run gf agents --agent=<tool> for the AI coding tool I use to link local paths. If the tool identifier is unclear, check gf agents -h or ask me instead of creating unrelated directories.
5. Update .gitignore so tool-private symlink paths managed by gf agents stay ignored, while AGENTS.md and .agents/ remain tracked by Git.
6. If my editor supports MCP, output a gf mcp --root . configuration snippet without overwriting existing configuration, and ask before writing it. For uncertain GoFrame APIs, consult https://goframe.org/llms.txt and the matching .md page instead of guessing.
7. Run go build ./... to verify compilation, then summarize changed files and next steps.
```

提示词执行完成后，项目应至少具备 `AGENTS.md`、`.agents/skills/`、`.agents/prompts/`，并在 `.gitignore` 中忽略本地工具软链。技能安装与 `gf mcp` 配置属于可选增强能力，受本地网络与编辑器支持情况影响，提示词会明确报告未完成项。

## GoFrame 项目 AGENTS.md 模板

以下为官网 `https://goframe.org/AGENTS.md` 提供的完整模板内容，与业务项目 `gf init` 生成的单仓结构保持一致；使用大仓模式或自定义目录时，请同步调整目录说明与命令。

```markdown title="AGENTS.md"
# GoFrame Project Guide

This repository is a GoFrame v2 business application that depends on `github.com/gogf/gf/v2`. Treat this file as the single source of truth for AI coding assistants working in this repository.

## Project Facts

- **Go module**: read the module path from `go.mod` (for example `<module-path>`).
- **GoFrame version**: follow the `github.com/gogf/gf/v2` requirement declared in `go.mod`.
- **Entry point**: `main.go` starts `internal/cmd.Main`.
- **Runtime configuration**: `manifest/config/config.yaml`.
- **CLI tooling configuration**: `hack/config.yaml`.
- **Common commands**: exposed by `Makefile`, `hack/hack-cli.mk`, and `hack/hack.mk`.

## Layout and Layer Responsibilities

| Path | Responsibility |
| --- | --- |
| `api/<module>/v1/` | Public API contracts: `XxxReq` and `XxxRes` structs with `g.Meta` path, method, summary, and tags. |
| `internal/cmd/` | Process bootstrap, command entry, middleware, and route registration. |
| `internal/controller/` | Thin HTTP handlers: bind and validate requests, call `internal/service`, return responses. |
| `internal/service/` | Business interfaces generated or updated by `gf gen service`; the contract between layers. |
| `internal/logic/` | Business logic implementations registered into `service`. |
| `internal/dao/` | Data access objects. Files under `internal/dao/internal/` are generated. |
| `internal/model/do/` | Persistence input models generated from table fields. Do not edit. |
| `internal/model/entity/` | Table entity models generated from table schemas. Do not edit. |
| `internal/consts/` | Project constants. |
| `internal/packed/` | Generated packed resources and enum registration created by `gf pack` and `gf gen enums`. |
| `manifest/` | Runtime config, deploy and Docker assets, i18n resources, and protobuf definitions. |
| `resource/` | Static assets and templates. |
| `utility/` | Shared internal helpers without business logic. |
| `hack/` | Local `gf` CLI configuration and Makefile fragments. |

## Standard Workflow

1. **Add or change an API**: define request and response structs in `api/<module>/v1/` with `g.Meta`, then run `gf gen ctrl` (or `make ctrl`) to generate or update controller skeletons.
2. **Change the database schema**: update the database, adjust `hack/config.yaml` when needed, then run `gf gen dao` (or `make dao`) to regenerate `dao`, `do`, and `entity`.
3. **Add business logic**: implement it under `internal/logic/<module>/`, then run `gf gen service` (or `make service`) to generate or update the `internal/service` interface and registration file.
4. **Update enums**: define typed constants and run `gf gen enums` (or `make enums`) so OpenAPI enum metadata stays consistent.
5. **Wire routes**: register generated controller constructors in `internal/cmd/cmd.go`, for example `group.Bind(user.NewV1())`.
6. **Run and verify**: use `gf run main.go` for hot reload during development, or `go run main.go`; run `go build ./...`, `go vet ./...`, and `go test ./...` before finishing.

### Adding Modules or Dependencies

- Keep framework imports on `github.com/gogf/gf/v2/...`; database drivers and plugins live under `github.com/gogf/gf/contrib/...`.
- Import a database driver once in `main.go`, for example `_ "github.com/gogf/gf/contrib/drivers/mysql/v2"`, then run `go mod tidy`.
- Prefer generated code and scaffold conventions over hand-written boilerplate.
- Never edit files marked `DO NOT EDIT` or the generated files under `internal/dao/internal/`, `internal/model/do/`, and `internal/model/entity/`. Regenerate them with `gf gen`; add custom queries in `internal/dao/<table>.go` or code in non-generated layers.

## Coding Conventions

- **Context first**: accept and pass `ctx context.Context` from controllers through services to DAOs; use `r.Context()` or `gctx.New()`, never `context.Background()` inside request flows.
- **Facade usage**: prefer the GoFrame `g.*` facade (`g.Log()`, `g.DB()`, `g.Cfg()`, `g.Client()`, `g.Server()`, `g.Validator()`) consistent with the project; call typed packages such as `ghttp`, `gdb`, and `gredis` only when their APIs are needed.
- **Validation and conversion**: rely on `api` struct tags and `gvalid` conventions; use `gconv` helpers instead of ad-hoc reflection or JSON round-trips.
- **Errors**: return errors up the stack (`gerror.Wrap`, `gerror.NewCode`, or project error codes) instead of ignoring them. Controllers should return `(res, err)` and let response middleware format results.
- **Database access**: go through `dao` objects and `do` models. Use `g.DB().Transaction(ctx, func(ctx context.Context, tx gdb.TX) error { ... })` for transactions and pass `ctx` into DAO calls so the transaction propagates. Avoid raw SQL unless necessary.
- **Configuration and secrets**: read configuration through `g.Cfg()` from `manifest/config/config.yaml`; keep environment-specific values out of code and never commit credentials or secrets.
- **Logging**: use `g.Log()` with `ctx` and structured fields instead of `fmt.Println`.
- **Style**: match the existing module layout and naming, keep changes minimal, format Go files, and do not refactor unrelated code.
- **Tests**: add focused tests for new behavior following the project's existing test style; cover both normal and error paths.

## AI Tooling (GoFrame Vibe Coding)

This project keeps AI resources in the canonical layout `AGENTS.md` and `.agents/`:

- `.agents/skills/`: shared skills, including the official `goframe-v2` skill set installed with `npx skills add github.com/gogf/skills`.
- `.agents/prompts/`: shared prompts and slash commands.
- Bind tool-specific paths once per developer with `gf agents` (interactive) or `gf agents --agent=<tool>`.
- Consult authoritative GoFrame documentation through `https://goframe.org/llms.txt`, section indexes (`<column>.llms.txt`), and clean Markdown pages (`<page>.md`) instead of guessing APIs.
- When `gf mcp` is configured, prefer its MCP tools for allowlisted CLI commands, composite workflows, and `gf run` runtime observation.
- Keep tool-private symlinks (such as `CLAUDE.md`, `.claude/`, and `.cursor/`) local and out of Git.

## Guardrails

- Do not commit secrets or environment-specific configuration.
- Do not edit generated files; regenerate them with `gf gen` or `gf pack`.
- Ask before destructive database migrations, breaking public API changes, or dependency upgrades.
- Prefer minimal, verifiable changes and report the commands you ran and their results.
```

## 与 AI Vibe Coding 串联

这条初始化提示词把 `GoFrame` 的四项 `AI` 能力按项目生命周期串联起来：先落地规范与技能，再绑定本地工具，随后按需查证官方文档，最后开放本地 CLI 与运行态工具。

```mermaid
flowchart TD
    A["初始化提示词"] --> B["AGENTS.md + .agents/ 规范源"]
    B --> C["GoFrame Skills: .agents/skills/goframe-v2"]
    B --> D["gf agents: 绑定本地工具软链"]
    C --> E["日常编码与代码生成"]
    D --> E
    E --> F["llms.txt / 栏目索引 / .md 官方文档"]
    E --> G["gf mcp: CLI 工具、工作流、gf_run_*"]
    F --> H["实现、验证与排查"]
    G --> H
```

| 能力模块 | 在初始化流程中的作用 |
| --- | --- |
| **[GoFrame Skills](./GoFrame%20Skills.md)** | 安装到 `.agents/skills/`，让 `AI` 在编写 `GoFrame` 代码时自动遵循框架规范与最佳实践。 |
| **[本地Agent配置 (gf agents)](./本地Agent配置-gf%20agents.md)** | 依据 `AGENTS.md` 与 `.agents/` 规范源，为各编辑器创建相对软链，避免团队成员重复维护多份配置。 |
| **[AI文档索引与LLMs支持 (llms.txt)](./AI文档索引与LLMs支持.md)** | 提示词要求遇到不确定的 `GoFrame API` 时查询 `llms.txt`、栏目索引与 `.md` 原文，降低模型幻觉。 |
| **[MCP服务器 (gf mcp)](../../docs/开发工具/MCP服务器-mcp.md)** | 为支持的编辑器提供 `gf` 白名单命令、复合工作流与 `gf_run_*` 运行态控制，让代码生成与热编译观察可直接工具化调用。 |

## 验证与常见问题

### 验证初始化结果

完成初始化后，建议按以下顺序确认配置是否生效：

1. 检查项目根目录存在 `AGENTS.md`、`.agents/skills/` 与 `.agents/prompts/`，且 `AGENTS.md` 中的模块路径与目录说明已替换为当前项目内容。
2. 执行 `gf agents --agent=<tool>`，确认输出中 `md`、`skills` 等资源状态为 `applied`（原生支持组工具会输出就绪摘要，不会创建软链）。
3. 在 `AI` 助手对话中询问“当前已安装的技能有哪些”，确认能看到 `goframe-v2`；如未识别，检查工具是否读取 `.agents/skills/` 或重新执行软链。
4. 执行 `go build ./...` 与 `go test ./...`，确认初始化未破坏项目编译与测试；需要本地运行验证时执行 `gf run main.go`。

### 常见问题

- **`gf agents` 输出 skip 提示**：说明当前目录及其上级目录缺少 `AGENTS.md` 或 `.agents/` 目录，请先完成提示词中的第 `2`、`3` 步。
- **`npx skills add` 无法执行**：项目依赖 `Node.js` 的 `npx` 工具；若本机未安装或网络受限，可保留 `.agents/skills/` 目录并根据 [GoFrame Skills](./GoFrame%20Skills.md) 文档在联网环境安装后提交该目录。
- **已有 `AGENTS.md` 被改坏**：提示词明确要求合并而非覆盖，建议在版本控制下执行初始化并审查 `git diff`；如项目已有规范，可只补充 `GoFrame` 工程约定与 `AI Tooling` 章节。
- **MCP 客户端配置未生效**：请确认客户端使用的是 `stdio` 类型，并将 `--root` 指向项目根目录，具体配置示例与排障方式参考 [MCP服务器 (gf mcp)](../../docs/开发工具/MCP服务器-mcp.md)。

## 相关文档

- [AI Vibe Coding](./vibe-coding.md)
- [GoFrame Skills](./GoFrame%20Skills.md)
- [本地Agent配置 (gf agents)](./本地Agent配置-gf%20agents.md)
- [AI文档索引与LLMs支持 (llms.txt)](./AI文档索引与LLMs支持.md)
- [MCP服务器 (gf mcp)](../../docs/开发工具/MCP服务器-mcp.md)
- [项目创建-init](../../docs/开发工具/项目创建-init.md)
- [工程目录设计](../../docs/框架设计/工程开发设计/工程目录设计.md)
