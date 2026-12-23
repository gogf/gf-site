---
slug: '/docs/cli/mcp'
title: 'MCP服务器-mcp'
sidebar_position: 16
hide_title: true
date: "2026-12-21"
last_update:
  date: "2026-12-22"
keywords: [GoFrame, GoFrame框架, gf mcp, MCP, Model Context Protocol, MCP Server, AI编码助手, AI Agent, stdio, JSON-RPC, gf CLI, 工具调用, Claude Code, Cursor, CodeBuddy, 白名单, 风险注解, dryRun, 复合工作流, gf run, 热编译]
description: 'GoFrame CLI 提供 gf mcp 子命令，通过 stdio 启动本地 MCP Server，将白名单 CLI 命令、复合工作流与 gf run 运行态控制映射为 MCP Tools，并提供参数 Schema、风险注解、dryRun/overwrite 写入守卫、结构化日志与客户端接入配置。'
---

`gf mcp`通过标准输入输出（`stdio`）启动本地 [MCP](https://modelcontextprotocol.io) 服务器，将 `gf CLI` 命令树中经过核对的白名单命令、复合工作流以及 `gf run` 运行态控制映射为 `MCP Tools`，让 `Cursor`、`Claude Code`、`CodeBuddy` 等编码助手能够通过工具调用直接使用 `GoFrame` 的代码生成、查询、项目初始化与热编译观察能力。

:::info 命令版本说明
`gf mcp`需要安装包含该子命令的`gf CLI`版本。执行`gf mcp -h`可查看当前二进制是否支持该命令。
:::

## 命令概述

`gf mcp`不重新实现业务逻辑，只负责协议适配、参数映射、写入守卫和命令调度。工具名称、描述和参数结构从真实命令树生成，并通过契约快照校验，与 CLI 保持同源。

| 环节 | 实现方式 |
| --- | --- |
| 协议通信 | 基于官方 `MCP Go SDK`，通过`stdio`提供`initialize`、`tools/list`与`tools/call`等能力。 |
| 工具暴露 | 默认拒绝，仅开放白名单中的单命令、复合工作流和运行态控制工具；交互式、监听和自管理命令不开放。 |
| 命令执行 | 每次命令类工具调用启动当前`gf`二进制作为子进程，不经过`shell`。 |
| 风险与写入守卫 | 每个工具携带风险注解；生成类写入受`--root`边界、符号链接校验、`dryRun`与`overwrite`控制。 |
| 运行态控制 | `gf_run_*`通过本机回环控制接口操作受管或外部启动的`gf run`会话，不占用一次工具调用持续等待日志流。 |
| 结果返回 | 以结构化`JSON`文本返回退出码、输出、产物路径、执行步骤、计划变更、运行状态与增量日志。 |
| 诊断日志 | `stdout`仅用于协议消息，诊断日志通过`stderr`输出，由`GF_MCP_LOG_LEVEL`控制级别。 |

服务启动后，`stdout`仅用于协议消息。当标准输入关闭时，服务正常退出，并停止由它启动的受管`gf run`会话。

## 基本使用

### 选项说明

| 选项 | 短选项 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `--root` | `-r` | 当前工作目录 | 限制工具工作目录以及已知生成输出路径的根目录。 |
| `--timeout` | `-t` | `2m` | 单次工具调用的最大执行时间，使用`Go`时长格式，且必须为正数。 |
| `--help` | `-h` | `false` | 显示命令帮助信息。 |

### 启动示例

```bash
gf mcp --root /path/to/your/project --timeout 2m
```

通常不需要在终端直接运行该命令，而是由`AI`客户端按照配置自动拉起。若手动调试，需要通过管道或客户端发送`MCP`协议消息，避免向`stdin`输入普通文本。

## 工具清单与白名单

当前共开放 20 个工具：14 个单命令工具、2 个复合工作流工具与 4 个运行态控制工具。工具名称由`gf_`前缀和命令路径组成，多级命令以`_`连接。

### 单命令工具

| 工具名称 | 实际命令 | 功能说明 |
| --- | --- | --- |
| `gf_version` | `gf version` | 查看当前二进制版本及环境信息。 |
| `gf_env` | `gf env` | 查看当前`Golang`环境变量。 |
| `gf_build` | `gf build` | 跨平台构建`Go`项目。 |
| `gf_fix` | `gf fix` | 升级`GoFrame`版本后自动修复代码。 |
| `gf_agents` | `gf agents` | 将本地`AI`编码助手路径软链到`.agents`与`AGENTS.md`。 |
| `gf_init` | `gf init` | 初始化空的`GoFrame`项目。 |
| `gf_pack` | `gf pack` | 将文件或目录打包为资源`Go`文件。 |
| `gf_tpl_parse` | `gf tpl parse` | 解析模板文件或目录并渲染输出。 |
| `gf_gen_ctrl` | `gf gen ctrl` | 解析`api`定义并生成`controller`/`sdk`代码。 |
| `gf_gen_dao` | `gf gen dao` | 根据数据库表结构生成`dao`、`do`与`entity`代码。 |
| `gf_gen_enums` | `gf gen enums` | 解析项目中的`Go`文件并生成枚举定义文件。 |
| `gf_gen_pb` | `gf gen pb` | 解析`proto`文件并生成`protobuf`的`Go`代码。 |
| `gf_gen_pbentity` | `gf gen pbentity` | 生成`protobuf3`格式的`entity message`文件。 |
| `gf_gen_service` | `gf gen service` | 根据结构体生成`service`代码，已标记废弃并保留兼容。 |

需要等待终端输入、持续监听文件或属于工具自管理的命令不进入常规白名单，例如`gf doc`、`gf install`、`gf up`与`gf mcp`自身。`gf run`同样不进入常规白名单，而是通过专用的`gf_run_*`工具管理运行会话。

### 复合工作流工具

复合工具把多个经过校验的白名单命令组合为一次调用，参数由各步骤支持的参数合并而成，执行前会预先校验派生目录，任一步骤失败即停止并返回失败步骤信息。

| 工具名称 | 执行步骤 | 说明 |
| --- | --- | --- |
| `gf_workflow_init_project` | `gf init` → `gf gen enums` | 初始化`GoFrame`项目并在新项目目录生成枚举元数据。 |
| `gf_workflow_sync_api` | `gf gen ctrl` → `gf gen enums` | 根据`API`定义生成控制器并刷新枚举元数据。 |

复合工具返回结构化`steps`、`artifacts`与`nextSteps`字段，方便模型确认已执行步骤和后续操作建议。

### 运行态控制工具

| 工具名称 | 参数 | 功能说明 |
| --- | --- | --- |
| `gf_run_start` | `FILE`（必填）、`path`、`extra`、`args`、`watchPaths`、`ignorePatterns`、`cwd` | 发现已有的`gf run --control`会话，或为当前工作目录启动受管的`gf run -control=true`子进程；立即返回`taskId`与初始状态，不阻塞等待常驻进程。 |
| `gf_run_status` | `taskId`、`cwd` | 返回结构化运行状态，包括`phase`、`pid`、`port`、`restartCount`、最新`build`结果与编译错误。 |
| `gf_run_logs` | `taskId`、`cursor`、`limit`、`cwd` | 按游标返回增量日志页，包含`entries`、`nextCursor`、`firstCursor`、`lastCursor`与`truncated`；`limit`范围为`1`至`1000`，默认`200`。 |
| `gf_run_stop` | `taskId`、`cwd` | 请求停止会话、清理进程树与发现文件，并返回`stopped: true`和最终运行状态。 |

`gf_run_start`会拒绝在同一工作区重复启动会话；由`gf mcp`启动的受管会话会在`gf mcp`退出时自动停止并清理。其他终端手动启动的`gf run --control`会话通过本机发现信息识别，不会重复启动。需要由 AI 托管启动、复用和清理会话时使用`gf_run_start`；需要自己在终端交互操作或排查会话时直接运行`gf run --control`，两种方式共享同一工作区会话。

### gf run 控制接口

`gf run --control`可启用可选的本地控制接口，默认关闭。启用后：

- 控制服务仅监听`127.0.0.1`，每个请求都必须携带随机令牌与工作区根目录信息。
- 发现信息以受限权限（`0600`）写入系统临时目录，文件名由工作区路径派生，供本机`gf_run_*`工具定位会话；进程崩溃后可能残留旧文件，后续会话会覆盖它。控制接口不隔离同一操作系统用户下的其他进程。
- 提供`/v1/status`、`/v1/logs`与`/v1/stop`接口，分别返回结构化状态、增量日志页和处理停止请求。
- 运行态包含`building`、`running`、`crashed`、`stopped`阶段，以及最近构建结果、编译器诊断错误、`PID`、检测到的端口和重启次数。
- 工作区通过单实例锁限制重复启动；监听文件时忽略输出二进制、临时文件后缀、`tmp`/`temp`目录与`.codebuddy`、`.claude`等隐藏目录，并在防抖后重新执行`go build`与重启应用。
- 停止时终止完整应用进程树，并清理发现文件与工作区锁。

### 白名单行为说明

- 白名单采用显式配置，不接受任意命令执行；调用未知或未开放的工具会返回`MCP`协议错误。
- 交互式、长时监听、安装升级和自管理命令不要加入白名单。
- `gf_run_start`与`gf_run_stop`会启动或停止本地进程，其风险注解分别标记为修改项目/依赖外部环境与修改项目。

## 风险注解与参数 Schema

### 风险注解

工具根据风险分类自动附加`MCP`注解，客户端可据此决定是否请求确认：

| 风险分类 | 对应注解 | 含义 |
| --- | --- | --- |
| 只读 | `readOnlyHint: true` | 仅查询环境、版本或运行态信息，不修改文件。 |
| 修改项目 | `destructiveHint: true` | 可能创建、修改或删除项目文件，或改变本地进程状态。 |
| 依赖外部 | `openWorldHint: true` | 可能访问数据库、外部工具链（如`protoc`）或启动本地构建/运行进程。 |

例如`gf_version`、`gf_env`、`gf_run_status`、`gf_run_logs`标记为只读；`gf_gen_dao`、`gf_gen_pb`等同时标记为修改项目与依赖外部；`gf_run_start`同时标记为修改项目与依赖外部。所有工具均设置`idempotentHint: false`。

### 参数 Schema

工具的输入参数结构从命令参数元数据生成：

- 每个命令选项对应一个`JSON Schema`属性，支持字符串、布尔、整数和数字类型。
- 命令声明的默认值会写入`Schema`；必填项由白名单配置补充，命令自身仍保留最终校验。
- 位置参数与选项参数分别建模，未知参数会被拒绝。
- 每个工具额外支持可选参数`cwd`，用于指定命令执行目录。

以`gf_gen_dao`为例，一次工具调用的参数结构如下：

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

### 写入计划与覆盖保护

支持写入计划的生成类与模板类工具在`Schema`中提供`dryRun`与`overwrite`参数，复合工作流会把这些控制传递给对应步骤：

- `dryRun: true`：不真正写入文件，在结果中返回`plannedChanges`列表，每项包含相对`--root`的`path`与`action`（`create`、`overwrite`、`append`或`delete`）。
- `overwrite: true`：在`MCP`调用下显式允许替换已存在的生成目标文件；未提供时已有目标文件会被拒绝，追加语义的操作除外。
- 写入前会检查目标路径是否解析到`--root`之外，包括符号链接逃逸；越界路径会在写入前报错。
- 直接使用`gf`命令行时保持原有覆盖行为，写入守卫与覆盖保护仅在`MCP`托管调用中启用。

## 执行与返回结果

### 执行限制

命令类工具调用会把参数还原为命令行参数并直接启动当前`gf`可执行文件，不经过`shell`，同时关闭子进程标准输入，避免命令等待交互。同一`gf mcp`进程内的单命令与复合工具调用按顺序串行执行，防止多个生成命令同时修改同一项目；`gf_run_*`短调用通过回环控制接口访问受管运行会话。

工作目录与输出路径支持以下约束：

- `cwd`相对路径基于`--root`解析，绝对路径必须位于`--root`内。
- 路径经过符号链接解析后仍必须位于根目录内，越出根目录的路径会被拒绝。
- 未传入`cwd`时默认使用启动目录；如果启动目录不在`--root`内，则使用`--root`。
- 已知生成输出路径同样受`--root`边界保护，但命令调用的外部工具仍以宿主机进程运行。

单次调用默认超过`2m`会终止子进程，客户端取消请求时也会终止进程。`stdout`与`stderr`分别捕获，默认每条流最多保留`64 KiB`，超出后截断并标记。

### 通用返回字段

工具结果内容为`JSON`文本：

```json
{
  "exitCode": 0,
  "stdout": "generated successfully\n",
  "stderr": "",
  "timedOut": false
}
```

| 字段 | 说明 |
| --- | --- |
| `exitCode` | 子进程退出码；命令未正常完成时为`-1`。 |
| `stdout` | 标准输出内容。 |
| `stderr` | 标准错误内容。 |
| `timedOut` | 是否因超时被终止。 |
| `stdoutTruncated` | 标准输出是否被截断，仅在截断时出现。 |
| `stderrTruncated` | 标准错误是否被截断，仅在截断时出现。 |
| `error` | 参数校验、执行失败、目录越界或超时原因，仅发生错误时出现。 |

命令返回非零退出码、超时、参数校验失败或目录越界时，结果会设置`isError: true`，便于模型识别并修正。调用不存在的工具或不在白名单中的工具时，返回`MCP`协议错误。

### 生成与工作流字段

生成类命令与复合工作流还会返回以下可选字段：

| 字段 | 说明 |
| --- | --- |
| `artifacts` | 本次调用创建或修改的工作区文件路径列表。 |
| `artifactsTruncated` | 产物追踪是否因数量上限提前停止，仅在截断时出现。 |
| `steps` | 按顺序记录每个执行步骤的`name`、`exitCode`、`stdout`、`stderr`、`timedOut`、`error`、`artifacts`与`plannedChanges`。 |
| `nextSteps` | 复合工作流建议的后续操作列表。 |
| `plannedChanges` | `dryRun`模式下记录的计划写入列表，包含`path`与`action`。 |

### 运行态返回字段

`gf_run_start`、`gf_run_status`、`gf_run_stop`返回`taskId`与`run`对象，`gf_run_logs`返回`taskId`与`logs`对象，停止成功时`gf_run_stop`还会返回`stopped: true`。`run`对象主要字段如下：

| 字段 | 说明 |
| --- | --- |
| `sessionId` | 运行会话标识。 |
| `root` | 工作区规范根路径。 |
| `phase` | 生命周期阶段：`building`、`running`、`crashed`或`stopped`。 |
| `pid` / `port` | 当前应用进程`PID`与检测到的监听端口，未运行时为`0`。 |
| `restartCount` | 首次启动后的应用重启次数，热编译触发重启后会递增。 |
| `lastError` | 最近一次失败原因，仅出现于存在错误时。 |
| `build` | 最近一次构建结果，包含`success`、`exitCode`、`startedAt`、`finishedAt`、`durationMs`、`output`与编译器诊断`errors`（`file`、`line`、`column`、`message`）。 |
| `startedAt` / `updatedAt` | 会话开始时间与状态最近更新时间。 |

`logs`对象包含`entries`、`nextCursor`、`firstCursor`、`lastCursor`与可选的`truncated`。每条日志包含`cursor`、`time`、`source`（`run`、`build`、`app`）、`stream`（`info`、`stdout`、`stderr`、`output`）与`message`。日志在内存中采用有上限的环形缓冲（默认最多保留 2000 条且总消息字节数不超过 2 MiB），旧日志被淘汰时可通过`firstCursor`与`truncated`识别，并使用`nextCursor`进行增量读取。

### 诊断日志

设置环境变量`GF_MCP_LOG_LEVEL`可在`stderr`输出结构化诊断日志，支持`debug`、`info`、`warn`与`error`，默认为`warn`。日志记录工具名称、调用耗时、退出码、错误信息与`dryRun`计划文件清理等事件，协议`stdout`不会写入普通日志。

## 客户端配置

### 通用 stdio 配置

在支持`mcpServers`配置的客户端中添加以下配置：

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

不同客户端的配置文件位置不同，例如`CodeBuddy`使用用户级配置`~/.codebuddy/mcp.json`，`Cursor`可使用项目级配置`.cursor/mcp.json`。`command`需要填写`gf`的绝对路径或确保`gf`已在客户端可用的`PATH`中。

### 多项目与动态目录

同一客户端中启用多个项目时，建议为每个项目使用不同的服务器名称，避免配置项互相覆盖：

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

各实例通过独立的`stdio`进程运行，`--root`、`--timeout`与工具调用串行锁均按实例隔离；`gf_run_*`使用的回环控制接口与发现文件按工作区隔离。不同项目目录之间互不影响；但不要通过多个客户端实例同时向同一项目目录并发执行代码生成命令，进程内串行锁无法约束跨进程写入。

如果`MCP`客户端支持变量展开，可以用一个配置条目动态指定项目目录。例如`CodeBuddy` IDE 5.0+ 的`stdio`配置支持在`command`、`args`与`cwd`中使用`${workspaceFolder}`等路径变量，`CodeBuddy CLI`支持在`command`、`args`与`env`值中展开`${VAR_NAME}`与`${VAR_NAME:-default}`环境变量：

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

变量展开属于具体客户端能力，`MCP`协议与`gf mcp`本身不提供变量解析；若客户端不支持，应改为每个项目单独配置，或通过启动脚本计算`--root`后再启动`gf mcp`。此外，工具调用时可通过`cwd`在`--root`范围内动态选择子目录。

### 接入验证

配置保存后，重新连接或重启客户端，使其加载`goframe`服务器。正常情况下应能看到 20 个工具，包括只读查询工具、生成工具、`gf_workflow_*`复合工作流工具与`gf_run_*`运行态控制工具。

| 现象 | 排查方向 |
| --- | --- |
| 客户端无法看到工具 | 检查配置文件路径、`command`是否可执行，并尝试重连或重启客户端；修改二进制后需要重启`MCP`会话以加载新版本。 |
| 调用返回目录越界错误 | 确认`cwd`与生成输出路径位于`--root`指定的目录范围内。 |
| 生成文件未写入或提示目标已存在 | 检查是否误用`dryRun: true`，或确认是否需要显式传入`overwrite: true`覆盖已有生成文件。 |
| 调用返回超时 | 检查数据库连接或生成任务耗时，必要时调大`--timeout`。 |
| 无法查询`gf run`运行态 | 确认目标工作区存在活跃的`gf run`会话，或通过`gf_run_start`在当前工作目录启动新会话。 |
| 命令不存在或工具列表为空 | 升级并重新构建包含`gf mcp`子命令的`gf CLI`。 |

## 安全边界与注意事项

1. **路径检查不等同于操作系统级沙箱**：`--root`、`cwd`与写入守卫约束命令执行目录及已知生成输出路径，但不提供跨平台沙箱；命令调用的外部工具（例如`protoc`）仍作为普通宿主机进程执行。如果后续发现命令层无法覆盖的输出路径，再评估引入更强隔离。
2. **仅开放明确白名单**：不要为了调用方便将交互式、长时监听或安装升级类命令加入白名单，也不应提供任意命令执行入口；生成写入优先使用`dryRun`确认计划，再按需传入`overwrite`。
3. **运行态控制仅限本机回环**：`gf_run_*`依赖`gf run --control`的`127.0.0.1`控制接口、随机令牌与工作区根目录校验；发现文件位于系统临时目录且权限为`0600`，但控制接口不隔离同一操作系统用户下的其他进程，崩溃后也可能残留发现文件。`gf mcp`本身仅支持本地`stdio`，不提供`HTTP`、`SSE`远程传输与鉴权能力，不要把控制接口或服务进程直接暴露到网络。
4. **进程与清理边界**：`gf_run_start`会启动本地构建与运行进程，`gf_run_stop`会终止完整应用进程树；`gf mcp`退出时会停止自己启动的受管会话，其他终端手动启动的会话需自行管理或通过`gf_run_stop`停止。
5. **保持协议通道纯净**：工具调用产生的输出由子进程捕获后返回，运行态日志通过控制接口读取，协议`stdout`仅输出`JSON-RPC`消息；诊断日志使用`stderr`，自定义扩展也不能向标准输出打印普通日志。
6. **输出与日志会截断**：单次命令的`stdout`/`stderr`每条流最多保留`64 KiB`并返回截断标记；`gf run`日志使用有上限的环形缓冲，并可通过`nextCursor`分页读取，需要完整日志时应调整生成范围或改用本地命令执行。

## 相关文档

- [开发工具](./开发工具.md)
- [编码助手-agents](./编码助手-agents.md)
- [本地Agent配置 (gf agents)](../../ai/vibe-coding/本地Agent配置-gf%20agents.md)
- [GoFrame Skills](../../ai/vibe-coding/GoFrame%20Skills.md)
- [项目 AGENTS.md 模板与初始化提示词](../../ai/vibe-coding/项目AGENTS模板与初始化提示词.md)

## 参考资料

- [Model Context Protocol](https://modelcontextprotocol.io)
- [Model Context Protocol Go SDK](https://github.com/modelcontextprotocol/go-sdk)
- [GoFrame CLI 源码](https://github.com/gogf/gf/tree/master/cmd/gf)
