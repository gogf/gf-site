---
title: "Redis - Configuration"
url: "https://goframe.org/en/docs/components/contrib-nosql-redis-config"
markdown_url: "https://goframe.org/en/docs/components/contrib-nosql-redis-config.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Components"
category: "Components / NoSQL Redis"
published: "2024-11-24"
updated: "2026-12-18"
description: "Detailed guide to Redis configuration management with GoFrame's gredis component, covering YAML examples for single-instance, Sentinel failover, and Cluster topologies, accurate field names, real defaults and duration parsing rules (including sentinel_user, sentinel_pass, slaveOnly, and code-level TLSConfig), as well as programmatic APIs like SetConfig, SetConfigByMap, ConfigFromMap, and GetConfig."
keywords: ["GoFrame", "GoFrame framework", "gredis", "Redis configuration", "configuration management", "configuration file", "single instance configuration", "Sentinel configuration", "Cluster configuration", "sentinel_user", "sentinel_pass", "slaveOnly", "TLSConfig", "SetConfig", "ConfigFromMap", "connection pool configuration"]
---

# Redis - Configuration

The `gredis` component supports two ways to manage `Redis` configurations and obtain `Redis` client instances: via the **configuration component + `g.Redis()` singleton** (recommended), or programmatically through **configuration management functions** and `gredis.New()` / `gredis.Instance()`.

## Configuration File (Recommended)

In most applications, it is recommended to access `Redis` through the `g.Redis()` singleton and manage settings centrally in configuration files. Below are `config.yaml` examples for single-instance, Sentinel, and Cluster topologies.

### Single Instance Configuration

```yaml
# Redis Configuration Example
redis:
  # Single Instance Example 1 (default group)
  default:
    address: 127.0.0.1:6379
    db:      1

  # Single Instance Example 2 (named group)
  cache:
    address:     127.0.0.1:6379
    db:          1
    pass:        "123456"
    idleTimeout: "600s"
```

Here, `default` and `cache` are configuration group names. Call `g.Redis("cache")` to obtain the singleton client for the `cache` group. When no group name is passed, `g.Redis()` uses the `redis.default` group by default.

### Sentinel Configuration

When `masterName` is set to a non-empty value, the community adapter `contrib/nosql/redis` automatically initializes a Sentinel failover client (`go-redis` `NewFailoverClient`):

```yaml
# Redis Sentinel Configuration Example
redis:
  default:
    address:       127.0.0.1:26379,127.0.0.1:26380,127.0.0.1:26381
    masterName:    mymaster
    db:            0
    user:          ""
    pass:          "redis-password"
    sentinel_user: "sentinel-user"
    sentinel_pass: "sentinel-password"
    slaveOnly:     false
```

- List multiple Sentinel addresses in `address`, separated by commas `,`.
- Set `slaveOnly: true` to route read-only commands to replica (slave) nodes (mapped to `go-redis` Failover `ReplicaOnly`).

### Cluster Configuration

When `masterName` is empty and `address` contains multiple comma-separated endpoints—or when `cluster: true` is explicitly set—the community adapter automatically initializes a cluster client (`go-redis` `NewClusterClient`):

```yaml
# Redis Cluster Configuration Example
redis:
  default:
    address: 127.0.0.1:6379,127.0.0.1:6380,127.0.0.1:6381
    pass:    "password"
```

:::note
`Redis Cluster` only supports `db 0` (`go-redis` `ClusterClient` does not support selecting a database index), so **do not configure `db` in Cluster mode**. If you connect to a cluster through a single proxy/load-balancer endpoint (so `address` has only one entry), set `cluster: true` to force cluster mode.
:::

### Configuration Options

The table below reflects `gredis.Config` in `database/gredis/gredis_config.go` and the actual runtime defaults applied by the community adapter `contrib/nosql/redis/redis.go`:

| Option Name | Struct Field | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `address` | `Address` | Yes | `-` | Format: `host:port`. Supports single-instance, Sentinel, and Cluster addresses separated by `,`, e.g., `192.168.1.1:6379,192.168.1.2:6379` |
| `db` | `Db` | No | `0` | Database index (ignored in Cluster mode) |
| `user` | `User` | No | `-` | Username for `Redis` server authentication (ACL) |
| `pass` | `Pass` | No | `-` | Password for `Redis` server authentication |
| `sentinel_user` | `SentinelUser` | No | `-` | Username for `Sentinel` authentication (`json:"sentinel_user"`, also accepts `sentinelUser`) |
| `sentinel_pass` | `SentinelPass` | No | `-` | Password for `Sentinel` authentication (`json:"sentinel_pass"`, also accepts `sentinelPass`) |
| `minIdle` | `MinIdle` | No | `0` | Minimum number of idle connections maintained in the pool |
| `maxIdle` | `MaxIdle` | No | `10` | Maximum number of idle connections in the pool. When unset or `0`, the community adapter defaults it to `10` (not unlimited) |
| `maxActive` | `MaxActive` | No | `100` | Maximum number of connections in the pool (`go-redis` `PoolSize`). When unset or `0`, the community adapter defaults it to `100` (not unlimited) |
| `idleTimeout` | `IdleTimeout` | No | `10s` | Maximum idle time for a connection. Accepts duration strings (`30s`, `1m`, `1h`); plain integers in config files are parsed as **seconds** by `ConfigFromMap`. Defaults to `10s` when `0` |
| `maxConnLifetime` | `MaxConnLifetime` | No | `30s` | Maximum lifetime of a connection. Accepts duration strings (plain integers parsed as **seconds**). Defaults to `30s` when `0` |
| `waitTimeout` | `WaitTimeout` | No | `10s` | Timeout waiting for a connection from the pool (`go-redis` `PoolTimeout`). Accepts duration strings (plain integers parsed as **seconds**). When unset or `0`, the community adapter defaults it to `10s` |
| `dialTimeout` | `DialTimeout` | No | `0` (`5s` in `go-redis`) | `TCP` dial timeout. Accepts duration strings (plain integers parsed as **seconds**). When `0`, `go-redis` applies its default of `5s` |
| `readTimeout` | `ReadTimeout` | No | `-1` (no timeout) | `TCP` `Read` timeout. Accepts duration strings (plain integers parsed as **seconds**). When unset or `0`, the community adapter sets it to `-1` (no timeout); avoid setting unless necessary |
| `writeTimeout` | `WriteTimeout` | No | `-1` (no timeout) | `TCP` `Write` timeout. Accepts duration strings (plain integers parsed as **seconds**). When unset or `0`, the community adapter sets it to `-1` (no timeout) |
| `masterName` | `MasterName` | No | `-` | Master name for Sentinel mode; setting a non-empty value enables Sentinel failover mode |
| `slaveOnly` | `SlaveOnly` | No | `false` | Effective in Sentinel mode (`masterName` set); maps to `go-redis` Failover `ReplicaOnly`, routing all commands to read-only replica nodes |
| `tls` | `TLS` | No | `false` | Whether to enable `TLS` encryption |
| `tlsSkipVerify` | `TLSSkipVerify` | No | `false` | Whether to disable server certificate hostname verification when connecting over `TLS` (`InsecureSkipVerify`) |
| `cluster` | `Cluster` | No | `false` | Force cluster mode. Required when `address` contains only a single cluster endpoint/proxy |
| `protocol` | `Protocol` | No | `3` | `RESP` protocol version for communicating with `Redis Server` (`2` or `3`; other values fall back to `3` in `ConfigFromMap`) |

:::warning
For Sentinel authentication, you MUST use **`sentinel_user` / `sentinel_pass`** (or camelCase `sentinelUser` / `sentinelPass`). The struct fields on `gredis.Config` are `SentinelUser` and `SentinelPass`; specifying `sentinelUsername` or `sentinelPassword` will be silently ignored by `gconv.Scan` and cause Sentinel authentication to fail.
:::

:::tip
In addition to the file-configurable options above, `gredis.Config` also provides a code-only field `TLSConfig *tls.Config` (tagged `json:"-"`) for custom CA bundles or mutual TLS (`mTLS`) client certificates. When `TLSConfig != nil`, the adapter passes it directly to `go-redis` to negotiate `TLS`.
:::

### Configuration File Usage Example

`config.yaml`:

```yaml
# Redis Configuration Example
redis:
  default:
    address: 127.0.0.1:6379
    db:      1
    pass:    "password" # Set password here; omit if not required
```

`main.go`:

```go
package main

import (
    "fmt"

    _ "github.com/gogf/gf/contrib/nosql/redis/v2"

    "github.com/gogf/gf/v2/frame/g"
    "github.com/gogf/gf/v2/os/gctx"
)

func main() {
    var ctx = gctx.New()
    _, err := g.Redis().Set(ctx, "key", "value")
    if err != nil {
        g.Log().Fatal(ctx, err)
    }
    value, err := g.Redis().Get(ctx, "key")
    if err != nil {
        g.Log().Fatal(ctx, err)
    }
    fmt.Println(value.String())
}
```

Output after execution:

```text
value
```

## Programmatic Configuration (Advanced)

Because `GoFrame` is modular, besides using `g.Redis()` with configuration files, you can manage `Redis` configurations and clients directly via the `gredis` package.

`gredis` provides the following global group configuration functions (note that `Config` is passed and returned as a pointer `*Config`):

```go
func SetConfig(config *Config, name ...string)
func SetConfigByMap(m map[string]any, name ...string) error
func ConfigFromMap(m map[string]any) (config *Config, err error)
func GetConfig(name ...string) (config *Config, ok bool)
func RemoveConfig(name ...string)
func ClearConfig()
```

You can also create standalone client instances dynamically with `gredis.New(config ...*Config) (*Redis, error)`, or retrieve a configured singleton via `gredis.Instance(name ...string) *Redis`.

### Programmatic Configuration Example

```go
package main

import (
    "fmt"

    _ "github.com/gogf/gf/contrib/nosql/redis/v2"

    "github.com/gogf/gf/v2/database/gredis"
    "github.com/gogf/gf/v2/frame/g"
    "github.com/gogf/gf/v2/os/gctx"
)

var (
    config = gredis.Config{
        Address: "127.0.0.1:6379",
        Db:      1,
        Pass:    "password",
    }
    group = "cache"
    ctx   = gctx.New()
)

func main() {
    gredis.SetConfig(&config, group)

    _, err := g.Redis(group).Set(ctx, "key", "value")
    if err != nil {
        g.Log().Fatal(ctx, err)
    }
    value, err := g.Redis(group).Get(ctx, "key")
    if err != nil {
        g.Log().Fatal(ctx, err)
    }
    fmt.Println(value.String())
}
```

When you need custom `TLS` configuration (such as a custom root CA, minimum TLS version, or mutual TLS client certificates), set `TLSConfig` directly on `gredis.Config`:

```go
config := &gredis.Config{
    Address: "127.0.0.1:6379",
    Pass:    "password",
    TLSConfig: &tls.Config{
        MinVersion: tls.VersionTLS12,
    },
}
redisClient, err := gredis.New(config)
```

For more usage details, see [Redis - Examples](https://goframe.org/en/docs/components/contrib-nosql-redis-example) and [Redis - Group Operations](https://goframe.org/en/docs/components/contrib-nosql-redis-group).
