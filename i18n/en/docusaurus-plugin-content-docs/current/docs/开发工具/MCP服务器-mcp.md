---
slug: '/docs/cli/mcp'
title: 'MCP Server'
sidebar_position: 16
hide_title: true
date: "2026-12-21"
last_update:
  date: "2026-12-22"
keywords: [GoFrame, GoFrame framework, gf mcp, MCP, Model Context Protocol, MCP Server, AI coding agents, AI Agent, stdio, JSON-RPC, gf CLI, tool calls, Claude Code, Cursor, CodeBuddy, allowlist, risk annotations, dryRun, composite workflow, gf run, hot reload]
description: 'The GoFrame CLI provides the gf mcp subcommand to start a local MCP server over stdio that maps allowlisted CLI commands, composite workflows, and gf run runtime control into MCP tools, with argument schemas, risk annotations, dryRun/overwrite write guards, structured logs, and client setup.'
---

The `gf mcp` command starts a local [MCP](https://modelcontextprotocol.io) server over standard input/output (`stdio`) and maps reviewed commands from the `gf CLI` command tree, composite workflows, and `gf run` runtime control into `MCP tools`. This lets coding agents such as `Cursor`, `Claude Code`, and `CodeBuddy` use `GoFrame` code generation, inspection, project initialization, and hot-reload observation directly through tool calls.

:::info Command Availability
`gf mcp` requires a `gf CLI` build that includes this subcommand. Run `gf mcp -h` to check whether the current binary supports it.
:::

## Overview

`gf mcp` does not reimplement business logic. It handles protocol adaptation, argument mapping, write guards, and command dispatch. Tool names, descriptions, and argument schemas are generated from the real command tree and verified by contract snapshots, keeping CLI and MCP definitions from the same source.

| Area | Implementation |
| --- | --- |
| Protocol communication | Uses the official `MCP Go SDK` to provide `initialize`, `tools/list`, and `tools/call` over `stdio`. |
| Tool exposure | Deny by default; only allowlisted command tools, composite workflows, and runtime control tools are exposed. Interactive, file-watching, and self-management commands are excluded. |
| Command execution | Each command tool call starts the current `gf` binary as a subprocess, without a `shell`. |
| Risk and write guards | Every tool carries risk annotations; generation writes are guarded by `--root` boundaries, symlink checks, `dryRun`, and `overwrite`. |
| Runtime control | `gf_run_*` operates managed or externally started `gf run` sessions through a local loopback control endpoint without holding one tool call open for streaming logs. |
| Result delivery | Returns structured `JSON` text with exit codes, output, artifact paths, execution steps, planned changes, runtime status, and incremental logs. |
| Diagnostic logs | `stdout` is reserved for protocol messages; diagnostics go to `stderr` and are controlled by `GF_MCP_LOG_LEVEL`. |

After startup, `stdout` is reserved for protocol messages. The server exits normally when standard input closes, stopping any managed `gf run` sessions it started.

## Basic Usage

### Options

| Option | Short | Default | Description |
| --- | --- | --- | --- |
| `--root` | `-r` | Current working directory | Root boundary for tool working directories and known generated output paths. |
| `--timeout` | `-t` | `2m` | Maximum execution time per tool call, using `Go` duration syntax and requiring a positive value. |
| `--help` | `-h` | `false` | Shows command help. |

### Starting the Server

```bash
gf mcp --root /path/to/your/project --timeout 2m
```

You normally do not run this command directly in a terminal. An `AI` client starts it according to its MCP configuration. When debugging manually, send `MCP` protocol messages through a pipe or client instead of typing plain text into `stdin`.

## Tool List and Allowlist

The current allowlist exposes 20 tools: 14 single-command tools, 2 composite workflow tools, and 4 runtime control tools. Tool names use the `gf_` prefix followed by the command path, with `_` between path segments.

### Single-Command Tools

| Tool Name | CLI Command | Description |
| --- | --- | --- |
| `gf_version` | `gf version` | Shows binary version and environment details. |
| `gf_env` | `gf env` | Shows current `Golang` environment variables. |
| `gf_build` | `gf build` | Cross-builds `Go` projects. |
| `gf_fix` | `gf fix` | Auto-fixes code after upgrading the `GoFrame` version. |
| `gf_agents` | `gf agents` | Symlinks local `AI` coding-agent paths to `.agents` and `AGENTS.md`. |
| `gf_init` | `gf init` | Creates and initializes an empty `GoFrame` project. |
| `gf_pack` | `gf pack` | Packs files or directories into resource `Go` files. |
| `gf_tpl_parse` | `gf tpl parse` | Parses template files or directories and renders output. |
| `gf_gen_ctrl` | `gf gen ctrl` | Parses `api` definitions and generates `controller`/`sdk` code. |
| `gf_gen_dao` | `gf gen dao` | Generates `dao`, `do`, and `entity` code from database tables. |
| `gf_gen_enums` | `gf gen enums` | Parses `Go` files in the project and generates enum definitions. |
| `gf_gen_pb` | `gf gen pb` | Parses `proto` files and generates `protobuf` `Go` code. |
| `gf_gen_pbentity` | `gf gen pbentity` | Generates `protobuf3` `entity message` files. |
| `gf_gen_service` | `gf gen service` | Generates `service` code from structs; deprecated and kept for compatibility. |

Commands that wait for terminal input, watch files continuously, or manage the CLI installation are excluded from the regular allowlist, such as `gf doc`, `gf install`, `gf up`, and `gf mcp` itself. `gf run` is also excluded from the regular allowlist and is managed through the dedicated `gf_run_*` tools instead.

### Composite Workflow Tools

Composite tools combine multiple reviewed command tools into one call. Their arguments are merged from the arguments supported by each step, derived directories are validated before execution, and a failing step stops the workflow and reports the failed step.

| Tool Name | Steps | Description |
| --- | --- | --- |
| `gf_workflow_init_project` | `gf init` → `gf gen enums` | Initializes a `GoFrame` project and generates enum metadata in the new project directory. |
| `gf_workflow_sync_api` | `gf gen ctrl` → `gf gen enums` | Generates controllers from `API` definitions and refreshes enum metadata. |

Composite tools return structured `steps`, `artifacts`, and `nextSteps` fields so models can review executed steps and suggested follow-up actions.

### Runtime Control Tools

| Tool Name | Arguments | Description |
| --- | --- | --- |
| `gf_run_start` | `FILE` (required), `path`, `extra`, `args`, `watchPaths`, `ignorePatterns`, `cwd` | Discovers an existing `gf run --control` session or starts a managed `gf run -control=true` child for the working directory; returns `taskId` and the initial status immediately without waiting for the long-running process. |
| `gf_run_status` | `taskId`, `cwd` | Returns structured runtime status including `phase`, `pid`, `port`, `restartCount`, the latest `build` result, and compiler errors. |
| `gf_run_logs` | `taskId`, `cursor`, `limit`, `cwd` | Returns incremental log pages with `entries`, `nextCursor`, `firstCursor`, `lastCursor`, and `truncated`; `limit` ranges from `1` to `1000` and defaults to `200`. |
| `gf_run_stop` | `taskId`, `cwd` | Requests stop, cleans up the process tree and discovery state, and returns `stopped: true` with the final runtime status. |

`gf_run_start` rejects duplicate sessions in the same workspace. Managed sessions started by `gf mcp` are stopped and cleaned up automatically when `gf mcp` exits. Sessions started manually in another terminal through `gf run --control` are discovered through local discovery metadata and are never started twice. Use `gf_run_start` when an agent should start, reuse, and clean up the session; run `gf run --control` directly when you want to operate or troubleshoot the session interactively in a terminal. Both modes share the same workspace session.

### gf run Control Endpoint

`gf run --control` enables an optional local control endpoint that is disabled by default. When enabled:

- The control server binds only to `127.0.0.1`, and every request must carry the random bearer token and workspace root information.
- Discovery metadata is written to the system temporary directory with restricted permissions (`0600`) and a filename derived from the workspace path so local `gf_run_*` tools can locate the session; a crashed process may leave a stale file that a later session overwrites. The control endpoint does not isolate other processes running as the same operating-system user.
- It exposes `/v1/status`, `/v1/logs`, and `/v1/stop` endpoints for structured status, incremental log pages, and stop requests.
- Runtime state includes the `building`, `running`, `crashed`, and `stopped` phases, the latest build result, structured compiler diagnostics, `PID`, detected port, and restart count.
- A per-workspace single-instance lock prevents duplicate sessions. File watching ignores output binaries, temporary file suffixes, `tmp`/`temp` directories, and hidden directories such as `.codebuddy` and `.claude`, then rebuilds with `go build` and restarts the application after a debounce delay.
- Stopping terminates the complete application process tree and cleans up the discovery file and workspace lock.

### Allowlist Behavior

- The allowlist is explicit and does not provide arbitrary command execution. Calling an unknown or non-allowlisted tool returns an `MCP` protocol error.
- Do not add interactive, long-running watcher, install/upgrade, or self-management commands to the allowlist.
- `gf_run_start` and `gf_run_stop` start or stop local processes; their risk annotations mark them as modifying the project or depending on external services and modifying the project, respectively.

## Risk Annotations and Schemas

### Risk Annotations

Tools automatically carry `MCP` annotations derived from their risk classes so clients can decide whether to ask for confirmation:

| Risk Class | Annotation | Meaning |
| --- | --- | --- |
| Read only | `readOnlyHint: true` | Only queries environment, version, or runtime state without modifying files. |
| Modifies project | `destructiveHint: true` | May create, modify, or delete project files, or change local process state. |
| Depends on external | `openWorldHint: true` | May access databases, external toolchains such as `protoc`, or start local build/run processes. |

For example, `gf_version`, `gf_env`, `gf_run_status`, and `gf_run_logs` are read-only; `gf_gen_dao` and `gf_gen_pb` are marked as both modifying project files and depending on external services; `gf_run_start` is also marked as both modifying project files and depending on external services. All tools set `idempotentHint: false`.

### Arguments and Schema

Tool input schemas are generated from command argument metadata:

- Each command option becomes a `JSON Schema` property with string, boolean, integer, or number types.
- Declared defaults are included in the schema. Required arguments are supplied by allowlist metadata, while the command still performs final validation.
- Positional arguments and option arguments are modeled separately, and unknown arguments are rejected.
- Every tool also accepts an optional `cwd` argument to select the command working directory.

For example, a `gf_gen_dao` tool call uses this argument structure:

```json
{
  "name": "gf_gen_dao",
  "arguments": {
    "path": "internal",
    "link": "mysql:root:12345678@tcp(127.0.0.1:3306)/test",
    "tables": "user",
    "cwd": "."
  }
}
```

### Write Plans and Overwrite Protection

Generation and template tools that support write plans expose `dryRun` and `overwrite` in their schemas, and composite workflows forward these controls to their steps:

- `dryRun: true`: Does not write files and returns a `plannedChanges` list in the result, where each entry contains a `path` relative to `--root` and an `action` (`create`, `overwrite`, `append`, or `delete`).
- `overwrite: true`: Explicitly permits replacing existing generated target files under `MCP` calls; without it, existing target files are refused except for append operations.
- Before writing, target paths are checked to ensure they resolve inside `--root`, including symlink escape detection; out-of-root paths fail before any write.
- Direct `gf` CLI usage keeps its existing overwrite behavior; write guards and overwrite protection are enabled only for `MCP`-managed calls.

## Execution and Results

### Execution Limits

Command tool calls convert arguments back into command-line flags and start the current `gf` executable directly without a `shell`, while closing the subprocess standard input to prevent interactive prompts. Single-command and composite tool calls are serialized within one `gf mcp` process so multiple generators do not modify the same project concurrently; short `gf_run_*` calls reach the managed run session through the loopback control endpoint.

Working-directory and output-path rules:

- Relative `cwd` paths resolve against `--root`; absolute paths must stay inside `--root`.
- Paths are resolved through symbolic links and must still remain inside the root; paths escaping the root are rejected.
- When `cwd` is omitted, the server startup directory is used if it is inside `--root`; otherwise `--root` is used.
- Known generated output paths are also protected by the `--root` boundary, but external tools invoked by commands still run as normal host processes.

A call is terminated when it exceeds the configured timeout, `2m` by default, or when the client cancels the request. `stdout` and `stderr` are captured separately, with each stream retaining at most `64 KiB` by default. Excess output is truncated and flagged.

### Common Result Fields

Tool result content is `JSON` text:

```json
{
  "exitCode": 0,
  "stdout": "generated successfully\n",
  "stderr": "",
  "timedOut": false
}
```

| Field | Description |
| --- | --- |
| `exitCode` | Subprocess exit code, or `-1` when the command did not complete normally. |
| `stdout` | Captured standard output. |
| `stderr` | Captured standard error. |
| `timedOut` | Whether the process was terminated due to timeout. |
| `stdoutTruncated` | Whether standard output was truncated; present only when truncation occurred. |
| `stderrTruncated` | Whether standard error was truncated; present only when truncation occurred. |
| `error` | Validation, execution, out-of-root, or timeout reason; present only on errors. |

Non-zero exit codes, timeouts, invalid arguments, and rejected paths set `isError: true` so the model can recognize and correct the failure. Calling an unknown or non-allowlisted tool returns an `MCP` protocol error.

### Generation and Workflow Fields

Generation commands and composite workflows may also return these optional fields:

| Field | Description |
| --- | --- |
| `artifacts` | Workspace file paths created or modified by the call. |
| `artifactsTruncated` | Whether artifact tracking stopped early due to a limit; present only when truncated. |
| `steps` | Executed steps in order, each with `name`, `exitCode`, `stdout`, `stderr`, `timedOut`, `error`, `artifacts`, and `plannedChanges`. |
| `nextSteps` | Suggested follow-up actions for composite workflows. |
| `plannedChanges` | Planned write entries recorded in `dryRun` mode, with `path` and `action`. |

### Runtime Result Fields

`gf_run_start`, `gf_run_status`, and `gf_run_stop` return `taskId` and a `run` object; `gf_run_logs` returns `taskId` and a `logs` object; a successful stop also returns `stopped: true`. Main fields of `run` are:

| Field | Description |
| --- | --- |
| `sessionId` | Run session identifier. |
| `root` | Canonical workspace root path. |
| `phase` | Lifecycle phase: `building`, `running`, `crashed`, or `stopped`. |
| `pid` / `port` | Current application process `PID` and detected listen port, or `0` when not running. |
| `restartCount` | Application restarts after the first start; increments when hot reload triggers a restart. |
| `lastError` | Latest failure reason; present only when an error exists. |
| `build` | Latest build result with `success`, `exitCode`, `startedAt`, `finishedAt`, `durationMs`, `output`, and compiler diagnostic `errors` (`file`, `line`, `column`, `message`). |
| `startedAt` / `updatedAt` | Session start time and last status update time. |

The `logs` object contains `entries`, `nextCursor`, `firstCursor`, `lastCursor`, and optional `truncated`. Each log entry contains `cursor`, `time`, `source` (`run`, `build`, `app`), `stream` (`info`, `stdout`, `stderr`, `output`), and `message`. Logs use a bounded in-memory ring buffer (retaining up to 2000 entries and 2 MiB of message bytes by default); when old entries are dropped, `firstCursor` and `truncated` identify the gap, and `nextCursor` supports incremental reads.

### Diagnostic Logs

Set `GF_MCP_LOG_LEVEL` to emit structured diagnostic logs on `stderr`, supporting `debug`, `info`, `warn`, and `error` with `warn` as the default. Logs record tool names, durations, exit codes, error messages, and events such as temporary `dryRun` plan-file cleanup; protocol `stdout` never receives ordinary logs.

## Client Configuration

### Generic stdio Configuration

Add the following to a client that supports `mcpServers` configuration:

```json
{
  "mcpServers": {
    "goframe": {
      "type": "stdio",
      "command": "gf",
      "args": [
        "mcp",
        "--root",
        "/path/to/your/project",
        "--timeout",
        "2m"
      ]
    }
  }
}
```

Configuration locations vary by client. For example, `CodeBuddy` uses the user-level file `~/.codebuddy/mcp.json`, while `Cursor` supports a project-level `.cursor/mcp.json`. Set `command` to the absolute path of `gf` or ensure `gf` is available in the client's `PATH`.

### Multiple Projects and Dynamic Directories

When enabling multiple projects in the same client, give each project a distinct server name to avoid configuration collisions:

```json
{
  "mcpServers": {
    "goframe-shop": {
      "type": "stdio",
      "command": "gf",
      "args": ["mcp", "--root", "/path/to/shop"]
    },
    "goframe-admin": {
      "type": "stdio",
      "command": "gf",
      "args": ["mcp", "--root", "/path/to/admin"]
    }
  }
}
```

Each instance runs as an independent `stdio` process with its own `--root`, `--timeout`, and tool-call serialization lock; the loopback control endpoint and discovery file used by `gf_run_*` are isolated per workspace. Different project directories do not interfere with each other, but do not run code generation concurrently against the same project directory from multiple client instances; the in-process serialization lock cannot control cross-process writes.

If the `MCP` client supports variable expansion, a single entry can resolve the project directory dynamically. For example, `CodeBuddy` IDE 5.0+ supports path variables such as `${workspaceFolder}` in `stdio` `command`, `args`, and `cwd`, while `CodeBuddy CLI` expands `${VAR_NAME}` and `${VAR_NAME:-default}` environment variables in `command`, `args`, and `env` values:

```json
{
  "mcpServers": {
    "goframe": {
      "type": "stdio",
      "command": "gf",
      "args": ["mcp", "--root", "${workspaceFolder}", "--timeout", "2m"]
    }
  }
}
```

Variable expansion is a client-specific capability; neither the `MCP` protocol nor `gf mcp` performs variable resolution. If the client does not support it, configure a separate entry per project or use a launcher script that computes `--root` before starting `gf mcp`. In addition, tool calls can use `cwd` to select a subdirectory dynamically within `--root`.

### Verifying the Connection

After saving the configuration, reconnect or restart the client so it loads the `goframe` server. A successful connection exposes 20 tools, including read-only inspection tools, generation tools, `gf_workflow_*` composite tools, and `gf_run_*` runtime control tools.

| Symptom | Check |
| --- | --- |
| Client shows no tools | Check the configuration path and whether `command` is executable, then reconnect or restart the client; after replacing the binary, restart the `MCP` session to load the new version. |
| Out-of-root path error | Confirm `cwd` and generated output paths stay inside the directory specified by `--root`. |
| Generated files not written or target exists error | Check whether `dryRun: true` was used by mistake, or whether `overwrite: true` is required to replace existing generated files. |
| Timeout error | Check database connectivity or generation duration and increase `--timeout` if needed. |
| Cannot query `gf run` state | Confirm an active `gf run` session exists for the workspace, or start one with `gf_run_start` in the current working directory. |
| Command missing or empty tool list | Upgrade or rebuild `gf CLI` with the `gf mcp` subcommand. |

## Security Boundaries and Precautions

1. **Path checks are not an OS-level sandbox**: `--root`, `cwd`, and write guards constrain command working directories and known generated output paths but do not provide cross-platform isolation; external tools invoked by commands (such as `protoc`) still run as normal host processes. If an output path cannot be covered at the command layer later, stronger isolation can be evaluated.
2. **Expose only the explicit allowlist**: Do not add interactive, long-running watcher, or install/upgrade commands merely for convenience, and do not provide an arbitrary command execution endpoint. For generation writes, confirm the plan with `dryRun` first and pass `overwrite` only when needed.
3. **Runtime control is loopback-only**: `gf_run_*` relies on the `127.0.0.1` control endpoint of `gf run --control`, random bearer tokens, and workspace-root validation; the discovery file lives in the system temp directory with mode `0600`, but the control endpoint does not isolate other processes running as the same operating-system user, and a crash may leave a stale discovery file. `gf mcp` itself only supports local `stdio` with no `HTTP`, `SSE` remote transport, or network authentication. Never expose the control endpoint or server process to the network.
4. **Process and cleanup boundaries**: `gf_run_start` starts local build and run processes, while `gf_run_stop` terminates the complete application process tree. `gf mcp` stops managed sessions it started on exit; sessions started manually in other terminals must be managed separately or stopped with `gf_run_stop`.
5. **Keep the protocol channel clean**: Subprocess output is captured and returned as tool content, runtime logs are read through the control endpoint, and protocol `stdout` carries only `JSON-RPC` messages; diagnostics use `stderr`, and custom extensions must not print ordinary logs to standard output.
6. **Output and logs are bounded**: Each command's `stdout`/`stderr` stream retains at most `64 KiB` with truncation flags; `gf run` logs use a bounded ring buffer readable with `nextCursor` pagination. When complete logs are required, narrow the generation scope or run the CLI locally.

## Related Documentation

- [CLI Tool](./开发工具.md)
- [Coding Agents](./编码助手-agents.md)
- [Local Agent Setup (gf agents)](../../ai/vibe-coding/本地Agent配置-gf%20agents.md)
- [GoFrame Skills](../../ai/vibe-coding/GoFrame%20Skills.md)
- [Project AGENTS.md Template & Init Prompt](../../ai/vibe-coding/项目AGENTS模板与初始化提示词.md)

## References

- [Model Context Protocol](https://modelcontextprotocol.io)
- [Model Context Protocol Go SDK](https://github.com/modelcontextprotocol/go-sdk)
- [GoFrame CLI Source](https://github.com/gogf/gf/tree/master/cmd/gf)
