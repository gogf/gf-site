---
title: "Search Path"
url: "https://goframe.org/en/docs/components/os-gspath"
markdown_url: "https://goframe.org/en/docs/components/os-gspath.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Components"
category: "Components / OS & System"
published: "2026-12-18"
updated: "2026-12-18"
description: "Complete guide to the os/gspath path searching and directory indexing component in GoFrame. Covers singleton management with Get, standalone instantiation with New, shortcut lookups Search and SearchWithCache, all SPath methods (Set, Add, Search, Remove, Paths, AllPaths, Size), directory priority ordering, default indexFiles resolution, asynchronous cache synchronization via gfsnotify, and path traversal and symlink escape protection hardened in v2.10.6."
keywords: ["GoFrame", "GoFrame framework", "gspath", "search path", "directory index", "file lookup", "SPath", "SPathCacheItem", "Search", "SearchWithCache", "indexFiles", "gfsnotify", "cache synchronization", "path traversal protection", "symlink escape protection", "static file search"]
---

# Search Path

## Introduction

The `gspath` component provides **directory indexing and multi-path file searching**. It maintains an ordered list of search directories and efficiently resolves target files or subdirectories according to the order in which directories were added. Supporting both uncached real-time lookup and high-performance in-memory cached lookup, `gspath` is widely used inside `GoFrame` for static file serving (`ghttp.Server`), template lookup (`gview`), and configuration file discovery (`gcfg`).

**Usage**:

```go
import "github.com/gogf/gf/v2/os/gspath"
```

**API Documentation**:

[https://pkg.go.dev/github.com/gogf/gf/v2/os/gspath](https://pkg.go.dev/github.com/gogf/gf/v2/os/gspath)

## Core Types

`gspath` exports two struct types:

- `SPath`: The search path manager that concurrently and safely maintains the ordered list of search directories, a map of resolved symlink-free real root paths, and an optional in-memory lookup cache.
- `SPathCacheItem`: Represents a search cache entry (its fields are unexported and represent the absolute path and directory flag).

## Package-Level Functions

| Signature | Description |
| --- | --- |
| `New(path string, cache bool) *SPath` | Creates and returns a new search path manager. Enables in-memory caching when `cache` is `true`; if `path` is non-empty, attempts to call `Add(path)` as the initial search directory. |
| `Get(root string, cache bool) *SPath` | Retrieves or creates a global singleton `*SPath` instance keyed by `root`. Defaults to `"/"` when `root` is `""`. When caching is enabled, recursively scans the directory and keeps the cache synced using `gfsnotify`. |
| `Search(root, name string, indexFiles ...string) (filePath string, isDir bool)` | Shortcut lookup without caching (calls `Get(root, false).Search(name, indexFiles...)`) to search for `name` under `root`. |
| `SearchWithCache(root, name string, indexFiles ...string) (filePath string, isDir bool)` | Shortcut lookup with caching enabled (calls `Get(root, true).Search(name, indexFiles...)`) to search for `name` under `root`. |

:::note Singleton Caching & Absolute Path Requirements
1. The `root` parameter passed to `Search` and `SearchWithCache` should be an **absolute path**. For performance reasons, these functions do not automatically convert `root` into an absolute path.
2. `Get(root, cache)` keys its global singleton map by `root`, so the `cache` flag only takes effect when the instance for that `root` is **first created**. Avoid mixing `Search` and `SearchWithCache` for the same `root`; use `gspath.New(path, cache)` when independent cache behavior is needed.
:::

## `SPath` Methods

| Signature | Description |
| --- | --- |
| `Set(path string) (realPath string, err error)` | Clears all existing search directories (and clears cache entries and old monitors when caching is enabled), then sets `path` as the sole search directory. |
| `Add(path string) (realPath string, err error)` | Appends a search directory. Lookups follow the exact **order in which directories were added**; duplicate directories are ignored automatically. |
| `Search(name string, indexFiles ...string) (filePath string, isDir bool)` | Searches for `name` across added directories in order. If the match is a directory and `indexFiles` are specified, checks each candidate index file under that directory in order. Returns `("", false)` if not found. |
| `Remove(path string)` | Removes the cached entry matching `path` (either an absolute path or a relative file name). No-op when caching is disabled; it does **not** remove directories from `Paths()`. |
| `Paths() []string` | Returns all configured search directories in the order they were added. |
| `AllPaths() []string` | Returns all normalized relative keys currently stored in the cache (prefixed with `/` and sorted lexicographically). Returns `nil` when caching is disabled. |
| `Size() int` | Returns the number of configured search directories. |

:::tip Path Resolution Rules for `Set` and `Add`
When `Set(path)` or `Add(path)` is called, the component resolves `path` in the following order:

1. Direct resolution via `gfile.RealPath(path)`;
2. If not found, searches existing directories in the current `SPath` instance via `sp.Search(path)`;
3. If still not found, resolves relative to the current working directory (`gfile.Pwd()`).

The resolved path must exist and be a **directory** (not a regular file); otherwise an error with code `gcode.CodeInvalidParameter` is returned.
:::

## Caching & Automatic Sync Delay

When `cache` is `true` (via `New(path, true)`, `Get(root, true)`, or `SearchWithCache`):

1. **Initial Index Build**: Calling `Add` or `Set` recursively scans all files and subdirectories, normalizes relative paths into `/`-prefixed URI-style keys (converting `\` to `/` on non-`Linux` platforms), and inserts them with `SetIfNotExist` so that **earlier-added directories take precedence** over later ones.
2. **Automatic Synchronization via `gfsnotify`**: A recursive filesystem watcher is registered for each search directory (see [File Watching](https://goframe.org/en/docs/components/os-gfsnotify)) to keep the cache updated automatically:
   - **`Create` event**: Recursively indexes newly created files or directories into the cache.
   - **`Remove` event**: Deletes the removed path from the cache.
   - **`Rename` event**: Removes the old path from the cache if it no longer exists on disk.

:::warning Cache Synchronization Delay
Because filesystem event notifications from `gfsnotify` are delivered **asynchronously**, there may be a brief **search delay** right after creating, renaming, or deleting files on disk when caching is enabled. If your workload requires immediate visibility of filesystem changes (for example, searching immediately after writing a file), disable caching (`cache = false`) or use `gspath.Search`.
:::

## Security Validation (Path Traversal & Symlink Escape Protection)

To prevent untrusted input paths from accessing files outside configured search roots, `gspath` enforces strict boundary checks in both uncached and cached modes:

1. **Path Traversal Protection**:
   - In uncached mode, each candidate path is checked via `filepath.Rel(root, joinedPath)` and `filepath.IsLocal`, blocking `../` traversal attempts as well as sibling directories that share a string prefix with the root (for example, root `/data/root` vs. `../root-evil/secret.txt`).
   - In cached mode, query names are normalized and looked up against exact indexed keys, preventing traversal outside the directory tree.
2. **Symlink Escape Protection**:
   - `Set` and `Add` resolve and store each root's canonical real path using `filepath.EvalSymlinks`.
   - During uncached searches, every matched path is evaluated with `filepath.EvalSymlinks` to verify it remains within the resolved root. **Symlinks resolving inside the search root remain searchable, while symlinks resolving outside the root (both file and directory symlinks) are rejected.**
   - During cache population and `gfsnotify` creation events, every discovered path is similarly resolved and checked; items pointing outside the canonical root are skipped and never cached.
3. **Index File (`indexFiles`) Boundary Validation**:
   - When a search hits a directory and evaluates `indexFiles`, each candidate index file undergoes the same `filepath.IsLocal` and symlink boundary checks. Any candidate attempting `../` traversal or symlink escape is skipped, safely falling back to returning the directory itself (`isDir = true`).

## Examples

### 1. Shortcut Search and Default Index Files

```go
package main

import (
	"fmt"
	"os"
	"path/filepath"

	"github.com/gogf/gf/v2/os/gfile"
	"github.com/gogf/gf/v2/os/gspath"
)

func main() {
	root, err := os.MkdirTemp("", "gspath-quick-*")
	if err != nil {
		panic(err)
	}
	defer func() {
		_ = gfile.RemoveAll(root)
	}()

	_ = gfile.PutContents(filepath.Join(root, "public", "index.html"), "<h1>Hello GoFrame</h1>")

	// 1. Search a directory directly
	filePath, isDir := gspath.Search(root, "public")
	fmt.Println("search dir:", filepath.Base(filePath), isDir)

	// 2. Search a directory with candidate default index files (matched in order)
	filePath, isDir = gspath.Search(root, "public", "main.html", "index.html")
	fmt.Println("search with indexFiles:", filepath.Base(filePath), isDir)

	// 3. Cached shortcut search (using a separate root to avoid sharing the singleton key)
	cacheRoot, err := os.MkdirTemp("", "gspath-cache-*")
	if err != nil {
		panic(err)
	}
	defer func() {
		_ = gfile.RemoveAll(cacheRoot)
	}()
	_ = gfile.PutContents(filepath.Join(cacheRoot, "app.yaml"), "name: demo")

	filePath, isDir = gspath.SearchWithCache(cacheRoot, "app.yaml")
	fmt.Println("search with cache:", filepath.Base(filePath), isDir)
}
```

Output:

```text
search dir: public true
search with indexFiles: index.html false
search with cache: app.yaml false
```

### 2. Ordered Multi-Directory Search and Management

Using `gspath.New`, you can register multiple directories; when files share the same name, the directory added **earlier** takes precedence:

```go
package main

import (
	"fmt"
	"os"
	"path/filepath"

	"github.com/gogf/gf/v2/os/gfile"
	"github.com/gogf/gf/v2/os/gspath"
)

func main() {
	base, err := os.MkdirTemp("", "gspath-multi-*")
	if err != nil {
		panic(err)
	}
	defer func() {
		_ = gfile.RemoveAll(base)
	}()

	dir1 := filepath.Join(base, "override")
	dir2 := filepath.Join(base, "default")
	_ = gfile.PutContents(filepath.Join(dir1, "config.yaml"), "env: override")
	_ = gfile.PutContents(filepath.Join(dir2, "config.yaml"), "env: default")
	_ = gfile.PutContents(filepath.Join(dir2, "fallback.yaml"), "env: fallback")

	// Create a cached manager and add directories in order: dir1 -> dir2
	sp := gspath.New(dir1, true)
	if _, err = sp.Add(dir2); err != nil {
		panic(err)
	}

	fmt.Println("directory count:", sp.Size())
	fmt.Println("cached keys:", sp.AllPaths())

	// config.yaml matches dir1 first because dir1 was added earlier
	p1, _ := sp.Search("config.yaml")
	fmt.Println("config.yaml from:", filepath.Base(filepath.Dir(p1)))

	// fallback.yaml is not in dir1, so lookup falls back to dir2
	p2, _ := sp.Search("fallback.yaml")
	fmt.Println("fallback.yaml from:", filepath.Base(filepath.Dir(p2)))

	// Remove an entry from the cache (does not remove search directories from Paths)
	sp.Remove("fallback.yaml")
	p3, _ := sp.Search("fallback.yaml")
	fmt.Println("after remove cached item:", p3, "size still:", sp.Size())

	// Reset to a single search directory with Set
	if _, err = sp.Set(dir2); err != nil {
		panic(err)
	}
	fmt.Println("after Set size:", sp.Size(), "paths len:", len(sp.Paths()))
}
```

Output:

```text
directory count: 2
cached keys: [/ /config.yaml /fallback.yaml]
config.yaml from: override
fallback.yaml from: default
after remove cached item:  size still: 2
after Set size: 1 paths len: 1
```

### 3. Path Traversal Protection Example

```go
package main

import (
	"fmt"
	"os"
	"path/filepath"

	"github.com/gogf/gf/v2/os/gfile"
	"github.com/gogf/gf/v2/os/gspath"
)

func main() {
	base, err := os.MkdirTemp("", "gspath-sec-*")
	if err != nil {
		panic(err)
	}
	defer func() {
		_ = gfile.RemoveAll(base)
	}()

	root := filepath.Join(base, "root")
	sibling := filepath.Join(base, "root-secret")
	_ = gfile.PutContents(filepath.Join(root, "public.txt"), "ok")
	_ = gfile.PutContents(filepath.Join(sibling, "secret.txt"), "classified")

	sp := gspath.New(root, false)

	// Normal file inside root is found
	p1, _ := sp.Search("public.txt")
	fmt.Println("inside:", filepath.Base(p1))

	// Attempting to traverse via ../ into a prefix-sharing sibling directory is blocked
	p2, _ := sp.Search(filepath.Join("..", "root-secret", "secret.txt"))
	fmt.Println("escape blocked:", p2 == "")
}
```

Output:

```text
inside: public.txt
escape blocked: true
```

## Related Components

- [File](https://goframe.org/en/docs/components/os-gfile)
- [File Watching](https://goframe.org/en/docs/components/os-gfsnotify)
