---
title: "Session-Storage接口开发"
url: "https://goframe.org/docs/web/session-storage"
markdown_url: "https://goframe.org/docs/web/session-storage.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "WEB 服务开发"
category: "WEB 服务开发 / Session"
published: "2024-10-21"
updated: "2026-12-18"
description: "详细介绍在GoFrame框架中基于gsession.Storage接口开发自定义Session存储的完整方法。提供与v2.10.6源码一致的Storage接口精确签名（含Data与3参数GetSession）、StorageBase基类匿名嵌入与ErrorDisabled默认回退机制说明，并给出可直接编译运行的自定义Storage实现示例。"
keywords: ["GoFrame", "GoFrame框架", "gsession", "Session-Storage", "Storage接口", "StorageBase", "ErrorDisabled", "自定义存储", "GetSession", "SetSession", "UpdateTTL", "Data", "gmap.StrAnyMap", "TTL", "Session管理", "接口开发"]
---

# Session-Storage接口开发

大部分场景下，通过 `gsession` 组件内置提供的常见 `Storage` 实现已经能够满足需求。如果有特殊的业务场景需要自定义开发 `Storage`，`gsession` 也完全支持，因为其存储层采用了清晰的接口化设计。

## `Storage` 接口定义

源码位置：[https://github.com/gogf/gf/blob/master/os/gsession/gsession_storage.go](https://github.com/gogf/gf/blob/master/os/gsession/gsession_storage.go)

```go
// Storage is the interface definition for session storage.
type Storage interface {
	// New creates a custom session id.
	// This function can be used for custom session creation.
	New(ctx context.Context, ttl time.Duration) (sessionId string, err error)

	// Get retrieves and returns certain session value with given key.
	// It returns nil if the key does not exist in the session.
	Get(ctx context.Context, sessionId string, key string) (value any, err error)

	// GetSize retrieves and returns the size of key-value pairs from storage.
	GetSize(ctx context.Context, sessionId string) (size int, err error)

	// Data retrieves all key-value pairs as map from storage.
	Data(ctx context.Context, sessionId string) (sessionData map[string]any, err error)

	// Set sets one key-value session pair to the storage.
	// The parameter `ttl` specifies the TTL for the session id.
	Set(ctx context.Context, sessionId string, key string, value any, ttl time.Duration) error

	// SetMap batch sets key-value session pairs as map to the storage.
	// The parameter `ttl` specifies the TTL for the session id.
	SetMap(ctx context.Context, sessionId string, mapData map[string]any, ttl time.Duration) error

	// Remove deletes key-value pair from specified session from storage.
	Remove(ctx context.Context, sessionId string, key string) error

	// RemoveAll deletes session from storage.
	RemoveAll(ctx context.Context, sessionId string) error

	// GetSession returns the session data as `*gmap.StrAnyMap` for given session from storage.
	// The parameter `ttl` specifies the TTL for this session.
	// This function is called ever when session starts.
	// It returns nil if the session does not exist or its TTL is expired.
	GetSession(ctx context.Context, sessionId string, ttl time.Duration) (*gmap.StrAnyMap, error)

	// SetSession updates the data for specified session id.
	// This function is called ever after session, which is changed dirty, is closed.
	// This copy all session data map from memory to storage.
	SetSession(ctx context.Context, sessionId string, sessionData *gmap.StrAnyMap, ttl time.Duration) error

	// UpdateTTL updates the TTL for specified session id.
	// This function is called ever after session, which is not dirty, is closed.
	UpdateTTL(ctx context.Context, sessionId string, ttl time.Duration) error
}
```

每一个方法的调用时机都在注释中进行了说明，开发者在实现自定义的 `Storage` 时，可以充分参考内置的 `StorageMemory`、`StorageFile`、`StorageRedis` 与 `StorageRedisHashTable` 实现。

## `StorageBase` 基类与 `ErrorDisabled` 机制

在实际开发中，并不是 `Storage` 接口中的所有方法都需要手动实现——开发者可以根据存储引擎的特点选择按需实现部分方法。但需要注意以下核心机制：

1. **必须匿名嵌入 `gsession.StorageBase`（或显式返回 `gsession.ErrorDisabled`）**：`gsession.StorageBase`（定义在 `os/gsession/gsession_storage_base.go`）是框架提供的基类结构体，其对 `Storage` 接口的所有方法均提供了默认实现，并统一返回 **`gsession.ErrorDisabled`**。
2. **`ErrorDisabled` 触发 `Session` 内部回退**：当 `Session` 调用某个 `Storage` 方法收到 `gsession.ErrorDisabled` 时，不会将其视为错误，而是自动回退到默认逻辑。例如：
   - `New` 返回 `ErrorDisabled` 时，自动使用 `gsession.NewSessionId()` 生成默认 `SessionId`；
   - `Get` / `Data` / `GetSize` / `Set` / `SetMap` / `Remove` 返回 `ErrorDisabled` 时，自动读写当前请求内存中的 `s.data`（`*gmap.StrAnyMap`）。

因此，自定义 `Storage` 通常有以下两种实现模式：

| 实现模式 | 典型内置实现 | 需要重写的方法 | 适用场景 |
| --- | --- | --- | --- |
| **整包读写模式**（嵌入 `gsession.StorageBase`） | `StorageMemory`、`StorageFile`、`StorageRedis` | `GetSession`、`SetSession`、`RemoveAll`、`UpdateTTL`（按需重写 `New`） | 请求初始化时整包加载到内存，请求结束后脏写回/续期 |
| **单键直连模式**（嵌入 `gsession.StorageBase`） | `StorageRedisHashTable` | `Get`、`Data`、`GetSize`、`Set`、`SetMap`、`Remove`、`RemoveAll` 及 `GetSession`、`SetSession`、`UpdateTTL` | 每次字段操作直接访问底层存储，不在内存中保存全量数据 |

:::warning
如果自定义结构体既没有匿名嵌入 `gsession.StorageBase`，也没有完整实现 `Storage` 接口的全部 `11` 个方法，将无法通过 `Go` 编译器的接口检查；即使实现了空方法，如果不返回 `gsession.ErrorDisabled`，也不会触发 `Session` 内部的内存回退逻辑（例如 `Set` 返回 `nil` 但未落盘时，`Session` 不会把数据写入 `s.data`）。
:::

## 自定义 `Storage` 示例

下面展示一个通过匿名嵌入 `gsession.StorageBase` 实现自定义整包读写 `Storage` 的最小示例：

```go
package main

import (
	"context"
	"time"

	"github.com/gogf/gf/v2/container/gmap"
	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/net/ghttp"
	"github.com/gogf/gf/v2/os/gcache"
	"github.com/gogf/gf/v2/os/gsession"
	"github.com/gogf/gf/v2/os/gtime"
)

// CustomStorage 自定义 Session 存储示例（匿名嵌入 gsession.StorageBase）
type CustomStorage struct {
	gsession.StorageBase
	cache *gcache.Cache
}

func NewCustomStorage() *CustomStorage {
	return &CustomStorage{
		cache: gcache.New(),
	}
}

func (s *CustomStorage) GetSession(ctx context.Context, sessionId string, ttl time.Duration) (*gmap.StrAnyMap, error) {
	v, err := s.cache.Get(ctx, sessionId)
	if err != nil {
		return nil, err
	}
	if v != nil && !v.IsNil() {
		if m, ok := v.Val().(*gmap.StrAnyMap); ok {
			return m, nil
		}
	}
	return gmap.NewStrAnyMap(true), nil
}

func (s *CustomStorage) SetSession(ctx context.Context, sessionId string, sessionData *gmap.StrAnyMap, ttl time.Duration) error {
	return s.cache.Set(ctx, sessionId, sessionData, ttl)
}

func (s *CustomStorage) RemoveAll(ctx context.Context, sessionId string) error {
	_, err := s.cache.Remove(ctx, sessionId)
	return err
}

func (s *CustomStorage) UpdateTTL(ctx context.Context, sessionId string, ttl time.Duration) error {
	_, err := s.cache.UpdateExpire(ctx, sessionId, ttl)
	return err
}

func main() {
	s := g.Server()
	s.SetSessionMaxAge(time.Minute)
	s.SetSessionStorage(NewCustomStorage())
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

## 注意事项

- 为了提高 `Session` 的并发安全性与执行性能，接口中使用了 `gmap.StrAnyMap` 并发安全字典容器类型，开发时可参考章节：[字典类型-gmap](https://goframe.org/docs/components/container-gmap)。
- 在创建 `*gmap.StrAnyMap` 返回给 `Session` 时，建议传入 `safe = true`（即 `gmap.NewStrAnyMap(true)` 或 `gmap.NewStrAnyMapFrom(m, true)`），保证同一请求内多协程并发访问 `Session` 的安全性。
