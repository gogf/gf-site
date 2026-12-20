---
title: "Running Mode-gmode"
url: "https://goframe.org/en/docs/components/util-gmode"
markdown_url: "https://goframe.org/en/docs/components/util-gmode.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Components"
category: "Components / Utilities"
published: "2026-12-18"
updated: "2026-12-18"
description: "Detailed guide to the GoFrame util/gmode package for application release/runtime mode management. Covers the five constants (NOT_SET, DEVELOP, TESTING, STAGING, PRODUCT), setter and predicate APIs, the three-tier Mode() auto-detection priority (code Set* > --gf.gmode / GF_GMODE > source file existence), concurrency-safety guidelines, and how gmode differs from framework internal debug logging (--gf.debug / g.SetDebug)."
keywords: ["GoFrame", "GoFrame Framework", "gmode", "Running Mode", "Environment Mode", "DEVELOP", "TESTING", "STAGING", "PRODUCT", "NOT_SET", "GF_GMODE", "gf.gmode", "IsDevelop", "IsProduct", "Auto Detection", "Debug Mode"]
---

# Running Mode-gmode

## Basic Introduction

The `gmode` component (`github.com/gogf/gf/v2/util/gmode`) manages an application's **runtime / release environment mode** (such as development, testing, staging, and production). Rather than using integer enums, `gmode` represents modes as human-readable strings, making them straightforward to pass via command-line flags, environment variables, and configuration files.

When no mode is explicitly configured, `gmode` automatically detects whether the process is running in development or production mode using CLI options, environment variables, and local source file presence.

## Usage

```go
import "github.com/gogf/gf/v2/util/gmode"
```

## API Documentation

[https://pkg.go.dev/github.com/gogf/gf/v2/util/gmode](https://pkg.go.dev/github.com/gogf/gf/v2/util/gmode)

## Mode Constants

`util/gmode/gmode.go` defines five standard mode constants:

| Constant | Value | Description |
| --- | --- | --- |
| `gmode.NOT_SET` | `"not-set"` | Initial unset sentinel value (triggers auto-detection on first `Mode()` call) |
| `gmode.DEVELOP` | `"develop"` | Development environment mode |
| `gmode.TESTING` | `"testing"` | Testing environment mode |
| `gmode.STAGING` | `"staging"` | Staging / pre-production environment mode |
| `gmode.PRODUCT` | `"product"` | Production environment mode |

:::tip
In addition to the built-in constants, you can set custom mode strings via `gmode.Set("canary")` or `GF_GMODE=canary` and read them back with `gmode.Mode()`.
:::

## Exported API Summary

### Setting the Mode

| Function Signature | Description |
| --- | --- |
| `Set(mode string)` | Explicitly sets the application mode to `mode`. |
| `SetDevelop()` | Sets the application mode to `DEVELOP` (`"develop"`). |
| `SetTesting()` | Sets the application mode to `TESTING` (`"testing"`). |
| `SetStaging()` | Sets the application mode to `STAGING` (`"staging"`). |
| `SetProduct()` | Sets the application mode to `PRODUCT` (`"product"`). |

### Reading and Checking the Mode

| Function Signature | Description |
| --- | --- |
| `Mode() string` | Returns the active mode; if still `NOT_SET`, runs auto-detection and caches the resolved value. |
| `IsDevelop() bool` | Returns `Mode() == DEVELOP`. |
| `IsTesting() bool` | Returns `Mode() == TESTING`. |
| `IsStaging() bool` | Returns `Mode() == STAGING`. |
| `IsProduct() bool` | Returns `Mode() == PRODUCT`. |

## `Mode()` Auto-Detection Priority

When `gmode.Mode()` (or any `Is*()` predicate) is invoked while `currentMode == NOT_SET`, `gmode` resolves and caches the mode in the following **three-tier precedence order**:

1. **Highest Priority: Explicit `gmode.Set*` Call in Code**
   - If `gmode.Set(...)`, `SetDevelop()`, `SetTesting()`, `SetStaging()`, or `SetProduct()` has already been called, `currentMode` is no longer `NOT_SET` and is returned immediately.
2. **Second Priority: CLI Flag `--gf.gmode` or Environment Variable `GF_GMODE`**
   - Resolved via `command.GetOptWithEnv("gf.gmode")`, where **command-line options take precedence over environment variables**.
   - CLI example: `./app --gf.gmode=staging` or `./app --gf.gmode testing`
   - Env example: `export GF_GMODE=product`
3. **Third Priority (Fallback): Caller Source File Existence Check**
   - If neither CLI option nor environment variable is set, `gmode` checks `gfile.Exists(gdebug.CallerFilePath())` on the host filesystem:
     - **Source file exists** (e.g., running via IDE, `go run`, or `go test` inside the source workspace): resolves to `DEVELOP` (`"develop"`).
     - **Source file does not exist** (e.g., a compiled binary deployed to a container or server without source files): resolves to `PRODUCT` (`"product"`).

:::info
Once the first `Mode()` call completes auto-detection, the resolved value is cached in the package-level `currentMode` variable. Subsequent `Mode()` and `Is*()` calls read the cached string directly without re-checking the filesystem or environment.
:::

## Usage Examples

### Branching Initialization Logic by Environment Mode

```go
package main

import (
	"fmt"

	"github.com/gogf/gf/v2/util/gmode"
)

func main() {
	// Read current mode (auto-detected via CLI / env / source presence if not explicitly set)
	fmt.Println("Current mode:", gmode.Mode())

	switch {
	case gmode.IsDevelop():
		fmt.Println("Develop mode: enable local developer tooling and verbose API docs")
	case gmode.IsTesting():
		fmt.Println("Testing mode: connect to test fixtures and integration hooks")
	case gmode.IsStaging():
		fmt.Println("Staging mode: enable pre-production checks and canary telemetry")
	case gmode.IsProduct():
		fmt.Println("Product mode: disable non-essential endpoints and enforce strict security")
	default:
		fmt.Println("Custom mode:", gmode.Mode())
	}
}
```

### Configuring Mode via CLI Flags or Environment Variables

Switch environments at deployment time without modifying application code:

```bash
# Option 1: Command-line flag (takes precedence over environment variable)
./myapp --gf.gmode=staging
./myapp --gf.gmode testing

# Option 2: Environment variable (common in Docker / Kubernetes deployments)
GF_GMODE=product ./myapp
```

### Setting Mode Explicitly During Startup

```go
package main

import (
	"fmt"

	"github.com/gogf/gf/v2/util/gmode"
)

func init() {
	// Configure only during boot/init; never mutate concurrently at runtime
	gmode.SetStaging()
}

func main() {
	fmt.Println("Mode:", gmode.Mode())           // staging
	fmt.Println("IsStaging:", gmode.IsStaging()) // true
	fmt.Println("IsProduct:", gmode.IsProduct()) // false
}
```

## Difference from Framework Debug Mode (`--gf.debug` / `g.SetDebug`)

`gmode` (application environment mode) and `GoFrame`'s internal debug log switch ([Debug Mode](https://goframe.org/en/docs/core/debugging)) serve distinct, independent purposes:

| Aspect | Running Mode (`gmode`) | Framework Debug Mode (`g.SetDebug`) |
| --- | --- | --- |
| **Purpose** | Identifies the application deployment environment (`develop`/`testing`/`staging`/`product`) | Controls whether internal framework packages print `[INTE]` diagnostic logs to `stdout` |
| **CLI Flag** | `--gf.gmode=<mode>` | `--gf.debug=true` |
| **Environment Variable** | `GF_GMODE=<mode>` | `GF_DEBUG=true` |
| **Code API** | `gmode.Set*` / `gmode.Mode` / `gmode.Is*` | `g.SetDebug(enabled bool)` |
| **Default Behavior** | Auto-detected (`develop` if source exists, `product` otherwise) | Disabled (`false`) by default to avoid production overhead |
| **Coupling** | Independent: `gmode.IsDevelop() == true` does **not** automatically enable `gf.debug` | Independent: can be toggled on or off in any `gmode` |

## Important Notes

1. **Not Concurrency-Safe**: The underlying `currentMode` variable is not protected by a lock. Always call `gmode.Set`, `SetDevelop`, `SetTesting`, `SetStaging`, or `SetProduct` during `init()` or startup before spawning concurrent goroutines.
2. **Watch for Source Files in Container Images**: If a production container image still contains Go source files and `GF_GMODE` is not set, auto-detection may resolve to `develop`. Always set `GF_GMODE=product` explicitly in production deployments (or use multi-stage Docker builds containing only the compiled binary).

## Related Documentation

- [Debug Mode](https://goframe.org/en/docs/core/debugging)
- [Object Management-g](https://goframe.org/en/docs/components/frame-g)
- [Debug Features-gdebug](https://goframe.org/en/docs/components/debug-gdebug)
