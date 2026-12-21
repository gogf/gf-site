---
title: "ORM - Drivers & Features"
url: "https://goframe.org/en/docs/core/gdb-drivers"
markdown_url: "https://goframe.org/en/docs/core/gdb-drivers.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Core Components"
category: "Core Components / Database ORM"
published: "2026-12-18"
updated: "2026-12-21"
description: "A complete reference to all 12 official GoFrame ORM database drivers (mysql, mariadb, tidb, oceanbase, pgsql, gaussdb, dm, mssql, oracle, sqlite, sqlitecgo, clickhouse), covering installation, link formats, type mappings, upsert implementations, row locks, and dialect-specific behaviors."
keywords: ["GoFrame", "GoFrame Framework", "ORM Drivers", "gdb", "MySQL", "MariaDB", "TiDB", "OceanBase", "PostgreSQL", "GaussDB", "DM", "Dameng", "SQL Server", "Oracle", "SQLite", "sqlitecgo", "ClickHouse", "SQL Dialects"]
---

# ORM - Drivers & Features

## Driver Registration & Overview

To decouple database drivers from the core framework and avoid pulling in unnecessary third-party dependencies, starting from `GoFrame v2.1`, all official database drivers live as standalone Go modules under `contrib/drivers`. Install only the driver(s) you need and blank-import them at application startup to register automatically with `gdb`.

### Installation and Import

```bash
# Install the desired driver module (taking mysql as an example)
go get github.com/gogf/gf/contrib/drivers/mysql/v2@latest
```

Blank-import the driver at the top of your entry file (such as `main.go`):

```go
package main

import (
    _ "github.com/gogf/gf/contrib/drivers/mysql/v2"

    "github.com/gogf/gf/v2/frame/g"
    "github.com/gogf/gf/v2/os/gctx"
)

func main() {
    ctx := gctx.New()
    _ = g.DB().PingMaster()
    _ = ctx
}
```

### Summary of All 12 Official Driver Modules

| Driver Module | Config `type` | Blank Import Path | Underlying Third-Party Driver | Typical Port | Standard `link` Example |
| --- | --- | --- | --- | --- | --- |
| `mysql` | `mysql` | `github.com/gogf/gf/contrib/drivers/mysql/v2` | `github.com/go-sql-driver/mysql` | `3306` | `mysql:root:123456@tcp(127.0.0.1:3306)/test?loc=Local&parseTime=true` |
| `mariadb` | `mariadb` | `github.com/gogf/gf/contrib/drivers/mariadb/v2` | `github.com/go-sql-driver/mysql` (via `*mysql.Driver`) | `3306` | `mariadb:root:123456@tcp(127.0.0.1:3306)/test?loc=Local&parseTime=true` |
| `tidb` | `tidb` | `github.com/gogf/gf/contrib/drivers/tidb/v2` | `github.com/go-sql-driver/mysql` (via `*mysql.Driver`) | `4000` | `tidb:root:123456@tcp(127.0.0.1:4000)/test?loc=Local&parseTime=true` |
| `oceanbase` | `oceanbase` | `github.com/gogf/gf/contrib/drivers/oceanbase/v2` | `github.com/go-sql-driver/mysql` (via `*mysql.Driver`) | `2881` | `oceanbase:root@tenant:123456@tcp(127.0.0.1:2881)/test?loc=Local&parseTime=true` |
| `pgsql` | `pgsql` | `github.com/gogf/gf/contrib/drivers/pgsql/v2` | `github.com/lib/pq` | `5432` | `pgsql:postgres:123456@tcp(127.0.0.1:5432)/test` |
| `gaussdb` | `gaussdb` | `github.com/gogf/gf/contrib/drivers/gaussdb/v2` | `gitee.com/opengauss/openGauss-connector-go-pq` | `5432` | `gaussdb:gaussdb:123456@tcp(127.0.0.1:5432)/test` |
| `dm` | `dm` | `github.com/gogf/gf/contrib/drivers/dm/v2` | `gitee.com/chunanyong/dm` | `5236` | `dm:SYSDBA:123456@tcp(127.0.0.1:5236)/TEST` |
| `mssql` | `mssql` | `github.com/gogf/gf/contrib/drivers/mssql/v2` | `github.com/microsoft/go-mssqldb` | `1433` | `mssql:sa:123456@tcp(127.0.0.1:1433)/test?encrypt=disable` |
| `oracle` | `oracle` | `github.com/gogf/gf/contrib/drivers/oracle/v2` | `github.com/sijms/go-ora/v2` | `1521` | `oracle:system:123456@tcp(127.0.0.1:1521)/XE` |
| `sqlite` | `sqlite` | `github.com/gogf/gf/contrib/drivers/sqlite/v2` | `github.com/glebarez/go-sqlite` + `modernc.org/sqlite` | File | `sqlite::@file(/var/data/db.sqlite3)` |
| `sqlitecgo` | **`sqlite`** | `github.com/gogf/gf/contrib/drivers/sqlitecgo/v2` | `github.com/mattn/go-sqlite3` | File | `sqlite::@file(/var/data/db.sqlite3)` |
| `clickhouse` | `clickhouse` | `github.com/gogf/gf/contrib/drivers/clickhouse/v2` | `github.com/ClickHouse/clickhouse-go/v2` | `9000` | `clickhouse:default:123456@tcp(127.0.0.1:9000)/test` |

For full `ConfigNode` fields (`host`, `port`, `name`, `namespace`, `timezone`, `extra`, etc.), see [ORM - Config File](https://goframe.org/en/docs/core/gdb-config-file). To build a custom database driver, see [ORM Interface - Driver Development](https://goframe.org/en/docs/core/gdb-interface-driver).

## MySQL Protocol Family (`mysql` / `mariadb` / `tidb` / `oceanbase`)

These four drivers communicate over the `MySQL` protocol, quote identifiers with backticks (`` ` ``), and support `ON DUPLICATE KEY UPDATE`, `REPLACE INTO`, `INSERT IGNORE`, and `Model.Partition()` queries.

### `mysql`

- **Install**: `go get github.com/gogf/gf/contrib/drivers/mysql/v2@latest`
- **Partition queries**: Implements `FormatPartitionClause`, emitting ``PARTITION (`p0`,`p1`)`` on `SELECT` statements with automatic whitespace trimming and backtick escaping. See [Model Query - Partition](https://goframe.org/en/docs/core/gdb-chaining-query-partition).
- **Timezone & extra options**: Automatically appends `loc=<timezone>` from `ConfigNode.Timezone` (URL-encoding IANA names containing `/`) and appends `extra` parameters directly to the DSN (such as `parseTime=true&multiStatements=true`).
- **Legacy compatibility note**: Although `mysql.go` still temporarily registers `"mysql"`, `"mariadb"`, and `"tidb"` in `init()` (marked for future removal), production applications targeting MariaDB or TiDB should import their dedicated driver packages directly.

### `mariadb`

- **Install**: `go get github.com/gogf/gf/contrib/drivers/mariadb/v2@latest`
- **Key feature**: Embeds `*mysql.Driver` (inheriting partition support and other MySQL behaviors) and overrides `TableFields`. Because MariaDB stores `JSON` columns internally as `LONGTEXT` with a `json_valid(...)` check constraint, the driver joins `information_schema.COLUMNS` with `information_schema.CHECK_CONSTRAINTS` to detect `json_valid` constraints and map those columns accurately as `json`, ensuring `gf gen dao` and JSON type conversions work properly.

### `tidb`

- **Install**: `go get github.com/gogf/gf/contrib/drivers/tidb/v2@latest`
- **Key feature**: Embeds `*mysql.Driver` and registers `"tidb"` (typical port `4000`), packaged independently to support future TiDB-specific HTAP and distributed transaction extensions.

### `oceanbase`

- **Install**: `go get github.com/gogf/gf/contrib/drivers/oceanbase/v2@latest`
- **Key feature**: Embeds `*mysql.Driver` and registers `"oceanbase"`, targeting OceanBase in **MySQL compatibility mode** (typical port `2881`). When usernames contain tenant identifiers (such as `user@tenant`), prefer structured configuration fields (`user`, `pass`, `host`, `port`, `name`, `type: "oceanbase"`) to avoid ambiguity with `@` in a `link` string.

## PostgreSQL and GaussDB (`pgsql` / `gaussdb`)

Both `pgsql` and `gaussdb` (openGauss / Huawei GaussDB) quote identifiers with double quotes (`"`) and share multi-schema configuration, dialect conventions, and native array/UUID type mappings, while differing in how upserts are executed.

### Multi-Schema & DSN Parameters

- **Catalog vs Schema separation**: `name` specifies the database catalog (`dbname`), while `namespace` specifies the Schema and is appended as `search_path=<namespace>` in the DSN. When `namespace` is omitted, the default schema is `public`.
- **Default connection options**: Defaults to `sslmode=disable`; `timezone` is appended as `timezone=<timezone>`; `extra` key-value pairs (such as `sslmode=require&connect_timeout=10`) are parsed and appended as space-separated `key=value` DSN parameters.

```yaml
database:
  default:
    type:      "pgsql"      # or "gaussdb"
    host:      "127.0.0.1"
    port:      "5432"
    user:      "postgres"
    pass:      "123456"
    name:      "mydb"       # Database Catalog
    namespace: "app_schema" # Schema, appended as search_path=app_schema
    timezone:  "Asia/Shanghai"
```

### Dialect Behaviors

- **Strict boolean literals**: `GetBoolLiteral` emits `true` / `false` (instead of MySQL's `1` / `0`).
- **Shared row locks**: `GetLockSharedClause` emits standard `FOR SHARE` (instead of MySQL's legacy `LOCK IN SHARE MODE`).
- **Pagination rewriting**: `DoFilter` automatically rewrites `LIMIT start,count` into `LIMIT count OFFSET start`.

### Native Type Mapping Matrix

Both `pgsql` and `gaussdb` support rich native array, UUID, binary, and time-zone type mappings:

| Database Type | SQL Column / Array Type | Mapped Local Go Type | Notes |
| --- | --- | --- | --- |
| `uuid` | `uuid` | `uuid.UUID` | Uses `github.com/google/uuid` |
| `_uuid` | `uuid[]` | `[]uuid.UUID` | Parses each element into `uuid.UUID` |
| `_varchar` / `_text` / `_char` / `_bpchar` | `varchar[]` / `text[]` / `char[]` | `[]string` | — |
| `_numeric` / `_decimal` / `_money` | `numeric[]` / `decimal[]` / `money[]` | `[]float64` | — |
| `_int2` / `_int4` | `int2[]` / `int4[]` / `integer[]` | `[]int32` | `gaussdb` additionally supports `_int1` (`int1[]` / `tinyint[]`) -> `[]int32` |
| `_int8` | `int8[]` / `bigint[]` | `[]int64` | — |
| `_float4` | `float4[]` / `real[]` | `[]float32` | — |
| `_float8` | `float8[]` / `double precision[]` | `[]float64` | — |
| `_bool` | `bool[]` / `boolean[]` | `[]bool` | — |
| `bytea` | `bytea` | `[]byte` | Passed through directly as raw bytes on both write and read to preserve binary integrity |
| `_bytea` | `bytea[]` | `[][]byte` | — |
| `timetz` | `time with time zone` | `string` | Preserves numeric UTC offset (e.g., `12:30:00+08`) without losing timezone info |

:::note
`_date`, `_timestamp`, and `_timestamptz` are returned as `[]string` (text per array element); `_json` and `_jsonb` are returned as a single `string` because `pq` has no dedicated JSON array scanner.
:::

### Upsert Differences: `pgsql` vs `gaussdb`

| Operation | `pgsql` Implementation | `gaussdb` Implementation |
| --- | --- | --- |
| `Save` / `Replace` | Uses `ON CONFLICT (...) DO UPDATE SET ...` (referencing proposed values via `EXCLUDED`); requires conflict columns via `OnConflict(...)`. | Implemented uniformly via `MERGE INTO` due to GaussDB syntax constraints; placeholders in the `USING` branch are automatically cast to their target column types. |
| `InsertIgnore` | Standard `ON CONFLICT DO NOTHING` / insert handling. | Implemented via `MERGE INTO` (with only the `WHEN NOT MATCHED THEN INSERT` branch). |
| Updating conflict key columns | Handled natively by PostgreSQL `ON CONFLICT DO UPDATE`. | GaussDB forbids updating columns referenced in a `MERGE` `ON` clause; when `OnDuplicateMap` updates a conflict key column, the driver automatically falls back to `UPDATE + INSERT` (`doUpdateThenInsert`). |

## Dameng (`dm`)

- **Install**: `go get github.com/gogf/gf/contrib/drivers/dm/v2@latest`
- **Underlying driver**: `gitee.com/chunanyong/dm` (default port `5236`)

### DSN & Dynamic Timezone Offset

- **`name` is required**: `ConfigNode.Name` must be non-empty, or `Open` fails immediately. Unquoted schema names are automatically folded to uppercase (e.g., `test` -> `TEST`); wrap in double quotes (e.g., `"my_schema"`) to preserve exact case.
- **Automatic IANA timezone conversion**: `timezone` accepts `Local` or IANA timezone names (such as `Asia/Shanghai`, `America/New_York`), which are converted to the minute offset `timeZone=±minutes` required by the DM driver (valid range `-720` to `+720` minutes; out-of-range offsets return `CodeInvalidParameter`). For daylight-saving zones, each new connection dynamically recomputes the active offset at session open time.

### Identifiers & `WherePri` Compatibility

- **No automatic quoting**: `GetChars()` returns `("", "")` so GoFrame does not wrap unquoted identifiers in double quotes (which would force case-sensitive matching in DM).
- **Uppercase folding with quoted preservation**: `FoldIdentifier` folds unquoted identifiers to uppercase to match DM's default uppercase storage while preserving double-quoted case-sensitive identifiers such as `"user"` or `"SYSDBA"."user"`.
- **`columnNameCase` compatibility and schema-scoped `Tables`**: Metadata lookups match result column names case-insensitively, so `TableFields` and `WherePri` continue working even when `columnNameCase=lower` or `upper` is set in `extra`. Starting from `v2.10.7`, `Driver.Tables(ctx, schema...)` filters `ALL_TABLES` by `WHERE OWNER = ?` using the folded target schema and reads `TABLE_NAME`, avoiding returning tables across all accessible schemas (returns `gcode.CodeInvalidParameter` if the schema is empty).

### Write Atomicity & SQL Rewriting

- **`MERGE INTO`-based upserts**: `Save`, `Replace`, and `InsertIgnore` are implemented via `MERGE INTO` (`InsertIgnore` requires a primary/unique key or `OnConflict`). Multi-record operations split into multiple statements automatically wrap in a transaction—or create `SAVEPOINT gf_records` when already inside an open transaction—rolling back on error to preserve atomicity.
- **Automatic `DoFilter` rewrites**:
  - Rewrites MySQL-style `GROUP_CONCAT([DISTINCT] expr [ORDER BY ...] [SEPARATOR str])` into DM's `LISTAGG(...) WITHIN GROUP (...)`.
  - Automatically quotes DM's reserved keyword `INDEX` as `"INDEX"` when it appears as an unquoted identifier inside `SELECT`, `WITH`, `INSERT`, `UPDATE`, `DELETE`, or `MERGE` statements (skipping string literals, quoted identifiers, and comments).

## SQL Server (`mssql`)

- **Install**: `go get github.com/gogf/gf/contrib/drivers/mssql/v2@latest`
- **Underlying driver**: `github.com/microsoft/go-mssqldb` (default port `1433`, supports **SQL Server 2005+**)

### DSN Defaults & Time Column Requirements

- **Default connection parameters**: Automatically sets `encrypt=disable`; if `extra` does not specify `timezone`, defaults to `ConfigNode.Timezone` (or `Local` when unset). Override via `extra` when needed (e.g., `extra: "encrypt=true&timezone=Asia/Shanghai"`).
- **Auto time-maintenance column types**: Auto-maintained time columns (`created_at`, `updated_at`, `deleted_at`) **must use `datetime2` or `datetimeoffset`**; legacy `datetime` does not support microsecond precision when passed as strings.

### Type Mapping, `LastInsertId`, & Row Lock Rewriting

- **`uniqueidentifier` mixed-endian conversion**: SQL Server transmits `UNIQUEIDENTIFIER` on the wire using mixed-endian COM/Win32 GUID byte ordering. The `mssql` driver converts it via `go-mssqldb`'s `UniqueIdentifier.Scan` into a canonical RFC 4122 `uuid.UUID`.
- **Automatic `LastInsertId()` support**: On standard `INSERT` into tables with an `IDENTITY` column, the driver automatically injects `OUTPUT INSERTED."col"` after the column list and scans the first returned value as `LastInsertId()`.
- **Optimized `TableFields` metadata lookup**: Supports tables, views, and same-database synonyms. Starting from `v2.10.7`, the driver resolves the target object ID once via `DECLARE @object_id` before filtering `sys.columns`, greatly reducing first-time schema metadata lookup latency in large databases.
- **`MERGE`-based upserts**: `Save`, `Replace`, and `InsertIgnore` are implemented with `MERGE` (requiring a primary key or `OnConflict`; multi-record writes inside transactions use `SAVEPOINT gf_merge`).
- **Row lock clauses rewritten to table hints**: Because SQL Server locks rows via table hints rather than trailing clauses, `DoFilter` automatically moves and converts lock clauses right after the table reference and its alias:

| ORM Method / Standard Lock Clause | Rewritten SQL Server Table Hint |
| --- | --- |
| `LockUpdate()` (`FOR UPDATE`) | `WITH (UPDLOCK, ROWLOCK)` |
| `FOR UPDATE NOWAIT` | `WITH (UPDLOCK, ROWLOCK, NOWAIT)` |
| `FOR UPDATE SKIP LOCKED` | `WITH (UPDLOCK, ROWLOCK, READPAST)` |
| `LockShared()` (`LOCK IN SHARE MODE` / `FOR SHARE`) | `WITH (REPEATABLEREAD, ROWLOCK)` |
| `FOR SHARE NOWAIT` | `WITH (REPEATABLEREAD, ROWLOCK, NOWAIT)` |
| `FOR SHARE SKIP LOCKED` | `WITH (REPEATABLEREAD, ROWLOCK, READPAST)` |

## Oracle (`oracle`)

- **Install**: `go get github.com/gogf/gf/contrib/drivers/oracle/v2@latest`
- **Underlying driver**: Pure-Go `github.com/sijms/go-ora/v2` (no Oracle Instant Client or CGO required; default port `1521`)

### DSN & Default Connection Options

- Default options: `CONNECTION TIMEOUT=60` and `PREFETCH_ROWS=25`.
- When `debug: true`, automatically enables `TRACE FILE=oracle_trace.log`.
- Any key-value option supplied in `extra` (such as `extra: "CONNECTION TIMEOUT=30&PREFETCH_ROWS=100"`) overrides matching defaults **case-insensitively**.

### `LastInsertId`, Upserts, & Numeric Precision

- **`LastInsertId()` via `RETURNING`**: On standard `INSERT`, when the table has an **integer primary key** and the primary key value is not explicitly provided in the insert data, the driver automatically appends `RETURNING pk INTO ?` and returns the generated ID via `LastInsertId()` (non-integer primary keys return `gcode.CodeNotSupported`).
- **`MERGE`-based upserts**: `Save`, `Replace`, and `InsertIgnore` use `MERGE` (`InsertIgnore` requires a primary/unique key or `OnConflict`).
- **`NUMBER(p,0)` integer precision protection**: `go-ora` reports `float64` as the default scan type for all `NUMBER` columns, which loses precision on 64-bit snowflake IDs. In `ConvertColumnValueForLocal`, the driver automatically parses integer `NUMBER(p)` / `NUMBER(p,0)` columns into `int64` (falling back to `uint64` beyond `int64` range, or preserving the exact decimal `string` if larger).
- **Cross-schema & quoted identifiers**: `GetChars()` returns `("", "")` and `FoldIdentifier` folds unquoted identifiers to uppercase; supports `OWNER.TABLE` cross-schema lookups (e.g., `SYSTEM.user`) and double-quoted case-sensitive identifiers (e.g., `"user"`).

## SQLite (Pure-Go `sqlite` vs CGO `sqlitecgo`)

`GoFrame` ships both a pure-Go and a CGO SQLite driver package:

| Comparison | `sqlite` (Recommended) | `sqlitecgo` |
| --- | --- | --- |
| Install | `go get github.com/gogf/gf/contrib/drivers/sqlite/v2@latest` | `go get github.com/gogf/gf/contrib/drivers/sqlitecgo/v2@latest` |
| Import Path | `github.com/gogf/gf/contrib/drivers/sqlite/v2` | `github.com/gogf/gf/contrib/drivers/sqlitecgo/v2` |
| Underlying Driver | `github.com/glebarez/go-sqlite` + `modernc.org/sqlite v1.39.0` | `github.com/mattn/go-sqlite3` |
| CGO / Toolchain | **Pure Go, zero CGO**; cross-compilation friendly; supports `loong64` (LoongArch) | Requires `CGO_ENABLED=1` and GCC in `PATH`; primarily for 32-bit Windows |
| Registered Driver Name (`type`) | **`sqlite`** | **`sqlite`** (NOT `sqlitecgo`!) |
| `extra` Parameter Format | Formatted as `_pragma=k(v)` (e.g., `?_pragma=busy_timeout(5000)&_pragma=journal_mode(WAL)`) | Formatted as `_k=v` (e.g., `?_busy_timeout=5000&_journal_mode=WAL`) |

:::danger Important Warning: Never Import Both `sqlite` and `sqlitecgo` Together
Both `contrib/drivers/sqlite/v2` and `contrib/drivers/sqlitecgo/v2` register under the **exact same driver name `"sqlite"`** in `init()` (never `"sqlitecgo"`).
- Whichever package you choose, always configure `type: "sqlite"` and `link: "sqlite::@file(/path/to/db.sqlite3)"`.
- **Never** import both packages in the same binary; the later `init()` overwrites the earlier driver registration.
:::

### Automatic Primary-Key Inference for `Save`

In both `sqlite` and `sqlitecgo`, calling `Save()` without explicit `OnConflict(...)` automatically retrieves the table's primary key columns via `GetPrimaryKeys` and uses them as `ON CONFLICT` columns. If any primary key column is missing from the saved data, the driver returns `gcode.CodeMissingParameter`.

## ClickHouse (`clickhouse`)

- **Install**: `go get github.com/gogf/gf/contrib/drivers/clickhouse/v2@latest`
- **Underlying driver**: `github.com/ClickHouse/clickhouse-go/v2` (typical native TCP port `9000`)
- **DSN format**: Builds `clickhouse://user:pass@host:port/dbname?debug=<bool>` with URL-escaped password and appends `extra` parameters directly (e.g., `dial_timeout=5s&max_execution_time=60`).

### Capability Boundaries & Explicit Limitations

:::warning ClickHouse OLAP Engine Limitations
Because ClickHouse is a columnar OLAP engine, the following transactional and OLTP write features are explicitly unsupported in the `clickhouse` driver:
1. **No transactions**: `Begin`, `BeginWithOptions`, `Transaction`, and `TransactionWithOptions` all return unsupported errors. If a later batch fails during multi-batch insertion, earlier batches remain persisted.
2. **Unsupported write methods**: `InsertIgnore`, `InsertAndGetId`, `LastInsertId()`, and direct `DB.Replace()` all return unsupported errors.
3. **Chained `Model.Save()` / `Model.Replace()` behavior**: Executes append inserts through `DoInsert`, relying on ClickHouse's `ReplacingMergeTree` table engine for asynchronous background deduplication rather than synchronous in-place updates.
4. **`RowsAffected()` limitation**: Only insert statements report the count of inserted records; all other statements (including `UPDATE` / `DELETE` mutations) return `gcode.CodeNotSupported`.
:::

### Automatic SQL Rewriting

- **Mutation rewriting**: Framework-generated ORM `UPDATE table SET ... WHERE ...` and `DELETE FROM table WHERE ...` statements are automatically rewritten by `DoFilter` into ClickHouse mutations: `ALTER TABLE table UPDATE ... WHERE ...` and `ALTER TABLE table DELETE WHERE ...` (only ORM-generated SQL is rewritten, not arbitrary raw SQL).
- **Compound `UNION` rewriting**: Unqualified `UNION` is rewritten to `UNION DISTINCT`, and compound queries followed by outer `ORDER BY` / `LIMIT` clauses are wrapped in a derived table to satisfy ClickHouse syntax.

### Wide Integers, High-Precision Decimals, & UUID Support

- **Wide integers**: Full support for `Int128`, `UInt128`, `Int256`, and `UInt256`—converts integers, integral floats, decimal strings, and `big.Int`/`*big.Int` into `*big.Int` with strict signed/unsigned bit-width range checks (returning `gcode.CodeInvalidParameter` on overflow or non-integer input).
- **High-precision decimals**: Full support for `Decimal`, `Decimal32`, `Decimal64`, `Decimal128`, and `Decimal256`—binds via `github.com/shopspring/decimal`, rounding half-away-from-zero to column scale and validating precision bounds consistently with MySQL/PostgreSQL.
- **`UUID`**: Passes `github.com/google/uuid`'s `uuid.UUID` natively.

## Driver Capability Comparison Matrix

| Driver | Transactions | `LastInsertId` | `Save` / Upsert Mechanism | `Model.Partition()` | Identifier Quotes |
| --- | --- | --- | --- | --- | --- |
| `mysql` / `mariadb` / `tidb` / `oceanbase` | Supported | Supported | `ON DUPLICATE KEY UPDATE` | **Supported** (`SELECT` only) | `` ` `` |
| `pgsql` | Supported | Supported (`RETURNING`) | `ON CONFLICT (...) DO UPDATE` | Ignored | `"` |
| `gaussdb` | Supported | Supported (`RETURNING`) | `MERGE INTO` (falls back to `UPDATE+INSERT` if updating conflict keys) | Ignored | `"` |
| `dm` | Supported | Supported (`RETURNING` / `ROWID`) | `MERGE INTO` (auto tx / `SAVEPOINT` for multi-row) | Ignored | None (uppercase folding; preserves `"..."`) |
| `mssql` | Supported | Supported (`OUTPUT INSERTED`) | `MERGE` | Ignored | `"` |
| `oracle` | Supported | Supported (`RETURNING` for unset integer PK) | `MERGE` | Ignored | None (uppercase folding; preserves `"..."`) |
| `sqlite` / `sqlitecgo` | Supported | Supported | `ON CONFLICT` (auto-infers primary keys) | Ignored | `` ` `` |
| `clickhouse` | **Unsupported** | **Unsupported** | Append insert via `Model.Save`/`Replace` (pair with `ReplacingMergeTree`) | Ignored | None (quotes preserved from SQL) |

## Related Documentation

- [ORM - Config File](https://goframe.org/en/docs/core/gdb-config-file)
- [Model Query - Partition](https://goframe.org/en/docs/core/gdb-chaining-query-partition)
- [ORM Model - Pessimistic & Optimistic Locking](https://goframe.org/en/docs/core/gdb-chaining-locks)
- [ORM Interface - Driver Development](https://goframe.org/en/docs/core/gdb-interface-driver)
