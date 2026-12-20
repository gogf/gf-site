---
title: "File Watching - Add"
url: "https://goframe.org/en/docs/components/os-gfsnotify-add"
markdown_url: "https://goframe.org/en/docs/components/os-gfsnotify-add.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Components"
category: "Components / OS & System / 文件监控-gfsnotify"
published: "2024-11-24"
updated: "2026-12-18"
description: "Detailed guide to adding file and directory watches in GoFrame with os/gfsnotify. Covers basic Add usage, CREATE/WRITE/REMOVE/RENAME/CHMOD event bitmask constants and helpers, WatchOption (NoRecursive) for controlling recursive watching, idempotent registration via AddOnce, self-unregistration inside callbacks via Exit, and standalone Watcher lifecycle methods ReAdd and Close."
keywords: ["GoFrame", "GoFrame framework", "gfsnotify", "file watching", "add watch", "WatchOption", "NoRecursive", "recursive watching", "AddOnce", "Exit", "Watcher", "ReAdd", "Close", "Op constants", "file events", "directory watching"]
---

# File Watching - Add

## Add Watch

```go
package main

import (
	"context"

	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/os/gfsnotify"
)

func main() {
	var (
		path     = "/home/john/temp"
		ctx      = context.Background()
		logger   = g.Log()
		callback = func(event *gfsnotify.Event) {
			if event.IsCreate() {
				logger.Debug(ctx, "Create file: ", event.Path)
			}
			if event.IsWrite() {
				logger.Debug(ctx, "Write file: ", event.Path)
			}
			if event.IsRemove() {
				logger.Debug(ctx, "Delete file: ", event.Path)
			}
			if event.IsRename() {
				logger.Debug(ctx, "Rename file: ", event.Path)
			}
			if event.IsChmod() {
				logger.Debug(ctx, "Change permissions: ", event.Path)
			}
			logger.Debug(ctx, event)
		}
	)
	_, err := gfsnotify.Add(path, callback, gfsnotify.WatchOption{})
	if err != nil {
		logger.Fatal(ctx, err)
	} else {
		select {}
	}
}
```

Here `/home/john/temp` is a directory. When files are created, deleted, or modified under `/home/john/temp`, `gfsnotify` detects the changes and prints the corresponding event information.

## Event Types and Bitmask Constants

`gfsnotify` defines the `Op` (`uint32`) bitmask type and five event constants:

```go
type Op uint32

const (
	CREATE Op = 1 << iota
	WRITE
	REMOVE
	RENAME
	CHMOD
)
```

Inside a callback receiving `*gfsnotify.Event`, you can test `event.Op` directly (e.g., `event.Op&gfsnotify.WRITE == gfsnotify.WRITE`) or use the helper methods:

| Constant | Helper Method | Description |
| --- | --- | --- |
| `gfsnotify.CREATE` | `event.IsCreate()` | File or directory created |
| `gfsnotify.WRITE` | `event.IsWrite()` | File content written |
| `gfsnotify.REMOVE` | `event.IsRemove()` | File or directory removed |
| `gfsnotify.RENAME` | `event.IsRename()` | File or directory renamed |
| `gfsnotify.CHMOD` | `event.IsChmod()` | File or directory permissions changed |

## `WatchOption` and Recursive Watching

`gfsnotify.WatchOption` configures watch behavior and exposes a single field:

```go
type WatchOption struct {
	// NoRecursive explicitly disables recursive watching.
	// Recursive watching also watches all existing and subsequently created
	// subdirectories and sub-files.
	// Default is false (recursive watching is enabled by default).
	NoRecursive bool
}
```

- **Default recursive watching**: When `option` is omitted or `gfsnotify.WatchOption{}` (`NoRecursive: false`) is passed, `Add` and `AddOnce` recursively watch the directory and all subdirectories. Newly created subdirectories and files within them are also watched automatically.
- **Disabling recursive watching**: To watch only the target directory and its direct entries without descending into subdirectories, pass `gfsnotify.WatchOption{NoRecursive: true}`:

```go
_, err := gfsnotify.Add(path, callback, gfsnotify.WatchOption{
	NoRecursive: true,
})
```

## Idempotent Registration: `AddOnce`

`AddOnce` registers a watch callback with a unique `name` so that the named watch is added only once:

```go
func AddOnce(name, path string, callbackFunc func(event *Event), option ...WatchOption) (callback *Callback, err error)
```

- When `AddOnce` is called multiple times with the same non-empty `name`, only the first call registers the callback and returns `*Callback`; subsequent calls with that `name` do nothing and return `(nil, nil)`.
- Once the callback is removed via `RemoveCallback` (or `Exit()`), the `name` is released and may be registered again.

Example:

```go
package main

import (
	"context"

	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/os/gfsnotify"
)

func main() {
	var (
		ctx    = context.Background()
		logger = g.Log()
		path   = "/home/john/temp"
	)
	cb1, err := gfsnotify.AddOnce("config-watcher", path, func(event *gfsnotify.Event) {
		logger.Debug(ctx, "config changed:", event)
	})
	if err != nil {
		logger.Fatal(ctx, err)
	}
	// A second call with the same name is a no-op: cb2 is nil and err is nil
	cb2, err := gfsnotify.AddOnce("config-watcher", path, func(event *gfsnotify.Event) {
		logger.Debug(ctx, "will not be registered")
	})
	logger.Debug(ctx, "cb1 != nil:", cb1 != nil, "cb2 == nil:", cb2 == nil, "err:", err)

	select {}
}
```

## Self-Unregistering Inside a Callback: `Exit`

`gfsnotify.Exit()` is intended to be called only inside a callback function to automatically remove that callback itself from the watcher (internally raising a sentinel panic caught by `gfsnotify`, which invokes `RemoveCallback`). See [File Watching - Remove](https://goframe.org/en/docs/components/os-gfsnotify-remove) for details.

```go
_, err := gfsnotify.Add(path, func(event *gfsnotify.Event) {
	if event.IsWrite() {
		// Automatically remove this callback after handling the first write event
		gfsnotify.Exit()
	}
})
```

## Standalone Watcher: `Watcher` Methods

Besides the package-level default watcher (`gfsnotify.Add` / `AddOnce` / `Remove` / `RemoveCallback`), you can create an independent `*Watcher` with `gfsnotify.New()` for explicit lifecycle control:

| Signature | Description |
| --- | --- |
| `New() (*Watcher, error)` | Creates a standalone `*Watcher` instance (subject to OS `inotify` instance limits; most applications can use the default watcher directly). |
| `(w *Watcher) Add(path string, callbackFunc func(event *Event), option ...WatchOption) (callback *Callback, err error)` | Adds a watch callback for `path` (recursive by default for directories). |
| `(w *Watcher) AddOnce(name, path string, callbackFunc func(event *Event), option ...WatchOption) (callback *Callback, err error)` | Idempotently registers a watch callback under unique `name`. |
| `(w *Watcher) ReAdd(path string) error` | Re-registers `path` with the underlying OS watcher while preserving all callbacks already bound to `path` (useful after a file is recreated or replaced). |
| `(w *Watcher) Close()` | Closes the watcher, releases underlying OS watch handles, waits for the watch loop to stop, and cleanly closes the internal event queue. |

Example:

```go
package main

import (
	"context"

	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/os/gfsnotify"
)

func main() {
	var (
		ctx    = context.Background()
		logger = g.Log()
		path   = "/home/john/temp"
	)
	watcher, err := gfsnotify.New()
	if err != nil {
		logger.Fatal(ctx, err)
	}
	defer watcher.Close()

	_, err = watcher.Add(path, func(event *gfsnotify.Event) {
		logger.Debug(ctx, "event:", event)
	})
	if err != nil {
		logger.Fatal(ctx, err)
	}

	// Re-attach the underlying watch if needed while keeping existing callbacks
	if err = watcher.ReAdd(path); err != nil {
		logger.Error(ctx, err)
	}

	select {}
}
```
