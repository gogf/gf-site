---
title: "Template Parsing"
url: "https://goframe.org/en/docs/cli/tpl"
markdown_url: "https://goframe.org/en/docs/cli/tpl.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Development Tools"
category: "Development Tools"
published: "2026-12-18"
updated: "2026-12-18"
description: "The gf tpl command provided by the GoFrame CLI is powered by the built-in gview template engine, enabling multi-format variable rendering for single template files or entire template directories. With gf tpl parse, developers can load variables from JSON, XML, YAML, TOML, or INI files and folders, configure file patterns, recursion, custom delimiters, output paths, or in-place replacement, and manage options via gfcli.tpl.parse in hack/config.yaml."
keywords: ["GoFrame", "GoFrame framework", "gf tpl", "gf tpl parse", "template parsing", "template engine", "gview", "CLI tool", "code generation", "configuration file", "hack/config.yaml", "JSON", "YAML", "TOML", "XML", "INI", "delimiters"]
---

# Template Parsing

## Overview

The `gf tpl` command parses and builds template files using `GoFrame`'s built-in `gview` template engine. It can render either a **single template file** or an **entire template directory** with multi-format variable sources (`JSON`, `XML`, `YAML`, `TOML`, `INI`), making it well-suited for generating configuration files, deployment manifests (such as `Kubernetes YAML` or `Dockerfile`), multi-environment configs, and reusable boilerplate templates.

For details on `gview` template syntax and built-in template functions, refer to the [Template Engine](https://goframe.org/en/docs/core/gview) section.

## Usage

Check the top-level command and subcommand help:

```text
$ gf tpl -h
USAGE
    gf tpl COMMAND [OPTION]

COMMAND
    parse    parse either template file or folder with multiple types of values

OPTION
    -h, --help   more information about this command

DESCRIPTION
    The "tpl" command is used for template parsing and building purpose.
    It can parse either template file or folder with multiple types of values support,
    like json/xml/yaml/toml/ini.
```

Check detailed options and examples for `gf tpl parse`:

```text
$ gf tpl parse -h
USAGE
    gf tpl parse [OPTION]

OPTION
    -p, --path         template file or folder path
    -n, --pattern      template file pattern when path is a folder, default is:*
    -c, --recursive    recursively parsing files if path is folder, default is:true
    -v, --values       template values file/folder, support file types like: json/xml/yaml/toml/ini
    -o, --output       output file/folder path
    -d, --delimiters   delimiters for template content parsing, default is:{{,}}
    -r, --replace      replace original files
    -h, --help         more information about this command

EXAMPLE
    gf tpl parse -p ./template -v values.json -r
    gf tpl parse -p ./template -v values.json -n *.tpl -r
    gf tpl parse -p ./template -v values.json -d '${{,}}' -r
    gf tpl parse -p ./template -v values.json -o ./template.parsed
```

## Options

`gf tpl parse` supports all of the following command-line options:

| Option | Short | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `--path` | `-p` | Yes | None | Path to the template file or template directory. Returns an error if the path does not exist. |
| `--pattern` | `-n` | No | `*` | File matching pattern when `--path` is a directory (supports multiple comma-separated patterns), such as `*.tpl` or `*.yaml,*.yml`. |
| `--recursive` | `-c` | No | `true` | Whether to recursively scan and parse subdirectories when `--path` is a directory. Pass `-c=false` or `--recursive=false` to disable recursion. |
| `--values` | `-v` | Yes | None | Path to a template values file or directory. Supports `*.json`, `*.xml`, `*.yaml`, `*.yml`, `*.toml`, and `*.ini`. |
| `--output` | `-o` | No | Empty | Destination file path (in single-file mode) or output directory path (in directory mode, preserving relative directory structure). |
| `--delimiters` | `-d` | No | `{{,}}` | Left and right delimiters for template parsing, separated by a comma `,`, for example `${{,}}` or `<%,%>`. |
| `--replace` | `-r` | No | `false` | Replace the original template files in place (boolean flag; passing `-r` enables it). |

:::warning Precautions
1. **`--output` and `--replace` cannot both be empty**: If neither `--output` nor `--replace` is provided, the command exits with an error (`parameter output and replace should not be both empty`). If both are supplied, `--output` takes precedence and the original files are not overwritten.
2. **Values cannot be empty**: If loading `--values` yields an empty value map, the command fails with an error.
3. **Delimiter format validation**: After splitting `--delimiters` by `,` and trimming whitespace, there must be exactly `2` elements (left and right delimiter); otherwise, an `invalid delimiters` error is returned.
:::

## Value Loading Rules

The `--values` option accepts either a single values file or a directory containing multiple values files:

- **Single-file mode**: Uses `gjson.Load` to automatically detect the format (`JSON`, `XML`, `YAML`, `TOML`, `INI`) and load it into a template value map (`g.Map`).
- **Directory mode**: Recursively scans the directory for all files matching `*.json,*.xml,*.yaml,*.yml,*.toml,*.ini`, parses each file, and merges them into a single map via `gutil.MapMerge`, making it easy to organize variables across multiple modular files.

## Configuration File Support

:::tip
Starting from `GoFrame v2.8`, `gf tpl parse` supports reading options from the configuration file under the `gfcli.tpl.parse` node.
:::

Like other `gf` commands, `gf tpl parse` prioritizes command-line flags and falls back to `hack/config.yaml` (or the framework's default configuration search path) for unspecified options. See [CLI Tool](https://goframe.org/en/docs/cli) and [Configuration](https://goframe.org/en/docs/core/gcfg) for details on configuration resolution.

Example `gfcli.tpl.parse` configuration in `hack/config.yaml`:

```yaml
gfcli:
  tpl:
    parse:
      path:       "./manifest/template"
      pattern:    "*.yaml,*.tpl"
      recursive:  true
      values:     "./manifest/values"
      output:     "./manifest/deploy"
      delimiters: "${{,}}"
      replace:    false
```

Once configured, run the command directly from the project root:

```bash
gf tpl parse
```

You can also override individual options on the command line while keeping the rest from the config file, such as switching the values file:

```bash
gf tpl parse -v ./manifest/values.prod.yaml
```

## Examples

### Example 1: Render a Single Template File to an Output Path

Given a template file `deploy.yaml.tpl`:

```yaml
apiVersion: apps/v1
kind: Deployment
metadata:
  name: {{.app.name}}
  namespace: {{.app.namespace}}
spec:
  replicas: {{.app.replicas}}
  template:
    spec:
      containers:
        - name: {{.app.name}}
          image: {{.app.image}}:{{.app.tag}}
```

And a `YAML` values file `values.yaml`:

```yaml
app:
  name: "order-service"
  namespace: "prod"
  replicas: 3
  image: "registry.example.com/team/order-service"
  tag: "v2.10.6"
```

Run the parse command:

```bash
gf tpl parse -p ./deploy.yaml.tpl -v ./values.yaml -o ./deploy.yaml
```

Sample output:

```text
parse file "/path/to/deploy.yaml.tpl" to "./deploy.yaml"
done!
```

### Example 2: Batch Directory Rendering with Custom Delimiters

When template files themselves contain `{{ ... }}` syntax (such as `Helm Charts`, `GitHub Actions` workflows, or `Go` templates), use `-d` to specify alternative delimiters and avoid conflicts:

```bash
# Parse only *.tpl files under ./template using ${{ and }} as delimiters, writing output to ./dist
gf tpl parse -p ./template -n "*.tpl" -v ./values -d '${{,}}' -o ./dist

# Parse only top-level files in ./template (disable recursion) and replace originals in place
gf tpl parse -p ./template -c=false -v ./values.json -r
```

:::tip Tip
In `Unix`/`macOS` shells, wrap `-d` values containing `$` (such as `${{,}}`) in **single quotes** (`-d '${{,}}'`) to prevent premature shell variable expansion.
:::

## Related Documentation

- [CLI Tool](https://goframe.org/en/docs/cli)
- [Template Engine](https://goframe.org/en/docs/core/gview)
- [Configuration](https://goframe.org/en/docs/core/gcfg)
