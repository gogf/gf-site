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
