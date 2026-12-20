---
title: "Template Engine - Configuration"
url: "https://goframe.org/en/docs/core/gview-config"
markdown_url: "https://goframe.org/en/docs/core/gview-config.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Core Components"
category: "Core Components / Template Engine"
published: "2024-11-24"
updated: "2026-12-18"
description: "A detailed guide to configuring the GoFrame gview template engine, covering the Config struct and DefaultConfig function, single and multi-instance configuration files, SetConfig and SetConfigWithMap (including automatic single-directory path key compatibility), a complete summary of View configuration methods such as SetDefaultFile, GetDefaultFile, ClearAssigns, and SetI18n, and delimiter troubleshooting tips."
keywords: ["GoFrame", "GoFrame Framework", "Template Engine", "Configuration Management", "View Component", "Template Configuration", "gview", "Config", "DefaultConfig", "SetConfig", "SetConfigWithMap", "SetDefaultFile", "ClearAssigns", "SetI18n", "XSS Encoding", "Singleton Object"]
---

# Template Engine - Configuration

The view component is one of the core components of the `GoFrame` framework, supporting flexible configuration management via configuration structs, configuration files, and programmatic setter methods.

## Configuration Object

The `gview.Config` struct and `DefaultConfig` helper are defined as follows (source: `os/gview/gview_config.go`):

```go
// Config is the configuration object for template engine.
type Config struct {
	Paths       []string       `json:"paths"`       // Searching array for path, NOT concurrent-safe for performance purpose.
	Data        map[string]any `json:"data"`        // Global template variables including configuration.
	DefaultFile string         `json:"defaultFile"` // Default template file for parsing.
	Delimiters  []string       `json:"delimiters"`  // Custom template delimiters.
	AutoEncode  bool           `json:"autoEncode"`  // Automatically encodes and provides safe html output, which is good for avoiding XSS.
	I18nManager *gi18n.Manager `json:"-"`           // I18n manager for the view.
}

// DefaultConfig creates and returns a configuration object with default configurations.
func DefaultConfig() Config
```

Field descriptions:

| Field | Type | Default | Description |
| --- | --- | --- | --- |
| `Paths` | `[]string` | Working directory, etc. | Template search directory paths (absolute paths recommended); not concurrent-safe—configure at startup |
| `Data` | `map[string]any` | `nil` | Global template variables accessible in all templates parsed by this view object |
| `DefaultFile` | `string` | `"index.html"` | Default template file name used by `ParseDefault` |
| `Delimiters` | `[]string` | `["{{", "}}"]` (initialized by `gview.New`) | Left and right template delimiters (slice of length 2); `DefaultConfig()` initializes an empty slice of length 2 |
| `AutoEncode` | `bool` | `false` | Enables automatic HTML escaping (`html/template`) to help prevent XSS |
| `I18nManager` | `*gi18n.Manager` | `gi18n.Instance()` | I18n manager bound to the view object; excluded from JSON/config unmarshaling (`json:"-"`) |

API documentation: [https://pkg.go.dev/github.com/gogf/gf/v2/os/gview#Config](https://pkg.go.dev/github.com/gogf/gf/v2/os/gview#Config)

## Configuration File

The view component integrates natively with GoFrame's configuration module. When calling `g.View(name)` to obtain a `View` singleton, it automatically loads configuration from the default config manager: it first looks up `viewer.<name>`, and falls back to `viewer` if that key does not exist.

Complete configuration items (using `TOML` as an example, keys are case-insensitive):

```toml
[viewer]
    Paths       = ["/var/www/template"] # Template search directory paths; absolute paths recommended. Defaults to working directory
    DefaultFile = "index.html"          # Default template file for parsing. Defaults to "index.html"
    Delimiters  = ["${", "}"]           # Template variable delimiters. Defaults to ["{{", "}}"]
    AutoEncode  = false                 # Whether to enable automatic HTML encoding for XSS prevention. Defaults to false
    [viewer.Data]                       # Custom global key-value pairs directly accessible in templates
        Key1 = "Value1"
        Key2 = "Value2"
```

### Example 1: Default Configuration

```toml
[viewer]
    paths       = ["template", "/var/www/template"]
    defaultFile = "index.html"
    delimiters  = ["${", "}"]
    [viewer.data]
        name    = "gf"
        version = "2.10.6"
```

Calling `g.View()` automatically loads and applies this configuration to the default singleton instance.

### Example 2: Multiple View Configurations

Configuration example for multiple `View` instances:

```toml
[viewer]
    paths       = ["template", "/var/www/template"]
    defaultFile = "index.html"
    delimiters  = ["${", "}"]
    [viewer.data]
        name    = "gf"
        version = "2.10.6"
    [viewer.view1]
        defaultFile = "layout.html"
        delimiters  = ["${", "}"]
    [viewer.view2]
        defaultFile = "main.html"
        delimiters  = ["#{", "}"]
```

You can retrieve each configured `View` singleton by name:

```go
// Uses viewer.view1 configuration
v1 := g.View("view1")
// Uses viewer.view2 configuration
v2 := g.View("view2")
// Falls back to default viewer configuration
v3 := g.View("none")
// Uses default viewer configuration
v4 := g.View()
```

## Configuration Methods

API documentation: [https://pkg.go.dev/github.com/gogf/gf/v2/os/gview](https://pkg.go.dev/github.com/gogf/gf/v2/os/gview)

Summary of configuration methods provided by `*gview.View`:

| Method Signature | Description |
| --- | --- |
| `SetConfig(config Config) error` | Applies a `gview.Config` struct and clears the template cache |
| `SetConfigWithMap(m map[string]any) error` | Applies configuration from a map (case-insensitive keys, with single-directory `path` compatibility) |
| `SetPath(path string) error` | Sets the template search path (replaces all previously configured search paths) |
| `AddPath(path string) error` | Appends a template search path (supports filesystem paths and `gres` resource manager paths) |
| `SetDefaultFile(file string)` | Sets the default template file name |
| `GetDefaultFile() string` | Returns the current default template file name |
| `SetDelimiters(left, right string)` | Sets custom left and right template delimiters |
| `SetAutoEncode(enable bool)` | Enables or disables automatic HTML escaping (XSS protection) |
| `Assign(key string, value any)` | Binds a single global template variable (not concurrent-safe) |
| `Assigns(data Params)` | Batch-binds multiple global template variables (not concurrent-safe) |
| `ClearAssigns()` | Clears all global template variable assignments on the view object |
| `BindFunc(name string, function any)` | Binds a single custom global template function (not concurrent-safe) |
| `BindFuncMap(funcMap FuncMap)` | Batch-binds custom global template functions (not concurrent-safe) |
| `SetI18n(manager *gi18n.Manager)` | Binds a custom `*gi18n.Manager` instance to the view engine |

:::warning Concurrency Safety
All configuration methods (`SetConfig`, `SetConfigWithMap`, `Assign`, `Assigns`, `ClearAssigns`, `BindFunc`, `BindFuncMap`, `SetI18n`, etc.) should be called during startup initialization before rendering templates, to avoid concurrent data races at runtime.
:::

### `SetConfigWithMap` Method

You can use `SetConfigWithMap` to set or override specific `View` options using key-value pairs while keeping default values for unspecified items. Keys match the field names of `Config` case-insensitively and ignore separators such as `-`, `_`, and spaces; see [Type Conversion - Struct](https://goframe.org/en/docs/core/gconv-struct) for full matching rules.

:::tip Automatic Compatibility for Single-Directory Key `path`
For convenient single-directory setups, `SetConfigWithMap` automatically supports the singular key `"path"` (case-insensitive) when `"paths"` is not provided:
- If `"path"` is a `string`, it is converted to `Paths: []string{path}`;
- If `"path"` is a `[]string`, it is mapped directly to `Paths`.
:::

Example:

```go
package main

import (
	"context"
	"fmt"

	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/os/gview"
)

func main() {
	view := gview.New()
	err := view.SetConfigWithMap(g.Map{
		"Path":        ".", // Single-directory shorthand, equivalent to "Paths": []string{"."}
		"DefaultFile": "index.html",
		"Delimiters":  []string{"${", "}"},
		"Data": g.Map{
			"name":    "gf",
			"version": "2.10.6",
		},
	})
	if err != nil {
		panic(err)
	}
	result, err := view.ParseContent(context.TODO(), "hello ${.name}, version: ${.version}")
	if err != nil {
		panic(err)
	}
	fmt.Println(result)
}
```

After execution, the output is:

```
hello gf, version: 2.10.6
```

Here `DefaultFile` specifies the default template file; the key can also be written as `defaultFile`, `default-File`, `default_file`, or `default file`, and the same rule applies to other fields.

## Notes

If your template does not appear to be parsed and raw template tags are rendered literally on the page, check whether custom `delimiters` were configured. A common mistake is setting `delimiters` to `["${", "}"]` in configuration while still writing `["{{", "}}"]` tags inside the template files.
