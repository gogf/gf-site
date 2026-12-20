---
title: "Resource Packing"
url: "https://goframe.org/en/docs/cli/pack"
markdown_url: "https://goframe.org/en/docs/cli/pack.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Development Tools"
category: "Development Tools"
published: "2024-11-24"
updated: "2026-12-18"
description: "Guide to the gf pack CLI command in GoFrame for packing any files or directories (such as static assets, templates, and config files) into binary resource files or Go source files for single-binary distribution. Covers all arguments and options, the actual .go auto-package-name packing behavior, hack/config.yaml configuration under gfcli.pack (added in v2.8), and skipping non-empty file overwrite prompts with the global -y flag."
keywords: ["GoFrame", "GoFrame framework", "resource packing", "CLI tool", "gf pack", "resource files", "Go source files", "binary resource files", "file packaging", "command line tools", "source code management", "gfcli.pack", "hack/config.yaml", "keepPath", "prefix", "gres"]
---

# Resource Packing

## Usage

```text
$ gf pack -h
USAGE
    gf pack SRC DST

ARGUMENT
    SRC    source path for packing, which can be multiple source paths.
    DST    destination file path for packed file. if extension of the filename is ".go" and "-n" option is given,
           it enables packing SRC to go file, or else it packs SRC into a binary file.

OPTION
    -n, --name       package name for output go file, it's set as its directory name if no name passed
    -p, --prefix     prefix for each file packed into the resource file
    -k, --keepPath   keep the source path from system to resource file, usually for relative path
    -h, --help       more information about this command

EXAMPLE
    gf pack public data.bin
    gf pack public,template data.bin
    gf pack public,template packed/data.go
    gf pack public,template,config packed/data.go
    gf pack public,template,config packed/data.go -n=packed -p=/var/www/my-app
    gf pack /var/www/public packed/data.go -n=packed
```

This command packs arbitrary files or directories into a binary resource file or a `Go` source file so they can be distributed together with the compiled executable. In addition, the [Cross-Compiling](https://goframe.org/en/docs/cli/build) (`gf build`) command supports packing and building in a single step. For full details on resource management, see [Resource](https://goframe.org/en/docs/core/gres).

### Arguments and Options

| Name | Type / Short Flag | Default | Description |
| --- | --- | --- | --- |
| `SRC` | Positional argument (required) | None | Source file or directory path(s) to pack. Multiple paths can be separated by commas `,`, e.g., `public,template,config`. |
| `DST` | Positional argument (required) | None | Destination file path for the packed output (cannot be an existing directory). |
| `name` | `-n`, `--name` | Empty (auto-inferred from parent directory for `.go` files) | Package name for the generated `Go` source file. When explicitly passed, output is always packed as a `Go` file; when omitted and `DST` has a `.go` extension, the parent directory name of `DST` is automatically used. |
| `prefix` | `-p`, `--prefix` | Empty | Path prefix prepended to each file stored inside the packed resource. |
| `keepPath` | `-k`, `--keepPath` | `false` | Preserve the source relative path from the filesystem inside the packed resource. |
| Global `-y` | `-y` | `false` | When `DST` already exists and is non-empty, `gf pack` prompts before overwriting. Pass the global `-y` flag (or set `GF_CLI_ALL_YES=1`) to skip the confirmation prompt. |

:::note Rules for Packing into a `Go` Source File and Overwrite Prompts
1. **`.go` file packing behavior**: Although the brief text in `gf pack -h` states that packing to a `Go` file occurs when `DST` ends with `.go` *and* `-n` is given, the actual implementation behaves as follows: **whenever `DST` has the `.go` extension, omitting `-n`/`--name` automatically uses the parent directory name of `DST` as the `Go` package name and packs `SRC` into a `Go` source file** (for example, `gf pack public,template packed/data.go` generates a `Go` file with `package packed`). Explicitly providing `-n`/`--name` also always packs into a `Go` source file. Only when `DST` does not end with `.go` and `-n`/`--name` is omitted does `gf pack` produce a binary resource file (such as `data.bin`).
2. **Non-empty destination prompt**: If `DST` already exists and is non-empty, `gf pack` asks `path '...' is not empty, files might be overwrote, continue? [y/n]:`. In `CI/CD` pipelines or automated scripts, pass the global `-y` flag to bypass this prompt.
:::

## Configuration File Support

:::tip
Starting from `v2.8`, `gf pack` supports configuring default option values under the `gfcli.pack` node in `hack/config.yaml`.
:::

Example configuration:

```yaml
gfcli:
  pack:
    name:     "packed"
    prefix:   "/var/www/my-app"
    keepPath: false
```

Command-line flags take precedence over configuration values: whenever `name`, `prefix`, or `keepPath` is omitted on the command line, `gf pack` reads it from `gfcli.pack`. Note that `SRC` and `DST` are required positional arguments and must still be provided on the command line when invoking `gf pack SRC DST`.

## Examples

### Pack into a `Go` Source File (Auto Package Name)

When `DST` ends with `.go` and `-n` is omitted, the parent directory name `packed` is automatically used as the package name:

```text
$ gf pack public,template packed/data.go
done!
$ ll packed
total 184
-rw-r--r--  1 john  staff    89K Dec 31 00:44 data.go
```

### Pack into a Binary Resource File

When `DST` does not have a `.go` extension and `-n` is omitted, a binary resource file is generated:

```bash
gf pack public,template data.bin
```

### Custom Package Name, Path Prefix, and Non-Interactive Overwrite

```bash
# Specify Go package name and resource prefix, and pass global -y to skip overwrite confirmation
gf pack public,template,config packed/data.go -n=packed -p=/var/www/my-app -y
```

## Further Reading

- [Resource - Best Practices](https://goframe.org/en/docs/core/gres-practice)
- [Cross-Compiling](https://goframe.org/en/docs/cli/build)
