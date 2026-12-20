---
title: "Environment"
url: "https://goframe.org/en/docs/components/os-genv"
markdown_url: "https://goframe.org/en/docs/components/os-genv.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Components"
category: "Components / OS & System"
published: "2024-11-24"
updated: "2026-12-18"
description: "Complete guide to GoFrame's os/genv environment variable management component. Documents all exported functions including reading and command-line fallback (All, Map, Get, GetWithCmd, Contains), setting and deleting (Set, SetMap, MustSet, Remove, MustRemove), slice/map conversion and deduplication helpers (Build, MapFromEnv, MapToEnv, Filter), naming conversion rules for GetWithCmd, and runnable Go examples."
keywords: ["GoFrame", "GoFrame Framework", "genv", "Environment Variables", "Get", "GetWithCmd", "Set", "SetMap", "MustSet", "Remove", "MustRemove", "Contains", "All", "Map", "Build", "MapFromEnv", "MapToEnv", "Filter"]
---

# Environment

## Introduction

The `genv` component manages system environment variables on top of Go's standard `os` package, adding `*gvar.Var` typed retrieval, automatic command-line option fallback, batch setting and removal, panic-on-error `Must*` helpers, and conversion/deduplication utilities between `[]string` and `map[string]string`.

**Usage**:

```go
import "github.com/gogf/gf/v2/os/genv"
```

**API Documentation**:

[https://pkg.go.dev/github.com/gogf/gf/v2/os/genv](https://pkg.go.dev/github.com/gogf/gf/v2/os/genv)

## Method Reference

| Signature | Description |
| --- | --- |
| `All() []string` | Returns all environment variables of the current process as `"key=value"` strings (backed by `os.Environ()`). |
| `Map() map[string]string` | Returns all environment variables as a `map[string]string` (internally calls `MapFromEnv(os.Environ())`). |
| `Get(key string, def ...any) *gvar.Var` | Retrieves the environment variable `key` wrapped in `*gvar.Var` using `os.LookupEnv`. If not set, returns `gvar.New(def[0])` when `def` is provided or `nil` otherwise. |
| `GetWithCmd(key string, def ...any) *gvar.Var` | Looks up the formatted environment variable first, falling back to the corresponding command-line option if empty, and finally `def[0]` or `nil`. |
| `Contains(key string) bool` | Checks whether environment variable `key` exists (backed by `os.LookupEnv`). |
| `Set(key, value string) error` | Sets environment variable `key` to `value`, returning a wrapped error on failure. |
| `SetMap(m map[string]string) error` | Batch-sets multiple environment variables from a `map[string]string`. |
| `MustSet(key, value string)` | Same as `Set`, but panics if an error occurs. |
| `Remove(key ...string) error` | Unsets one or more environment variables (backed by `os.Unsetenv`). |
| `MustRemove(key ...string)` | Same as `Remove`, but panics if an error occurs. |
| `Build(m map[string]string) []string` | Builds a pre-allocated `"key=value"` slice from a `map[string]string`. |
| `MapFromEnv(envs []string) map[string]string` | Converts a `"key=value"` slice into `map[string]string` (splits on the first `=`, preserves `=` inside values, skips entries without `=`; later duplicates overwrite earlier ones). |
| `MapToEnv(m map[string]string) []string` | Converts a `map[string]string` into a `"key=value"` slice. |
| `Filter(envs []string) []string` | Deduplicates repeated keys in an environment slice (via `MapToEnv(MapFromEnv(envs))`), keeping the last value for each key. |

## Detailed Method Descriptions

### `Get` and `GetWithCmd`

```go
func Get(key string, def ...any) *gvar.Var
func GetWithCmd(key string, def ...any) *gvar.Var
```

- `Get` uses `os.LookupEnv` to distinguish unset variables from variables set to an empty string `""`; an existing empty variable returns a `*gvar.Var` holding `""` rather than falling back to `def`.
- `GetWithCmd` is designed for framework/app configuration options: if the environment variable is unset or empty, it falls back to the corresponding command-line flag using consistent naming conversion rules:
  - **Environment variable**: converted to **UPPERCASE** with `.` replaced by `_` (e.g., `GF_DEBUG`, `GF_GCFG_PATH`).
  - **Command-line option**: converted to **lowercase** with `_` replaced by `.` (e.g., `gf.debug`, `gf.gcfg.path`).
  - For example, `genv.GetWithCmd("gf.debug")` checks environment variable `GF_DEBUG` first and falls back to command-line option `--gf.debug`.

### `Set`, `SetMap`, and `MustSet`

```go
func Set(key, value string) error
func SetMap(m map[string]string) error
func MustSet(key, value string)
```

`Set` and `SetMap` write single or multiple environment variables for the current process. `MustSet` panics on error, which is convenient in startup initialization or CLI tooling.

### `Remove`, `MustRemove`, and `Contains`

```go
func Contains(key string) bool
func Remove(key ...string) error
func MustRemove(key ...string)
```

`Contains` checks for key existence; `Remove` deletes one or more environment variables, while `MustRemove` panics on failure.

### `All`, `Map`, `Build`, `MapFromEnv`, `MapToEnv`, and `Filter`

```go
func All() []string
func Map() map[string]string
func Build(m map[string]string) []string
func MapFromEnv(envs []string) map[string]string
func MapToEnv(m map[string]string) []string
func Filter(envs []string) []string
```

These helpers convert and deduplicate between `[]string` (such as `os.Environ()` or subprocess `exec.Cmd.Env`) and `map[string]string`:

- `MapFromEnv` splits each entry on the first `=` via `strings.Cut`, safely preserving `=` characters inside values (such as `"DSN=a=1&b=2"`) and skipping malformed entries lacking `=`.
- `Filter` is useful after appending overrides to a subprocess environment slice so duplicate keys are collapsed to their final value (used internally by `gproc.Process.Start`).

## Usage Example

```go
package main

import (
	"fmt"

	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/os/genv"
)

func main() {
	// 1. Batch set and typed retrieval.
	if err := genv.SetMap(g.MapStrStr{
		"APPID":     "order",
		"THREAD":    "16",
		"ENDPOINTS": "127.0.0.1:6379",
	}); err != nil {
		panic(err)
	}
	genv.MustSet("GF_DEBUG", "true")

	fmt.Println("APPID:", genv.Get("APPID").String())
	fmt.Println("THREAD:", genv.Get("THREAD").Int())
	fmt.Println("TIMEOUT (default):", genv.Get("TIMEOUT", 30).Int())
	fmt.Println("Contains APPID:", genv.Contains("APPID"))
	fmt.Println("GetWithCmd gf.debug:", genv.GetWithCmd("gf.debug").Bool())

	// 2. Slice/map conversion and deduplication.
	rawEnvs := []string{"ENV=dev", "DSN=a=1&b=2", "ENV=prod", "invalid-item"}
	envMap := genv.MapFromEnv(rawEnvs)
	fmt.Println("MapFromEnv:", envMap)
	fmt.Println("MapToEnv:", genv.MapToEnv(envMap))
	fmt.Println("Filter:", genv.Filter(rawEnvs))
	fmt.Println("Build:", genv.Build(map[string]string{"K1": "V1", "K2": "V2"}))

	// 3. Remove environment variables.
	genv.MustRemove("APPID", "THREAD", "ENDPOINTS", "GF_DEBUG")
	fmt.Println("Contains APPID after remove:", genv.Contains("APPID"))
}
```
