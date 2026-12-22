---
slug: '/ai/project-agents'
title: 'Project AGENTS.md Template and Init Prompt'
sidebar_position: 1
hide_title: true
date: "2026-12-22"
last_update:
  date: "2026-12-22"
keywords: [GoFrame, AGENTS.md, project template, initialization prompt, AI Vibe Coding, gf agents, GoFrame Skills, goframe-v2, llms.txt, gf mcp, MCP, AI programming, AI coding assistant, engineering conventions, project initialization]
description: 'The official GoFrame business project AGENTS.md template and one-shot initialization prompt that wire GoFrame Skills, gf agents, llms.txt documentation, and the gf mcp local MCP server together for any project depending on github.com/gogf/gf/v2.'
---

## Template Scope and Layout

`GoFrame` provides an `AGENTS.md` template for **business projects**, separate from the collaboration rules of the framework source repository itself. The template summarizes the directory responsibilities, code generation workflow, layering conventions, coding standards, AI tooling, and safety guardrails of a standard `GoFrame v2` scaffold. Use it in any Go project that depends on `github.com/gogf/gf/v2`, and adjust it to match your team's conventions.

`gf agents` walks upward from the current directory looking for the nearest folder containing both `AGENTS.md` and `.agents/`, which it treats as the project root. Once the template and the `.agents/` canonical source live in the project, `gf agents` maps them through relative symlinks to local `AI` coding tools such as `Claude Code`, `Cursor`, `Codex`, and `Gemini CLI`:

```text
.
├── AGENTS.md              # Project-level AI rules (this template)
└── .agents/
    ├── skills/            # Shared skills, e.g. goframe-v2 installed by npx skills add github.com/gogf/skills
    └── prompts/           # Optional shared prompts / slash commands
```

The template is written in English so different models and tools interpret it consistently. Teams may localize the wording, but should keep directory responsibilities, generation commands, and safety guardrails intact. Download the official template file directly:

```bash
curl -fsSL https://goframe.org/AGENTS.md -o AGENTS.md
```

## One-Prompt Initialization

If the project already depends on `github.com/gogf/gf/v2`, paste the prompt below into an `AI` coding assistant opened at the project root. It creates the guide, installs the skill set, links the local tool, connects docs, and verifies the build in one pass. For a brand-new empty project, run `gf init demo -u` first to generate the standard scaffold.

```text
Initialize this GoFrame project for the official GoFrame AI Vibe Coding workflow, step by step, and report results after each step:

1. Verify that go.mod depends on github.com/gogf/gf/v2; if it is missing, run go get github.com/gogf/gf/v2@latest. If go.mod does not exist yet, confirm the module path with me before running go mod init.
2. Fetch the official template from https://goframe.org/AGENTS.md and create or merge AGENTS.md at the project root, replacing placeholders with this project's actual module path and layout. Never overwrite existing team conventions.
3. Create .agents/skills and .agents/prompts, then run npx skills add github.com/gogf/skills to install the goframe-v2 skill into .agents/skills. If npx or network access is unavailable, keep the directories and tell me how to install it manually.
4. Run gf agents --agent=<tool> for the AI coding tool I use to link local paths. If the tool identifier is unclear, check gf agents -h or ask me instead of creating unrelated directories.
5. Update .gitignore so tool-private symlink paths managed by gf agents stay ignored, while AGENTS.md and .agents/ remain tracked by Git.
6. If my editor supports MCP, output a gf mcp --root . configuration snippet without overwriting existing configuration, and ask before writing it. For uncertain GoFrame APIs, consult https://goframe.org/llms.txt and the matching .md page instead of guessing.
7. Run go mod tidy and go build ./... to verify compilation, then summarize changed files and next steps.
```

Chinese teams can use the following equivalent prompt:

```text
请按 GoFrame 官方 AI Vibe Coding 规范初始化当前项目，逐项执行并汇报结果：

1. 检查 go.mod 是否依赖 github.com/gogf/gf/v2；未引入则执行 go get github.com/gogf/gf/v2@latest，没有 go.mod 时先确认模块路径并执行 go mod init。
2. 从 https://goframe.org/AGENTS.md 获取官方模板并创建/合并项目根目录的 AGENTS.md，把模块名与目录说明替换为当前项目实际情况；已有团队规范不得被覆盖。
3. 创建 .agents/skills 与 .agents/prompts 目录，执行 npx skills add github.com/gogf/skills 将 goframe-v2 技能安装到 .agents/skills；无 npx 或无法联网时保留目录并提示我手动安装。
4. 按我使用的 AI 工具执行 gf agents --agent=<tool> 绑定本地软链；不确定工具标识时先运行 gf agents -h 或询问我，不要创建无关目录。
5. 检查 .gitignore：忽略 gf agents 管理的私有软链路径，同时让 AGENTS.md 与 .agents/ 可以被 Git 跟踪。
6. 若当前编辑器支持 MCP，输出 gf mcp --root . 的配置示例（不要覆盖已有配置，写入前先征求同意）；后续查证 GoFrame API 时优先使用 https://goframe.org/llms.txt 与对应页面 .md 原文。
7. 执行 go build ./... 验证编译通过，并汇总改动文件与后续步骤。
```

After completion, the project should contain at least `AGENTS.md`, `.agents/skills/`, and `.agents/prompts/`, and `.gitignore` should exclude local tool symlinks. Skill installation and `gf mcp` setup are optional enhancements that depend on local network and editor support; the prompt explicitly reports anything left unfinished.

## Project AGENTS.md Template

The complete template published at `https://goframe.org/AGENTS.md` follows. It matches the single-repo layout generated by `gf init`; if the project uses mono-repo mode or a custom layout, adjust the directory table and commands accordingly.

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

## How It Connects the AI Vibe Coding Stack

The initialization prompt chains the four `GoFrame` `AI` capabilities across the project lifecycle: establish conventions and skills first, link local tools, consult authoritative docs on demand, and expose local CLI and runtime tools.

```mermaid
flowchart TD
    A["Initialization prompt"] --> B["AGENTS.md + .agents/ canonical source"]
    B --> C["GoFrame Skills: .agents/skills/goframe-v2"]
    B --> D["gf agents: local tool symlinks"]
    C --> E["Day-to-day coding and code generation"]
    D --> E
    E --> F["llms.txt / section indexes / .md docs"]
    E --> G["gf mcp: CLI tools, workflows, gf_run_*"]
    F --> H["Implementation, verification, troubleshooting"]
    G --> H
```

| Capability | Role in the initialization flow |
| --- | --- |
| **[GoFrame Skills](./GoFrame%20Skills.md)** | Installed into `.agents/skills/` so `AI` follows GoFrame conventions and best practices while writing code. |
| **[Local Agent Setup (`gf agents`)](./本地Agent配置-gf%20agents.md)** | Creates relative symlinks from the canonical `AGENTS.md` and `.agents/` sources to each editor, avoiding duplicated configuration per teammate. |
| **[AI Docs Index & LLMs Support (`llms.txt`)](./AI文档索引与LLMs支持.md)** | The prompt directs assistants to `llms.txt`, section indexes, and `.md` pages for uncertain APIs, reducing hallucinations. |
| **[MCP Server (`gf mcp`)](../../docs/开发工具/MCP服务器-mcp.md)** | Provides supported editors with allowlisted `gf` commands, composite workflows, and `gf_run_*` runtime control for tool-driven generation and hot-reload observation. |

## Verification and FAQ

### Verify the Result

After initialization, check that everything works in this order:

1. Confirm the project root contains `AGENTS.md`, `.agents/skills/`, and `.agents/prompts/`, and that the module path and layout in `AGENTS.md` match the actual project.
2. Run `gf agents --agent=<tool>` and confirm resources such as `md` and `skills` report `applied` (built-in tools print a readiness summary without creating symlinks).
3. Ask the `AI` assistant "which skills are installed?" and confirm `goframe-v2` is listed. If not, verify the tool reads `.agents/skills/` or re-run the symlink command.
4. Run `go build ./...` and `go test ./...` to confirm initialization did not break compilation or tests; use `gf run main.go` when local runtime verification is needed.

### FAQ

- **`gf agents` prints the skip message**: the current directory and its parents lack either `AGENTS.md` or the `.agents/` directory. Complete steps `2` and `3` of the prompt first.
- **`npx skills add` cannot run**: the project requires `npx` from `Node.js`. If it is missing or network access is restricted, keep `.agents/skills/` and install the skill in a networked environment as described in [GoFrame Skills](./GoFrame%20Skills.md), then commit the directory.
- **An existing `AGENTS.md` was overwritten**: the prompt explicitly requires merging instead of overwriting. Run initialization under version control and review `git diff`; if the project already has rules, add only the GoFrame engineering conventions and `AI Tooling` sections.
- **MCP client configuration does not take effect**: verify the client uses `stdio` and points `--root` at the project root. See [MCP Server (`gf mcp`)](../../docs/开发工具/MCP服务器-mcp.md) for configuration examples and troubleshooting.

## Related Documentation

- [AI Vibe Coding](./vibe-coding.md)
- [GoFrame Skills](./GoFrame%20Skills.md)
- [Local Agent Setup (`gf agents`)](./本地Agent配置-gf%20agents.md)
- [AI Docs Index & LLMs Support (llms.txt)](./AI文档索引与LLMs支持.md)
- [MCP Server (`gf mcp`)](../../docs/开发工具/MCP服务器-mcp.md)
- [Project Init (init)](../../docs/开发工具/项目创建-init.md)
- [Project Structure Design](../../docs/框架设计/工程开发设计/工程目录设计.md)
