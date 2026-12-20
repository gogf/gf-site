---
title: "配置管理-AdapterContent"
url: "https://goframe.org/docs/core/gcfg-interface-adapter-content"
markdown_url: "https://goframe.org/docs/core/gcfg-interface-adapter-content.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "核心组件"
category: "核心组件 / 配置管理 / 配置管理-接口化设计"
published: "2024-10-21"
updated: "2026-12-18"
description: "详细介绍 `GoFrame` 框架 `gcfg` 组件中基于内存配置内容的 `AdapterContent` 实现，支持 `YAML`、`JSON`、`TOML`、`XML`、`INI`、`PROPERTIES` 等多种数据格式，无需依赖外部配置文件。讲解通过 `gcfg.NewAdapterContent` 与 `gcfg.NewWithAdapter` 构建配置对象，以及使用 `SetContent` 动态更新配置并自动触发 `WatcherAdapter` 监听回调的完整方法。"
keywords: ["GoFrame", "GoFrame框架", "配置管理", "gcfg", "AdapterContent", "NewAdapterContent", "SetContent", "NewWithAdapter", "WatcherAdapter", "AdapterContentCtx", "GetAdapterContentCtx", "配置内容", "内存配置", "动态配置", "热更新", "Golang框架"]
---

# 配置管理-AdapterContent

## `AdapterContent`

`AdapterContent` 是基于内存配置内容字符串实现的配置适配器，同时实现了 `gcfg.Adapter` 与 `gcfg.WatcherAdapter` 接口。开发者可以直接提供配置内容字符串来创建配置管理对象，而无需依赖本地配置文件。

配置内容支持自动识别多种数据格式（与 `gjson` / `gcfg` 支持的格式一致，包括 `YAML`、`JSON`、`TOML`、`XML`、`INI`、`PROPERTIES` 等）。

```go
// NewAdapterContent 创建基于自定义配置内容的适配器，content 参数可选
// 若创建时未传入 content，Available(ctx) 将返回 false，直到调用 SetContent 设置有效内容
func NewAdapterContent(content ...string) (*AdapterContent, error)
```

## 基本使用示例

在嵌入式配置、单元测试、从数据库或自定义接口加载配置字符串等无需本地文件的场景下，可以通过 `gcfg.NewAdapterContent` 创建内容适配器，再结合 `gcfg.NewWithAdapter` 构建独立的配置对象（或通过 `g.Cfg().SetAdapter(adapter)` 替换全局配置对象的底层适配器）：

```go
package main

import (
	"fmt"

	"github.com/gogf/gf/v2/os/gcfg"
	"github.com/gogf/gf/v2/os/gctx"
)

const content = `
server:
  address:       ":8888"
  openapiPath:   "/api.json"
  swaggerPath:   "/swagger"
  dumpRouterMap: false

database:
  default:
    link:  "mysql:root:12345678@tcp(127.0.0.1:3306)/test"
    debug: true
`

func main() {
	var ctx = gctx.New()
	adapter, err := gcfg.NewAdapterContent(content)
	if err != nil {
		panic(err)
	}
	config := gcfg.NewWithAdapter(adapter)
	fmt.Println(config.MustGet(ctx, "server.address").String())
	fmt.Println(config.MustGet(ctx, "database.default").Map())
}
```

运行后，终端输出：

```text
:8888
map[debug:true link:mysql:root:12345678@tcp(127.0.0.1:3306)/test]
```

## 动态更新配置与监听回调（`SetContent`）

`AdapterContent` 提供了 `SetContent` 方法用于在运行时动态更新配置内容：

```go
func (a *AdapterContent) SetContent(content string) error
```

调用 `SetContent` 时，适配器会通过 `gjson.LoadContent` 解析新内容并原子替换内部并发安全缓存；更新成功后，还会自动向所有已注册的 `WatcherAdapter` 监听器异步派发变更通知，并在回调的 `ctx` 中注入 `*gcfg.AdapterContentCtx`（操作类型为 `gcfg.OperationSet`，可通过 `gcfg.GetAdapterContentCtx(ctx)` 读取操作类型与最新配置内容）。

正因如此，`AdapterContent` 也可以直接搭配 `gcfg.Loader[T]` 实现内存配置的动态热更新：

```go
package main

import (
	"context"
	"fmt"
	"time"

	"github.com/gogf/gf/v2/os/gcfg"
	"github.com/gogf/gf/v2/os/gctx"
)

func main() {
	ctx := gctx.New()
	adapter, err := gcfg.NewAdapterContent(`{"server": {"address": ":8000"}}`)
	if err != nil {
		panic(err)
	}

	// 注册 WatcherAdapter 回调，监听 SetContent 触发的配置变更
	done := make(chan struct{}, 1)
	adapter.AddWatcher("content-watcher", func(cbCtx context.Context) {
		contentCtx := gcfg.GetAdapterContentCtx(cbCtx)
		fmt.Printf("operation=%s, content=%s\n", contentCtx.GetOperation(), contentCtx.GetContent())
		done <- struct{}{}
	})

	config := gcfg.NewWithAdapter(adapter)
	fmt.Println("before:", config.MustGet(ctx, "server.address").String())

	// 动态更新配置内容，将自动触发已注册的监听回调
	if err = adapter.SetContent(`{"server": {"address": ":9000"}}`); err != nil {
		panic(err)
	}
	fmt.Println("after:", config.MustGet(ctx, "server.address").String())

	// 等待异步观察者回调完成
	select {
	case <-done:
	case <-time.After(time.Second):
	}
}
```

运行后，终端输出类似：

```text
before: :8000
after: :9000
operation=set, content={"server": {"address": ":9000"}}
```

## 相关文档

- [配置管理-接口化设计](https://goframe.org/docs/core/gcfg-interface)
- [配置管理-AdapterFile](https://goframe.org/docs/core/gcfg-interface-adapter-file)
- [配置管理-配置中心适配器](https://goframe.org/docs/core/gcfg-interface-adapter-contrib)
- [配置管理-配置监听回调](https://goframe.org/docs/core/gcfg-watcher)
- [配置管理-Loader加载器](https://goframe.org/docs/core/gcfg-loader)
