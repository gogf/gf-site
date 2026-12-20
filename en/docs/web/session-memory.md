---
title: "Session - Memory"
url: "https://goframe.org/en/docs/web/session-memory"
markdown_url: "https://goframe.org/en/docs/web/session-memory.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Web Server"
category: "Web Server / Session"
published: "2024-11-24"
updated: "2026-12-18"
description: "A guide to in-memory Session storage using StorageMemory in GoFrame. Explains how StorageMemory is backed by the gcache in-memory cache component for automatic TTL expiration and renewal, delivering maximum single-node performance without restart persistence, along with a complete runnable example."
keywords: ["GoFrame", "GoFrame Framework", "Session Storage", "Memory Storage", "Session Data", "StorageMemory", "NewStorageMemory", "gsession", "gcache", "ghttp.Server", "SessionMaxAge", "MustData", "Session Example", "Session Configuration", "Session Expiration", "Web Development"]
---

# Session - Memory

## Memory Storage (`StorageMemory`)

Memory storage is simple and delivers the highest read/write performance, but it does not persist `Session` data to disk or external storage. All `Session` data is lost when the application restarts, making it suitable for single-node deployments where session persistence across restarts is not required.

In `gsession`, memory storage is implemented by `StorageMemory`, which is backed by GoFrame's `gcache` in-memory cache component (`*gcache.Cache`). Each session's `*gmap.StrAnyMap` and `TTL` are stored directly in `gcache`: read-only requests refresh expiration via `cache.UpdateExpire`, while modified sessions update data and `TTL` via `cache.Set`.

## Usage Example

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

In this example, to make expiration easy to observe, the `Session` expiration time is set to `1 minute`. After starting the server:

1. First, visit [http://127.0.0.1:8199/set](http://127.0.0.1:8199/set) to set a `Session` variable;
2. Then, visit [http://127.0.0.1:8199/get](http://127.0.0.1:8199/get) to verify that the `Session` variable is set and retrieved;
3. Next, stop and restart the program, then visit [http://127.0.0.1:8199/get](http://127.0.0.1:8199/get) again to confirm that the `Session` variable is gone (memory storage does not persist across restarts).
