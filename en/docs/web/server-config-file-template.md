---
title: "Configuration - File Template"
url: "https://goframe.org/en/docs/web/server-config-file-template"
markdown_url: "https://goframe.org/en/docs/web/server-config-file-template.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Web Server"
category: "Web Server / Server Configuration"
published: "2024-11-24"
updated: "2026-12-18"
description: "Complete and verified HTTP Server configuration file template for GoFrame v2.10.6 covering all configurable ServerConfig fields and their true defaults, including basic listening and service discovery, OpenAPI/SwaggerUI, static file serving and URI rewrites, Cookie security flags, Session lifetimes and storage, logging and rotation, PProf, graceful reload, and autoDecodingBodyDisabled added in v2.10.6."
keywords: ["GoFrame", "GoFrame Framework", "Service Configuration", "Configuration File Template", "ServerConfig", "HTTP Server", "httpserver", "TLS/HTTPS", "Static File Service", "Log Configuration", "Cookie Configuration", "CookieSameSite", "Sessions Configuration", "AutoDecodingBodyDisabled", "ClientMaxBodySize", "Graceful"]
---

# Configuration - File Template

Please refer to the `ServerConfig` struct definition for all configuration fields: [https://pkg.go.dev/github.com/gogf/gf/v2/net/ghttp#ServerConfig](https://pkg.go.dev/github.com/gogf/gf/v2/net/ghttp#ServerConfig)

:::note
- Besides the `server` root node, starting from `v2`, `httpserver` is also supported as an alternative configuration node name (matched automatically when `server` does not exist).
- Some optional feature fields in the template (such as `httpsAddr`, `openapiPath`, `swaggerPath`, `serverRoot`, `searchPaths`, and `logger.path`) show typical example values, while their actual defaults are empty (disabled). Enable or comment them out as needed.
- Go runtime-only pointer/interface/callback fields (`Listeners`, `TLSConfig`, `Handler`, `View`, `SessionStorage`) cannot be set in a configuration file and must be configured in Go code.
:::

Below is the complete configuration file template:

```yaml
server:
    # Basic Configuration
    name:                "default"             # Service name for service registry and discovery. Default is "default"
    address:             ":8000"               # Local listening address. Default is ":0" (random free port), multiple addresses separated by ",", e.g. "192.168.2.3:8000,10.0.3.10:8001"; falls back to ":80" only when explicitly set to "" with HTTPS disabled
    httpsAddr:           ":443"                # TLS/HTTPS listening address (example value; default is empty/disabled). Requires cert and key paths; same format as address
    httpsCertPath:       ""                    # Local path to TLS/HTTPS certificate file; absolute path recommended. Default is empty (disabled)
    httpsKeyPath:        ""                    # Local path to TLS/HTTPS key file; absolute path recommended. Default is empty (disabled)
    endpoints:           []                    # Custom endpoints for service registration (e.g. ["10.0.0.1:8000"]); uses address if empty. Default is empty
    readTimeout:         "60s"                 # Request read timeout, usually no need to configure. Default is 60s
    writeTimeout:        "0"                   # Response write timeout, usually no need to configure. Default is no timeout (0)
    idleTimeout:         "60s"                 # Request idle timeout when Keep-Alive is enabled. Default is 60s
    maxHeaderBytes:      "10KB"                # Request header size limit; supports bytes (e.g. 10240) or readable size string (e.g. "10KB"). Default is 10240 (10KB)
    keepAlive:           true                  # Whether to enable HTTP Keep-Alive. Default is true
    serverAgent:         "GoFrame HTTP Server" # Server agent header ("Server"). Default is "GoFrame HTTP Server"

    # API Documentation
    openapiPath:         "/api.json"           # OpenAPI specification URL path (example value; default is empty/disabled)
    swaggerPath:         "/swagger"            # Built-in SwaggerUI URL path (example value; default is empty/disabled)
    swaggerUITemplate:   ""                    # Custom SwaggerUI HTML template. Default is empty (uses built-in template)

    # Static File Service & URI Rewrites
    rewrites:            {}                    # Static URI rewrite map (e.g. "/v1/user": "/v2/user"). Default is empty
    indexFiles:          ["index.html","index.htm"]   # Default index files for static folders. Default is ["index.html", "index.htm"]
    indexFolder:         false                        # Whether to list directory contents when requesting a static folder. Default is false (returns 403)
    serverRoot:          "/var/www"                   # Root directory for static file service; auto-enables file server when set (example value; default is empty/disabled)
    searchPaths:         ["/home/www","/var/lib/www"] # Extra search directories searched in order when not found in serverRoot (example value; default is empty/disabled)
    staticPaths:         []                           # URI prefix-to-directory mapping list (item format: {prefix: "/static", path: "/var/www/static"}); enable fileServerEnabled: true if configured alone. Default is empty
    fileServerEnabled:   false                        # Global switch for static file service; auto-enabled when serverRoot or searchPaths is set. Default is false

    # Cookie Configuration
    cookieMaxAge:        "365d"                # Cookie validity period. Default is 365 days
    cookiePath:          "/"                   # Cookie valid path (also affects SessionId cookie). Default is "/"
    cookieDomain:        ""                    # Cookie valid domain (also affects SessionId cookie). Default is empty (current request domain)
    cookieSameSite:      ""                    # Cookie SameSite policy: "lax", "none", or "strict" (lowercase; also affects SessionId cookie). Default is empty (browser default)
    cookieSecure:        false                 # Cookie Secure flag; transmit only over HTTPS when true (also affects SessionId cookie). Default is false
    cookieHttpOnly:      false                 # Cookie HttpOnly flag; block client-side JS access when true (also affects SessionId cookie). Default is false

    # Sessions Configuration
    sessionIdName:       "gfsessionid"         # Key name of SessionId. Default is "gfsessionid"
    sessionMaxAge:       "24h"                 # Server-side Session TTL. Default is 24 hours
    sessionPath:         "/tmp/gsessions"      # Directory path for file-based Session storage. Default is gsessions directory under the system temp directory
    sessionCookieMaxAge: "24h"                 # TTL of the SessionId cookie; set to "0" to expire with the browser session. Default is 24 hours
    sessionCookieOutput: true                  # Whether to automatically output SessionId to Cookie when Session is used. Default is true

    # Basic Log Configuration
    # Similar to nginx, mainly controls HTTP request access and error logs
    logPath:             ""                    # Directory path for storing log files; absolute path recommended. Default is empty (no file logging)
    logLevel:            "all"                 # Server log output level. Default is "all"
    logStdout:           true                  # Whether to output logs to stdout. Default is true
    errorStack:          true                  # Whether to log stack traces when Server catches errors/panics. Default is true
    errorLogEnabled:     true                  # Whether to enable error logging. Default is true
    errorLogPattern:     "error-{Ymd}.log"     # Error log filename pattern. Default is "error-{Ymd}.log"
    accessLogEnabled:    false                 # Whether to enable access logging. Default is false
    accessLogPattern:    "access-{Ymd}.log"    # Access log filename pattern. Default is "access-{Ymd}.log"

    # Extended Log Configuration (Full logger component configuration)
    # Mainly controls server (ghttp module) logs such as listening ports, route table, and request logs; does not affect global g.Log
    logger:
        path:                  "/var/log/"           # Log directory path (example value; default is empty, outputting to stdout only)
        file:                  "{Y-m-d}.log"         # Log filename pattern. Default is "{Y-m-d}.log"
        prefix:                ""                    # Prefix for each log line. Default is empty
        level:                 "all"                 # Log output level. Default is "all"
        timeFormat:            "2006-01-02T15:04:05" # Custom timestamp format using Go standard time layout
        ctxKeys:               []                    # Context variable keys to automatically print into logs. Default is empty
        header:                true                  # Whether to print log headers. Default is true
        stdout:                true                  # Whether to also print logs to stdout. Default is true
        rotateSize:            0                     # Rotate log files by size. Default is 0 (disabled)
        rotateExpire:          0                     # Rotate log files by time interval. Default is 0 (disabled)
        rotateBackupLimit:     0                     # Max rotated backup files to retain when rotation is enabled. Default is 0 (no backups retained)
        rotateBackupExpire:    0                     # Max retention duration for rotated backup files. Default is 0 (no backups retained)
        rotateBackupCompress:  0                     # Gzip compression level (0-9) for rotated files. Default is 0 (no compression)
        rotateCheckInterval:   "1h"                  # Interval for checking rotation and backup cleanup. Default is 1 hour
        stdoutColorDisabled:   false                 # Disable colored terminal output. Default is false (color enabled)
        writerColorEnable:     false                 # Whether to write ANSI colors into log files. Default is false (no color)

    # PProf Configuration
    pprofEnabled:            false             # Whether to enable PProf profiling endpoints. Default is false
    pprofPattern:            ""                # Route prefix for PProf when enabled; defaults to "/debug/pprof" if empty

    # Graceful Reload & Shutdown
    graceful:                false             # Whether to enable graceful reload; allocates a free local TCP port on 127.0.0.1 via gproc for IPC when enabled. Default is false
    gracefulTimeout:         2                 # Seconds parent process waits before exiting during graceful reload. Default is 2s
    gracefulShutdownTimeout: 5                 # Maximum seconds to wait for in-flight HTTP requests before forcing shutdown. Default is 5s

    # Other Configuration
    clientMaxBodySize:        8388608          # Maximum client request body size (also limits file uploads); accepts bytes or strings like "8MB", 0 means unlimited. Default is 8*1024*1024 = 8MB
    formParsingMemory:        1048576          # Max memory buffer size for parsing multipart forms; accepts bytes or strings like "1MB". Default is 1024*1024 = 1MB
    nameToUriType:            0                # Method-name-to-URI conversion rule for object route registration. Default is 0 (UriTypeDefault)
    routeOverWrite:           false            # Whether to overwrite duplicate routes. Default is false (errors out at startup on duplicates)
    dumpRouterMap:            true             # Whether to dump all registered routes on Server startup. Default is true
    autoDecodingBodyDisabled: false            # (Added in v2.10.6) Whether to disable automatic JSON/XML body sniffing when Content-Type does not explicitly declare JSON/XML. Default is false
```
