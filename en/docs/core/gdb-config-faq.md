---
title: "ORM Configuration - FAQ"
url: "https://goframe.org/en/docs/core/gdb-config-faq"
markdown_url: "https://goframe.org/en/docs/core/gdb-config-faq.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Core Components"
category: "Core Components / Database ORM / ORM使用配置"
published: "2024-11-24"
updated: "2026-12-18"
description: "Frequently asked questions for GoFrame ORM database configuration, covering encrypted credentials via a custom Driver, pure-Go (sqlite) vs CGO (sqlitecgo) SQLite driver type and extra parameter differences, PostgreSQL and GaussDB multi-schema setup with name and namespace, and Dameng (dm) schema case folding and IANA timezone conversion."
keywords: ["GoFrame", "GoFrame Framework", "ORM Configuration FAQ", "Database Encryption", "Custom Driver", "sqlite", "sqlitecgo", "SQLite Configuration", "PostgreSQL", "GaussDB", "namespace", "search_path", "Dameng DM", "dm Driver", "Schema Case Sensitivity", "Timezone"]
---

# ORM Configuration - FAQ

## How to Encrypt Database Credentials in Configuration Files

In security-sensitive environments, database usernames and passwords cannot be stored in plaintext inside configuration files and must be decrypted when establishing connections. You can implement this by wrapping the built-in driver in a custom `Driver` (see [ORM - Interface](https://goframe.org/en/docs/core/gdb-interface)) and overriding its `Open` method to decrypt credentials before delegating to the underlying driver.

See the complete runnable example at: [https://goframe.org/en/examples/database/encoded-pass](https://goframe.org/en/examples/database/encoded-pass)

## How to Configure Pure-Go (`sqlite`) vs CGO (`sqlitecgo`) Drivers

`GoFrame` distributes two standalone community modules for `SQLite`:

- **Pure-Go driver** (recommended): `github.com/gogf/gf/contrib/drivers/sqlite/v2` (backed by `glebarez/go-sqlite` and `modernc.org/sqlite`; requires no `CGO` and supports cross-compilation including `loong64`).
- **CGO driver**: `github.com/gogf/gf/contrib/drivers/sqlitecgo/v2` (backed by `mattn/go-sqlite3`; requires `CGO_ENABLED=1` and a GCC toolchain, e.g., for 32-bit Windows).

Keep these three rules in mind when configuring either driver:

1. **Always configure `type` as `sqlite`**: Both modules register themselves under the driver name `sqlite` (`gdb.Register("sqlite", New())`). Even when importing `sqlitecgo`, your `config.yaml` `type` or `link` prefix **must still be `sqlite`**—never `sqlitecgo`.
2. **Never import both packages simultaneously**: Blank-import only one of the two packages in a project so they do not overwrite or conflict with each other's registration.
3. **`extra` parameters are translated differently**:
   - `sqlite` (pure Go): Converts each `k=v` pair in `extra` into `_pragma=k(v)`. For example, `extra: "busy_timeout=5000&journal_mode=WAL"` becomes `?_pragma=busy_timeout(5000)&_pragma=journal_mode(WAL)`.
   - `sqlitecgo` (CGO): Converts each `k=v` pair in `extra` into `_k=v`. For example, `extra: "busy_timeout=5000&journal_mode=WAL"` becomes `?_busy_timeout=5000&_journal_mode=WAL`.

```yaml
database:
  default:
    # Always use the "sqlite" prefix whether importing sqlite or sqlitecgo
    link:  "sqlite::@file(/var/data/db.sqlite3)"
    extra: "busy_timeout=5000&journal_mode=WAL"
```

## How to Configure Multiple Schemas in `PostgreSQL` / `GaussDB` (`name` vs `namespace`)

Both `PostgreSQL` and `GaussDB` (`openGauss`) separate **Database (Catalog)** from **Schema**. In `GoFrame`, these map directly to `name` and `namespace`:

- **`name`** (or `/dbname` in `link`): Maps to `dbname` in the underlying connection string, selecting the database catalog.
- **`namespace`**: Maps to `search_path` in the underlying connection string, selecting the default schema (or a comma-separated schema search path).

```yaml
database:
  default:
    # Option 1: link + namespace
    link:      "pgsql:postgres:123456@tcp(127.0.0.1:5432)/my_database"
    namespace: "app_schema"
  gauss:
    # Option 2: discrete fields (identical for GaussDB)
    type:      "gaussdb"
    host:      "127.0.0.1"
    port:      "5432"
    user:      "gaussdb"
    pass:      "123456"
    name:      "my_database"
    namespace: "app_schema"
```

## How to Configure Schema Case Sensitivity and Timezone for Dameng (`dm`)

1. **Schema case sensitivity (`name`)**: Dameng folds unquoted identifiers to uppercase by default. When building the DSN and querying table metadata, the `dm` driver uppercases an unquoted `name` automatically (for example, `name: "test"` becomes `TEST`). If your target schema is **case-sensitive** (lowercase or mixed-case), wrap it in double quotes (using single quotes in YAML to preserve the double quotes), and the driver keeps the exact letter case inside the quotes:

```yaml
database:
  # Standard unquoted schema (folded to uppercase TEST)
  default:
    type:     "dm"
    host:     "127.0.0.1"
    port:     "5236"
    user:     "SYSDBA"
    pass:     "123456"
    name:     "test"
    timezone: "Asia/Shanghai"

  # Case-sensitive schema (preserves exact lowercase my_schema)
  case_sensitive:
    type:     "dm"
    host:     "127.0.0.1"
    port:     "5236"
    user:     "SYSDBA"
    pass:     "123456"
    name:     '"my_schema"'
    timezone: "Local"
```

2. **Timezone configuration (`timezone`)**: You do not need to manually calculate Dameng's minute offset. Set `timezone` to `Local`, `UTC`, or any standard IANA timezone name (such as `Asia/Shanghai` or `Europe/London`). The `dm` driver resolves it via `time.LoadLocation` and converts it automatically to Dameng's `timeZone=<offsetMinutes>` DSN parameter (valid range `-720` to `+720` minutes, i.e., `UTC-12:00` to `UTC+12:00`, updating DST offsets whenever a new connection opens).

:::tip
For more configuration fields and driver-specific behaviors across all 12 official drivers, see [ORM Configuration - File](https://goframe.org/en/docs/core/gdb-config-file) and [ORM - Drivers & Features](https://goframe.org/en/docs/core/gdb-drivers).
:::
