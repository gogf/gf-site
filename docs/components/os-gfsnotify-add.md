---
title: "文件监控-添加监控"
url: "https://goframe.org/docs/components/os-gfsnotify-add"
markdown_url: "https://goframe.org/docs/components/os-gfsnotify-add.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "组件列表"
category: "组件列表 / 系统相关 / 文件监控-gfsnotify"
published: "2024-11-13"
updated: "2024-11-17"
description: "定义与实现文件监控功能，利用GoFrame框架中的gfsnotify库实现对指定目录下文件的创建、写入、删除、重命名和权限修改等事件进行监控。支持递归监控，自动检测目录及子目录中文件的变化，并灵活设置监控选项，实时输出与目录相关的文件事件信息。"
keywords: ["添加监控", "文件监控", "GoFrame框架", "gfsnotify", "递归监控", "文件修改", "目录监控", "文件事件", "文件变化", "监控选项"]
---

# 文件监控-添加监控

## 添加监控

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
                logger.Debug(ctx, "创建文件 : ", event.Path)
            }
            if event.IsWrite() {
                logger.Debug(ctx, "写入文件 : ", event.Path)
            }
            if event.IsRemove() {
                logger.Debug(ctx, "删除文件 : ", event.Path)
            }
            if event.IsRename() {
                logger.Debug(ctx, "重命名文件 : ", event.Path)
            }
            if event.IsChmod() {
                logger.Debug(ctx, "修改权限 : ", event.Path)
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

其中 `/home/john` 参数为一个目录，当我们在 `/home/john` 目录下创建/删除/修改文件时，可以看到 `gfsnotify` 监控到了文件的修改并输出了对应的事件信息。

## 递归监控

我们可以通过`gfsnotify.WatchOption`来设置监控的一些选项，例如是否递归监控。在默认情况下，`Add`方法会执行递归监控，也就是说当目录下的文件(包括子目录下的文件)发生变化时，也会收到文件监控信息回调。

如果在监控目录下创建新的目录，并且新的目录中继续创建新的目录或文件，以此类推，新创建的目录或文件也将自动被监控。
