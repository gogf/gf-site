---
title: "File Pointer Pool"
url: "https://goframe.org/en/docs/components/os-gfpool"
markdown_url: "https://goframe.org/en/docs/components/os-gfpool.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Components"
category: "Components / OS & System"
published: "2026-12-18"
updated: "2026-12-18"
description: "Complete guide to the os/gfpool file pointer pooling component in GoFrame. Covers global pool functions Open and Get, standalone pools via New with Pool.File and Pool.Close, and File.Stat and File.Close semantics for returning handles versus closing underlying descriptors. Also details TTL expiration rules (0 never expires, <0 expires immediately after use, >0 expires on timeout), automatic pool recreation on file removal or log rotation via gfsnotify and os.SameFile, and concurrency best practices."
keywords: ["GoFrame", "GoFrame framework", "gfpool", "file pointer pool", "file descriptor reuse", "os.File", "Pool", "File", "Open", "Get", "TTL expiration", "log rotation", "gfsnotify", "gpool", "file IO optimization", "concurrent file writing"]
---

# File Pointer Pool

## Introduction

The `gfpool` component provides a concurrency-safe **IO-reusable file pointer pool** built on top of the generic object pool [Object Pool](https://goframe.org/en/docs/components/container-gpool). In workloads that frequently read or write the same file (such as continuous log writing in `glog`), reusing open `*os.File` handles significantly reduces repeated `open`/`close` syscall overhead while automatically detecting file deletion or renaming (such as log rotation) through `gfsnotify` and `inode` comparison.

**Usage**:

```go
import "github.com/gogf/gf/v2/os/gfpool"
```

**API Documentation**:

[https://pkg.go.dev/github.com/gogf/gf/v2/os/gfpool](https://pkg.go.dev/github.com/gogf/gf/v2/os/gfpool)

## Core Types

- `Pool`: A file pointer pool wrapping an underlying `*gpool.Pool`, tracking a pool version `id` (for detecting pool recreation), a watcher initialization flag, and the item `ttl`.
- `File`: A pooled file handle wrapper that embeds `*os.File` directly—making all standard `*os.File` methods (`Read`, `Write`, `WriteString`, `Seek`, `Sync`, etc.) available—while overriding `Stat()` and `Close(close ...bool)`.

## Package-Level Functions (Global Pool)

`gfpool` maintains a concurrency-safe global map of pools keyed by the 4-tuple `(path, flag, ttl, perm)`:

| Signature | Description |
| --- | --- |
| `Open(path string, flag int, perm os.FileMode, ttl ...time.Duration) (file *File, err error)` | Recommended entry point. Automatically creates and caches a global `*Pool` for `(path, flag, ttl, perm)` on first call, then retrieves a ready-to-use `*File` via `pool.File()`. |
| `Get(path string, flag int, perm os.FileMode, ttl ...time.Duration) (file *File)` | Looks up an existing global pool for `(path, flag, ttl, perm)` and pulls an item directly from its underlying object pool. Returns `nil` if no pool exists for that key. |

:::note Difference Between `Open` and `Get`
1. `Open` lazily creates the global pool and calls `Pool.File()` on every retrieval to run `os.Stat`, handle log-rotation reopening, apply `O_TRUNC` truncation, and reset the file offset (`O_APPEND` vs. start of file). **Prefer `Open` in almost all scenarios.**
2. `Get` only queries an already-initialized global pool and invokes `gpool.Pool.Get()` directly; it neither initializes a pool nor refreshes `File.stat` or seeks the file cursor.
3. For performance reasons, neither `Open` nor `Get` calls `gfile.Search` to search for `path`; always pass an explicit file path (an absolute path is recommended).
:::

## `Pool` and `File` Methods

### `Pool` Methods

| Signature | Description |
| --- | --- |
| `New(path string, flag int, perm os.FileMode, ttl ...time.Duration) *Pool` | Creates an independent `*Pool` instance (not stored in the global map) whose lifecycle is managed explicitly by the caller via `Close()`. |
| `(p *Pool) File() (*File, error)` | Borrows a `*File` from the pool (opening one with `os.OpenFile(path, flag, perm)` if the pool is empty) and performs flag-aware consistency checks and cursor adjustments before returning. |
| `(p *Pool) Close()` | Closes the pool and closes all cached underlying `*os.File` handles. |

Every call to `Pool.File()` automatically handles the following behaviors according to `flag`:

- **Metadata refresh**: Runs `os.Stat(f.path)` to refresh the cached `os.FileInfo`.
- **Rotation detection and reopening (`os.O_CREATE`)**: When `os.O_CREATE` is set and the path either no longer exists (`os.IsNotExist`) or now refers to a different underlying file (`!os.SameFile`), the old descriptor is closed and reopened via `os.OpenFile`.
- **Truncation (`os.O_TRUNC`)**: When `os.O_TRUNC` is set and the file size is greater than `0`, calls `Truncate(0)`.
- **Cursor positioning**: Seeks to the end of the file (`Seek(0, 2)`) when `os.O_APPEND` is set; otherwise seeks back to the beginning (`Seek(0, 0)`).

### `File` Methods

| Signature | Description |
| --- | --- |
| `(f *File) Stat() (os.FileInfo, error)` | Returns the `os.FileInfo` cached by the most recent `Pool.File()` call. Returns an error (`"file stat is empty"`) if `f.stat` is `nil`. |
| `(f *File) Close(close ...bool) error` | By default (no arguments or `false`), **returns the handle to the pool** for reuse without closing the underlying OS file descriptor. Passing `true` explicitly calls `f.File.Close()` to close the underlying descriptor. |

:::caution Calling `File.Close` Properly
- **For normal reuse, always call `defer f.Close()` (without arguments)**: This returns the `*File` to the pool (or silently discards it if the pool was recreated and the version `pid` no longer matches).
- **Use `f.Close(true)` with care**: Passing `true` closes the underlying `*os.File`. In `v2.10.6`, if the pool ID has not changed, the wrapper is still returned to the pool after `f.File.Close()`. To cleanly release all underlying file descriptors when finished, configure an appropriate `ttl` or call `pool.Close()`.
:::

## `TTL` Expiration Semantics

The optional trailing `ttl ...time.Duration` argument in `New`, `Open`, and `Get` controls item expiration in the underlying `gpool.Pool`:

| `ttl` Value | Semantics | Behavior |
| --- | --- | --- |
| `ttl == 0` (default) | **Never expires** | Returned file pointers remain pooled until `Pool.Close()` is called or the pool is invalidated by a remove/rename event. |
| `ttl < 0` | **Expires immediately after use** | Returned file pointers expire immediately upon `f.Close()` and their underlying `*os.File` handles are closed instead of remaining pooled. |
| `ttl > 0` | **Expires after timeout** | Idle file pointers sitting in the pool longer than `ttl` expire automatically and have their underlying `File.Close()` called to release file descriptors. |

## File Watching & Automatic Pool Recreation on Log Rotation

During log rotation (e.g., `logrotate`) or external cleanup, the file at a path is typically **renamed** or **removed**, and a new file is created at the same path. Without detection, pooled handles would keep writing to the rotated or unlinked inode.

`gfpool` prevents this through a **two-layer mechanism**:

1. **Asynchronous pool recreation via `gfsnotify`**:
   - The first `Pool.File()` call atomically registers (via `CAS`) a single **non-recursive** watcher on `f.path` (`gfsnotify.WatchOption{NoRecursive: true}`).
   - Upon receiving a `Remove` or `Rename` event, the callback:
     1. Increments the pool version `p.id.Add(1)` so currently borrowed handles see a mismatched `pid` and are not returned to the pool;
     2. Calls `p.pool.Clear()` to close and evict all idle handles in the pool;
     3. Increments `p.id.Add(1)` a second time to eliminate race windows with handles returned concurrently during the clear.
2. **Synchronous `os.SameFile` fallback check**:
   - When `os.O_CREATE` is enabled, even before the asynchronous `gfsnotify` callback fires, the next `Pool.File()` call compares the open descriptor against the current path using `os.Stat` and `os.SameFile`. If the file was deleted or replaced, it immediately closes the stale descriptor and opens the new file at `f.path`.

## Examples

### 1. Reading and Writing with the Global Pool

```go
package main

import (
	"fmt"
	"os"
	"path/filepath"
	"time"

	"github.com/gogf/gf/v2/os/gfile"
	"github.com/gogf/gf/v2/os/gfpool"
)

func main() {
	dir, err := os.MkdirTemp("", "gfpool-demo-*")
	if err != nil {
		panic(err)
	}
	defer func() {
		_ = gfile.RemoveAll(dir)
	}()

	filePath := filepath.Join(dir, "app.log")
	flag := os.O_CREATE | os.O_WRONLY | os.O_APPEND

	// First call creates a global pool (30s idle TTL), writes, and returns the handle
	f1, err := gfpool.Open(filePath, flag, 0666, 30*time.Second)
	if err != nil {
		panic(err)
	}
	_, _ = f1.WriteString("line 1\n")
	_ = f1.Close() // Return to pool without closing the OS file descriptor

	// Second Open reuses the exact same pooled *File
	f2, err := gfpool.Open(filePath, flag, 0666, 30*time.Second)
	if err != nil {
		panic(err)
	}
	_, _ = f2.WriteString("line 2\n")
	stat, err := f2.Stat()
	if err != nil {
		panic(err)
	}
	fmt.Println("reused same pointer:", f1 == f2)
	fmt.Println("file name:", stat.Name())
	_ = f2.Close()

	fmt.Print(gfile.GetContents(filePath))
}
```

Output:

```text
reused same pointer: true
file name: app.log
line 1
line 2
```

### 2. Standalone `Pool` Instance with Explicit Cleanup

Use `gfpool.New` when you want explicit control over when all pooled descriptors are closed:

```go
package main

import (
	"fmt"
	"os"
	"path/filepath"
	"time"

	"github.com/gogf/gf/v2/os/gfile"
	"github.com/gogf/gf/v2/os/gfpool"
)

func main() {
	dir, err := os.MkdirTemp("", "gfpool-custom-*")
	if err != nil {
		panic(err)
	}
	defer func() {
		_ = gfile.RemoveAll(dir)
	}()

	filePath := filepath.Join(dir, "data.txt")
	pool := gfpool.New(filePath, os.O_CREATE|os.O_RDWR|os.O_APPEND, 0666, time.Minute)
	defer pool.Close() // Release all pooled underlying file handles on exit

	for i := 1; i <= 3; i++ {
		f, err := pool.File()
		if err != nil {
			panic(err)
		}
		_, _ = fmt.Fprintf(f, "record-%d\n", i)
		_ = f.Close()
	}

	fmt.Print(gfile.GetContents(filePath))
}
```

Output:

```text
record-1
record-2
record-3
```

### 3. Automatic Reopening Across Log Rotation

```go
package main

import (
	"fmt"
	"os"
	"path/filepath"
	"time"

	"github.com/gogf/gf/v2/os/gfile"
	"github.com/gogf/gf/v2/os/gfpool"
)

func main() {
	dir, err := os.MkdirTemp("", "gfpool-rotate-*")
	if err != nil {
		panic(err)
	}
	defer func() {
		_ = gfile.RemoveAll(dir)
	}()

	logPath := filepath.Join(dir, "service.log")
	rotatedPath := filepath.Join(dir, "service.log.1")
	flag := os.O_CREATE | os.O_WRONLY | os.O_APPEND

	// 1. Write initial entry and return handle to the pool
	f, err := gfpool.Open(logPath, flag, 0666, time.Minute)
	if err != nil {
		panic(err)
	}
	_, _ = f.WriteString("before-rotate\n")
	_ = f.Close()

	// 2. Simulate log rotation: rename existing file and create a fresh file at logPath
	_ = gfile.Rename(logPath, rotatedPath)
	_ = gfile.PutContents(logPath, "")

	// 3. Next write automatically detects the replaced file and writes to the new log file
	f, err = gfpool.Open(logPath, flag, 0666, time.Minute)
	if err != nil {
		panic(err)
	}
	_, _ = f.WriteString("after-rotate\n")
	_ = f.Close()

	fmt.Print("rotated:", gfile.GetContents(rotatedPath))
	fmt.Print("current:", gfile.GetContents(logPath))
}
```

Output:

```text
rotated:before-rotate
current:after-rotate
```

## Concurrency Guidelines

- `Pool` itself is safe for concurrent use: multiple goroutines may concurrently call `gfpool.Open` or `pool.File()` to borrow independent `*File` handles and return them via `f.Close()`.
- **Do not share a single borrowed `*gfpool.File` instance concurrently across goroutines without synchronization**; instead, borrow one per operation and return it promptly with `defer f.Close()`.

## Related Components

- [File](https://goframe.org/en/docs/components/os-gfile)
- [File Watching](https://goframe.org/en/docs/components/os-gfsnotify)
- [Object Pool](https://goframe.org/en/docs/components/container-gpool)
