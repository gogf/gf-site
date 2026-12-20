---
title: "Session-Memory"
url: "https://goframe.org/docs/web/session-memory"
markdown_url: "https://goframe.org/docs/web/session-memory.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "WEB 服务开发"
category: "WEB 服务开发 / Session"
published: "2024-10-21"
updated: "2026-12-18"
description: "详细介绍在GoFrame框架中使用StorageMemory实现基于内存的Session存储。说明StorageMemory底层依托gcache内存缓存组件实现自动过期与续期，单节点访问性能极高但不支持持久化、应用重启即丢失，并提供包含设置、读取与清理Session的完整可运行示例。"
keywords: ["GoFrame", "GoFrame框架", "Session存储", "内存存储", "Session数据", "StorageMemory", "NewStorageMemory", "gsession", "gcache", "ghttp.Server", "SessionMaxAge", "MustData", "Session示例", "Session设置", "Session过期", "Web开发"]
---

# Session-Memory

## 内存存储（`StorageMemory`）

内存存储方式实现简单且读写性能极高，但不会将 `Session` 数据持久化到磁盘或外部存储，因此应用程序重启后所有 `Session` 数据都会丢失，适合单节点部署且允许重启后重新登录的特定业务场景。

`gsession` 的内存存储由 `StorageMemory` 对象实现，底层基于 `GoFrame` 的 `gcache` 内存缓存组件（`*gcache.Cache`）来管理每个会话对应的 `*gmap.StrAnyMap` 对象及其 `TTL` 过期时间；只读请求结束时通过 `cache.UpdateExpire` 自动续期，写入变更时通过 `cache.Set` 更新会话与过期时间。

## 使用示例

```go
package main

import (
	"time"

	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/net/ghttp"
	"github.com/gogf/gf/v2/os/gsession"
	"github.com/gogf/gf/v2/os/gtime"
)

func main() {
	s := g.Server()
	s.SetSessionMaxAge(time.Minute)
	s.SetSessionStorage(gsession.NewStorageMemory())
	s.Group("/", func(group *ghttp.RouterGroup) {
		group.ALL("/set", func(r *ghttp.Request) {
			r.Session.MustSet("time", gtime.Timestamp())
			r.Response.Write("ok")
		})
		group.ALL("/get", func(r *ghttp.Request) {
			r.Response.Write(r.Session.MustData())
		})
		group.ALL("/del", func(r *ghttp.Request) {
			_ = r.Session.RemoveAll()
			r.Response.Write("ok")
		})
	})
	s.SetPort(8199)
	s.Run()
}
```

在该示例中，为了方便观察过期失效，我们将 `Session` 的过期时间设置为 `1分钟`。启动程序后：

1. 首先，访问 [http://127.0.0.1:8199/set](http://127.0.0.1:8199/set) 设置一个 `Session` 变量；
2. 随后，访问 [http://127.0.0.1:8199/get](http://127.0.0.1:8199/get) 可以看到该 `Session` 变量已经设置并成功获取；
3. 接着，停止程序并重新启动，再次访问 [http://127.0.0.1:8199/get](http://127.0.0.1:8199/get)，可以看到 `Session` 变量已经丢失（内存存储不支持重启持久化）。
