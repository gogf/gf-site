---
title: "ORM使用配置-配置文件"
url: "https://goframe.org/docs/core/gdb-config-file"
markdown_url: "https://goframe.org/docs/core/gdb-config-file.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "核心组件"
category: "核心组件 / 数据库ORM / ORM使用配置"
published: "2024-11-01"
updated: "2026-12-18"
description: "详细介绍如何在GoFrame框架中通过config.yaml等配置文件管理数据库ORM配置，涵盖全部12个官方数据库驱动（含OceanBase、GaussDB与SQLite纯Go/CGO双驱动）的link简化配置、完整ConfigNode字段默认值说明（含maxIdleTime默认值0与SetMaxIdleConnTime方法）、link解析覆盖规则、主从集群模式及日志配置。"
keywords: ["GoFrame", "GoFrame框架", "数据库配置", "配置文件", "ORM", "gdb", "config.yaml", "link配置", "extra参数", "连接池", "maxIdleTime", "MaxIdleConnTime", "maxLifeTime", "数据库驱动", "集群模式", "日志配置"]
---

# ORM使用配置-配置文件

我们推荐使用配置组件来管理数据库配置，并使用 `g` 对象管理模块中的 `g.DB("数据库分组名称")` 方法获取数据库操作对象。数据库对象会自动读取配置组件中的相应配置项，并自动初始化该数据库分组的单例对象。数据库配置管理功能基于框架统一的配置管理组件实现（采用接口化设计，默认使用文件系统实现），支持多种数据格式如 `toml/yaml/json/xml/ini/properties`，默认且推荐的配置文件格式为 `yaml`。

## 简单配置

:::tip
从 `v2.2.0` 版本开始，使用 `link` 进行数据库配置时，数据库组件统一了不同数据库类型的配置格式，以简化配置管理。
:::

简化配置通过配置项 `link` 指定，格式如下：

```text
type:username:password@protocol(address)[/dbname][?param1=value1&...&paramN=valueN]
```

即：

```text
类型:账号:密码@协议(地址)/数据库名称?特性配置
```

其中：

- **数据库名称** 及 **特性配置** 为非必须参数，其他参数为必须参数。
- **协议** 可选配置为 `tcp/udp/unix/file`，常见配置为 `tcp`。
- **特性配置** 根据不同的数据库类型由其底层实现的第三方驱动定义，具体需要参考对应第三方驱动文档。例如 `mysql` 驱动底层使用 [https://github.com/go-sql-driver/mysql](https://github.com/go-sql-driver/mysql)，支持 `multiStatements`、`loc`、`parseTime` 等参数。

示例：

```yaml
database:
  default:
    link: "mysql:root:12345678@tcp(127.0.0.1:3306)/test"
  user:
    link: "sqlite::@file(/var/data/db.sqlite3)"
  local:
    link: "mysql:username:password@unix(/tmp/mysql.sock)/dbname"
```

### 各数据库驱动 `link` 示例表

| 配置 `type` | `link` 示例 | 底层第三方驱动 / `extra` 参数参考 |
| --- | --- | --- |
| `mysql` | `mysql:root:12345678@tcp(127.0.0.1:3306)/test?loc=Local&parseTime=true` | [go-sql-driver/mysql](https://github.com/go-sql-driver/mysql) |
| `mariadb` | `mariadb:root:12345678@tcp(127.0.0.1:3306)/test?loc=Local&parseTime=true` | [go-sql-driver/mysql](https://github.com/go-sql-driver/mysql) |
| `tidb` | `tidb:root:12345678@tcp(127.0.0.1:4000)/test?loc=Local&parseTime=true` | [go-sql-driver/mysql](https://github.com/go-sql-driver/mysql) |
| `oceanbase` | `oceanbase:root:12345678@tcp(127.0.0.1:2881)/test?loc=Local&parseTime=true` | [go-sql-driver/mysql](https://github.com/go-sql-driver/mysql)（`contrib/drivers/oceanbase/v2`） |
| `pgsql` | `pgsql:root:12345678@tcp(127.0.0.1:5432)/test` | [lib/pq](https://github.com/lib/pq) |
| `gaussdb` | `gaussdb:root:12345678@tcp(127.0.0.1:5432)/test`（`v2.10.0+`） | [openGauss-connector-go-pq](https://gitee.com/opengauss/openGauss-connector-go-pq) |
| `mssql` | `mssql:root:12345678@tcp(127.0.0.1:1433)/test?encrypt=disable` | [microsoft/go-mssqldb](https://github.com/microsoft/go-mssqldb) |
| `oracle` | `oracle:root:12345678@tcp(127.0.0.1:1521)/test` | [sijms/go-ora/v2](https://github.com/sijms/go-ora) |
| `clickhouse` | `clickhouse:root:12345678@tcp(127.0.0.1:9000)/test` | [ClickHouse/clickhouse-go/v2](https://github.com/ClickHouse/clickhouse-go) |
| `dm` | `dm:root:12345678@tcp(127.0.0.1:5236)/test` | [chunanyong/dm](https://gitee.com/chunanyong/dm) |
| `sqlite` | `sqlite::@file(/var/data/db.sqlite3)` | 纯 Go（`contrib/drivers/sqlite/v2`）：[glebarez/go-sqlite](https://github.com/glebarez/go-sqlite) + `modernc.org/sqlite`（支持 `loong64`，`extra` 按 `_pragma=k(v)` 转换）<br />CGO 版（`contrib/drivers/sqlitecgo/v2`）：[mattn/go-sqlite3](https://github.com/mattn/go-sqlite3)（需 `CGO_ENABLED=1`，适用于 32 位 Windows 等场景，`extra` 按 `_k=v` 转换） |

:::warning
**关于 `SQLite` 双驱动包的重要说明**：`GoFrame` 将 `SQLite` 拆分为纯 Go 版（`contrib/drivers/sqlite/v2`）与 CGO 版（`contrib/drivers/sqlitecgo/v2`）两个独立驱动模块，但**两者向 `gdb` 注册的驱动类型名称均为 `sqlite`**。因此无论引入哪一个包，配置文件中的 `type` 或 `link` 前缀都**必须写为 `sqlite`**（不可写为 `sqlitecgo`），且同一项目中不可同时匿名导入两个包。
:::

:::tip
更多 12 个官方驱动的安装引入方式、类型映射与方言特性说明，请参考 [ORM驱动支持与特性说明](https://goframe.org/docs/core/gdb-drivers)；驱动源码见 [https://github.com/gogf/gf/tree/master/contrib/drivers](https://github.com/gogf/gf/tree/master/contrib/drivers)。
:::

### `link` 解析与兼容说明

1. **`link` 查询参数会覆盖 `extra`**：如果 `link` 中包含 `?param1=value1&...` 查询字符串，`gdb` 在解析时会用该查询字符串直接覆盖单独配置的 `extra` 字段；若 `link` 中不含 `?` 查询部分，则会保留独立的 `extra` 配置。
2. **兼容旧版 `type` + `link` 组合**：如果同时配置了 `type` 和不带 `type:` 前缀的 `link`（例如 `type: "tidb"` 与 `link: "user:pass@tcp(127.0.0.1:4000)/test"`），`gdb` 会自动将 `type:` 拼接到 `link` 头部再进行解析。
3. **查询参数映射与 MySQL `time_zone` 隔离**：`link`/`extra` 中的查询参数会通过 `gconv.Struct` 映射到 `ConfigNode` 同名字段（例如 `charset`、`timezone`、`debug` 等），但 MySQL 服务端会话变量 `time_zone`（不区分大小写）会被自动忽略，不会误覆盖 `ConfigNode.Timezone`（`loc`）。详见 [ORM时区处理](https://goframe.org/docs/core/gdb-timezone)。

## 完整配置

完整的 `config.yaml` 数据库配置项格式如下：

```yaml
database:
  default:                      # 分组名称，可自定义，默认为 default
    host: "127.0.0.1"           # 地址
    port: "3306"                # 端口
    user: "root"                # 账号
    pass: "your_password"       # 密码
    name: "your_database"       # 数据库名称
    type: "mysql"               # 数据库类型（mysql/mariadb/tidb/oceanbase/pgsql/gaussdb/mssql/oracle/dm/sqlite/clickhouse；sqlitecgo 也填 sqlite）
    link: ""                    # (可选)自定义数据库连接信息。设置该字段后，以上链接字段（host/port/user/pass/name/type）将被 link 解析结果覆盖
    extra: ""                   # (可选)不同数据库的额外特性配置，由底层数据库 driver 定义；若 link 包含 ? 查询参数，则会覆盖该字段
    role: "master"              # (可选)数据库主从角色（master/slave），默认为 master。不使用应用主从机制时留空即可
    debug: false                # (可选)开启调试模式
    prefix: "gf_"               # (可选)表名前缀
    dryRun: false               # (可选)ORM 空跑（只读不写）
    charset: "utf8"             # (可选)数据库编码（如 utf8mb4/utf8/gbk/gb2312），MySQL 一般建议设置为 utf8mb4，默认为 utf8
    protocol: "tcp"             # (可选)数据库连接协议，默认为 tcp
    weight: 100                 # (可选)负载均衡权重，用于主从/多节点负载均衡控制；单节点场景无需配置
    timezone: "Local"           # (可选)时区配置，例如 Local、UTC、Asia/Shanghai
    namespace: ""               # (可选)用以支持部分数据库（如 PostgreSQL/GaussDB）Catalog 与 Schema 的区分，name 表示数据库名，namespace 表示 Schema（search_path）
    maxIdle: 10                 # (可选)连接池最大闲置连接数（默认 10）
    maxOpen: 100                # (可选)连接池最大打开连接数（默认 0，表示无限制）
    maxLifeTime: "30s"          # (可选，兼容键名 maxLifetime)连接对象可重复使用的最大生存时间（默认 30s）
    maxIdleTime: "0"            # (可选，v2.10 新增，兼容键名 maxIdleConnTime)连接池中空闲连接的最大存活时间（默认 0，不因空闲时长主动关闭连接，仅 > 0 时生效）。可通过配置文件或 DB.SetMaxIdleConnTime 方法设置
    queryTimeout: "0"           # (可选)查询语句超时时长（默认 0 无限制，同时受 ctx 超时影响）。由 gtime.ParseDuration（兼容 time.ParseDuration）解析，如 "30s"、"1m"
    execTimeout: "0"            # (可选)写入语句超时时长（默认 0 无限制，同时受 ctx 超时影响）。由 gtime.ParseDuration（兼容 time.ParseDuration）解析，如 "30s"、"1m"
    tranTimeout: "0"            # (可选)事务处理超时时长（默认 0 无限制，同时受 ctx 超时影响）。由 gtime.ParseDuration（兼容 time.ParseDuration）解析，如 "30s"、"1m"
    prepareTimeout: "0"         # (可选)预处理 SQL 执行超时时长（默认 0 无限制，同时受 ctx 超时影响）。由 gtime.ParseDuration（兼容 time.ParseDuration）解析，如 "30s"、"1m"
    createdAt: "created_at"     # (可选)自动创建时间字段名称
    updatedAt: "updated_at"     # (可选)自动更新时间字段名称
    deletedAt: "deleted_at"     # (可选)软删除时间字段名称
    timeMaintainDisabled: false # (可选)是否完全关闭时间维护特性，为 true 时 createdAt/updatedAt/deletedAt 均不生效
```

:::note
为保证数据库安全，底层驱动默认不支持在单次调用中执行多条 `SQL` 语句。如需精细化连接控制，请结合 `link` / `extra` 并了解对应底层驱动支持的参数含义。关于连接池字段：`maxLifeTime` 默认为 `30s`，而 `maxIdleTime` 默认为 `0`（仅在配置值大于 `0` 时才会调用底层 `*sql.DB.SetConnMaxIdleTime`），在代码中对应 `DB.SetMaxIdleConnTime(d time.Duration)` 方法。
:::

配置示例：

```yaml
database:
  default:
    link:        "mysql:root:12345678@tcp(127.0.0.1:3306)/test"
    extra:       "charset=utf8mb4&parseTime=True&loc=Local"
    maxIdle:     10
    maxOpen:     100
    maxLifeTime: "30s"
    maxIdleTime: "10s"
  mysql:
    type:        "mysql"
    host:        "127.0.0.1"
    port:        "3306"
    user:        "root"
    pass:        "12345678"
    name:        "test"
    charset:     "utf8mb4"
    timezone:    "Local"
    maxIdle:     10
    maxOpen:     100
    maxLifeTime: "30s"
    extra:       "parseTime=True"
```

## 集群模式

`gdb` 的配置支持集群模式，数据库配置中每一项分组配置均可以是多个节点，支持主从角色划分与负载均衡权重策略，例如：

```yaml
database:
  default:
  - link: "mysql:root:12345678@tcp(127.0.0.1:3306)/test"
    role: "master"
  - link: "mysql:root:12345678@tcp(127.0.0.1:3306)/test"
    role: "slave"

  user:
  - link: "mysql:root:12345678@tcp(127.0.0.1:3306)/user"
    role: "master"
  - link: "mysql:root:12345678@tcp(127.0.0.1:3306)/user"
    role: "slave"
  - link: "mysql:root:12345678@tcp(127.0.0.1:3306)/user"
    role: "slave"
```

以上数据库配置示例中包含两个数据库分组 `default` 和 `user`，其中 `default` 分组包含一主一从，`user` 分组包含一主两从。在代码中可以通过 `g.DB()` 和 `g.DB("user")` 获取对应的数据库连接对象。

## 日志配置

`gdb` 支持日志输出，内部使用 `glog.Logger` 对象实现日志管理，并且可以通过配置文件对日志对象进行配置。默认情况下 `gdb` 关闭了 `DEBUG` 日志输出，如果需要打开 `DEBUG` 信息，需要将数据库的 `debug` 参数设置为 `true`。以下是一个配置文件示例：

```yaml
database:
  logger:
    path:   "/var/log/gf-app/sql"
    level:  "all"
    stdout: true
  default:
    link:   "mysql:root:12345678@tcp(127.0.0.1:3306)/user_center"
    debug:  true
```

其中 `database.logger` 即为 `gdb` 的日志配置，这是一项特殊的配置项，当该配置不存在时，将会使用日志组件的默认配置，具体请参考 [日志组件-配置管理](https://goframe.org/docs/core/glog-config) 章节。

:::warning
需要注意：由于 `ORM` 底层均采用安全的预处理执行方式，提交到底层的 `SQL` 与参数其实是分开的，因此日志中记录的完整 `SQL` 仅作参考方便人工阅读，并不是真正拼接后提交到底层的 `SQL` 语句。
:::
