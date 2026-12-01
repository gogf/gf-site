---
title: "File Watching - Add"
url: "https://goframe.org/en/docs/components/os-gfsnotify-add"
markdown_url: "https://goframe.org/en/docs/components/os-gfsnotify-add.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Components"
category: "Components / OS & System / 文件监控-gfsnotify"
published: "2024-11-24"
updated: "2024-11-24"
description: "Define and implement file watching functionality, using the gfsnotify library in the GoFrame framework to watch file creation, writing, deletion, renaming, and permission modification events in a specified directory. Supports recursive watching, automatically detecting changes in files within directories and subdirectories, with flexible watching options and real-time output of file event information related to the directory."
keywords: ["Add Watch", "File Watching", "GoFrame Framework", "gfsnotify", "Recursive Watching", "File Modification", "Directory Watching", "File Event", "File Change", "Watching Options"]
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

The `/home/john` parameter is a directory. When we create/delete/modify files in the `/home/john` directory, `gfsnotify` detects the file modifications and outputs the corresponding event information.

## Recursive Watching

We can use `gfsnotify.WatchOption` to set some options for watching, such as whether to enable recursive watching. By default, the `Add` method performs recursive watching, meaning that changes to files within the directory (including those in subdirectories) will also trigger the file watching callback.

If we create new directories under the watched directory and continue to create new directories or files within them, and so on, the newly created directories or files will also be automatically watched.
