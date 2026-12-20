---
title: "Project Scaffold"
url: "https://goframe.org/en/docs/cli/init"
markdown_url: "https://goframe.org/en/docs/cli/init.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Development Tools"
category: "Development Tools"
published: "2024-11-24"
updated: "2026-12-18"
description: "Guide to the gf init CLI command in GoFrame for scaffolding standardized GoFrame projects. Starting from v2, built-in templates for SingleRepo, MonoRepo, and MonoRepoApp are embedded in the binary for instant offline initialization. Also covers fetching remote Go module or Git subdirectory templates via -r/-s, the distinction between no-argument gf init (dual-mode interactive wizard) and gf init -i (remote template interactive selection), custom module paths via -g, and dependency upgrades via -u."
keywords: ["GoFrame", "GoFrame Framework", "Project Creation", "Project Scaffold", "gf init", "MonoRepo", "SingleRepo", "MonoRepoApp", "GoFrame Empty Framework", "Project Structure", "go module", "Resource Management", "Mono-Repo Management", "Remote Template", "Interactive Mode", "template-single", "template-mono"]
---

# Project Scaffold

:::tip
Starting from `v2`, built-in template scaffolding no longer depends on remote downloads. The repository templates are embedded directly into the CLI binary via [Resource](https://goframe.org/en/docs/core/gres), enabling fast offline project initialization.
:::

## Usage

```text
$ gf init -h
USAGE
    gf init ARGUMENT [OPTION]

ARGUMENT
    NAME    name for the project. It will create a folder with NAME in current directory.
            The NAME will also be the module name for the project.

OPTION
    -m, --mono          initialize a mono-repo instead a single-repo
    -a, --monoApp       initialize a mono-repo-app instead a single-repo
    -u, --update        update to the latest goframe version
    -g, --module        custom go module
    -r, --repo          remote repository URL for template download
    -s, --select        enable interactive version selection for remote template
    -i, --interactive   enable interactive mode to select template
    -h, --help          more information about this command

EXAMPLE
    gf init my-project
    gf init my-mono-repo -m
    gf init my-mono-repo -a
    gf init my-project -u
    gf init my-project -g "github.com/myorg/myproject"
    gf init -r github.com/gogf/template-single my-project
    gf init -r github.com/gogf/examples/httpserver/jwt my-jwt
    gf init -r github.com/gogf/gf/cmd/gf/v2@v2.9.7 mygf
    gf init -r github.com/gogf/gf/cmd/gf/v2 mygf -s
    gf init -i
```

You can use the `init` command to generate a starter `GoFrame` project scaffold in the current directory with a specified project name. The generated directory layout is flexible and can be tailored to your business requirements. For details on the recommended layout, refer to [Project Structure](https://goframe.org/en/docs/design/project-structure).

:::tip Tip
- `GoFrame` recommends using standard `go module` dependency management, so the generated project includes a `go.mod` file at its root.
- The directory structure follows a general-purpose convention; feel free to add or remove directories as needed. For example, if you do not deploy on `Kubernetes`, you can safely delete the `deploy` directory.
:::

## Options

| Option | Short | Description |
| --- | --- | --- |
| `--mono` | `-m` | Initialize a `MonoRepo` project instead of the default `SingleRepo` project. |
| `--monoApp` | `-a` | Initialize a sub-application inside an existing `MonoRepo` (the Go import path is automatically derived from the monorepo root). |
| `--update` | `-u` | Upgrade dependencies and run `go mod tidy` after initialization (upgrades `GoFrame` to the latest version in built-in template mode; upgrades all dependencies in remote template mode). |
| `--module` | `-g` | Custom `Go` module path; defaults to the project name if omitted (except in `MonoRepoApp` mode). |
| `--repo` | `-r` | Remote repository `URL` used as the project template source (supports both `Go` modules and `Git` repository subdirectories). |
| `--select` | `-s` | Enable interactive version selection when using remote templates (`-r` or `-i`). |
| `--interactive` | `-i` | Directly enter the **remote template** interactive selection flow (choose a preset remote template or enter a custom repository `URL`). To choose between built-in and remote templates interactively, run `gf init` with no arguments. |

## Built-in Template Types

`gf init` includes three built-in project templates:

| Template Type | Option | Description |
| --- | --- | --- |
| `SingleRepo` | Default | Single-repository project suitable for most standalone services. |
| `MonoRepo` | `-m` | Monorepo project suitable for managing multiple microservices in one repository. |
| `MonoRepoApp` | `-a` | Monorepo sub-application created inside an existing `MonoRepo` workspace. |

## Usage Examples

### Initialize a Project in the Current Directory

Pass `.` as the project name to initialize directly in the current working directory. The module name defaults to the current directory name.

```bash
$ gf init .
initializing...
initialization done!
you can now run "gf run main.go" to start your journey, enjoy!
```

### Create a Project with a Specified Name

Passing a project name creates a new directory with that name in the current directory, and sets the module name to the project name by default.

```bash
$ gf init myapp
initializing...
initialization done!
you can now run "cd myapp && gf run main.go" to start your journey, enjoy!
```

### Create a `MonoRepo` Project

By default, `gf init` creates a `SingleRepo` project. Pass `-m` to initialize a `MonoRepo` project instead.

```bash
$ gf init mymono -m
initializing...
initialization done!
```

For more on monorepos, refer to [Mono-Repo Management](https://goframe.org/en/docs/design/project-mono-repo).

### Create a `MonoRepoApp` Project

To create a new sub-application inside an existing `MonoRepo`, run `gf init` from the monorepo root with the target sub-app path and `-a`.

```bash
$ gf init app/user -a
initializing...
initialization done!
you can now run "cd app/user && gf run main.go" to start your journey, enjoy!
```

### Customize the `Go` Module Path

By default, the `module` directive in `go.mod` matches the project directory name. Use `-g` to specify a custom `Go` module path (such as a full repository path).

```bash
$ gf init myapp -g "github.com/myorg/myproject"
initializing...
initialization done!
you can now run "cd myapp && gf run main.go" to start your journey, enjoy!
```

The generated `go.mod` will use `github.com/myorg/myproject`, and all template `import` paths across the generated `.go` files will be rewritten accordingly.

### Create a Project and Upgrade `GoFrame`

Pass `-u` to automatically run `go get -u github.com/gogf/gf/v2@latest` and `go mod tidy` after creating the project, upgrading `GoFrame` to the **latest version**.

```bash
$ gf init myapp -u
initializing...
update goframe...
...
initialization done!
you can now run "cd myapp && gf run main.go" to start your journey, enjoy!
```

## Remote Templates

In addition to built-in templates, `gf init` can pull project templates from remote repositories via `-r`. Two remote sources are supported:

- **`Go` Modules**: Downloaded through the `Go` module proxy, with optional `@version` pinning.
- **`Git` Repository Subdirectories**: Downloaded via `git sparse checkout`, ideal for extracting specific projects from example repositories.

:::tip Note
Remote template mode requires a working local `Go` environment; `Git` repository subdirectory templates also require `git`. The target directory must be empty in remote template mode, otherwise an error is returned. If `NAME` is omitted when using `-r`, the repository basename is used as the project directory name.
:::

### Use a Remote `Go` Module Template

```bash
gf init -r github.com/gogf/template-single my-project
```

### Use a Remote Repository Subdirectory Template

Extract a template from a subdirectory inside a `Git` repository (for example, from an official examples repo):

```bash
gf init -r github.com/gogf/examples/httpserver/jwt my-jwt
```

### Specify a Template Version

Pin a specific version of a remote `Go` module template using the `@version` syntax:

```bash
gf init -r github.com/gogf/gf/cmd/gf/v2@v2.9.7 mygf
```

### Interactively Select a Template Version

Combine `-s` with `-r` to list available module versions (sorted newest first, displaying up to `20` versions) and select one by number or by entering a version string:

```bash
gf init -r github.com/gogf/gf/cmd/gf/v2 mygf -s
```

## Interactive Mode

`gf init` provides two distinct interactive entry points depending on how it is invoked:

### Option 1: Run `gf init` with No Arguments (Dual-Mode Interactive Wizard)

Running `gf init` **without any arguments** (no `NAME`, `-r`, or `-i`) launches the full dual-mode interactive wizard:

```bash
gf init
```

The wizard proceeds in two steps:

**Step 1: Choose initialization mode**

- `[1] Built-in template (default)`: Quickly scaffold a project from built-in templates without network access.
- `[2] Remote template`: Proceed to the remote template interactive selection flow (identical to running `gf init -i`).

**Step 2 (when `[1]` Built-in template is chosen):**

- Choose project type: `[1] Single project (default)` / `[2] Mono-repo project` / `[3] Mono-repo app`
- Enter project name
- Enter `Go` module path (optional; leave empty to default to the project name)
- Choose whether to update to the latest `GoFrame` version (`[y/N]`)

**Step 2 (when `[2]` Remote template is chosen):**

- Proceeds to the remote template interactive selection flow below.

### Option 2: Run `gf init -i` (Remote Template Interactive Selection)

Passing `-i` (or `--interactive`) enters the **remote template interactive selection flow directly**, skipping the "Built-in template / Remote template" mode menu:

```bash
gf init -i
```

You will be prompted to:

1. Select a preset remote template (`[1] template-single`, `[2] template-mono`) or choose `[3] Custom repository URL` to enter a custom repository `URL`
2. Enter project name
3. Enter `Go` module path (optional; leave empty to default to the project name)
4. Choose whether to upgrade all dependencies to the latest versions (`go get -u`, `[y/N]`)

You can also combine `-i` with `-s` to interactively pick a version after choosing a remote `Go` module template:

```bash
gf init -i -s
```

:::info
If you are unsure which flags to use or want to choose between built-in and remote templates, simply run `gf init` with no arguments. If you specifically want to scaffold from a remote template interactively, run `gf init -i`.
:::

## Notes

- If the target directory already exists and is non-empty, built-in template mode prompts before overwriting (pass the global `-y` flag to skip confirmation); remote template mode returns an error and requires an empty target directory.
- Passing `.` as the project name initializes the project directly in the current directory and uses the current directory name as the default module name.
- In built-in template mode, `-u` runs `go get -u github.com/gogf/gf/v2@latest` and `go mod tidy`. In remote template mode, `-u` upgrades all dependencies (`go get -u ./...`) and runs `go mod tidy` (when `-u` is omitted, remote template mode still runs `go mod tidy`).
- After scaffolding completes, template `import` paths across all generated `.go` files are automatically replaced with the target module path. In `MonoRepoApp` (`-a`) mode, the import path is automatically derived from the monorepo root `go.mod`.
