---
title: "Auto Compiling"
url: "https://goframe.org/en/docs/cli/run"
markdown_url: "https://goframe.org/en/docs/cli/run.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Development Tools"
category: "Development Tools"
published: "2024-11-24"
updated: "2026-12-18"
description: "The gf run command provided by the GoFrame CLI offers a hot-compiled-like experience for running Go applications. It watches .go file changes (write, create, remove, rename) in the working directory with debouncing, automatically rebuilds and restarts the process, and cleans up the temporary binary on exit. Developers can configure path, extra build flags, process args, watched directory paths (watchPaths), and ignored directory glob patterns (ignorePatterns) via CLI flags or the gfcli.run node in hack/config.yaml."
keywords: ["GoFrame", "GoFrame framework", "gf run", "auto compile", "hot reload", "file watching", "watchPaths", "ignorePatterns", "go build", "command line arguments", "live reload", "configuration file", "hack/config.yaml", "gfcli.run", "local development", "graceful shutdown"]
---

# Auto Compiling

## Precautions

Since `Go` does not natively support hot compilation, every code change typically requires manually stopping, rebuilding, and restarting the program. The `gf run` command provides an automatic compile-and-run workflow: whenever `.go` files in the watched directories change, it automatically rebuilds the binary, terminates the previous process, and starts the newly built version.

:::tip
1. `gf run` **only monitors `.go` files** for write, create, remove, and rename events (with a `1500ms` debounce delay). Modifying non-`.go` files such as `.yaml`, `.json`, or template files does **not** trigger a rebuild.
2. By default, it recursively watches the current working directory `.`, automatically ignoring `node_modules`, `vendor`, hidden directories starting with `.` (such as `.git`, `.idea`, `.vscode`), and directories starting with `_`.
3. On shutdown (such as `Ctrl+C`), on non-`Windows` platforms it forwards the signal to the child process and waits up to `30` seconds for graceful exit before force-killing it, then deletes the temporary built binary file.
:::

## Usage Help

```text
$ gf run -h
USAGE
    gf run FILE [OPTION]

ARGUMENT
    FILE    building file path.

OPTION
    -p, --path             output directory path for built binary file. it's "./" in default
    -e, --extra            the same options as "go run"/"go build" except some options as follows defined
    -a, --args             custom arguments for your process
    -w, --watchPaths       watch additional paths for live reload, separated by ",". i.e. "internal,api"
    -i, --ignorePatterns   custom ignore patterns for watch, separated by ",". i.e. ".git,node_modules". default patterns:
                           node_modules, vendor, .*, _*. Glob syntax: "*" matches any chars, "?" matches single char,
                           "[abc]" matches char class. Note: patterns match directory names only, not paths
    -h, --help             more information about this command

EXAMPLE
    gf run main.go
    gf run main.go --args "server -p 8080"
    gf run main.go -mod=vendor
    gf run main.go -w internal,api
    gf run main.go -i ".git,node_modules"

DESCRIPTION
    The "run" command is used for running go codes with hot-compiled-like feature,
    which compiles and runs the go codes asynchronously when codes change.
```

### Parameter Description

| Parameter | Short | Default | Description | Example |
| --- | --- | --- | --- | --- |
| `FILE` | - | None (required) | Entry `Go` file path to compile and run. | `main.go` |
| `path` | `-p` | `./` | Output directory path for the temporary compiled binary file. | `./bin` |
| `extra` | `-e` | Empty | Extra build options passed to the underlying `go build` command. | `"-tags=dev"` |
| `args` | `-a` | Empty | Custom command-line arguments passed to the started binary process. | `"server -p 8080"` |
| `watchPaths` | `-w` | `.` (current directory) | **Existing directory paths** to watch for `.go` changes. Multiple paths are separated by `,` on the CLI or configured as a YAML list in config files. **Specifying this option replaces the default `.` root watch path**. | `internal,api` |
| `ignorePatterns` | `-i` | `node_modules, vendor, .*, _*` | Custom `glob` patterns for **directory names** to ignore when watching, separated by `,` on the CLI or configured as a YAML list. Supports `filepath.Match` syntax (`*`, `?`, `[abc]`, `[a-z]`, `[^abc]`/`[!abc]`). **Matches directory base names only, not full paths (must not contain `/`)**. | `".git,node_modules,tmp"` |

:::warning Important Notes on `watchPaths` and `ignorePatterns`
- **`watchPaths` must be existing directory paths—wildcards are not supported**: Internally, `gf run` resolves each watch root via `gfile.RealPath`. Passing glob patterns such as `api/*.go` or `manifest/config/*.yaml` prints `watch path 'api/*.go' not found, skipping` and skips them; if no valid directories remain, it falls back to watching `.`.
- **`watchPaths` replaces the default `.` root**: When omitted, `gf run` watches `.`. Once `-w internal,api` is specified, only `internal` and `api` (and their non-ignored subdirectories) are watched, instead of the entire current directory.
- **`ignorePatterns` overrides the default ignore list**: Specifying custom `-i`/`ignorePatterns` replaces `node_modules, vendor, .*, _*`. Be sure to include any default directory patterns you still want excluded (for example, `-i ".git,node_modules,vendor,.*,tmp"`).
:::

### Configuration File Example

`gf run` supports configuring parameters under the `gfcli.run` node in `hack/config.yaml`:

```yaml
gfcli:
  run:
    path: "./bin"
    extra: ""
    args: "server -p 8080"
    watchPaths:
      - internal
      - api
    ignorePatterns:
      - node_modules
      - vendor
      - ".*"
      - "_*"
      - tmp
```

## Usage Examples

### Basic Usage

Run the entry file directly to monitor `.go` file changes in the current working directory:

```text
$ gf run main.go
watching 3 paths
build: main.go
go build -o main  main.go
main 
build running pid: 40954
2026-01-15 10:20:32.410 [INFO] pid[40954]: http server started listening on [:8000]
...
watched file changes: "/path/to/my-app/internal/controller/hello/hello_v1_hello.go": WRITE
build: main.go
go build -o main  main.go
main 
build running pid: 41208
2026-01-15 10:21:06.485 [INFO] pid[41208]: http server started listening on [:8000]
```

### Passing Application Arguments and Build Options

In `GoFrame v2`, pass custom startup arguments for your application via `-a`/`--args`, and pass extra `go build` flags via `-e`/`--extra`:

```bash
# Pass custom startup arguments to your application
gf run main.go --args "server -p 8080"

# Specify runtime GoFrame options such as the configuration file
gf run main.go -a "--gf.gcfg.file=config.dev.yaml"

# Pass extra build tags or flags to the underlying go build command
gf run main.go -e "-tags=dev -race"
```

### Customizing Watched Directories and Ignore Patterns

For large repositories containing static assets or temporary directories, narrow the watch scope with `-w` and `-i` to reduce file descriptor usage:

```bash
# Watch only .go file changes inside internal and api
gf run main.go -w internal,api

# Customize ignored directory names (remember to include .git, node_modules, etc.)
gf run main.go -i ".git,node_modules,vendor,.*,tmp,dist"
```

## Common Issues

### `too many open files` on macOS

If the watched tree contains many subdirectories on `macOS`, you may hit the open file descriptor limit. Recommended workarounds:

1. Use `-w` (such as `gf run main.go -w internal,api`) to watch only Go source directories, or use `-i` to exclude large output directories (such as `dist`, `web`, `tmp`).
2. Increase the system file descriptor limit with `ulimit -n`. See [too many open files on macOS](https://github.com/fsnotify/fsnotify/issues/129) for details.
