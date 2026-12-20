---
title: "Session"
url: "https://goframe.org/en/docs/web/session"
markdown_url: "https://goframe.org/en/docs/web/session.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Web Server"
category: "Web Server / Session"
published: "2024-11-24"
updated: "2026-12-18"
description: "A comprehensive overview of Session management via the gsession component in GoFrame. Covers core abstractions (Manager, Session, Storage), a comparison of the four built-in storage backends, common ghttp.Server Session configuration options, lazy initialization and logout destruction, preventing session fixation attacks with RegenerateId, and Redis driver import guidance."
keywords: ["GoFrame", "GoFrame Framework", "Session Management", "gsession", "HTTP Service", "SessionId", "gfsessionid", "Concurrency Safety", "ghttp.Request", "Session Storage", "StorageFile", "StorageMemory", "StorageRedis", "StorageRedisHashTable", "RegenerateId", "SessionMaxAge", "SessionCookieOutput", "ServerConfig"]
---

# Session

The `GoFrame` framework provides comprehensive `Session` management capabilities implemented by the `gsession` component. Because sessions are most commonly used in `HTTP` services, the sections below focus on using `Session` with `ghttp.Server`.

## Introduction

API Documentation: [https://pkg.go.dev/github.com/gogf/gf/v2/os/gsession](https://pkg.go.dev/github.com/gogf/gf/v2/os/gsession)

You can access the `Session` object for the current request at any time via `ghttp.Request` (or via `g.RequestFromCtx(ctx).Session` inside strict routing controllers), as both `Cookie` and `Session` are exposed directly as public fields on `Request`. The default `Session` expiration time in `GoFrame` is `24 hours`.

By default, `SessionId` is transmitted via `Cookie`, and when absent from cookies, `ghttp.Request` also automatically falls back to reading it from the request `Header` (the default key name is `gfsessionid`, customizable via `ghttp.Server`'s `SetSessionIdName` or the `sessionIdName` config option). All `Session` operations are **concurrency-safe**, which is why the framework encapsulates session data rather than exposing a raw `map`.

In addition, `ghttp.Server` generates `SessionId` values from the client's `RemoteAddr + Header` information using the `guid` package to ensure randomness and uniqueness: [https://github.com/gogf/gf/blob/master/net/ghttp/ghttp_request.go](https://github.com/gogf/gf/blob/master/net/ghttp/ghttp_request.go).

## `gsession` Module

`Session` management is implemented by the standalone `gsession` module and seamlessly integrated into `ghttp.Server`. Because it is decoupled from `ghttp`, it can also be used in other scenarios such as `TCP` or `gRPC` services. The `gsession` module defines three core types:

1. `gsession.Manager`: Manages `Session` instances, the `Storage` backend, and session `TTL` expiration control.
2. `gsession.Session`: Represents a single request-scoped session, providing concurrency-safe CRUD operations and `RegenerateId` rotation.
3. `gsession.Storage`: The storage interface responsible for persistence, reading/writing data, and refreshing `TTL`. Developers can implement custom storage backends by embedding `gsession.StorageBase`. See [Session - Storage Interface](https://goframe.org/en/docs/web/session-storage).

## Storage Implementations

`gsession` ships with four built-in `Session` storage implementations:

| Storage | Distributed | Persistent | Memory Usage | Performance | Overview |
| --- | --- | --- | --- | --- | --- |
| `StorageFile` | No | Yes | Low | Medium | Local file storage (default). Supports restart persistence and atomic writes for single-node deployments: [Session - File](https://goframe.org/en/docs/web/session-file) |
| `StorageMemory` | No | No | High | High | Pure in-memory storage backed by `gcache`. Highest performance for single-node deployments, lost on restart: [Session - Memory](https://goframe.org/en/docs/web/session-memory) |
| `StorageRedis` | Yes | Yes | Low | Medium | `Redis` `Key-Value` storage. Persists full session `JSON` in remote `Redis` with distributed sharing and async `TTL` renewal: [Session - Redis-KeyValue](https://goframe.org/en/docs/web/session-redis-key-value) |
| `StorageRedisHashTable` | Yes | Yes | Low | Low | `Redis` `HashTable` storage. Performs per-field operations directly against `Redis Hash`, ideal for large per-user sessions: [Session - Redis-HashTable](https://goframe.org/en/docs/web/session-redis-hash-table) |

:::tip
When using `StorageRedis` or `StorageRedisHashTable` with `g.Redis()`, you **must** anonymously import the community `Redis` adapter `_ "github.com/gogf/gf/contrib/nosql/redis/v2"` and configure the `redis` section in your configuration file; otherwise, a runtime error stating that the `Redis` adapter is missing will occur.
:::

## Common `ghttp.Server` Session Configuration Options

You can configure `Session` behavior via `config.yaml`, `s.SetConfigWithMap(...)`, or `Server` setter methods:

| YAML Key | `ServerConfig` Field | Type | Default | `Server` Setter | Description |
| --- | --- | --- | --- | --- | --- |
| `sessionMaxAge` | `SessionMaxAge` | `time.Duration` | `24h` | `SetSessionMaxAge` | Maximum server-side `TTL` for `Session` data |
| `sessionIdName` | `SessionIdName` | `string` | `"gfsessionid"` | `SetSessionIdName` | Key name used to identify `SessionId` in both `Cookie` and request `Header` |
| `sessionCookieOutput` | `SessionCookieOutput` | `bool` | `true` | `SetSessionCookieOutput` | Whether to automatically output `SessionId` via the `Set-Cookie` response header when created or modified |
| `sessionCookieMaxAge` | `SessionCookieMaxAge` | `time.Duration` | `24h` | `SetSessionCookieMaxAge` | Lifetime of the `SessionId` cookie; `0` means it expires when the browser session ends |
| `sessionPath` | `SessionPath` | `string` | `gsession.DefaultStorageFilePath` | Via config file or `SetConfig` | Root directory for default file storage (`StorageFile`); files are stored under `<SessionPath>/<ServerName>` |
| `sessionStorage` | `SessionStorage` | `gsession.Storage` | `StorageFile` | `SetSessionStorage` | Built-in or custom `gsession.Storage` implementation |

YAML configuration example:

```yaml
server:
  address:             ":8199"
  sessionMaxAge:       "24h"
  sessionIdName:       "gfsessionid"
  sessionCookieOutput: true
  sessionCookieMaxAge: "24h"
  sessionPath:         "/tmp/gsessions"
```

:::note
The `SessionId` cookie also inherits the server's global `Cookie` settings (`cookiePath`, `cookieDomain`, `cookieSameSite`, `cookieSecure`, and `cookieHttpOnly`). See [Cookie](https://goframe.org/en/docs/web/cookie) for security configuration details.
:::

## Initialization of `Session`

In `HTTP` requests, `ghttp.Request.Session` uses **Lazy Initialization**: every `Request` holds an uninitialized `Session` instance by default, and underlying storage access (`Storage.GetSession`) or new `SessionId` generation only happens when application code invokes a `Session` method. This avoids unnecessary overhead for requests that never touch session state while keeping the API convenient.

## Regenerating `Session ID` (Preventing Session Fixation)

After a user successfully authenticates (logs in) or undergoes a privilege change, you should immediately call `r.Session.RegenerateId(true)` or `r.Session.MustRegenerateId(true)` to issue a fresh `SessionId` and remove the old session record, effectively preventing **Session Fixation Attacks**.

For implementation details, Cookie vs. pure Header delivery behavior, and complete login examples, see [Session - RegenerateId](https://goframe.org/en/docs/web/session-regenerate-id).

## Destruction / Logout of `Session`

When a user's `Session` is no longer needed (for example, on logout), call `r.Session.RemoveAll()` to permanently remove the session from both the underlying storage and request memory.

## Documentation

## Directory Index

- [Session - File](https://goframe.org/en/docs/web/session-file.md): A complete guide to persistent file-backed Session storage using StorageFile in GoFrame. Explains per-request lazy…
- [Session - Memory](https://goframe.org/en/docs/web/session-memory.md): A guide to in-memory Session storage using StorageMemory in GoFrame. Explains how StorageMemory is backed by the gcache…
- [Session - Redis-KeyValue](https://goframe.org/en/docs/web/session-redis-key-value.md): A complete guide to distributed Session storage using StorageRedis (Key-Value mode) in GoFrame. Explains per-request…
- [Session - Redis-HashTable](https://goframe.org/en/docs/web/session-redis-hash-table.md): A complete guide to distributed Session management using StorageRedisHashTable backed by Redis HashTable in GoFrame.…
- [Session - Storage Interface](https://goframe.org/en/docs/web/session-storage.md): A complete guide to developing custom Session storage implementations using the gsession.Storage interface in GoFrame.…
- [Session - RegenerateId](https://goframe.org/en/docs/web/session-regenerate-id.md): A complete guide to regenerating Session IDs with RegenerateId and MustRegenerateId in GoFrame to prevent session…
