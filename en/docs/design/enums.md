---
title: "Golang Enums"
url: "https://goframe.org/en/docs/design/enums"
markdown_url: "https://goframe.org/en/docs/design/enums.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Framework Design"
category: "Framework Design"
published: "2024-11-24"
updated: "2026-12-18"
description: "Learn idiomatic enum design in Go using custom named types and const groups, together with GoFrame v2.10 automated enum lifecycle management: AST parsing constraints of gf gen enums (package-level exported constants of package-defined named types), default api scan directory and internal/packed/packed_enums.go output path, automatic startup registration via gtag, and the dual closed loop of OpenAPIv3 Schema enum injection and gvalid enums validation."
keywords: ["GoFrame", "GoFrame Framework", "Golang Enums", "const Enums", "Custom Named Type", "Exported Constants", "gf gen enums", "packed_enums.go", "gtag.SetGlobalEnums", "gtag.GetEnumsByType", "OpenAPIv3", "goai", "gvalid", "enums Validation Rule", "AST Parsing", "Cross-Service Collaboration"]
---

# Golang Enums

## 1. Implementing Enum Values in Go

The `Go` language does not provide a built-in `enum` keyword. The idiomatic convention is to simulate enum types using **a custom named type combined with a `const` block**.

For example, the `Kubernetes` codebase defines numerous "enum values" in this pattern:

```go
// PodPhase is a label for the condition of a pod at the current time.
type PodPhase string

// These are the valid statuses of pods.
const (
	// PodPending means the pod has been accepted by the system, but one or more of the containers
	// has not been started. This includes time before being bound to a node, as well as time spent
	// pulling images onto the host.
	PodPending PodPhase = "Pending"
	// PodRunning means the pod has been bound to a node and all of the containers have been started.
	// At least one container is still running or is in the process of being restarted.
	PodRunning PodPhase = "Running"
	// PodSucceeded means that all containers in the pod have voluntarily terminated
	// with a container exit code of 0, and the system is not going to restart any of these containers.
	PodSucceeded PodPhase = "Succeeded"
	// PodFailed means that all containers in the pod have terminated, and at least one container has
	// terminated in a failure (exited with a non-zero exit code or was stopped by the system).
	PodFailed PodPhase = "Failed"
	// PodUnknown means that for some reason the state of the pod could not be obtained, typically due
	// to an error in communicating with the host of the pod.
	PodUnknown PodPhase = "Unknown"
)
```

## 2. GoFrame Enum Conventions and Recognition Constraints

Using enums strictly within a single service is straightforward. However, in cross-service communication, frontend-backend collaboration, `OpenAPIv3` documentation and client `SDK` generation, and runtime parameter validation, maintaining enum lists by hand quickly falls out of sync with source code.

`GoFrame` addresses this via the `gf gen enums` command, which uses Go's `AST` and type checker (`golang.org/x/tools/go/packages`) to extract enum metadata automatically. To be recognized by `gf gen enums`, enum declarations must satisfy the following **syntax constraints**:

1. **Must be package-level exported constants (`const`)**: The parser only collects exported constants in package scope (`con.Exported() == true`, i.e., starting with an uppercase letter). Unexported constants and `var` declarations are ignored.
2. **Must use a package-defined custom named type**: The constant's full type name must contain a package import path (`pkgPath.TypeName`, such as `myproject/api/task/v1.TaskStatus`). **Untyped constants** and constants declared directly with **built-in types** (such as `string` or `int`) are ignored by `genenums`.
3. **Supported underlying constant kinds**: Custom types backed by `string`, integers (`int`, `int64`, `uint`, including `iota`), floating-point numbers (`float`), or booleans (`bool`).
4. **Automatic stdlib exclusion and prefix filtering**: Go standard library packages are skipped automatically. You can also pass `-x` / `--prefixes` to export enums only from packages matching specific import path prefixes.

The example below contrasts valid enum declarations with patterns that `gf gen enums` ignores:

```go title="api/task/v1/task_enums.go"
package v1

// Valid: custom named type + package-level exported constants (string)
type TaskStatus string

const (
	TaskStatusPending TaskStatus = "pending"
	TaskStatusRunning TaskStatus = "running"
	TaskStatusDone    TaskStatus = "done"
)

// Valid: custom named type + package-level exported constants (int + iota)
type TaskPriority int

const (
	TaskPriorityLow TaskPriority = iota + 1
	TaskPriorityMedium
	TaskPriorityHigh
)

// Ignored by gf gen enums:
const (
	taskStatusHidden TaskStatus = "hidden" // Unexported constant (lowercase), ignored
	RawStatus                   = "raw"    // Untyped constant, ignored
	BuiltinStatus    string     = "ok"     // Built-in string type, ignored
)
```

## 3. Automated Generation and Startup Registration (`gf gen enums`)

Once enums follow the conventions above, generate the registration file with a single `GoFrame CLI` command:

```bash
gf gen enums
```

In `GoFrame v2.10`, the default paths and startup loading workflow work as follows:

- **Default scan directory (`-s` / `--src`)**: Defaults to `"api"` (not `"."`). It recursively parses packages under `api` along with their non-stdlib imports. If enums live outside `api` and are not imported by `api`, pass `-s .` together with `-x <module-prefix>`.
- **Default output file (`-p` / `--path`)**: Defaults to `"internal/packed/packed_enums.go"` (replacing the legacy `internal/boot/boot_enums.go` path).
- **Automatic registration**: The generated `internal/packed/packed_enums.go` calls `gtag.SetGlobalEnums(...)` inside `init()`, registering a JSON mapping from full type ID to allowed enum values:

```go title="internal/packed/packed_enums.go"
// ================================================================================
// Code generated and maintained by GoFrame CLI tool. DO NOT EDIT.
// ================================================================================

package packed

import (
	"github.com/gogf/gf/v2/util/gtag"
)

func init() {
	gtag.SetGlobalEnums(`{"myproject/api/task/v1.TaskPriority":[1,2,3],"myproject/api/task/v1.TaskStatus":["pending","running","done"]}`)
}
```

- **Activated via anonymous import in `main.go`**: Simply keep `_ "myproject/internal/packed"` imported in `main.go` (included by default in GoFrame's standard project template) so the enums are registered automatically on startup:

```go title="main.go"
package main

import (
	_ "myproject/internal/packed"

	"github.com/gogf/gf/v2/os/gctx"

	"myproject/internal/cmd"
)

func main() {
	cmd.Main.Run(gctx.GetInitCtx())
}
```

At runtime, you can also inspect registered enum metadata directly using `gtag.GetEnumsByType("myproject/api/task/v1.TaskStatus")` or `gtag.GetGlobalEnums()`.

## 4. Dual Closed Loop: OpenAPIv3 Docs & Parameter Validation

Once global enum metadata is registered in `gtag`, `GoFrame` core components consume it automatically, forming a single-source-of-truth loop from **source code -> generated metadata -> API docs + request validation**:

1. **Automatic `OpenAPIv3` Schema `enum` Injection (`net/goai`)**: When generating `OpenAPIv3` / `Swagger` specifications, `net/goai` looks up each field's full type ID via `gtag.GetEnumsByType(typeId)` and injects all allowed values into the Schema `enum` field, keeping API docs and generated client SDKs strictly in sync with backend code.
2. **Automatic Request Parameter Validation (`util/gvalid` `v:"enums"`)**: Tag request struct fields with `` `v:"enums"` `` (supporting scalar, pointer, and slice types such as `TaskStatus`, `*TaskStatus`, and `[]TaskStatus`). The built-in `enums` validation rule automatically checks incoming values against the global enum registry, eliminating error-prone hardcoded `in:pending,running,done` tags.

```go title="api/task/v1/task.go"
package v1

import "github.com/gogf/gf/v2/frame/g"

type CreateTaskReq struct {
	g.Meta   `path:"/tasks" method:"post" tags:"Task" summary:"Create a task"`
	Title    string       `v:"required"       dc:"Task title"`
	Status   TaskStatus   `v:"required|enums" dc:"Task status"`
	Priority TaskPriority `v:"required|enums" dc:"Task priority"`
}

type CreateTaskRes struct {
	Id int64 `dc:"Task ID"`
}
```

If a caller submits an invalid `status` (such as `"invalid"`), `gvalid` automatically rejects the request with a descriptive error listing all valid enum options, while the `OpenAPIv3` specification automatically documents every valid option for `Status` and `Priority`.

## 5. Further Reading

- CLI options and YAML configuration: [Enums Maintenance - gen enums](https://goframe.org/en/docs/cli/gen-enums)
- Built-in `enums` validation rule details: [Data Validation - Validation Rules](https://goframe.org/en/docs/core/gvalid-rules)
