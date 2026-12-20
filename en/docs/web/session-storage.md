---
title: "Session - Storage Interface"
url: "https://goframe.org/en/docs/web/session-storage"
markdown_url: "https://goframe.org/en/docs/web/session-storage.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Web Server"
category: "Web Server / Session"
published: "2024-11-24"
updated: "2026-12-18"
description: "A complete guide to developing custom Session storage implementations using the gsession.Storage interface in GoFrame. Provides the exact v2.10.6 Storage interface signatures (including Data and the 3-parameter GetSession), explains embedding StorageBase and the ErrorDisabled fallback mechanism, and includes a ready-to-compile custom Storage implementation example."
keywords: ["GoFrame", "GoFrame Framework", "gsession", "Session-Storage", "Storage Interface", "StorageBase", "ErrorDisabled", "Custom Storage", "GetSession", "SetSession", "UpdateTTL", "Data", "gmap.StrAnyMap", "TTL", "Session Management", "Interface Development"]
---

# Session - Storage Interface

In most scenarios, the built-in `Storage` implementations provided by the `gsession` component are sufficient. For specialized requirements where a custom `Storage` backend is needed, `gsession` fully supports extensibility through its clean interface-based design.

## `Storage` Interface Definition

Source file: [https://github.com/gogf/gf/blob/master/os/gsession/gsession_storage.go](https://github.com/gogf/gf/blob/master/os/gsession/gsession_storage.go)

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

The invocation timing of every method is documented in its comments. When building a custom `Storage`, you can also reference the built-in `StorageMemory`, `StorageFile`, `StorageRedis`, and `StorageRedisHashTable` implementations.

## `StorageBase` and the `ErrorDisabled` Mechanism

In practice, you do not need to manually implement every method of the `Storage` interface—you only need to implement the subset appropriate for your storage backend. However, two core rules apply:

1. **Anonymously embed `gsession.StorageBase` (or explicitly return `gsession.ErrorDisabled`)**: `gsession.StorageBase` (defined in `os/gsession/gsession_storage_base.go`) is a base struct that implements all methods of `Storage` and returns **`gsession.ErrorDisabled`** by default.
2. **`ErrorDisabled` triggers `Session` built-in fallback behavior**: When `Session` receives `gsession.ErrorDisabled` from a `Storage` method, it treats that method as intentionally unimplemented rather than an error and falls back automatically. For example:
   - When `New` returns `ErrorDisabled`, `Session` falls back to `gsession.NewSessionId()` to generate the default `SessionId`;
   - When `Get`, `Data`, `GetSize`, `Set`, `SetMap`, or `Remove` returns `ErrorDisabled`, `Session` automatically reads from or writes to its request-scoped in-memory map `s.data` (`*gmap.StrAnyMap`).

Accordingly, custom `Storage` implementations generally follow one of two patterns:

| Pattern | Built-in Examples | Methods to Override | Use Case |
| --- | --- | --- | --- |
| **Whole-Session Mode** (embed `gsession.StorageBase`) | `StorageMemory`, `StorageFile`, `StorageRedis` | `GetSession`, `SetSession`, `RemoveAll`, `UpdateTTL` (optionally `New`) | Load the entire session into memory on init; write back on dirty or renew TTL on close |
| **Per-Key Direct Mode** (embed `gsession.StorageBase`) | `StorageRedisHashTable` | `Get`, `Data`, `GetSize`, `Set`, `SetMap`, `Remove`, `RemoveAll`, plus `GetSession`, `SetSession`, `UpdateTTL` | Access the backing store directly per field without caching full session data in memory |

:::warning
If a custom struct neither embeds `gsession.StorageBase` nor implements all `11` methods of `gsession.Storage`, it will fail Go's interface satisfaction check at compile time. Even if you write stub methods, returning `nil` instead of `gsession.ErrorDisabled` prevents `Session` from falling back to its internal in-memory map (for example, if `Set` returns `nil` without persisting anything, `Session` will not write the key to `s.data`).
:::

## Custom `Storage` Example

The minimal example below embeds `gsession.StorageBase` to implement a custom whole-session `Storage`:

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

// CustomStorage demonstrates a custom Session storage by embedding gsession.StorageBase.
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

## Notes

- To ensure concurrency safety and performance, the `Storage` interface uses the `gmap.StrAnyMap` container type. For details, see [Map - gmap](https://goframe.org/en/docs/components/container-gmap).
- When creating a `*gmap.StrAnyMap` to return from `GetSession`, pass `safe = true` (i.e., `gmap.NewStrAnyMap(true)` or `gmap.NewStrAnyMapFrom(m, true)`) so concurrent goroutines within the same request can safely access the session.
