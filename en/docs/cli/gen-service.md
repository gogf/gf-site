---
title: "Service Generating"
url: "https://goframe.org/en/docs/cli/gen-service"
markdown_url: "https://goframe.org/en/docs/cli/gen-service.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Development Tools"
category: "Development Tools / 代码生成-gen"
published: "2024-11-24"
updated: "2026-12-18"
description: "Use GoFrame CLI's gf gen service command to parse business logic packages under internal/logic via AST and automatically generate internal/service interface definitions, logic.go registration code, and the anonymous import in main.go. Supports configuration under gfcli.gen.service in hack/config.yaml, embedded struct method inheritance via the gen:\"extend\" tag or type definitions, and coexistence of auto-generated and manually maintained service files based on the DO NOT EDIT header."
keywords: ["GoFrame", "GoFrame Framework", "gf gen service", "Golang", "Business Logic", "logic Layer", "service Interface", "Module Management", "Interface Definition", "Code Generation", "gen extend", "Embedded Struct", "Auto Registration", "main.go", "Circular Dependencies", "hack/config.yaml"]
---

# Service Generating

:::warning
This feature is an **experimental feature**. It is recommended for developers to focus on module division under `logic`, streamline inter-module relationships, avoid circular dependencies, and fully utilize the circular dependency detection feature of the `Golang` compiler to write higher-quality project code.
:::
:::tip
This feature is available starting from version `v2.1`.
:::

## Introduction

### Design Background

In business project practice, business logic encapsulation is often the most complex part. Meanwhile, dependencies between business modules can be intricate with blurred boundaries, making it difficult to manage them purely via `Golang` packages. Effectively organizing business logic is a challenge every `Golang` project encounters.

In a standard software design workflow, module dependencies start with clear interface definitions before writing concrete implementations. However, in fast-paced internet engineering, teams often focus first on implementing business requirements quickly to maximize delivery efficiency.

### Design Objectives

1. Provide a code management workflow that directly generates module interface definitions and registration code from concrete module implementations.
2. Simplify separating business logic from interfaces, reduce repetitive editing of module methods and interface definitions, and improve module transparency and ease of invocation.

### Design Implementation

1. Add a `logic` directory where all business logic code lives, organized by Go packages per business module.
2. Decouple dependencies between business modules through interfaces, turning `service` into an interface package so each business module remains independent and flexible.
3. Follow simple naming conventions to generate `service` interface definitions automatically from `logic` code, while still allowing manual maintenance of `service` interfaces where desired.

## Things to Note
:::warning
As a reminder, generating `service` interfaces from `logic` implementations is **not the only or strictly standardized practice**, but an **optional**, convenient workflow. Its advantage is effortless synchronization of module interfaces in complex business or microservice projects; its trade-off is that decoupling modules via `service` interfaces and `init()` registration bypasses `Golang`'s compile-time package circular-dependency checks (so teams should still plan clear module boundaries). To inherit methods from embedded structs, annotate the anonymous embedded field with `` `gen:"extend"` `` (see FAQ below).
:::
**The framework's engineering structure also fully supports the standard interface-first workflow**—defining `service` interfaces manually before coding `logic` implementations. Simply ensure manually maintained `service` files do **not** keep the auto-generated `DO NOT EDIT` header comment (the tool checks that header automatically to decide whether a file can be overwritten, so there is no separate `overwrite` flag 😈). Copying a generated file while keeping that header will cause the tool to overwrite your manual edits:

![](https://goframe.org/markdown/f4b70fc856dfcb17c4680839e32bb78b.png)

## Command Usage

This command analyzes Go files under the configured `logic` directory and automatically generates `service` interface files and the `logic.go` registration file.
:::info
Please note:

1. Because this command generates `service` interfaces per business module, it only parses `.go` files one directory level deep rather than recursing infinitely. For example, under `logic`, it parses `logic/xxx/*.go` files. Ensure your `logic` directory follows this layout.
2. Struct names matching `stPattern` in different business modules could collide when generating `service` interface names, so avoid duplicate struct names across modules.
:::
For a sample project using this command, refer to: [https://github.com/gogf/gf-demo-user](https://github.com/gogf/gf-demo-user)

### Manual Mode

To run manually, execute `gf gen service` in the project root directory.

```text
$ gf gen service -h
USAGE
    gf gen service [OPTION]

OPTION
    -s, --srcFolder         source folder path to be parsed. default: internal/logic (default: "internal/logic")
    -d, --dstFolder         destination folder path storing automatically generated go files. default: internal/service (default: "internal/service")
    -f, --dstFileNameCase   destination file name storing automatically generated go files, cases are as follows:
                            | Case            | Example            |
                            |---------------- |--------------------|
                            | Lower           | anykindofstring    |
                            | Camel           | AnyKindOfString    |
                            | CamelLower      | anyKindOfString    |
                            | Snake           | any_kind_of_string | default
                            | SnakeScreaming  | ANY_KIND_OF_STRING |
                            | SnakeFirstUpper | rgb_code_md5       |
                            | Kebab           | any-kind-of-string |
                            | KebabScreaming  | ANY-KIND-OF-STRING | (default: "Snake")
    -w, --watchFile         used in file watcher, it re-generates all service go files only if given file is under
                            srcFolder
    -a, --stPattern         regular expression matching struct name for generating service. default: ^s([A-Z]\w+)$ (default: "^s([A-Z]\\w+)$")
    -p, --packages          produce go files only for given source packages(source folders)
    -i, --importPrefix      custom import prefix to calculate import path for generated importing go file of logic
    -l, --clear             delete all generated go files that are not used any further
    -h, --help              more information about this command

EXAMPLE
    gf gen service
    gf gen service -f Snake
```
:::tip
If you are using the framework's recommended project scaffold and have the `make` tool installed, you can also use the `make service` shortcut command.
:::

Parameter Description:

| Name | Required | Default | Description |
| --- | --- | --- | --- |
| `srcFolder` | No | `internal/logic` | Directory path containing `logic` source packages |
| `dstFolder` | No | `internal/service` | Output directory for generated `service` interface files |
| `dstFileNameCase` | No | `Snake` | Filename casing style for generated `service` files |
| `stPattern` | No | `^s([A-Z]\w+)$` | Regular expression matching business struct names in `logic` and capturing the `service` interface name. By default, structs starting with lowercase `s` followed by an uppercase letter are matched (e.g., `sUser` -> `IUser`/`User`, `sMetaData` -> `IMetaData`/`MetaData`) |
| `watchFile` | No | - | Used by IDE file watchers to pass the modified file path; regenerates the corresponding package only when the file resides under `srcFolder` |
| `packages` | No | - | Generates interface files only for the specified source package folder names (string array; pass as a `JSON` string array via CLI flags) |
| `importPrefix` | No | Auto-detected via `go.mod` | Custom import path prefix used when generating sub-package imports in `logic.go` |
| `clear` | No | `false` | Automatically deletes generated interface files whose corresponding `logic` packages no longer exist (only deletes auto-maintained files containing the `DO NOT EDIT` header) |

### Configuration File Support

Options can be managed via `gfcli.gen.service` in `hack/config.yaml`:

```yaml title="hack/config.yaml"
gfcli:
  gen:
    service:
      srcFolder:       "internal/logic"
      dstFolder:       "internal/service"
      dstFileNameCase: "Snake"
      stPattern:       '^s([A-Z]\w+)$'
      packages:
        - user
        - order
      importPrefix:    ""
      clear:           false
```

### Automatic Mode

#### `GoLand/IDEA`

If you use `GoLand IDE`, you can import the provided configuration file [watchers.xml](gen-service-watchers.xml) to automatically regenerate interface files when logic files change:

![](https://goframe.org/markdown/447830160c7c3f14c1ce09b34906047f.png)

#### `Visual Studio Code`

If you use `Visual Studio Code`, install the [RunOnSave](https://marketplace.visualstudio.com/items?itemName=emeraldwalk.RunOnSave) extension and add the following configuration:

```json
"emeraldwalk.runonsave": {
    "commands": [
        {
            "match": ".*logic.*go",
            "isAsync": true,
            "cmd": "gf gen service"
        }
    ]
}
```

## Specific Usage: Step by Step

### Step1: Import the Provided Watcher Configuration

When using `GoLand IDE`, we recommend importing [watchers.xml](gen-service-watchers.xml).

### Step2: Write Your Business Logic Code

![](https://goframe.org/markdown/84a59977f8a236410b20573a9377ed9b.png)

### Step3: Generate Interface and Service Registration Files

If you configured `Step1`, this happens automatically whenever you save changes in `logic`.

Otherwise, run `gf gen service` (or `make service`) manually after adding or updating business logic modules.

![](https://goframe.org/markdown/8f5ee2dc2c553ee9dd169930ff50003d.png)

### Step4: Register the Service Implementation (Only Once)

Once the interface file is generated, register the concrete implementation inside each business module's `init()` function (only needed once per module).

![](https://goframe.org/markdown/aebae0b3b3055119b3818da0515e0c28.png)

### Step5: Verify the Startup Registration Import (Usually Automatic)

In addition to `service` interface files, `gf gen service` generates `internal/logic/logic.go` to register all module implementations at application startup.

![](https://goframe.org/markdown/ceddac49d9a4585f334902157d542e0d.png)

When running `gf gen service`, the tool **automatically inspects `main.go` in the project root**: if `_ "<module>/internal/logic"` is not yet imported, it automatically inserts the anonymous import into the `import (...)` block (after existing anonymous imports such as `packed`) and runs `gofmt`.

If your entry file is in a custom location or does not use a grouped `import (...)` block, verify manually that `_ "<module>/internal/logic"` is placed at the top of `main.go`'s imports (after `packed` if present), followed by a blank line:

![](https://goframe.org/markdown/864c4ad138cca78ac03d7e2d3fbf7a02.png)

### Step6: Start & Enjoy

Run `main.go` and you're ready to go.

## Common Issues FAQ

### How to inherit methods from embedded structs or type definitions in `logic`

`gf gen service` supports two ways to automatically inherit exported methods from embedded or base structs into generated `service` interfaces:

1. **Anonymous embedded struct field with the `` `gen:"extend"` `` tag** (supports value embedding, pointer embedding, cross-package type aliases, and multi-level embedding; if the child struct overrides a method of the same name, the child's signature takes precedence):

```go
package user

import "context"

type sVipUser struct {
	sUser `gen:"extend"`
}

type sSuperVipUser struct {
	*sVipUser `gen:"extend"`
}

func (s *sVipUser) GetVipLevel(ctx context.Context) (vipLevel int, err error) {
	return 1, nil
}
```

:::info
If you do NOT want methods of an embedded struct exposed on the generated `service` interface, simply omit the `` `gen:"extend"` `` tag.
:::

2. **Type definitions (`type sChild sBase` or `type sChild pkg.Base`)**: Defining a new service type directly from an existing struct (in the same or another package) also inherits the underlying struct's exported methods automatically.

For more specialized abstraction patterns, you can remove the `DO NOT EDIT` header comment from a `service` file to maintain that interface manually—manually maintained and auto-generated service files coexist cleanly in the same project.

### Quickly Locate Specific Implementations of Interfaces

**After adopting interface-based decoupling for business modules, development feels great—but how can I jump quickly from a `service` interface method to its concrete implementation in `logic`?**

> We recommend using `GoLand IDE`'s interface implementation navigation feature, as shown below. Click the gutter icon next to an interface method to jump straight to its implementation. If the icon does not appear, try upgrading `GoLand` to the latest version.

![](https://goframe.org/markdown/bbcc72eb46954b60c49be42a8ecebe35.png)

Alternatively, right-click the method name and select `Go To → Implementation(s)`:

![](https://goframe.org/markdown/4168ae8d0afee067e885e603eda37ccf.png)
