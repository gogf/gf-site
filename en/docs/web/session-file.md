---
title: "Session - File"
url: "https://goframe.org/en/docs/web/session-file"
markdown_url: "https://goframe.org/en/docs/web/session-file.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Web Server"
category: "Web Server / Session"
published: "2024-11-24"
updated: "2026-12-21"
description: "A complete guide to persistent file-backed Session storage using StorageFile in GoFrame. Explains per-request lazy loading, 8-byte millisecond timestamp TTL verification, dirty-only writes with Unix atomic snapshot replacement, asynchronous batched TTL refresh every 10 seconds, hourly expired file cleanup, custom directory paths, AES encryption options, and provides a runnable example."
keywords: ["GoFrame", "GoFrame Framework", "Session", "File Storage", "ghttp.Server", "StorageFile", "NewStorageFile", "DefaultStorageFilePath", "DefaultStorageFileUpdateTTLInterval", "DefaultStorageFileClearExpiredInterval", "SetCryptoEnabled", "SetCryptoKey", "Atomic Write", "JSON Serialization", "Session Management", "Session Persistence"]
---

# Session - File

## File Storage (`StorageFile`)

By default, when `SessionStorage` is not explicitly configured on `ghttp.Server`, the server uses file storage implemented by `gsession.StorageFile`. It is well suited for single-node deployments that require persistent `Session` storage surviving process restarts.

### How It Works

`StorageFile` stores each session in an individual `<sessionId>.session` file inside the storage directory. The first `8` bytes of the file store a millisecond timestamp, followed by the `JSON`-serialized session payload. The request lifecycle works as follows:

1. **Per-Request Lazy Load and In-Memory Operations**: On the first `Session` access within a request, `StorageFile.GetSession` reads the corresponding `.session` file, checks the leading `8`-byte millisecond timestamp against `TTL` (returning `nil` if expired), and deserializes the payload via `json.UnmarshalUseNumber` into the request-scoped in-memory `*gmap.StrAnyMap`. Subsequent reads and writes within the same request operate in memory. (Note: `StorageFile` in `v2` does not use `gcache` for cross-request memory caching; each request loads the latest file content on its first `Session` operation.)
2. **Dirty-Only Flush and Concurrency-Safe Snapshot Writes**: When the request finishes (`Session.Close()`), **only if the `Session` is marked `dirty` (modified during the request)** does `SetSession` serialize the map with `json.Marshal` and persist it along with the refreshed timestamp. On `Unix` platforms (`Linux`, `macOS`, etc.), writes create a temporary file in the same directory, write the complete snapshot, close it, and atomically replace the target `.session` file via `os.Rename`. Starting from `v2.10.7`, on non-`Unix` platforms (such as `Windows`), writes combine the timestamp header and `JSON` payload in memory and perform a single write under a process-level read-write lock while reads acquire the read lock, eliminating concurrent empty-session reads that previously caused unexpected logouts.
3. **Path Traversal Protection**: Before opening or removing any session file, `StorageFile` validates that `sessionId` resolves to a local path and checks symbolic links so files outside the storage directory can never be accessed.

:::tip
To reduce disk `I/O` overhead, `StorageFile` handles read-only `TTL` renewal and expired file cleanup asynchronously using background timers:

- **Asynchronous `TTL` Refresh for Read-Only Requests**: If a request only reads a non-empty `Session` without modifying it (`!dirty && size > 0`), `UpdateTTL` adds the `sessionId` to an in-memory set (when `TTL >= 10s`) instead of writing immediately. A background timer runs every **`10 seconds`** (`gsession.DefaultStorageFileUpdateTTLInterval = 10 * time.Second`) to batch-update the leading `8`-byte timestamp of those `.session` files, keeping active sessions alive without adding per-request write latency.
- **Periodic Expired File Cleanup**: A background timer runs every **`1 hour`** (`gsession.DefaultStorageFileClearExpiredInterval = time.Hour`) to scan `*.session` files in the directory and delete expired ones automatically (starting from `v2.10.7`, the session file handle is closed immediately after reading the timestamp header and before deletion, fixing expired-file deletion failures on `Windows`).
:::

### Storage Directory and Encryption Options

- **Default Storage Directory**: `gsession.DefaultStorageFilePath` defaults to `gfile.Temp("gsessions")` (a `gsessions` folder under the OS temp directory). When `ghttp.Server` initializes its default file storage with `ServerConfig.SessionPath` (which defaults to `DefaultStorageFilePath`), files are saved under `<SessionPath>/<ServerName>`. You can also construct `gsession.NewStorageFile(path, ttl)` manually and register it with `s.SetSessionStorage(...)` (passing `""` uses the default path; a non-empty `path` must already exist and be writable).
- **`AES` File Encryption**: `StorageFile` supports `AES` encryption so `.session` files are not stored on disk as plaintext `JSON`. Enable it via `storage.SetCryptoEnabled(true)`; `storage.SetCryptoKey(key []byte)` is also provided to configure the key (note: in `v2.10.6`, encryption and decryption use the package variable `gsession.DefaultStorageFileCryptoKey`, which defaults to the `32`-byte key `[]byte("Session storage file crypto key!")`).

```go
storage := gsession.NewStorageFile("", time.Hour)
storage.SetCryptoEnabled(true)
s.SetSessionStorage(storage)
```

## Usage Example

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

In this example, to make expiration easy to observe, the `Session` expiration time is set to `1 minute`. After starting the server:

1. First, visit [http://127.0.0.1:8199/set](http://127.0.0.1:8199/set) to set a `Session` variable;
2. Then, visit [http://127.0.0.1:8199/get](http://127.0.0.1:8199/get) to verify that the `Session` variable is set and retrieved;
3. Next, stop and restart the program, then visit [http://127.0.0.1:8199/get](http://127.0.0.1:8199/get) again to see that the `Session` variable has been restored from file storage;
4. Stop accessing the endpoint and wait `1 minute`, then visit [http://127.0.0.1:8199/get](http://127.0.0.1:8199/get) again to confirm that the `Session` can no longer be retrieved because it has expired.
