---
title: "Session Management"
url: "https://goframe.org/en/docs/components/os-gsession"
markdown_url: "https://goframe.org/en/docs/components/os-gsession.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Components"
category: "Components / OS & System"
published: "2026-12-18"
updated: "2026-12-18"
description: "Comprehensive guide to the standalone os/gsession session management component in GoFrame, covering Manager, Session, and Storage core objects and interfaces, four built-in persistence storage adapters, and complete standalone usage examples outside ghttp.Request for TCP and gRPC services including manual Close flushing."
keywords: ["GoFrame", "GoFrame Framework", "gsession", "Session Management", "Session", "SessionManager", "Storage", "StorageFile", "StorageMemory", "StorageRedis", "StorageRedisHashTable", "NewSessionId", "ErrorDisabled", "Concurrency Safe", "Non-HTTP Session", "TCP Session", "gRPC Session"]
---

# Session Management

## Introduction

The `gsession` component (`github.com/gogf/gf/v2/os/gsession`) provides high-performance, concurrency-safe, and extensible session management. While seamlessly integrated into `ghttp.Server` for HTTP sessions, `gsession` is completely decoupled from `net/http` and `ghttp.Request`, allowing direct standalone use in non-HTTP scenarios such as `TCP`, `gRPC`, `WebSocket`, message queue consumers, or custom RPC protocols.

**API Reference**: [https://pkg.go.dev/github.com/gogf/gf/v2/os/gsession](https://pkg.go.dev/github.com/gogf/gf/v2/os/gsession)

:::tip
If you are using sessions through `r.Session` inside an HTTP service, please refer to the detailed [Session](https://goframe.org/en/docs/web/session) section.
:::

## Core Objects and Interfaces

The `gsession` component consists of the following core objects, interfaces, and helpers:

| Name | Kind | Description |
| --- | --- | --- |
| `gsession.Manager` | Struct | Session manager that maintains the session expiration duration (`TTL`) and underlying storage adapter (`Storage`). Created via `gsession.New(ttl, storage...)`, defaulting to `StorageFile`. |
| `gsession.Session` | Struct | Concurrency-safe session data object bound to a single request/context, using lazy initialization (`Lazy Initialization`). Obtained via `manager.New(ctx, sessionId...)`. |
| `gsession.Storage` | Interface | Storage persistence abstraction defining session ID creation, key-value operations, batch operations, full session loading/flushing, and `TTL` renewal. |
| `gsession.StorageBase` | Struct | Default base implementation of `Storage` whose methods return `gsession.ErrorDisabled`, allowing custom storage adapters to override only the methods they need. |
| `gsession.NewSessionId()` | Function | Generates a unique 32-byte random `SessionId` string (backed by `guid.S()`). |
| `gsession.ErrorDisabled` | Error Variable | Indicates that a specific granular storage method is not enabled by the current `Storage` implementation (code `gcode.CodeNotSupported`), instructing `Session` to fall back to its in-memory map and flush changes on `Close()`. |

### Common `Manager` Methods

- `gsession.New(ttl time.Duration, storage ...Storage) *Manager`: Creates a session manager; defaults to `NewStorageFile(DefaultStorageFilePath, ttl)` when `storage` is omitted.
- `manager.New(ctx context.Context, sessionId ...string) *Session`: Creates a new `Session` or restores an existing one for the given `sessionId`.
- `manager.SetStorage(storage Storage)` / `manager.GetStorage() Storage`: Sets or retrieves the underlying storage adapter.
- `manager.SetTTL(ttl time.Duration)` / `manager.GetTTL() time.Duration`: Sets or retrieves the default session expiration duration.

### Built-in `Storage` Implementations

| Implementation | Constructor | Description |
| --- | --- | --- |
| `StorageFile` | `gsession.NewStorageFile(path, ttl)` | Default file-system storage supporting optional AES encryption and periodic batch TTL updates/cleanup. |
| `StorageMemory` | `gsession.NewStorageMemory()` | Pure in-memory storage (backed by `gcache`) with maximum performance for single-node non-persistent workloads. |
| `StorageRedis` | `gsession.NewStorageRedis(redis, prefix...)` | Redis `Key-Value` storage supporting multi-node distributed deployment and periodic batch TTL updates. |
| `StorageRedisHashTable` | `gsession.NewStorageRedisHashTable(redis, prefix...)` | Redis `HashTable` storage reading/writing individual fields directly, well suited for large distributed sessions. |

### Common `Session` Methods

- **Lifecycle & Identity**: `Id()`, `SetId(id)`, `SetIdFunc(f)`, `RegenerateId(deleteOld)`, `IsDirty()`, `Close()`.
- **Data Operations**: `Set(key, value)`, `SetMap(data)`, `Get(key, def...)`, `Data()`, `Size()`, `Contains(key)`, `Remove(keys...)`, `RemoveAll()`.
- **Convenience `Must*` Methods**: `MustId()`, `MustGet(...)`, `MustSet(...)`, `MustSetMap(...)`, `MustContains(...)`, `MustData()`, `MustSize()`, `MustRemove(...)`, `MustRegenerateId(...)` (panic on error).

## Standalone Usage Example (Non-HTTP Scenarios)

Inside `ghttp.Server`, the framework automatically calls `session.Close()` when each HTTP request finishes. When using `gsession` directly outside `ghttp.Request` (for example in TCP handlers, gRPC interceptors, or custom RPC handlers), you should create a `*gsession.Session` per request via `manager.New(ctx, sessionId)` and **always call `defer session.Close()`** so that modified session data is flushed to `Storage` (`SetSession`) and unmodified active sessions have their TTL refreshed (`UpdateTTL`).

The complete example below demonstrates creating, restoring, regenerating, and destroying sessions with `gsession` independently of an HTTP server:

```go
package main

import (
	"context"
	"fmt"
	"time"

	"github.com/gogf/gf/v2/os/gctx"
	"github.com/gogf/gf/v2/os/gsession"
)

func main() {
	ctx := gctx.New()

	// 1. Create a reusable Session Manager (can be swapped for NewStorageFile / NewStorageRedis / NewStorageRedisHashTable)
	manager := gsession.New(30*time.Minute, gsession.NewStorageMemory())

	// 2. Simulate the first request (e.g., TCP/gRPC login): create a session and store data
	sessionId, err := handleLogin(ctx, manager, 10001, "alice")
	if err != nil {
		panic(err)
	}
	fmt.Println("Created SessionId:", sessionId)

	// 3. Simulate a subsequent request: restore the session by client-provided sessionId
	if err = handleBizRequest(ctx, manager, sessionId); err != nil {
		panic(err)
	}

	// 4. Simulate privilege change / session fixation protection: regenerate SessionId and remove old data
	newSessionId, err := handleRegenerate(ctx, manager, sessionId)
	if err != nil {
		panic(err)
	}
	fmt.Println("Regenerated SessionId:", newSessionId)

	// 5. Simulate logout: clear and destroy the session
	if err = handleLogout(ctx, manager, newSessionId); err != nil {
		panic(err)
	}
}

func handleLogin(ctx context.Context, manager *gsession.Manager, userId int, username string) (string, error) {
	session := manager.New(ctx)
	// When using gsession standalone, always call Close() to flush dirty data to Storage and refresh TTL
	defer func() {
		if err := session.Close(); err != nil {
			fmt.Println("session close error:", err)
		}
	}()

	// To customize SessionId generation, call SetId or SetIdFunc before lazy initialization occurs
	if err := session.SetIdFunc(func(ttl time.Duration) string {
		return "custom_" + gsession.NewSessionId()
	}); err != nil {
		return "", err
	}

	if err := session.SetMap(map[string]any{
		"user_id":  userId,
		"username": username,
		"login_at": time.Now().Unix(),
	}); err != nil {
		return "", err
	}
	return session.Id()
}

func handleBizRequest(ctx context.Context, manager *gsession.Manager, sessionId string) error {
	session := manager.New(ctx, sessionId)
	defer func() {
		if err := session.Close(); err != nil {
			fmt.Println("session close error:", err)
		}
	}()

	userId, err := session.Get("user_id")
	if err != nil {
		return err
	}
	username, err := session.Get("username")
	if err != nil {
		return err
	}
	fmt.Printf("Restored Session -> user_id=%d, username=%s\n", userId.Int(), username.String())
	return nil
}

func handleRegenerate(ctx context.Context, manager *gsession.Manager, sessionId string) (string, error) {
	session := manager.New(ctx, sessionId)
	defer func() {
		if err := session.Close(); err != nil {
			fmt.Println("session close error:", err)
		}
	}()

	// Passing true immediately deletes the old SessionId's stored data
	return session.RegenerateId(true)
}

func handleLogout(ctx context.Context, manager *gsession.Manager, sessionId string) error {
	session := manager.New(ctx, sessionId)
	defer func() {
		if err := session.Close(); err != nil {
			fmt.Println("session close error:", err)
		}
	}()

	return session.RemoveAll()
}
```

## Notes

- **Create a `Session` per request and always call `Close()`**: Reuse `gsession.Manager` across the application lifecycle, but create a dedicated `*gsession.Session` per request context via `manager.New(ctx, sessionId)`. Always invoke `defer session.Close()` before the request finishes; otherwise storage adapters that flush on close (`StorageMemory`, `StorageFile`, `StorageRedis`) will neither persist modifications nor renew the TTL.
- **Timing of `SetId` / `SetIdFunc`**: A `Session` initializes lazily on its first operation (`Id()`, `Get()`, `Set()`, etc.). Calling `SetId` or `SetIdFunc` after initialization returns an error with code `gcode.CodeInvalidOperation`.
- **Custom Storage and `ErrorDisabled`**: When writing a custom `Storage`, embed `gsession.StorageBase` so unimplemented granular methods return `gsession.ErrorDisabled`, allowing `Session` to manage in-memory state and synchronize through `GetSession`, `SetSession`, `UpdateTTL`, and `RemoveAll`.

## Related Documentation

- [Session](https://goframe.org/en/docs/web/session)
- [Session - File](https://goframe.org/en/docs/web/session-file)
- [Session - Memory](https://goframe.org/en/docs/web/session-memory)
- [Session - Redis-KeyValue](https://goframe.org/en/docs/web/session-redis-key-value)
- [Session - Redis-HashTable](https://goframe.org/en/docs/web/session-redis-hash-table)
- [Session - RegenerateId](https://goframe.org/en/docs/web/session-regenerate-id)
- [Session - Storage Interface](https://goframe.org/en/docs/web/session-storage)
