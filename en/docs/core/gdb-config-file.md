---
title: "ORM Configuration - File"
url: "https://goframe.org/en/docs/core/gdb-config-file"
markdown_url: "https://goframe.org/en/docs/core/gdb-config-file.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Core Components"
category: "Core Components / Database ORM / ORM使用配置"
published: "2024-11-24"
updated: "2026-12-18"
description: "A complete guide to managing GoFrame ORM database configurations with config.yaml and other formats, covering link syntax for all 12 official drivers (including OceanBase, GaussDB, and pure-Go/CGO SQLite), exact ConfigNode defaults (including maxIdleTime default 0 and SetMaxIdleConnTime), link parsing rules, master-slave clusters, and SQL logging."
keywords: ["GoFrame", "GoFrame Framework", "Database Configuration", "Configuration File", "ORM", "gdb", "config.yaml", "link Configuration", "extra Parameters", "Connection Pool", "maxIdleTime", "MaxIdleConnTime", "maxLifeTime", "Database Drivers", "Cluster Mode", "Log Configuration"]
---

# ORM Configuration - File

We recommend managing database configurations with the framework's configuration component and obtaining database objects via `g.DB("group_name")`. The `g` object manager automatically reads the matching configuration group and initializes a singleton `gdb.DB` instance. Because it is built on the unified configuration component (interface-driven and backed by the filesystem by default), it supports `toml`, `yaml`, `json`, `xml`, `ini`, and `properties`, with `yaml` being the default and recommended format.

## Simple Configuration

:::tip
Starting from `v2.2.0`, `link` unifies the connection string syntax across all supported database types to simplify configuration management.
:::

Simplified configuration uses the `link` field with the following syntax:

```text
type:username:password@protocol(address)[/dbname][?param1=value1&...&paramN=valueN]
```

Namely:

```text
Type:Username:Password@Protocol(Address)/DatabaseName?DriverOptions
```

Where:

- **DatabaseName** and **DriverOptions** are optional; the other parts are required.
- **Protocol** supports `tcp`, `udp`, `unix`, and `file` (most commonly `tcp`).
- **DriverOptions** are defined by the underlying third-party database driver. For example, `mysql` uses [https://github.com/go-sql-driver/mysql](https://github.com/go-sql-driver/mysql), which supports parameters such as `multiStatements`, `loc`, and `parseTime`.

Example:

```yaml
database:
  default:
    link: "mysql:root:12345678@tcp(127.0.0.1:3306)/test"
  user:
    link: "sqlite::@file(/var/data/db.sqlite3)"
  local:
    link: "mysql:username:password@unix(/tmp/mysql.sock)/dbname"
```

### `link` Examples by Database Driver

| Config `type` | `link` Example | Underlying Driver / `extra` Reference |
| --- | --- | --- |
| `mysql` | `mysql:root:12345678@tcp(127.0.0.1:3306)/test?loc=Local&parseTime=true` | [go-sql-driver/mysql](https://github.com/go-sql-driver/mysql) |
| `mariadb` | `mariadb:root:12345678@tcp(127.0.0.1:3306)/test?loc=Local&parseTime=true` | [go-sql-driver/mysql](https://github.com/go-sql-driver/mysql) |
| `tidb` | `tidb:root:12345678@tcp(127.0.0.1:4000)/test?loc=Local&parseTime=true` | [go-sql-driver/mysql](https://github.com/go-sql-driver/mysql) |
| `oceanbase` | `oceanbase:root:12345678@tcp(127.0.0.1:2881)/test?loc=Local&parseTime=true` | [go-sql-driver/mysql](https://github.com/go-sql-driver/mysql) (`contrib/drivers/oceanbase/v2`) |
| `pgsql` | `pgsql:root:12345678@tcp(127.0.0.1:5432)/test` | [lib/pq](https://github.com/lib/pq) |
| `gaussdb` | `gaussdb:root:12345678@tcp(127.0.0.1:5432)/test` (`v2.10.0+`) | [openGauss-connector-go-pq](https://gitee.com/opengauss/openGauss-connector-go-pq) |
| `mssql` | `mssql:root:12345678@tcp(127.0.0.1:1433)/test?encrypt=disable` | [microsoft/go-mssqldb](https://github.com/microsoft/go-mssqldb) |
| `oracle` | `oracle:root:12345678@tcp(127.0.0.1:1521)/test` | [sijms/go-ora/v2](https://github.com/sijms/go-ora) |
| `clickhouse` | `clickhouse:root:12345678@tcp(127.0.0.1:9000)/test` | [ClickHouse/clickhouse-go/v2](https://github.com/ClickHouse/clickhouse-go) |
| `dm` | `dm:root:12345678@tcp(127.0.0.1:5236)/test` | [chunanyong/dm](https://gitee.com/chunanyong/dm) |
| `sqlite` | `sqlite::@file(/var/data/db.sqlite3)` | Pure Go (`contrib/drivers/sqlite/v2`): [glebarez/go-sqlite](https://github.com/glebarez/go-sqlite) + `modernc.org/sqlite` (supports `loong64`; converts `extra` to `_pragma=k(v)`)<br />CGO (`contrib/drivers/sqlitecgo/v2`): [mattn/go-sqlite3](https://github.com/mattn/go-sqlite3) (requires `CGO_ENABLED=1`, e.g., 32-bit Windows; converts `extra` to `_k=v`) |

:::warning
**Important Note on Dual `SQLite` Driver Packages**: `GoFrame` splits `SQLite` into two independent modules: pure Go (`contrib/drivers/sqlite/v2`) and CGO (`contrib/drivers/sqlitecgo/v2`). **Both register under the driver type name `sqlite`**. Regardless of which module you import, you must set `type` (or the `link` prefix) to **`sqlite`**—never `sqlitecgo`—and do not blank-import both packages in the same binary.
:::

:::tip
For installation paths, type mappings, and dialect features across all 12 official drivers, see [ORM - Drivers & Features](https://goframe.org/en/docs/core/gdb-drivers). Driver source repository: [https://github.com/gogf/gf/tree/master/contrib/drivers](https://github.com/gogf/gf/tree/master/contrib/drivers).
:::

### `link` Parsing & Compatibility Behavior

1. **Query parameters in `link` override `extra`**: When `link` contains a `?param1=value1&...` query string, `gdb` overwrites the separate `extra` field with that query string during parsing. If `link` has no `?` query string, the standalone `extra` field is preserved.
2. **Backward compatibility for `type` + `link`**: If both `type` and a `link` without a `<type>:` prefix are specified (for example `type: "tidb"` with `link: "user:pass@tcp(127.0.0.1:4000)/test"`), `gdb` automatically prepends `<type>:` before parsing.
3. **Query-to-`ConfigNode` mapping & MySQL `time_zone` isolation**: Query parameters in `link`/`extra` are mapped onto matching `ConfigNode` fields (such as `charset`, `timezone`, `debug`) via `gconv.Struct`, except MySQL's session variable `time_zone` (case-insensitive), which is explicitly skipped so it does not overwrite `ConfigNode.Timezone` (`loc`). See [ORM - Timezone](https://goframe.org/en/docs/core/gdb-timezone).

## Complete Configuration

The full `config.yaml` structure for database configuration is shown below:

```yaml
database:
  default:                      # Group name, customizable, defaults to default
    host: "127.0.0.1"           # Server host
    port: "3306"                # Server port
    user: "root"                # Username
    pass: "your_password"       # Password
    name: "your_database"       # Database name
    type: "mysql"               # Database type (mysql/mariadb/tidb/oceanbase/pgsql/gaussdb/mssql/oracle/dm/sqlite/clickhouse; use sqlite for sqlitecgo too)
    link: ""                    # (Optional) Unified connection string. When set, its parsed values override host/port/user/pass/name/type
    extra: ""                   # (Optional) Extra driver-specific options; overridden if link includes ? query parameters
    role: "master"              # (Optional) Master-slave role (master/slave), defaults to master. Leave empty if not using app-level read-write splitting
    debug: false                # (Optional) Enable debug mode
    prefix: "gf_"               # (Optional) Table name prefix
    dryRun: false               # (Optional) ORM dry-run mode (SELECT executes, INSERT/UPDATE/DELETE are skipped)
    charset: "utf8"             # (Optional) Database charset (e.g., utf8mb4/utf8/gbk/gb2312). utf8mb4 is recommended for MySQL; defaults to utf8
    protocol: "tcp"             # (Optional) Network protocol, defaults to tcp
    weight: 100                 # (Optional) Load balancing weight for multi-node clusters; ignored in single-node setups
    timezone: "Local"           # (Optional) Timezone setting, e.g., Local, UTC, Asia/Shanghai
    namespace: ""               # (Optional) Schema namespace for databases distinguishing Catalog & Schema (e.g., PostgreSQL/GaussDB: name=dbname, namespace=search_path)
    maxIdle: 10                 # (Optional) Max idle connections in the pool (default: 10)
    maxOpen: 100                # (Optional) Max open connections in the pool (default: 0, unlimited)
    maxLifeTime: "30s"          # (Optional; also accepts maxLifetime) Max connection reuse lifetime (default: 30s)
    maxIdleTime: "0"            # (Optional, added in v2.10; also accepts maxIdleConnTime) Max idle time before closing a pooled connection (default: 0, no idle timeout; takes effect only when > 0). Configurable via config file or DB.SetMaxIdleConnTime
    queryTimeout: "0"           # (Optional) DQL query timeout (default: 0, unlimited; also bounded by ctx). Parsed by gtime.ParseDuration (compatible with time.ParseDuration), e.g., "30s", "1m"
    execTimeout: "0"            # (Optional) DML write timeout (default: 0, unlimited; also bounded by ctx). Parsed by gtime.ParseDuration (compatible with time.ParseDuration), e.g., "30s", "1m"
    tranTimeout: "0"            # (Optional) Transaction timeout (default: 0, unlimited; also bounded by ctx). Parsed by gtime.ParseDuration (compatible with time.ParseDuration), e.g., "30s", "1m"
    prepareTimeout: "0"         # (Optional) Prepared statement timeout (default: 0, unlimited; also bounded by ctx). Parsed by gtime.ParseDuration (compatible with time.ParseDuration), e.g., "30s", "1m"
    createdAt: "created_at"     # (Optional) Automatic creation timestamp column name
    updatedAt: "updated_at"     # (Optional) Automatic update timestamp column name
    deletedAt: "deleted_at"     # (Optional) Soft-delete timestamp column name
    timeMaintainDisabled: false # (Optional) Completely disable automatic timestamp maintenance; when true, createdAt/updatedAt/deletedAt are all ignored
```

:::note
For database security, underlying drivers disable multi-statement `SQL` execution by default. For granular driver options, use `link` / `extra` according to the target driver's documentation. Regarding connection pool lifetimes: `maxLifeTime` defaults to `30s`, whereas `maxIdleTime` defaults to `0` (`*sql.DB.SetConnMaxIdleTime` is only called when `maxIdleTime > 0`) and corresponds to `DB.SetMaxIdleConnTime(d time.Duration)` in Go code.
:::

Configuration example:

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

## Cluster Mode

`gdb` supports multi-node clusters where each configuration group can declare multiple master/slave nodes with load balancing weights:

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

In this example, `default` has one master and one slave, while `user` has one master and two slaves. Use `g.DB()` and `g.DB("user")` in code to retrieve the corresponding database objects.

## Log Configuration

`gdb` uses `glog.Logger` internally for SQL logging and supports configuring its logger directly in `config.yaml`. By default, `DEBUG` SQL logging is disabled; set `debug: true` on the database group to enable it:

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

`database.logger` is a special configuration section for `gdb`'s logger. When omitted, the default logging configuration is used. See [Logging - Configuration](https://goframe.org/en/docs/core/glog-config) for details.

:::warning
Because `ORM` executes statements securely via prepared statements with parameters bound separately, the interpolated `SQL` string printed in debug logs is formatted for human readability only and is not the raw string sent to the database server.
:::
