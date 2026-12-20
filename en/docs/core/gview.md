---
title: "Template Engine"
url: "https://goframe.org/en/docs/core/gview"
markdown_url: "https://goframe.org/en/docs/core/gview.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Core Components"
category: "Core Components / Template Engine"
published: "2024-11-24"
updated: "2026-12-18"
description: "Comprehensive overview of the GoFrame gview template engine and general view management. Covers singleton retrieval via gview.Instance and g.View, creating standalone instances with gview.New, parsing templates via Parse, ParseDefault, ParseContent, ParseWithOptions, and package-level gview.ParseContent, default multi-directory search rules including template and resource/template subdirectories and gres integration, configuring GF_GVIEW_PATH and GF_GVIEW_ERRORPRINT, and automatic cache refresh."
keywords: ["GoFrame", "GoFrame Framework", "Template Engine", "gview", "gview.Instance", "gview.New", "Parse", "ParseDefault", "ParseContent", "ParseWithOptions", "SetPath", "AddPath", "SetDelimiters", "GF_GVIEW_PATH", "GF_GVIEW_ERRORPRINT", "Template Directory", "Cache Mechanism", "Auto-detect Updates"]
---

# Template Engine

## Features of the Template Engine

1. Simple, easy to use, and powerful;
2. Supports multi-directory template searching and native `gres` resource manager integration;
3. Supports `layout` template design;
4. Supports singleton management for template view objects;
5. Natively integrated with the configuration management module;
6. Uses a two-level caching design underneath for high performance;
7. Provides extended template tags along with rich built-in variables and functions;
8. Automatically watches and refreshes template cache upon file modification for a smooth development experience;
9. `define` / `template` tags support cross-template invocation across files and subdirectories within the same template folder;
10. `include` tag supports including template files from arbitrary paths.

## General View Management

General view management uses the native `gview` template engine to load, parse, and render templates. You can retrieve a named view singleton via `gview.Instance(name ...string)` or obtain the configured singleton via the global object manager `g.View(name ...string)`.

**API Documentation**:

[https://pkg.go.dev/github.com/gogf/gf/v2/os/gview](https://pkg.go.dev/github.com/gogf/gf/v2/os/gview)

**Core Methods Overview**:

1. `gview.Instance(name ...string) *View` / `g.View(name ...string) *gview.View`: Returns the singleton template engine object for the given instance name (defaults to `"default"`);
2. `gview.New(path ...string) *View`: Creates a new standalone template engine object (not managed as a singleton), optionally specifying an initial template directory `path`;
3. `SetPath` / `AddPath`: Sets or appends template search directories on the view object. `SetPath` replaces all existing search paths, while `AddPath` appends a path and is recommended for multi-directory setups;
4. `Assign` / `Assigns`: Binds global template variables available to all templates parsed by this view object;
5. `BindFunc` / `BindFuncMap`: Registers custom global template functions on this view object; see [Template Funcs - Custom](https://goframe.org/en/docs/core/gview-funcs-custom) for details;
6. Template parsing methods (these accept optional per-call template variables `params ...Params` only — custom template functions must be registered beforehand with `BindFunc` / `BindFuncMap`):
   - `Parse(ctx context.Context, file string, params ...Params) (string, error)`: Parses the specified template file;
   - `ParseDefault(ctx context.Context, params ...Params) (string, error)`: Parses the configured default template file (`DefaultFile`, defaulting to `index.html`);
   - `ParseContent(ctx context.Context, content string, params ...Params) (string, error)`: Parses a raw template content string directly (also available as package-level function `gview.ParseContent(ctx, content, params...)` using the default view object);
   - `ParseWithOptions(ctx context.Context, opts Options) (string, error)`: Fine-grained template parsing configured via `gview.Options` (note: the older `Option` alias and `ParseOption` method are marked `Deprecated` — use `Options` and `ParseWithOptions` instead):

```go
type Options struct {
    File    string // Template file path (absolute or relative to search paths).
    Content string // Template content; if non-empty, `File` is ignored.
    Orphan  bool   // If true, parses only the single `File` without recursively parsing sibling files in its folder.
    Params  Params // Template variables map for this parse call.
}
```

7. `SetDelimiters(left, right string)`: Configures custom template delimiters, defaulting to `{{` and `}}` (useful to avoid conflicts with frontend frameworks like `Vue`).

:::warning
Note: In `GoFrame v2`, all template parsing methods take `context.Context` as their first parameter.
:::

### Example 1: Parsing a Template File

`index.tpl`

```html
id:{{.id}}, name:{{.name}}
```

`main.go`

```go
package main

import (
    "github.com/gogf/gf/v2/frame/g"
    "github.com/gogf/gf/v2/net/ghttp"
)

func main() {
    s := g.Server()
    s.BindHandler("/template", func(r *ghttp.Request) {
        _ = r.Response.WriteTpl("index.tpl", g.Map{
            "id":   123,
            "name": "john",
        })
    })
    s.SetPort(8199)
    s.Run()
}
```

After running, visiting [http://127.0.0.1:8199/template](http://127.0.0.1:8199/template) displays: `id:123, name:john`.

### Example 2: Parsing Template Content

```go
package main

import (
    "github.com/gogf/gf/v2/frame/g"
    "github.com/gogf/gf/v2/net/ghttp"
)

func main() {
    s := g.Server()
    s.BindHandler("/template", func(r *ghttp.Request) {
        tplContent := `id:{{.id}}, name:{{.name}}`
        _ = r.Response.WriteTplContent(tplContent, g.Map{
            "id":   123,
            "name": "john",
        })
    })
    s.SetPort(8199)
    s.Run()
}
```

After running, visiting [http://127.0.0.1:8199/template](http://127.0.0.1:8199/template) displays: `id:123, name:john`.

You can also parse a template string directly without a `WebServer` by calling the package-level `gview.ParseContent` function:

```go
package main

import (
    "context"
    "fmt"

    "github.com/gogf/gf/v2/os/gview"
)

func main() {
    content := `id:{{.id}}, name:{{.name}}`
    result, err := gview.ParseContent(context.Background(), content, gview.Params{
        "id":   123,
        "name": "john",
    })
    if err != nil {
        panic(err)
    }
    fmt.Println(result)
}
```

### Example 3: Custom Template Delimiters

In projects using `Vue` or similar frontend frameworks, `Go`'s default `{{ }}` delimiters can conflict with frontend templates. Use `SetDelimiters` to customize the template delimiters:

```go
// main.go
package main

import (
    "context"
    "fmt"

    "github.com/gogf/gf/v2/frame/g"
)

func main() {
    v := g.View()
    v.SetDelimiters("${", "}")
    b, err := v.Parse(
        context.TODO(),
        "gview_delimiters.tpl",
        g.Map{
            "k": "v",
        })
    fmt.Println(err)
    fmt.Println(b)
}
```

```html
<!-- gview_delimiters.tpl -->
test.tpl content, k: ${.k}
```

After running, the output is:

```text
<nil>
test.tpl content, k: v
```

## Directory Configuration

The `GoFrame` template engine provides flexible multi-directory template file lookup. `SetPath` replaces the search paths with a single directory, while `AddPath` appends additional search directories. The engine searches directories in the order they were added and returns the first match; if no match is found in any search directory, an error is returned.

**Default Directory Search Rules**:

1. **`gres` Resource Manager First**: When packed resources are present (`!gres.IsEmpty()`), `gview` checks the resource manager first across configured search paths and built-in try folders (`template/`, `resource/template/`, etc.).
2. **Local Filesystem Search**: When initialized without an explicit `path` or `gf.gview.path` / `GF_GVIEW_PATH`, `gview` automatically registers the following root search directories and checks the directory itself, `template/`, and `resource/template` under each root:
   - **Current working directory**: e.g., if the working directory is `/home/www`, it searches `/home/www`, `/home/www/template`, and `/home/www/resource/template`;
   - **Executable binary directory**: e.g., if the binary is located in `/tmp`, it searches `/tmp`, `/tmp/template`, and `/tmp/resource/template`;
   - **`main` source package directory** (effective in source development environments only): e.g., if the `main` package resides in `/home/john/workspace/gf-app`, it searches `/home/john/workspace/gf-app`, `/home/john/workspace/gf-app/template`, and `/home/john/workspace/gf-app/resource/template`.

## Modifying the Template Directory and Error Logging

### Modifying the Template Directory

You can override the view object's template search directory in the following ways so it searches only the specified directory:

1. (Recommended) Retrieve the singleton `View` object and call `SetPath`;
2. Set the command-line flag `gf.gview.path`;
3. Set the environment variable `GF_GVIEW_PATH`.

For an executable named `main` on `Linux` / `macOS`:

1. (Recommended) Via the singleton object in code:

```go
_ = g.View().SetPath("/opt/template")
```

2. Via command-line argument:

```bash
./main --gf.gview.path=/opt/template
```

3. Via environment variable:
   - Pass an inline environment variable for the command (separate the assignment and command with a space, without a semicolon `;`):

     ```bash
     GF_GVIEW_PATH=/opt/template ./main
     ```

   - Or export the variable before launching:

     ```bash
     export GF_GVIEW_PATH=/opt/template
     ./main
     ```

   - Or set it programmatically via `genv` before view initialization:

     ```go
     _ = genv.Set("GF_GVIEW_PATH", "/opt/template")
     ```

### Controlling Error Log Output

By default, when a template directory does not exist or a template file cannot be found, `gview` logs the detailed search paths via `glog.Error` in addition to returning an `error`. You can disable this error logging via the command-line flag `gf.gview.errorprint` or the environment variable `GF_GVIEW_ERRORPRINT` (defaults to `true`):

```bash
# Disable via command-line flag
./main --gf.gview.errorprint=false

# Disable via environment variable
GF_GVIEW_ERRORPRINT=false ./main
```

## Automatic Update Detection

The template engine uses a two-level **caching mechanism**. Once a template file is read, it is cached in memory so subsequent renders avoid disk reads and achieve high throughput. For files on the local filesystem, the engine also provides **automatic update detection** (powered by `gfsnotify`): whenever a template file changes externally, the cache is automatically cleared and refreshed.

## Documentation

## Directory Index

- **[Template Engine - Funcs](https://goframe.org/en/docs/core/gview-funcs.md)** (3 docs): Introduces the template function system of the GoFrame framework's gview template engine as a documentation navigation…
- [Template Engine - Configuration](https://goframe.org/en/docs/core/gview-config.md): A detailed guide to configuring the GoFrame gview template engine, covering the Config struct and DefaultConfig…
- [Template Engine - Tags](https://goframe.org/en/docs/core/gview-tags.md): A complete guide to template tags and syntax in GoFrame gview, including customizing delimiters via View.SetDelimiters,…
- [Template Engine - Variables](https://goframe.org/en/docs/core/gview-variable.md): Detailed guide on built-in template variables and custom struct variable objects in the GoFrame gview template engine.…
- [Template Engine - Layout](https://goframe.org/en/docs/core/gview-layout.md): A comprehensive introduction to the two layout approaches in the GoFrame framework's gview template engine. The first…
- [Template Engine - XSS](https://goframe.org/en/docs/core/gview-xss.md): XSS handling when using the GoFrame framework's template engine. By default, output variables are not HTML encoded,…
- [Template Engine - Others](https://goframe.org/en/docs/core/gview-more.md): Advanced usage of the GoFrame gview template engine for internationalization and WebServer integration. Covers I18N…
