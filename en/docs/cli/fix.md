---
title: "Compatibility Fix"
url: "https://goframe.org/en/docs/cli/fix"
markdown_url: "https://goframe.org/en/docs/cli/fix.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Development Tools"
category: "Development Tools"
published: "2024-11-24"
updated: "2026-12-18"
description: "The gf fix command provided by the GoFrame CLI automatically fixes backward-compatibility breaking changes when upgrading GoFrame versions. Available since v2.3, it detects the project GoFrame version from go.mod by default (or accepts a custom version via -v/--version) and recursively updates Go files in the current working directory—including v2.3 rules (*gdb.TX interface migration and gtcp/gudp method renames) and v2.5 rules (BindHookHandlerByMap map key migration to ghttp.HookName)—safely and idempotently."
keywords: ["GoFrame", "GoFrame framework", "compatibility fix", "gf fix", "CLI tool", "code update", "version upgrade", "backward compatibility", "automatic correction", "gdb.TX", "gtcp", "gudp", "BindHookHandlerByMap", "HookName", "go.mod", "batch replace"]
---

# Compatibility Fix

:::tip
This command has been available since framework version `v2.3`.
:::

## Usage Scenarios

During official `GoFrame` releases, every effort is made to preserve backward compatibility. When minor breaking changes are unavoidable and bumping a major version number would be disproportionate, `gf fix` helps you automatically migrate local source code:

1. Framework upgrades involving minor breaking API changes;
2. Scenarios where introducing a new major version is too costly;
3. Batch-updating existing project source files to match newer framework versions.

This command is idempotent and can be executed repeatedly without side effects.

## Usage

```text
$ gf fix -h
USAGE
    gf fix

OPTION
    -p, --path      directory path, it uses current working directory in default
    -v, --version   custom specified version to fix, leave it empty to auto detect
    -h, --help      more information about this command
```

### Options

| Name | Short | Default | Description |
| --- | --- | --- | --- |
| `path` | `-p` | Current working directory | Project directory path used to locate `go.mod` for auto-detecting the `GoFrame` version. |
| `version` | `-v` | Empty (auto-detect) | Custom target version to fix against (for example, `v2.5`). When omitted, `gf fix` reads `<path>/go.mod` to detect the dependency version starting with `github.com/gogf/gf/`; exits if none is found. |

## Built-in Version Fix Rules

Whenever the auto-detected or `-v`-specified version is **greater than or equal to** a rule's version, `gf fix` applies that rule in order:

| Target Version | Change | Before | After |
| --- | --- | --- | --- |
| `v2.3` | `gdb.TX` changed from struct pointer to interface | `*gdb.TX` | `gdb.TX` |
| `v2.3` | `gtcp`/`gudp` send deadline method renamed (applies to files containing `/gf/v2/net/gtcp` or `/gf/v2/net/gudp`) | `.SetSendDeadline` | `.SetDeadlineSend` |
| `v2.3` | `gtcp`/`gudp` receive deadline method renamed (applies to files containing `/gf/v2/net/gtcp` or `/gf/v2/net/gudp`) | `.SetReceiveDeadline` | `.SetDeadlineRecv` |
| `v2.3` | `gtcp`/`gudp` receive buffer wait method renamed (applies to files containing `/gf/v2/net/gtcp` or `/gf/v2/net/gudp`) | `.SetReceiveBufferWait` | `.SetBufferWaitRecv` |
| `v2.5` | `ghttp` hook handler map key type changed | `.BindHookHandlerByMap(<pattern>, map[string]ghttp.HandlerFunc` | `.BindHookHandlerByMap(<pattern>, map[ghttp.HookName]ghttp.HandlerFunc` |

## Usage Examples

```bash
# Run from the target project root to auto-detect the version from ./go.mod and apply fixes
gf fix

# Explicitly specify a version to apply all compatibility rules <= v2.5
gf fix -v v2.5
```

## Precautions

:::warning Run from the Target Project Root Directory
In the current implementation, `-p`/`--path` is only used to locate `go.mod` for version auto-detection, while the `v2.3` and `v2.5` fix routines recursively scan and replace `*.go` files relative to the **current working directory `.`**. Always `cd` into the target project root before running `gf fix`.
:::

**Always back up your code before executing this command:**

- Commit local modifications with `git`;
- Or create a full backup of the target directory.

Because `gf fix` modifies local `.go` source files in place, running it under version control (`git`) is strongly recommended so you can easily review the diff.
