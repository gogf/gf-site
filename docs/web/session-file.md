---
title: "Session-File"
url: "https://goframe.org/docs/web/session-file"
markdown_url: "https://goframe.org/docs/web/session-file.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "WEB 服务开发"
category: "WEB 服务开发 / Session"
published: "2024-10-21"
updated: "2026-12-21"
description: "详细介绍在GoFrame框架中使用StorageFile实现Session文件持久化存储的原理与配置方法。解析请求级懒加载、8字节毫秒时间戳TTL校验、脏写回与Unix原子快照落盘、每10秒异步批量刷新TTL及每小时自动清理过期文件的机制，说明默认目录、NewStorageFile及AES加密开关，并提供完整可运行示例。"
keywords: ["GoFrame", "GoFrame框架", "Session", "文件存储", "ghttp.Server", "StorageFile", "NewStorageFile", "DefaultStorageFilePath", "DefaultStorageFileUpdateTTLInterval", "DefaultStorageFileClearExpiredInterval", "SetCryptoEnabled", "SetCryptoKey", "原子写入", "JSON序列化", "会话管理", "Session持久化"]
---

# Session-File

## 文件存储（`StorageFile`）

在默认情况下，`ghttp.Server` 未显式指定 `SessionStorage` 时会自动使用文件存储，由 `gsession.StorageFile` 对象实现。它适合单节点部署且需要持久化 `Session`（进程重启不丢失）的业务场景。

### 工作原理

`StorageFile` 为每个会话在存储目录下维护一个独立的 `<sessionId>.session` 文件（文件首部 `8` 字节为大端/小端二进制编码的毫秒级时间戳，其后为 `JSON` 序列化后的会话数据）。具体执行流程如下：

1. **请求级懒加载与内存操作**：在单次请求中首次访问 `Session` 时，`StorageFile.GetSession` 会读取对应的 `.session` 文件，解析文件首部 `8` 字节的毫秒时间戳并与 `TTL` 比对校验是否过期；未过期则通过 `json.UnmarshalUseNumber` 反序列化加载到当前请求的内存对象（`*gmap.StrAnyMap`）中。该请求内的后续读写操作均在内存中完成（注意：`v2` 版本的 `StorageFile` 不使用 `gcache` 做跨请求内存缓存，每次请求首次访问 `Session` 时均从磁盘读取最新文件内容）。
2. **仅变更时落盘与并发安全快照写入**：当请求结束执行 `Session.Close()` 时，**仅当 `Session` 被标记为 `dirty`（数据有增删改）**，才会调用 `SetSession` 将当前请求的会话数据通过 `json.Marshal` 序列化并连同最新时间戳写回文件。在 `Unix` 平台（`Linux`、`macOS` 等）上，写入操作会先在同一目录创建临时文件写入完整内容，关闭后再通过 `os.Rename` 原子替换目标 `.session` 文件；自 `v2.10.7` 起，在非 `Unix` 平台（如 `Windows`）上改为在进程级读写锁保护下将时间戳头与 `JSON` 内容在内存中合并后单次写入，并在读取路径加读锁保护，消除同进程并发读写时读到空会话文件导致意外登出的问题。
3. **路径穿越防护**：`StorageFile` 在拼接与访问文件路径时，会校验 `sessionId` 的本地路径合法性并解析符号链接，确保不会越界读写存储目录之外的文件。

:::tip
由于涉及磁盘 `I/O`，`StorageFile` 针对只读请求的 `TTL` 续期与过期文件回收采用了后台定时器异步批处理机制：

- **只读请求 `TTL` 异步刷新**：如果本次请求仅读取了非空 `Session` 而未修改数据（`!dirty && size > 0`），`UpdateTTL` 不会立即执行文件写入，而是将 `sessionId` 加入内存待更新集合（要求 `TTL >= 10秒`）。后台定时器每隔 **`10秒`**（`gsession.DefaultStorageFileUpdateTTLInterval = 10 * time.Second`）批量覆盖更新这些 `.session` 文件首部的 `8` 字节时间戳，从而在不增加单次请求延迟的前提下实现活跃会话自动续期。
- **过期文件定期清理**：后台定时器每隔 **`1小时`**（`gsession.DefaultStorageFileClearExpiredInterval = time.Hour`）扫描存储目录下的 `*.session` 文件，自动删除已过期的会话文件（自 `v2.10.7` 起，读取完文件首部时间戳后会立即关闭文件句柄再执行删除，修复了 `Windows` 平台因句柄未关闭导致过期文件无法清理的问题）。
:::

### 存储目录与加密配置

- **默认存储目录**：`gsession.DefaultStorageFilePath` 默认为 `gfile.Temp("gsessions")`（系统临时目录下的 `gsessions` 文件夹）。在 `ghttp.Server` 中使用默认文件存储时，如果配置了 `ServerConfig.SessionPath`（默认值即 `DefaultStorageFilePath`），文件实际保存在 `<SessionPath>/<ServerName>` 子目录下；也可以直接通过 `gsession.NewStorageFile(path, ttl)` 手动构造并调用 `s.SetSessionStorage(...)` 注册（当 `path` 为空字符串 `""` 时使用默认目录；当传入自定义 `path` 时，该目录必须已存在且可写）。
- **文件内容 `AES` 加密**：`StorageFile` 支持开启 `AES` 加密存储，避免 `.session` 文件以明文 `JSON` 形式保存在磁盘上。通过 `storage.SetCryptoEnabled(true)` 开启加密，并提供了 `storage.SetCryptoKey(key []byte)` 方法配置密钥（注：在 `v2.10.6` 中，开启加密后底层加解密默认使用包级变量 `gsession.DefaultStorageFileCryptoKey`，默认值为 `32` 字节 `[]byte("Session storage file crypto key!")`）。

```go
storage := gsession.NewStorageFile("", time.Hour)
storage.SetCryptoEnabled(true)
s.SetSessionStorage(storage)
```

## 使用示例

```go
package main

import (
	"time"

	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/net/ghttp"
	"github.com/gogf/gf/v2/os/gtime"
)

func main() {
	s := g.Server()
	s.SetSessionMaxAge(time.Minute)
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
3. 接着，停止程序并重新启动，再次访问 [http://127.0.0.1:8199/get](http://127.0.0.1:8199/get)，可以看到 `Session` 变量已经从文件存储中恢复；
4. 停止访问并等待 `1分钟` 后，再次访问 [http://127.0.0.1:8199/get](http://127.0.0.1:8199/get)，可以看到已经无法获取该 `Session`，因为该 `Session` 已经过期。
