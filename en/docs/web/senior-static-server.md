---
title: "Static File Service"
url: "https://goframe.org/en/docs/web/senior-static-server"
markdown_url: "https://goframe.org/en/docs/web/senior-static-server.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Web Server"
category: "Web Server / Advanced Features"
published: "2024-11-24"
updated: "2026-12-18"
description: "A complete guide to configuring and using GoFrame HTTP Server's static file service, covering SetServerRoot, AddSearchPath, AddStaticPath, SetIndexFiles/GetIndexFiles, SetIndexFolder, and URI rewrites, full request and file lookup priority rules, v2.10.6 security enhancements (os.OpenRoot root-anchoring against path traversal/symlink escape and XSS-safe directory listings), plus runnable examples."
keywords: ["GoFrame", "GoFrame Framework", "ghttp", "Static File Service", "SetServerRoot", "AddSearchPath", "AddStaticPath", "GetIndexFiles", "SetIndexFiles", "SetIndexFolder", "SetFileServerEnabled", "URI Rewrite", "Search Priority", "os.OpenRoot", "Root Anchoring", "XSS Escaping", "gres Resource"]
---

# Static File Service

## Static File Service Configuration

By default, `GoFrame Server` disables static file serving. Whenever a developer configures a **static file directory** via `SetServerRoot`, `AddSearchPath`, or `AddStaticPath`, the global switch (`FileServerEnabled`) is automatically enabled.

Common static file configuration methods are as follows:

```go
// Set the static file root directory (resets SearchPaths to this directory)
func (s *Server) SetServerRoot(root string)

// Add a static file search directory; supports absolute paths, relative paths, and gres resource paths
func (s *Server) AddSearchPath(path string)

// Set default index file names searched when accessing a directory, e.g., index.html, index.htm
func (s *Server) SetIndexFiles(indexFiles []string)

// Retrieve the currently configured index file names
func (s *Server) GetIndexFiles() []string

// Allow or disallow displaying a directory listing when no index file is found
func (s *Server) SetIndexFolder(enabled bool)

// Add a mapping from a custom URI prefix to a static directory path
func (s *Server) AddStaticPath(prefix string, path string)

// Master switch for static file serving: enable or disable static file service
func (s *Server) SetFileServerEnabled(enabled bool)

// Set a single URI rewrite rule
func (s *Server) SetRewrite(uri string, rewrite string)

// Set URI rewrite rules in batch
func (s *Server) SetRewriteMap(rewrites map[string]string)
```

Brief overview:

1. `SetIndexFiles` / `GetIndexFiles` configure and inspect the list of default index filenames searched in slice order when a directory is requested. If an index file exists, its contents are served; otherwise, a directory listing is rendered (when `SetIndexFolder` is `true`) or `403 Forbidden` is returned (`false`). Default `IndexFiles`: `[]string{"index.html", "index.htm"}`.
2. `SetIndexFolder` controls whether to render an HTML directory listing when accessing a directory without matching `IndexFiles`. Disabled (`false`) by default.
3. `SetServerRoot` sets the primary static document root, resets `SearchPaths` to contain that directory, and enables `FileServerEnabled`.
4. `AddSearchPath` appends additional static file search directories, searched in registration order.
5. `AddStaticPath` registers a mapping from a `URI` prefix to a static directory path for flexible URL layouts.
6. `SetRewrite` / `SetRewriteMap` define exact `URI` rewrite rules (similar to `Nginx` `rewrite`), rewriting `r.URL.Path` at request entry for both static assets and dynamic routes.

:::tip
- `SetServerRoot`, `AddSearchPath`, and `AddStaticPath` first check embedded `gres` memory resources (see [Resource Management](https://goframe.org/en/docs/core/gres)) and fall back to disk lookup via `gfile.Search`. They **support absolute paths, relative paths, and `gres` resource paths** (for example, `SetServerRoot(".")` serves the current working directory).
- Once static file serving is turned off with `SetFileServerEnabled(false)`, all static file and directory lookups are disabled.
:::

## Request & File Search Priority

### Request Handling Priority

In `ServeHTTP`, static serving and dynamic routing follow this priority order:

**`Static File` > `Dynamic Service` > `Static Directory`**

Specifically:

1. When `FileServerEnabled` is enabled, the server searches for static resources first. If a **concrete static file** matches (including an `IndexFiles` entry inside a directory), it is served directly.
2. If the path matches a **static directory** (with no matching `IndexFiles`) AND a dynamic route handler also matches, the **dynamic route takes precedence**.
3. If neither a concrete static file nor a dynamic route matches, and the path resolves to a static directory, `SetIndexFolder` determines whether to render a directory listing (`true`) or return `403 Forbidden` (`false`).

### Static File Lookup Priority

Inside `searchStaticFile`, file lookup strictly follows this priority order:

**`StaticPaths (gres > disk)` > `ServerRoot / SearchPaths (gres > disk)` > `gres root`**

1. **Custom static mappings `StaticPaths` (`AddStaticPath`)**: Matched from longest to shortest `Prefix` (most specific first) with path-boundary enforcement (preventing `/static/style` from matching `/static/style.css`). For each matching prefix, `gres` embedded resources are checked before local disk.
2. **Root and search paths `ServerRoot` / `SearchPaths` (`SetServerRoot` / `AddSearchPath`)**: Searched in order (`SetServerRoot` sets the first entry), checking `gres` before local disk for each path.
3. **`gres` root fallback**: Only when both `StaticPaths` and `SearchPaths` are empty and `SetFileServerEnabled(true)` is enabled manually, the server falls back to looking up the request `URI` directly in `gres`.

## Security Features (`v2.10.6+`)

### Search Root Anchoring (Path Traversal & Symlink Escape Protection)

Starting in `v2.10.6`, disk files matched through `SetServerRoot`, `AddSearchPath`, or `AddStaticPath` record their configured search root (`RootPath`). Before opening a disk file, `ghttp` validates containment with `filepath.Rel` and `filepath.IsLocal`, and opens the target through Go's **`os.OpenRoot(rootPath)`**:

- **Blocks sibling-prefix directory traversal**: For example, with root `/srv/static`, unnormalized requests like `/../static-evil/secret.txt` are rejected with **`403 Forbidden`**.
- **Blocks escaping symbolic links**: Both relative and absolute symlinks inside a static root that escape outside the root are rejected by `os.Root` with **`403 Forbidden`**.

:::note
- **Relative symlinks** whose targets stay within the same search root remain accessible. **Absolute symlinks** are rejected by `os.Root` even if their target lies inside the root.
- Explicit file-serving APIs (`r.Response.ServeFile` / `r.Response.ServeFileDownload`) and in-memory `gres` resources are unaffected by disk root anchoring.
:::

### URL & HTML Escaping in Directory Listings (XSS Protection)

Starting in `v2.10.6`, when `SetIndexFolder(true)` generates an HTML directory listing:

- Both the page heading (`Index of ...`) and visible entry names are escaped with `html.EscapeString`;
- All `href` links (including entries and parent `..`) are percent-encoded via `url.URL` and escaped via `html.EscapeString`.

This prevents XSS injection and broken links caused by malicious directory names or filenames containing special characters (such as `<`, `>`, `"`, `&`, spaces, `#`, or `?`).

:::tip
To require authentication before accessing static directories, combine `HookBeforeServe` with [BasicAuth Authentication](https://goframe.org/en/docs/web/senior-basic-auth).
:::

## Example 1: Basic Usage

```go
package main

import "github.com/gogf/gf/v2/frame/g"

// Basic usage of the static file server
func main() {
	s := g.Server()
	s.SetIndexFolder(true)
	s.SetServerRoot("/Users/john/Temp")
	s.AddSearchPath("/Users/john/Documents")
	s.SetPort(8199)
	s.Run()
}
```

## Example 2: Static Directory Mapping

```go
package main

import "github.com/gogf/gf/v2/frame/g"

// Static file server with custom URI-to-directory mapping
func main() {
	s := g.Server()
	s.SetIndexFolder(true)
	s.SetServerRoot("/Users/john/Temp")
	s.AddSearchPath("/Users/john/Documents")
	s.AddStaticPath("/my-doc", "/Users/john/Documents")
	s.SetPort(8199)
	s.Run()
}
```

## Example 3: Static Directory Mapping Priority Control

Static directory mapping priority is determined by the specificity (longest prefix first) of the bound `URI`. The more specific the bound `URI`, the higher its priority.

```go
package main

import "github.com/gogf/gf/v2/frame/g"

// Static file server with prioritized custom static directory mappings
func main() {
	s := g.Server()
	s.SetIndexFolder(true)
	s.SetServerRoot("/Users/john/Temp")
	s.AddSearchPath("/Users/john/Documents")
	s.AddStaticPath("/my-doc", "/Users/john/Documents")
	s.AddStaticPath("/my-doc/test", "/Users/john/Temp")
	s.SetPort(8199)
	s.Run()
}
```

Here, `/my-doc/test` has higher priority than `/my-doc`. Even if `/Users/john/Documents` contains a `test` subdirectory (conflicting with the custom `/my-doc/test` mapping), requests to `/my-doc/test` will resolve to `/Users/john/Temp`.

## Example 4: `URI` Rewrite

`GoFrame` supports rewriting designated `URI`s to target `URI`s using `SetRewrite` / `SetRewriteMap`.

Suppose `/Users/john/Temp` contains only two files, `test1.html` and `test2.html`:

```go
package main

import "github.com/gogf/gf/v2/frame/g"

func main() {
	s := g.Server()
	s.SetServerRoot("/Users/john/Temp")
	s.SetRewrite("/test.html", "/test1.html")
	s.SetRewriteMap(g.MapStrStr{
		"/my-test1": "/test1.html",
		"/my-test2": "/test2.html",
	})
	s.SetPort(8199)
	s.Run()
}
```

After execution:

1. Accessing `/test.html` rewrites to `/test1.html` and serves `test1.html`;
2. Accessing `/my-test1` rewrites to `/test1.html` and serves `test1.html`;
3. Accessing `/my-test2` rewrites to `/test2.html` and serves `test2.html`.

## Example 5: Cross-Origin Static Assets

Static asset requests also trigger server hooks such as `HookBeforeServe`, making it easy to attach CORS headers uniformly (see [CORS Handling](https://goframe.org/en/docs/web/senior-cors) for more options):

```go
package main

import (
	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/net/ghttp"
	"github.com/gogf/gf/v2/os/glog"
)

func beforeServeHook(r *ghttp.Request) {
	glog.Debugf(r.GetCtx(), "beforeServeHook [is file:%v] URI:%s", r.IsFileRequest(), r.RequestURI)
	r.Response.CORSDefault()
}

// Inject CORS headers via Hook
func main() {
	s := g.Server()
	s.BindHookHandler("/*", ghttp.HookBeforeServe, beforeServeHook)
	s.SetServerRoot(".")
	s.SetFileServerEnabled(true)
	s.SetAddr(":8080")
	s.Run()
}
```
