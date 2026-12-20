---
title: "File Watching - Remove"
url: "https://goframe.org/en/docs/components/os-gfsnotify-remove"
markdown_url: "https://goframe.org/en/docs/components/os-gfsnotify-remove.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Components"
category: "Components / OS & System / 文件监控-gfsnotify"
published: "2024-11-24"
updated: "2026-12-18"
description: "Complete guide to removing file and directory watches in GoFrame with os/gfsnotify using Remove, RemoveCallback, and Exit. Explains the signature difference between package-level gfsnotify.RemoveCallback returning error and instance method (*Watcher).RemoveCallback with no return value, automatic underlying watch cleanup when the last callback is removed, and complete examples for ID-based removal and in-callback Exit."
keywords: ["GoFrame", "GoFrame framework", "gfsnotify", "file watching", "remove watch", "Remove", "RemoveCallback", "Exit", "callback removal", "callbackID", "Watcher", "directory watching", "inotify", "file callback", "resource cleanup"]
---

# File Watching - Remove

## Removal Methods Overview

`gfsnotify` supports removing watches by path, removing an individual callback by ID, or self-removing from inside a callback:

| Signature | Description |
| --- | --- |
| `gfsnotify.Remove(path string) error` | Removes watching and all associated callbacks for `path` on the default watcher (recursively if `path` is a directory). |
| `(w *Watcher) Remove(path string) error` | Removes watching and all associated callbacks for `path` on a specific `Watcher` instance. |
| `gfsnotify.RemoveCallback(callbackID int) error` | Removes the single callback identified by `callbackID` on the default watcher; **returns an `error`** (returns an invalid-parameter error if `callbackID` is not found). |
| `(w *Watcher) RemoveCallback(callbackID int)` | Removes the single callback identified by `callbackID` on a specific `Watcher` instance; **has no return value** (silently returns if `callbackID` is not found). |
| `gfsnotify.Exit()` | Called only inside a callback function to automatically remove the current callback itself. |

The `callbackID` argument comes from the unique `Id` field of the `*gfsnotify.Callback` returned when adding the watch.

:::note Important Details
1. **Return value difference**: The package-level function `gfsnotify.RemoveCallback(callbackID int) error` checks whether `callbackID` exists and returns an `error`, whereas the instance method `(*Watcher).RemoveCallback(callbackID int)` **returns nothing**.
2. **Automatic underlying watch cleanup**: When the last callback on a path is removed via `RemoveCallback` or `Exit()`, if neither that path nor its subdirectories are still needed by other callbacks or a recursive ancestor callback, `gfsnotify` automatically removes the underlying `fsnotify` watches to prevent `inotify` watch leaks. If the callback was registered via `AddOnce`, its unique `name` is also released.
3. **Self-removal inside callbacks**: In addition to storing `cb.Id` and calling `RemoveCallback` externally, you can call `gfsnotify.Exit()` directly inside a callback function to unregister it automatically (never call `Exit()` outside a callback).
:::

## Example 1: Removing Callbacks by ID

When multiple callbacks are registered on the same file or directory, remove individual callbacks with `RemoveCallback`:

```go
package main

import (
	"context"
	"time"

	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/os/gfsnotify"
	"github.com/gogf/gf/v2/os/gtimer"
)

func main() {
	var (
		ctx    = context.Background()
		logger = g.Log()
	)
	c1, err := gfsnotify.Add("/home/john/temp/log", func(event *gfsnotify.Event) {
		logger.Debug(ctx, "callback1")
	})
	if err != nil {
		panic(err)
	}
	c2, err := gfsnotify.Add("/home/john/temp/log", func(event *gfsnotify.Event) {
		logger.Debug(ctx, "callback2")
	})
	if err != nil {
		panic(err)
	}
	// Remove callback c1 after 5 seconds, leaving only c2
	gtimer.SetTimeout(ctx, 5*time.Second, func(ctx context.Context) {
		err = gfsnotify.RemoveCallback(c1.Id)
		logger.Debug(ctx, "remove callback c1", err)
	})
	// Remove callback c2 after 10 seconds; all callbacks are removed and no more logs are output
	gtimer.SetTimeout(ctx, 10*time.Second, func(ctx context.Context) {
		err = gfsnotify.RemoveCallback(c2.Id)
		logger.Debug(ctx, "remove callback c2", err)
	})

	select {}
}
```

## Example 2: Timed Removal of Directory Watch Callback

```go
package main

import (
	"context"
	"time"

	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/os/gfsnotify"
	"github.com/gogf/gf/v2/os/gtimer"
)

func main() {
	var (
		ctx      = context.Background()
		logger   = g.Log()
		callback = func(event *gfsnotify.Event) {
			logger.Debug(ctx, "callback")
		}
	)
	cb, err := gfsnotify.Add("/home/john/temp", callback)
	if err != nil {
		panic(err)
	}

	// Create, modify, or delete files and directories during this period

	// Remove the callback after 20 seconds; underlying directory and subdirectory watches are also cleaned up
	gtimer.SetTimeout(ctx, 20*time.Second, func(ctx context.Context) {
		err = gfsnotify.RemoveCallback(cb.Id)
		logger.Debug(ctx, "remove callback", err)
	})

	select {}
}
```

## Example 3: Auto-Removing Inside a Callback via `Exit`

For one-shot events or conditional termination, call `gfsnotify.Exit()` directly inside the callback function so the framework removes the current callback automatically:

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
	)
	_, err := gfsnotify.Add("/home/john/temp/log", func(event *gfsnotify.Event) {
		logger.Debug(ctx, "received event:", event)
		if event.IsRemove() || event.IsRename() {
			logger.Debug(ctx, "auto removing current callback")
			// Automatically remove the current callback function
			gfsnotify.Exit()
		}
	})
	if err != nil {
		panic(err)
	}

	select {}
}
```
