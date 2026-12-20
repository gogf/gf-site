---
title: "I18N - Configuration"
url: "https://goframe.org/en/docs/core/gi18n-config"
markdown_url: "https://goframe.org/en/docs/core/gi18n-config.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Core Components"
category: "Core Components / I18N"
published: "2024-11-24"
updated: "2026-12-18"
description: "Detailed guide to configuring GoFrame's gi18n internationalization component, covering all supported file formats and v2.10.1 extension-based automatic decoding, default directory search priority (manifest/i18n, manifest/config/i18n, i18n), single-file and subdirectory storage layouts, the Options struct, SetPath/SetLanguage/SetDelimiters methods, gres resource manager support, and local file hot reload."
keywords: ["I18N", "Internationalization", "Configuration", "GoFrame Framework", "gi18n", "Options", "File Formats", "Extension Auto Detection", "Default Search Paths", "manifest/config/i18n", "Directory Structure", "Resource Manager", "gres", "Hot Reload", "gfsnotify", "SetPath", "SetLanguage", "SetDelimiters"]
---

# I18N - Configuration

As one of the core components of the framework, following `GoFrame`'s convenience-first design philosophy, configuration management for the `I18N` internationalization component is straightforward and works out of the box while still offering flexible customization options.

## File Formats

The `gi18n` internationalization component relies on `gjson` under the hood to load and decode translation files, supporting all data types recognized by `gjson.IsValidDataType` — **6 format families across 8 file extensions**:

- `toml`
- `yaml` / `yml`
- `json` / `js`
- `xml`
- `ini`
- `properties`

For more details on format parsing, please refer to [Configuration](https://goframe.org/en/docs/core/gcfg). As with the configuration module, the framework recommends using `toml` or `yaml`.

### Automatic Decoding by File Extension (`v2.10.1+`)

Starting from `v2.10.1` (`#4662`), `gi18n` prioritizes decoding language files **based on their file extension** for both **local filesystem files** (via `gjson.LoadPath`) and **`gres` resource files** (via `gjson.LoadWithOptions` with `gjson.Options{Type: gfile.ExtName(name)}`). Only when a file has no extension information does it fall back to content-based format auto-detection.

This prevents false format detection that could occur in earlier versions when `gres` files were guessed solely from their content—for example, when a `toml` translation key or value contained a semicolon (`;`) and was mistakenly treated as an `ini` comment, causing decoding to fail.

:::tip
When scanning a directory, `gi18n` matches files with `*.*` and decodes them according to their extensions. Keep only valid language files with supported extensions inside the i18n directory (avoid placing unrelated files such as `.md` or `.txt` there). If an unsupported or malformed file is encountered, `gi18n` logs an internal error and skips it without blocking other valid language files.
:::

## Reading Path

When `gi18n.New()` is called with no arguments (including the default initialization of `g.I18n()` and `gi18n.Instance()`), `gi18n` automatically searches for the i18n storage directory in the following **priority order**:

1. `manifest/i18n`
2. `manifest/config/i18n`
3. `i18n`

For each candidate folder, `gi18n` **checks the `gres` resource manager first**, and if not found, searches the local filesystem via `gfile.Search` (including the project source root and current `PWD` working directory). The first matching directory is used as the i18n storage path.

Developers can also explicitly configure a custom directory path via `gi18n.Options{Path: "..."}` or the `SetPath` method.

## File Storage

Inside the `i18n` directory, you can either place individual files named after each language (such as `en.toml`, `ja.toml`, `zh-CN.toml`) or create one subdirectory per language containing multiple modular translation files (such as `en/editor.toml`, `en/user.toml`, `zh-CN/editor.toml`, `zh-CN/user.toml`). `gi18n` automatically recognizes and merges them:

- **Single-File Mode**: For files located directly in the root i18n directory, the filename without its extension is used as the language name (e.g., `zh-CN.toml` maps to language `zh-CN`).
- **Subdirectory Mode**: For files inside a language subdirectory, the first-level subdirectory name is used as the language name, and all files inside are merged into that language's dictionary (e.g., `zh-CN/user.toml` and `zh-CN/order.yaml` both merge into `zh-CN`).

:::tip
Language file and directory names are defined and maintained by developers and must match the language identifiers passed to `SetLanguage` or `WithLanguage`. It is recommended to follow standardized regional language codes; see [https://en.wikipedia.org/wiki/ISO\_639-1](https://en.wikipedia.org/wiki/ISO_639-1).
:::

For example, all of the following `i18n` directory structures and mixed formats are supported:

**Distinguish different languages through separate `i18n` files**

```text
└── i18n
    ├── en.toml
    ├── ja.toml
    ├── ru.toml
    ├── zh-CN.toml
    └── zh-TW.toml
```

**Distinguish different languages through subdirectories**

```text
└── i18n
    ├── en
    │   ├── hello.toml
    │   └── world.toml
    ├── ja
    │   ├── hello.yaml
    │   └── world.yaml
    ├── ru
    │   ├── hello.ini
    │   └── world.ini
    ├── zh-CN
    │   ├── hello.json
    │   └── world.json
    └── zh-TW
        ├── hello.xml
        └── world.xml
```

**Different languages using different file formats**

```text
└── i18n
    ├── en.toml
    ├── ja.yaml
    ├── ru.ini
    ├── zh-CN.json
    └── zh-TW.xml
```

## `Options` and Configuration Methods

### `Options` Struct

When creating an independent `Manager` instance via `gi18n.New(options ...Options)`, you can pass a `gi18n.Options` struct to customize its configuration:

```go
type Options struct {
	Path       string         // I18n files storage path.
	Language   string         // Default local language.
	Delimiters []string       // Delimiters for variable parsing.
	Resource   *gres.Resource // Resource for i18n files.
}
```

Field reference and default values:

| Field | Type | Default | Description |
| --- | --- | --- | --- |
| `Path` | `string` | Auto-searches `manifest/i18n` -> `manifest/config/i18n` -> `i18n` | Storage directory path for i18n files (supports both `gres` paths and local filesystem paths). Note: default folder auto-search only runs when `gi18n.New()` is called without arguments; if an explicit `Options{}` is passed with an empty `Path`, no default search is performed and `SetPath` must be called later |
| `Language` | `string` | `"en"` | Default translation language used by the `Manager` |
| `Delimiters` | `[]string` | `[]string{"{#", "}"}` | Left and right delimiters used to wrap translation keys in template strings (must have length 2) |
| `Resource` | `*gres.Resource` | `gres.Instance()` | Custom resource manager instance used to locate and load packed i18n files |

Example usage:

```go
package main

import (
	"context"
	"fmt"

	"github.com/gogf/gf/v2/i18n/gi18n"
)

func main() {
	i18n := gi18n.New(gi18n.Options{
		Path:       "manifest/i18n",
		Language:   "zh-CN",
		Delimiters: []string{"${", "}"},
	})
	fmt.Println(i18n.T(context.Background(), "${hello} ${world}"))
}
```

### Configuration Methods

In addition to initializing via `Options` in `gi18n.New`, `gi18n.Manager` (and package-level shortcuts operating on the default singleton) provide the following configuration methods:

```go
// Set the directory path storing i18n files (supports gres and local paths).
// Returns an error if the path does not exist, and resets the internal cache on success.
func (m *Manager) SetPath(path string) error
func SetPath(path string) error

// Set the default translation language for the Manager.
func (m *Manager) SetLanguage(language string)
func SetLanguage(language string)

// Set custom left and right delimiters for template variable parsing.
func (m *Manager) SetDelimiters(left, right string)
func SetDelimiters(left, right string)
```

:::warning
Configuration methods such as `SetPath`, `SetLanguage`, and `SetDelimiters` are **not concurrency-safe**. Call them only during application startup/initialization and never mutate them concurrently at runtime. To switch languages dynamically per request, use the concurrency-safe `gi18n.WithLanguage(ctx, language)`.
:::

## Resource Manager

`gi18n` supports the resource manager by default (for details, refer to [Resource](https://goframe.org/en/docs/core/gres)). By default, it searches `manifest/i18n`, `manifest/config/i18n`, and `i18n` inside `gres.Instance()` (or the custom resource instance set in `Options.Resource`), or the custom directory path configured via `Options.Path` / `SetPath`.

When checking any candidate path, the `gres` resource manager takes precedence over the local filesystem.

## Local File Hot Reload

When loading translation files from the local filesystem, `gi18n` uses **lazy initialization + automatic hot reload**:

1. Translation files are loaded and cached in memory upon the first translation or lookup call (such as `T`, `Tf`, or `GetContent`).
2. After loading, `Manager` automatically registers a directory watcher on `options.Path` via `gfsnotify.Add`.
3. Whenever any language file in the directory is modified, added, or removed, the watcher callback clears the in-memory translation cache (`reset()`), and the next translation call lazily rescans and reloads the updated files without restarting the application.

:::note
Automatic file hot reload applies only to local filesystem paths. Files loaded from `gres` are statically embedded at compile time and do not register filesystem watchers.
:::
