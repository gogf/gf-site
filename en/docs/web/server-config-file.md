---
title: "Configuration - File"
url: "https://goframe.org/en/docs/web/server-config-file"
markdown_url: "https://goframe.org/en/docs/web/server-config-file.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Web Server"
category: "Web Server / Server Configuration"
published: "2024-11-24"
updated: "2026-12-18"
description: "A complete guide to configuring GoFrame HTTP Server via configuration files. Covers both server and httpserver configuration node names, default and multi-instance singleton loading, random free port behavior, header/body/multipart form memory limits, autoDecodingBodyDisabled request body sniffing control added in v2.10.6, and built-in Server logger configuration."
keywords: ["Service Configuration", "Configuration File", "GoFrame", "GoFrame Framework", "Server Object", "Singleton", "http server", "httpserver", "Upload Limit", "ClientMaxBodySize", "FormParsingMemory", "AutoDecodingBodyDisabled", "Log Configuration", "Configuration File Example", "ServerConfig"]
---

# Configuration - File

`Server` objects support convenient configuration through configuration files. For the full list of supported options and default values, see the API documentation and [Configuration - File Template](https://goframe.org/en/docs/web/server-config-file-template).

When you obtain a `Server` singleton via `g.Server(name)`, GoFrame automatically loads the matching configuration from the default config manager. It looks up `server.<name>` first and falls back to `server` if the named sub-node does not exist.

:::tip
Starting from `GoFrame v2`, in addition to the standard `server` top-level configuration node, **`httpserver`** is also supported as an alternative configuration node name (matched automatically via `httpserver.<name>` or `httpserver` when the `server` node is absent).
:::

For all supported properties, see `ServerConfig`: [https://pkg.go.dev/github.com/gogf/gf/v2/net/ghttp#ServerConfig](https://pkg.go.dev/github.com/gogf/gf/v2/net/ghttp#ServerConfig)

## Example 1: Default Configuration

```yaml
server:
    address:    ":8000"
    serverRoot: "/var/www/Server"
```

Calling `g.Server()` automatically loads and applies this configuration to the default singleton server.

:::warning
If `address` is not configured, the `http server` binds to all local network interfaces on a **random free port** (default `:0`). To bind a specific IP with a random free port, configure `address` as `ip:0`, for example `192.168.1.1:0, 10.0.1.1:0`.
:::

## Example 2: Multiple Server Configurations

Configuration example for multiple `Server` instances:

```yaml
server:
    address:    ":8000"
    serverRoot: "/var/www/Server"
    server1:
        address:    ":8080"
        serverRoot: "/var/www/Server1"
    server2:
        address:    ":8088"
        serverRoot: "/var/www/Server2"
```

Retrieve each configured `Server` singleton by name:

```go
// Uses server.server1
s1 := g.Server("server1")
// Uses server.server2
s2 := g.Server("server2")
// Falls back to default server node
s3 := g.Server("none")
// Uses default server node
s4 := g.Server()
```

## Example 3: Full Configuration Example

A more complete configuration file example:

```yaml
server:
    address:          ":8199"
    serverRoot:       "/var/www/Server"
    indexFiles:       ["index.html", "main.html"]
    accessLogEnabled: true
    errorLogEnabled:  true
    pprofEnabled:     true
    logPath:          "/var/log/ServerLog"
    sessionIdName:    "MySessionId"
    sessionPath:      "/tmp/MySessionStoragePath"
    sessionMaxAge:    "24h"
    dumpRouterMap:    false
```

Configuration property names are case-insensitive and support `-` or `_` word separators. Thus, the following configuration has the exact same effect as the one above:

```yaml
server:
    address:          ":8199"
    serverRoot:       "/var/www/Server"
    indexFiles:       ["index.html", "main.html"]
    accessLogEnabled: true
    errorLogEnabled:  true
    pprofEnabled:     true
    log-path:         "/var/log/ServerLog"
    session_Id_Name:  "MySessionId"
    Session-path:     "/tmp/MySessionStoragePath"
    session_MaxAge:   "24h"
    DumpRouterMap:    false
```

:::tip
We recommend using `camelCase` consistently for configuration keys in configuration files.
:::

## Upload and Form Memory Limits

`Server` enforces size and memory limits on client requests through three main configuration parameters (all accept integer byte counts or human-readable size strings such as `"20KB"`, `"200MB"`, or `"10MB"`):

- `maxHeaderBytes` (`MaxHeaderBytes`): Maximum request header size, including client `Cookie` headers. Default is `10KB` (`10240` bytes).
- `clientMaxBodySize` (`ClientMaxBodySize`): Maximum client request body size, which also limits file upload size. Default is `8MB` (`8388608` bytes).
- `formParsingMemory` (`FormParsingMemory`): Maximum in-memory buffer size used when parsing `multipart/form-data` requests. Default is `1MB` (`1048576` bytes); data exceeding this threshold is spilled to temporary files on disk.

For security, default limits are conservative—especially `clientMaxBodySize`. Increase them when handling large file uploads:

```yaml
server:
    maxHeaderBytes:    "20KB"
    clientMaxBodySize: "200MB"
    formParsingMemory: "10MB"
```

This raises the request header limit to `20KB`, the body/file upload limit to `200MB`, and the multipart form parsing memory buffer to `10MB`. To remove the body size limit altogether, set `clientMaxBodySize` to `0`.

## Automatic Request Body Decoding Control (Added in `v2.10.6`)

Starting in `GoFrame v2.10.6`, `ServerConfig` adds `autoDecodingBodyDisabled` (default `false`) to control whether the server automatically sniffs and decodes `JSON` or `XML` request bodies when the `Content-Type` header does **not** explicitly declare JSON or XML:

- **Default (`autoDecodingBodyDisabled: false`)**: Even if the client omits `Content-Type` or sends a non-JSON/XML media type (such as `text/plain`), if the request body looks like a JSON object, a JSON array (when the strict-route request struct declares a slice field tagged with `body:"*"`), or XML, `ghttp` still attempts to auto-decode it (falling back to standard URL query/form parameter parsing on failure), preserving backward compatibility.
- **Strict mode (`autoDecodingBodyDisabled: true`)**: Disables implicit body sniffing so JSON/XML decoding only runs when `Content-Type` explicitly declares JSON (`application/json`, `*+json`) or XML (`application/xml`, `text/xml`, `*+xml`). Recommended when enforcing strict protocol handling or preventing plain text/form bodies that resemble JSON/XML from being misparsed.

Configuration example:

```yaml
server:
    address:                  ":8000"
    autoDecodingBodyDisabled: true
```

## Log Configuration

Starting from `v2`, `Server` supports a nested `logger` section in the configuration file to unify log component configuration and log rotation. Example:

```yaml
server:
    address: ":8080"
    logger:
        path:                 "/var/log/server"
        file:                 "{Y-m-d}.log"
        stdout:               false
        rotateSize:           "100M"
        rotateBackupLimit:    10
        rotateBackupExpire:   "60d"
        rotateBackupCompress: 9
        rotateCheckInterval:  "24h"
```

For all supported `logger` options, see [Logging - Configuration](https://goframe.org/en/docs/core/glog-config).
