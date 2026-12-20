---
title: "Controller Generating"
url: "https://goframe.org/en/docs/cli/gen-ctrl"
markdown_url: "https://goframe.org/en/docs/cli/gen-ctrl.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Development Tools"
category: "Development Tools / 代码生成-gen"
published: "2024-11-24"
updated: "2026-12-18"
description: "Generate API interface contracts, HTTP controllers, and HTTP SDK code from API definitions using GoFrame CLI's gf gen ctrl command. Supports both standard three-level and recursive multi-level module directories, requires *Req structs to embed g.Meta, supports gfcli.gen.ctrl in hack/config.yaml, and includes *Req comment syncing, .if.go protection for manually maintained interface files, safe clear of unimplemented stubs only, and custom parameterized NewV1 constructor detection."
keywords: ["GoFrame", "GoFrame Framework", "gf gen ctrl", "API Interface", "HTTP Development", "Controller Generation", "HTTP SDK", "g.Meta", "Multi-level Modules", "File Watch", "hack/config.yaml", "Code Standards", "Code Generation", "Team Collaboration", "Safe Clear", "Custom NewV1 Constructor"]
---

# Controller Generating

:::tip
This feature is available starting from version `v2.5`. Currently, this command only supports `HTTP` interface development; for `gRPC`, please refer to [Protobuf Compilation](https://goframe.org/en/docs/cli/gen-pb). In the future, `HTTP` and `gRPC` may be unified to use this command to generate controller and `SDK` source code.
:::
## Introduction

### Pain Points Solved

When developing a project, it often starts with designing the `API` interface based on business requirements and scenarios, using `proto` or `golang struct` to design the `API` input and output. Then, a corresponding controller implementation is created, and an `SDK` (in Go) may also be provided for internal/external service calls. The following pain points frequently arise during development:

- **Repetitive boilerplate work is cumbersome**. After creating input and output definition files in `api`, corresponding files must be created in the controller directory along with controller initialization code, repeatedly copying input/output struct names.
- **Lack of reliable conventions between API and controller**. Apart from naming conventions on the `API` side, controller creation and method naming have few constraints, making it difficult to keep API structs aligned with controller methods as the number of endpoints grows.
- **High probability of file merge conflicts in team collaboration**. When multiple developers modify the same controller file concurrently, version-control conflicts occur frequently and waste engineering time.
- **Lack of an automated HTTP SDK generator**. After defining an `API`, sharing it for internal or external calls requires manually maintaining client `SDK` code, which is costly and error-prone.

### Command Features

- Standardizes `API` definitions, controller file naming, and controller method naming.
- Establishes a clear correspondence between `API` definitions and controller implementations for fast navigation.
- Automatically generates controller interfaces, controller initialization files, and method stubs, and syncs `*Req` struct doc comments onto generated controller and `HTTP SDK` methods (`v2.9+`).
- Supports recursive parsing of multi-level sub-module directories (such as `api/<parent>/<child>/v1/*.go`).
- Optionally generates easy-to-use `HTTP SDK` code from `API` definitions (disabled by default).
- Supports `File Watch` automation mode: incrementally updates controller and `SDK` code whenever an `API` definition file changes.

## Pre-conditions

### Important Norms 🔥

One of the goals of this command is to standardize `api` code organization. The following rules **must** be followed (otherwise code will not be generated):

- `api` definition files typically follow the path structure `api/<module>/<version>/<definition_file>.go`, such as `api/user/v1/user.go` or `api/user/v1/user_delete.go`. In full-scan mode (`gf gen ctrl`), **multi-level sub-module directories** are also recursively supported—for example, `api/<parent>/<child>/v1/user.go` generates controllers under `internal/controller/<parent>/<child>/`.
  - **Module**: Business division of the `API`, split by **business domain** or resource for clean aggregation and maintenance.
  - **Version**: Usually `v1`/`v2`, etc., for API compatibility versioning. Use `v1` for the initial version.
  - **Definition file**: Input/output definition `.go` file; typically one `.go` file per API endpoint, though multiple APIs in a single `.go` file are also supported.
- Struct names in `api` definitions must follow `<Operation>Req` and `<Operation>Res`, such as `GetOneReq/GetOneRes`, `GetListReq/GetListRes`, or `DeleteReq/DeleteRes`.
  - **Operation**: The action name within the module, commonly corresponding to `CRUD`: `Create`, `Read`, `Update`, `Delete`.
- **Every `*Req` struct MUST embed `g.Meta`** (hard requirement). During `AST` parsing, `gen ctrl` checks whether the `*Req` struct body contains `g.Meta`; any `*Req` struct without `g.Meta` is ignored and no interface or controller code is generated for it.

:::warning
When using single-file watch mode (`-w`/`--watchFile`), the watched file must still follow the standard three-level directory layout `api/<module>/<version>/*.go`. If your project uses multi-level sub-module directories (e.g., `api/admin/user/v1/*.go`), run `gf gen ctrl` (or `make ctrl`) directly instead.
:::

Example of a compliant `API` definition:

```go title="api/user/v1/user.go"
package v1

import "github.com/gogf/gf/v2/frame/g"

// GetOneReq retrieves details of a single user.
type GetOneReq struct {
	g.Meta `path:"/user/{id}" tags:"User" method:"get" summary:"Get single user details"`
	Id     uint64 `in:"path" v:"required#User ID is required"`
}

type GetOneRes struct {
	Id       uint64 `json:"id"`
	Nickname string `json:"nickname"`
}
```

Below is the `Hello` interface example from the project template:

![](https://goframe.org/markdown/71be1e0ac8d8eaa7794a476086c110c2.png)

### Suggested Naming

Below are recommended naming conventions for common API operations:

| Operation Name | Suggested Naming | Notes |
| --- | --- | --- |
| **Query List** | `GetListReq/Res` | Typically fetches paginated records from the database |
| **Query Details** | `GetOneReq/Res` | Typically takes a primary key to retrieve a single record |
| **Create Resource** | `CreateReq/Res` | Typically inserts one or more records into a table |
| **Modify Resource** | `UpdateReq/Res` | Typically updates one or more records based on conditions |
| **Delete Resource** | `DeleteReq/Res` | Typically deletes one or more records based on conditions |

## Command Usage

This command analyzes the specified `api` definition directory and automatically generates the corresponding controller and `SDK` Go files.

### Manual Mode

To run manually, execute `gf gen ctrl` in the project root directory to scan the `api` directory and generate code:

```text
$ gf gen ctrl -h
USAGE
    gf gen ctrl [OPTION]

OPTION
    -s, --srcFolder       source folder path to be parsed. default: api (default: "api")
    -d, --dstFolder       destination folder path storing automatically generated go files. default: internal/controller (default: "internal/controller")
    -w, --watchFile       used in file watcher, it re-generates go files only if given file is under srcFolder
    -k, --sdkPath         also generate SDK go files for api definitions to specified directory
    -v, --sdkStdVersion   use standard version prefix for generated sdk request path
    -n, --sdkNoV1         do not add version suffix for interface module name if version is v1
    -c, --clear           auto delete generated and unimplemented controller go files if api definitions are missing
    -m, --merge           generate all controller files into one go file by name of api definition source go file
    -h, --help            more information about this command

EXAMPLE
    gf gen ctrl
```
:::tip
If you are using the framework's recommended project scaffold and have the `make` tool installed, you can also use the `make ctrl` shortcut command.
:::

Parameter Description:

| Name | Required | Default Value | Description |
| --- | --- | --- | --- |
| `srcFolder` | No | `api` | Path to the `api` definition directory |
| `dstFolder` | No | `internal/controller` | Output directory for generated controller files |
| `watchFile` | No | - | Used by IDE file watchers to incrementally regenerate when a single `api` file changes (requires standard three-level path `api/<module>/<version>/*.go`) |
| `sdkPath` | No | - | Output directory for generated `HTTP SDK` code when SDK generation is desired |
| `sdkStdVersion` | No | `false` | Enables standard version routing prefixes in generated `HTTP SDK` requests (e.g., `v1` APIs automatically receive the `/api/v1` route prefix) |
| `sdkNoV1` | No | `false` | Omits the `V1` suffix from interface module names in generated `HTTP SDK` code when the version is `v1` |
| `clear` | No | `false` | Automatically deletes **unimplemented** controller files in `dstFolder` whose `api` definitions no longer exist (safety check: only deletes single-line stubs still containing `CodeNotImplemented`, never implemented business code) |
| `merge` | No | `false` | **Generates controller files grouped by each `api` source file name instead of splitting every `api` endpoint into a separate controller file** |

### Configuration File Support

Options can be managed via `gfcli.gen.ctrl` in `hack/config.yaml`:

```yaml title="hack/config.yaml"
gfcli:
  gen:
    ctrl:
      srcFolder:     "api"
      dstFolder:     "internal/controller"
      sdkPath:       "api/sdk"
      sdkStdVersion: false
      sdkNoV1:       false
      clear:         false
      merge:         false
```

### Automatic Mode (Recommended)

If you use `GoLand IDE`, you can import the provided configuration file [watchers.xml](gen-ctrl-watchers.xml) to automatically regenerate interface and controller files whenever API definitions change:

![](https://goframe.org/markdown/7d15b228b1ee57f8f34254a0413f4fc0.png)

## Advanced Features & Safety Guarantees

- **Automatic `*Req` Comment Syncing (`v2.9+`)**: Go doc comments placed directly above `*Req` structs (with any leading `*Req` struct name stripped automatically) are synced onto both generated controller methods and `HTTP SDK` methods.
- **Protection for Manually Maintained Interface Files**: By default, module interface definitions are written to `api/<module>/<module>.go`. If a file with that name already exists and lacks the auto-generated `DO NOT EDIT` header (indicating manual maintenance), `gen ctrl` writes the generated interfaces to `api/<module>/<module>.if.go` instead of overwriting your file.
- **Safe `clear` (`-c`) Cleanup**: When `-c`/`--clear` is enabled, orphaned controller files whose `api` definitions were removed are deleted **only** if their method body is a single line containing `CodeNotImplemented`. Any controller file containing real business logic is never deleted.
- **Parameterized Custom Constructor Detection (`v2.10.6+`)**: When updating `<module>_new.go`, `gen ctrl` inspects existing files via `AST` and checks the controller struct (e.g., `ControllerV1`) and constructor function (e.g., `NewV1`) independently. Even if you customize the constructor to accept dependency parameters (such as `func NewV1(svc service.IUser) user.IUserV1`), subsequent `gf gen ctrl` runs will recognize it and will not append a duplicate parameterless `NewV1()`.

## Usage Example

### Automatically Generated API Interface Files

![](https://goframe.org/markdown/636aedc34da9bad1f84545dcfbeb38e6.png)

### Automatically Generated Controller Files

![](https://goframe.org/markdown/cff8e2509fc89f6f4c4c0c82bb753334.png)

![](https://goframe.org/markdown/e2219959e53c38a80d37254cd3e9e9de.png)

### Automatically Generated `HTTP SDK` Files

![](https://goframe.org/markdown/f2f5c6793e4aef5ea3c2004ce67edf7b.png)

![](https://goframe.org/markdown/dd2dac2338ebf838ba317f64b32f5a5f.png)

## FAQ

### Why does each `api` endpoint generate a separate `controller` file instead of merging into one file?

![](https://goframe.org/en/assets/images/image2023-6-15_16-29-12-7c6b22a6514d8d9e6f12a8fd8581f868.png)

For small or personal projects with only a few endpoints in an `api` module, file layout makes little difference and can follow personal preference. For larger business or enterprise projects where an `api` module has many endpoints, splitting files provides clear advantages:

- First, locating an endpoint's implementation is straightforward instead of scrolling through a file thousands of lines long.
- Second, in multi-developer teams, editing a single shared `controller` file causes frequent merge conflicts. Mapping one `api` endpoint to one `controller` file drastically reduces conflicts during collaboration.
- Finally, the `controller` layer has substantial responsibilities of its own:
  - Input validation: Client input is untrusted and generally requires validation.
  - Endpoint orchestration: Implementing endpoint-specific logic directly or composing one or more `service` interfaces and external calls. Avoid pushing endpoint-specific logic down into `service` interfaces, as API contracts are bound to specific use cases and are not reusable. 💀 **A common mistake is having `controller` blindly pass requests through to `service`, making `controller` hollow while bloating `service` with non-reusable logic.** 💀
  - Response assembly: Transforming internal data into the API response structure.
- Because these responsibilities make controller implementations non-trivial, keeping them separated lowers cognitive load and improves maintainability.

**Suggestion**:

If an `api` module grows too many endpoint files, split it into sub-modules to decouple responsibilities and maintain both `api` definitions and `controller` implementations in clean multi-level directories.

_If you still prefer organizing endpoints per API source file, consider using the `merge` option._

### Why is there an empty `.go` file in each generated `controller` module?

**For Example**:

![](https://goframe.org/markdown/a5b84cce8be1a8b3d563102e7a4c81dd.png)

**Explanation**:

Each `api` module generates an empty `<module>.go` file in its `controller` directory once only. Developers can place shared module-level definitions there—such as package variables, constants, helper types, or `init()` functions. _Keeping shared module **pre-definitions** consolidated in `<module>.go` instead of scattering them across endpoint files improves maintainability._

If no custom module-level code is needed yet, simply leave the file empty for future extension.
