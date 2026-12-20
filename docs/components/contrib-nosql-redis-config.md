---
title: "Redis-配置管理"
url: "https://goframe.org/docs/components/contrib-nosql-redis-config"
markdown_url: "https://goframe.org/docs/components/contrib-nosql-redis-config.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "组件列表"
category: "组件列表 / NoSQL Redis"
published: "2024-10-21"
updated: "2026-12-18"
description: "详细介绍GoFrame框架gredis组件的Redis配置管理方式，涵盖单实例、主从哨兵（Sentinel）与集群（Cluster）三种部署拓扑的YAML配置文件示例，全面说明gredis.Config各配置项名称、真实默认值与时间单位规则（包括sentinel_user、sentinel_pass、slaveOnly与代码级TLSConfig），并提供SetConfig、SetConfigByMap、ConfigFromMap、GetConfig等编程配置API。"
keywords: ["GoFrame", "GoFrame框架", "gredis", "Redis配置", "配置管理", "配置文件", "单实例配置", "主从哨兵配置", "集群配置", "sentinel_user", "sentinel_pass", "slaveOnly", "TLSConfig", "SetConfig", "ConfigFromMap", "连接池配置"]
---

# Redis-配置管理

`gredis` 组件支持两种方式管理 `Redis` 配置和获取 `Redis` 客户端对象：一种是通过 **配置组件 + `g.Redis()` 单例对象** 的方式（推荐）；另一种是模块化通过 **配置管理方法** 及 `gredis.New()` / `gredis.Instance()` 动态管理。

## 配置文件（推荐）

绝大部分情况下推荐使用 `g.Redis()` 单例方式操作 `Redis`，并通过配置文件统一管理 `Redis` 配置。以下展示 `config.yaml` 中单实例、主从哨兵及集群三种拓扑的配置示例。

### 单实例配置

```yaml
# Redis 配置示例
redis:
  # 单实例配置示例 1（默认分组）
  default:
    address: 127.0.0.1:6379
    db:      1

  # 单实例配置示例 2（自定义分组）
  cache:
    address:     127.0.0.1:6379
    db:          1
    pass:        "123456"
    idleTimeout: "600s"
```

其中的 `default` 和 `cache` 分别表示配置分组名称，在程序中可通过 `g.Redis("cache")` 获取对应分组的 `Redis` 单例对象。不传递分组名称时，`g.Redis()` 默认使用 `redis.default` 配置分组。

### 主从哨兵配置（`Sentinel`）

当配置项中包含非空的 `masterName` 时，社区适配器 `contrib/nosql/redis` 会自动以哨兵故障转移模式（`go-redis` `NewFailoverClient`）创建客户端：

```yaml
# Redis 主从哨兵配置示例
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

- `address` 填写多个哨兵节点地址，以英文逗号 `,` 分隔。
- 如需将只读业务流量路由至从节点，可将 `slaveOnly` 设为 `true`（底层映射为 `go-redis` Failover 的 `ReplicaOnly`）。

### 集群化配置（`Cluster`）

当未配置 `masterName` 且 `address` 包含多个逗号分隔地址，或显式设置了 `cluster: true` 时，社区适配器会自动以集群模式（`go-redis` `NewClusterClient`）创建客户端：

```yaml
# Redis 集群配置示例
redis:
  default:
    address: 127.0.0.1:6379,127.0.0.1:6380,127.0.0.1:6381
    pass:    "password"
```

:::note
`Redis Cluster` 集群模式仅支持 `db 0`（底层 `go-redis` `ClusterClient` 不支持切换数据库），因此在集群配置中**无需配置 `db` 项**。若通过单个代理/负载均衡入口访问集群（`address` 只有一个地址），请额外配置 `cluster: true` 强制启用集群模式。
:::

### 配置项说明

以下配置项对应 `database/gredis/gredis_config.go` 中的 `gredis.Config` 结构体以及社区适配器 `contrib/nosql/redis/redis.go` 的实际默认值：

| 配置项名称 | 结构体字段 | 是否必须 | 默认值 | 说明 |
| --- | --- | --- | --- | --- |
| `address` | `Address` | 是 | `-` | 格式为 `地址:端口`，支持单实例、哨兵及集群配置，多个地址使用 `,` 分隔。例如：`192.168.1.1:6379,192.168.1.2:6379` |
| `db` | `Db` | 否 | `0` | 数据库索引（集群模式下无效） |
| `user` | `User` | 否 | `-` | `Redis` 服务端访问授权用户名（ACL） |
| `pass` | `Pass` | 否 | `-` | `Redis` 服务端访问授权密码 |
| `sentinel_user` | `SentinelUser` | 否 | `-` | `Sentinel` 哨兵节点认证用户名（`json:"sentinel_user"`，也可写作 `sentinelUser`） |
| `sentinel_pass` | `SentinelPass` | 否 | `-` | `Sentinel` 哨兵节点认证密码（`json:"sentinel_pass"`，也可写作 `sentinelPass`） |
| `minIdle` | `MinIdle` | 否 | `0` | 连接池允许保持的最小空闲连接数 |
| `maxIdle` | `MaxIdle` | 否 | `10` | 连接池允许保持的最大空闲连接数。未设置或为 `0` 时，社区适配器默认赋值为 `10`（并非不限制） |
| `maxActive` | `MaxActive` | 否 | `100` | 连接池最大连接数（对应 `go-redis` `PoolSize`）。未设置或为 `0` 时，社区适配器默认赋值为 `100`（并非不限制） |
| `idleTimeout` | `IdleTimeout` | 否 | `10s` | 空闲连接最大空闲时间。支持时间字符串（如 `30s`、`1m`、`1h`），纯数字在配置文件中按**秒**解析；未设置或为 `0` 时默认 `10s` |
| `maxConnLifetime` | `MaxConnLifetime` | 否 | `30s` | 连接最长存活时间。支持时间字符串，纯数字在配置文件中按**秒**解析；未设置或为 `0` 时默认 `30s` |
| `waitTimeout` | `WaitTimeout` | 否 | `10s` | 等待连接池分配连接的超时时间（对应 `go-redis` `PoolTimeout`）。支持时间字符串，纯数字按**秒**解析；未设置或为 `0` 时社区适配器默认赋值为 `10s` |
| `dialTimeout` | `DialTimeout` | 否 | `0`（底层 `5s`） | `TCP` 建立连接的超时时间。支持时间字符串，纯数字按**秒**解析；为 `0` 时使用 `go-redis` 默认值 `5s` |
| `readTimeout` | `ReadTimeout` | 否 | `-1`（不超时） | `TCP` `Read` 操作超时时间。支持时间字符串，纯数字按**秒**解析；未设置或为 `0` 时社区适配器底层置为 `-1`（默认不超时），非必要不建议设置 |
| `writeTimeout` | `WriteTimeout` | 否 | `-1`（不超时） | `TCP` `Write` 操作超时时间。支持时间字符串，纯数字按**秒**解析；未设置或为 `0` 时社区适配器底层置为 `-1`（默认不超时） |
| `masterName` | `MasterName` | 否 | `-` | 哨兵模式下的主节点名称（`MasterName`），非空时自动启用哨兵模式 |
| `slaveOnly` | `SlaveOnly` | 否 | `false` | 仅在哨兵模式（配置了 `masterName`）下生效，对应 `go-redis` Failover 的 `ReplicaOnly`，设为 `true` 时将所有命令路由至从节点只读实例 |
| `tls` | `TLS` | 否 | `false` | 是否启用 `TLS` 加密连接 |
| `tlsSkipVerify` | `TLSSkipVerify` | 否 | `false` | 启用 `TLS` 连接时是否跳过服务端证书域名校验（`InsecureSkipVerify`） |
| `cluster` | `Cluster` | 否 | `false` | 是否强制启用集群模式。当 `address` 仅填写单个集群入口地址时，需将该项设为 `true` |
| `protocol` | `Protocol` | 否 | `3` | 与 `Redis Server` 通信使用的 `RESP` 协议版本（支持 `2` 或 `3`，`ConfigFromMap` 对其他值默认设为 `3`） |

:::warning
配置哨兵节点鉴权时，请务必使用 **`sentinel_user` / `sentinel_pass`**（或驼峰形式 `sentinelUser` / `sentinelPass`）。`gredis.Config` 中的字段名为 `SentinelUser` / `SentinelPass`，填写 `sentinelUsername` 或 `sentinelPassword` 将无法被 `gconv.Scan` 识别并会导致哨兵认证失败。
:::

:::tip
除上述支持配置文件解析的字段外，`gredis.Config` 还提供了仅限 Go 代码配置的字段 `TLSConfig *tls.Config`（结构体标签为 `json:"-"`），用于配置自定义 CA 证书或双向 `mTLS` 客户端证书。当 `TLSConfig != nil` 时，底层适配器会直接使用该 `*tls.Config` 建立 `TLS` 连接。
:::

### 配置文件使用示例

`config.yaml`：

```yaml
# Redis 配置示例
redis:
  default:
    address: 127.0.0.1:6379
    db:      1
    pass:    "password" # 在此配置密码，无密码时可去掉
```

`main.go`：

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

执行后，输出结果为：

```text
value
```

## 配置方法（高级）

由于 `GoFrame` 是模块化框架，除了通过 `g` 模块自动解析配置文件获取单例对象之外，也支持直接使用 `gredis` 包提供的配置管理方法与客户端构造方法。

`gredis` 全局分组配置管理方法如下（注意 `Config` 均为指针类型 `*Config`）：

```go
func SetConfig(config *Config, name ...string)
func SetConfigByMap(m map[string]any, name ...string) error
func ConfigFromMap(m map[string]any) (config *Config, err error)
func GetConfig(name ...string) (config *Config, ok bool)
func RemoveConfig(name ...string)
func ClearConfig()
```

此外，也可以通过 `gredis.New(config ...*Config) (*Redis, error)` 动态创建独立客户端实例，或通过 `gredis.Instance(name ...string) *Redis` 按分组获取已配置的单例客户端。

### 代码配置使用示例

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

如需自定义 `TLS` 证书配置（例如指定最低 TLS 版本、根 CA 或双向认证客户端证书），可在构造 `gredis.Config` 时直接设置 `TLSConfig`：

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

更多操作方法请参考 [Redis-使用示例](https://goframe.org/docs/components/contrib-nosql-redis-example) 与 [Redis-分组操作](https://goframe.org/docs/components/contrib-nosql-redis-group)。
