---
title: "文件监控-添加监控"
url: "https://goframe.org/docs/components/os-gfsnotify-add"
markdown_url: "https://goframe.org/docs/components/os-gfsnotify-add.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "组件列表"
category: "组件列表 / 系统相关 / 文件监控-gfsnotify"
published: "2024-11-13"
updated: "2026-12-18"
description: "详细介绍如何在 GoFrame 框架中使用 os/gfsnotify 组件为文件与目录添加实时变动监控，全面涵盖基本监控回调注册、文件创建写入删除重命名与权限变更五类事件位掩码常量及便捷判断方法、通过监控选项灵活开启或关闭目录递归监听、基于唯一名称避免重复注册的幂等监控添加、回调函数内自动注销自身以及独立监控实例的重新挂载与优雅关闭管理。"
keywords: ["GoFrame", "GoFrame框架", "gfsnotify", "文件监控", "添加监控", "WatchOption", "NoRecursive", "递归监控", "AddOnce", "Exit", "Watcher", "ReAdd", "Close", "Op事件常量", "文件事件", "目录监控"]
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

其中 `/home/john/temp` 参数为一个目录，当我们在 `/home/john/temp` 目录下创建、删除或修改文件时，可以看到 `gfsnotify` 监控到了文件变化并输出对应的事件信息。

## 事件类型与位掩码常量

`gfsnotify` 定义了事件操作位掩码类型 `Op`（`uint32`）及对应的 5 个事件常量：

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

在回调函数收到的 `*gfsnotify.Event` 对象中，既可以直接检查 `event.Op` 位掩码（例如 `event.Op&gfsnotify.WRITE == gfsnotify.WRITE`），也可以直接调用对应的便捷判断方法：

| 事件常量 | 便捷判断方法 | 说明 |
| --- | --- | --- |
| `gfsnotify.CREATE` | `event.IsCreate()` | 创建文件或目录 |
| `gfsnotify.WRITE` | `event.IsWrite()` | 写入文件内容 |
| `gfsnotify.REMOVE` | `event.IsRemove()` | 删除文件或目录 |
| `gfsnotify.RENAME` | `event.IsRename()` | 重命名文件或目录 |
| `gfsnotify.CHMOD` | `event.IsChmod()` | 修改文件或目录权限 |

## `WatchOption` 与递归监控

`gfsnotify.WatchOption` 用于配置监控选项，其结构体定义如下：

```go
type WatchOption struct {
	// NoRecursive 显式指定关闭递归监控。
	// 递归监控会同时监控当前目录下已有以及后续新建的所有子目录与子文件。
	// 默认值为 false，即默认开启递归监控。
	NoRecursive bool
}
```

- **默认递归监控**：不传 `WatchOption` 或传入 `gfsnotify.WatchOption{}`（`NoRecursive: false`）时，`Add` / `AddOnce` 会递归监控该目录及其所有子目录。如果在监控目录下新建了子目录，并在其中继续创建子目录或文件，新创建的目录与文件也会自动纳入监控。
- **关闭递归监控**：如果仅希望监控当前目录本身及其直接子项，不递归监控深层子目录，可传入 `gfsnotify.WatchOption{NoRecursive: true}`：

```go
_, err := gfsnotify.Add(path, callback, gfsnotify.WatchOption{
	NoRecursive: true,
})
```

## 幂等注册监控：`AddOnce`

`AddOnce` 允许按全局唯一的 `name` 注册监控回调，确保同一个命名监控只会被添加一次：

```go
func AddOnce(name, path string, callbackFunc func(event *Event), option ...WatchOption) (callback *Callback, err error)
```

- 当使用同一个非空 `name` 多次调用 `AddOnce` 时，只有首次调用会生效并返回对应的 `*Callback`；后续使用相同 `name` 的调用不会重复注册，直接返回 `(nil, nil)`。
- 当该回调通过 `RemoveCallback`（或 `Exit()`）移除后，该 `name` 会自动释放，之后可再次注册。

使用示例：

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
	// 相同 name 的第二次调用不会重复注册，cb2 为 nil，err 为 nil
	cb2, err := gfsnotify.AddOnce("config-watcher", path, func(event *gfsnotify.Event) {
		logger.Debug(ctx, "will not be registered")
	})
	logger.Debug(ctx, "cb1 != nil:", cb1 != nil, "cb2 == nil:", cb2 == nil, "err:", err)

	select {}
}
```

## 回调内自注销：`Exit`

`gfsnotify.Exit()` 仅在回调函数内部调用，用于让当前回调在执行后自动将自身从监控器中注销（底层会触发并捕获内部退出信号，随后自动执行 `RemoveCallback`）。详见 [文件监控-移除监控](https://goframe.org/docs/components/os-gfsnotify-remove)。

```go
_, err := gfsnotify.Add(path, func(event *gfsnotify.Event) {
	if event.IsWrite() {
		// 处理完首次写入事件后自动移除当前回调
		gfsnotify.Exit()
	}
})
```

## 独立监控实例：`Watcher` 常用方法

除包级默认监控器（`gfsnotify.Add` / `AddOnce` / `Remove` / `RemoveCallback`）外，也可以通过 `gfsnotify.New()` 创建独立的 `*Watcher` 实例进行精细化生命周期管理：

| 方法签名 | 说明 |
| --- | --- |
| `New() (*Watcher, error)` | 创建一个独立的 `*Watcher` 实例（受系统 `inotify` 实例数限制，大多数场景直接使用包级默认监控器即可）。 |
| `(w *Watcher) Add(path string, callbackFunc func(event *Event), option ...WatchOption) (callback *Callback, err error)` | 为指定路径添加监控回调，默认递归监控目录。 |
| `(w *Watcher) AddOnce(name, path string, callbackFunc func(event *Event), option ...WatchOption) (callback *Callback, err error)` | 按唯一名称 `name` 幂等注册监控回调。 |
| `(w *Watcher) ReAdd(path string) error` | 在保留该路径已绑定回调的前提下，将 `path` 重新注册到底层文件系统监控器（适用于文件被重建或替换后需要重新挂载监听的场景）。 |
| `(w *Watcher) Close()` | 关闭监控器，释放底层系统监控句柄，等待监听循环退出并安全关闭内部事件队列。 |

使用示例：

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

	// 需要时可调用 ReAdd 重新挂载底层监听并保留既有回调
	if err = watcher.ReAdd(path); err != nil {
		logger.Error(ctx, err)
	}

	select {}
}
```
