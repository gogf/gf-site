---
title: "ORM驱动支持与特性说明"
url: "https://goframe.org/docs/core/gdb-drivers"
markdown_url: "https://goframe.org/docs/core/gdb-drivers.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "核心组件"
category: "核心组件 / 数据库ORM"
published: "2026-12-18"
updated: "2026-12-21"
description: "一站式汇总GoFrame框架ORM模块官方支持的全部12个数据库驱动包，涵盖mysql、mariadb、tidb、oceanbase、pgsql、gaussdb、dm、mssql、oracle、sqlite、sqlitecgo与clickhouse的安装引入方式、配置link格式、类型映射、Upsert实现、行锁与方言特性差异。"
keywords: ["GoFrame", "GoFrame框架", "ORM驱动", "gdb", "MySQL", "MariaDB", "TiDB", "OceanBase", "PostgreSQL", "GaussDB", "达梦DM", "SQLServer", "Oracle", "SQLite", "sqlitecgo", "ClickHouse", "数据库方言"]
---

# ORM驱动支持与特性说明

## 驱动引入与总览

为了将数据库驱动与框架核心库解耦、避免引入不必要的第三方依赖，从 `GoFrame v2.1` 起，所有官方数据库驱动均以独立 Go 模块的形式托管在 `contrib/drivers` 目录下，按需安装并通过匿名导入（blank import）在程序初始化阶段自动向 `gdb` 注册。

### 安装与引入方式

```bash
# 按需安装对应数据库驱动包（以 mysql 为例）
go get github.com/gogf/gf/contrib/drivers/mysql/v2@latest
```

在项目入口文件（如 `main.go`）顶部匿名导入：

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

### 官方 12 个驱动模块总表

| 驱动模块 | 配置 `type` | 匿名导入路径 | 底层第三方驱动 | 典型端口 | 标准 `link` 配置示例 |
| --- | --- | --- | --- | --- | --- |
| `mysql` | `mysql` | `github.com/gogf/gf/contrib/drivers/mysql/v2` | `github.com/go-sql-driver/mysql` | `3306` | `mysql:root:123456@tcp(127.0.0.1:3306)/test?loc=Local&parseTime=true` |
| `mariadb` | `mariadb` | `github.com/gogf/gf/contrib/drivers/mariadb/v2` | `github.com/go-sql-driver/mysql`（经 `*mysql.Driver`） | `3306` | `mariadb:root:123456@tcp(127.0.0.1:3306)/test?loc=Local&parseTime=true` |
| `tidb` | `tidb` | `github.com/gogf/gf/contrib/drivers/tidb/v2` | `github.com/go-sql-driver/mysql`（经 `*mysql.Driver`） | `4000` | `tidb:root:123456@tcp(127.0.0.1:4000)/test?loc=Local&parseTime=true` |
| `oceanbase` | `oceanbase` | `github.com/gogf/gf/contrib/drivers/oceanbase/v2` | `github.com/go-sql-driver/mysql`（经 `*mysql.Driver`） | `2881` | `oceanbase:root@tenant:123456@tcp(127.0.0.1:2881)/test?loc=Local&parseTime=true` |
| `pgsql` | `pgsql` | `github.com/gogf/gf/contrib/drivers/pgsql/v2` | `github.com/lib/pq` | `5432` | `pgsql:postgres:123456@tcp(127.0.0.1:5432)/test` |
| `gaussdb` | `gaussdb` | `github.com/gogf/gf/contrib/drivers/gaussdb/v2` | `gitee.com/opengauss/openGauss-connector-go-pq` | `5432` | `gaussdb:gaussdb:123456@tcp(127.0.0.1:5432)/test` |
| `dm` | `dm` | `github.com/gogf/gf/contrib/drivers/dm/v2` | `gitee.com/chunanyong/dm` | `5236` | `dm:SYSDBA:123456@tcp(127.0.0.1:5236)/TEST` |
| `mssql` | `mssql` | `github.com/gogf/gf/contrib/drivers/mssql/v2` | `github.com/microsoft/go-mssqldb` | `1433` | `mssql:sa:123456@tcp(127.0.0.1:1433)/test?encrypt=disable` |
| `oracle` | `oracle` | `github.com/gogf/gf/contrib/drivers/oracle/v2` | `github.com/sijms/go-ora/v2` | `1521` | `oracle:system:123456@tcp(127.0.0.1:1521)/XE` |
| `sqlite` | `sqlite` | `github.com/gogf/gf/contrib/drivers/sqlite/v2` | `github.com/glebarez/go-sqlite` + `modernc.org/sqlite` | 文件 | `sqlite::@file(/var/data/db.sqlite3)` |
| `sqlitecgo` | **`sqlite`** | `github.com/gogf/gf/contrib/drivers/sqlitecgo/v2` | `github.com/mattn/go-sqlite3` | 文件 | `sqlite::@file(/var/data/db.sqlite3)` |
| `clickhouse` | `clickhouse` | `github.com/gogf/gf/contrib/drivers/clickhouse/v2` | `github.com/ClickHouse/clickhouse-go/v2` | `9000` | `clickhouse:default:123456@tcp(127.0.0.1:9000)/test` |

更多配置项说明（如 `host`/`port`/`name`/`namespace`/`timezone`/`extra` 等 `ConfigNode` 字段）请参考 [ORM使用配置-配置文件](https://goframe.org/docs/core/gdb-config-file)；如需接入自定义数据库，请参考 [ORM接口开发-驱动开发](https://goframe.org/docs/core/gdb-interface-driver)。

## MySQL 协议族驱动（`mysql` / `mariadb` / `tidb` / `oceanbase`）

这四个驱动均基于 `MySQL` 协议通信，标识符引用符为反引号 `` ` ``，支持 `ON DUPLICATE KEY UPDATE`、`REPLACE INTO`、`INSERT IGNORE` 以及 `Model.Partition()` 分区查询。

### `mysql`

- **安装**：`go get github.com/gogf/gf/contrib/drivers/mysql/v2@latest`
- **分区查询支持**：实现 `FormatPartitionClause`，在 `SELECT` 语句中输出 ``PARTITION (`p0`,`p1`)`` 并对分区名自动去除首尾空白与双写反引号转义，详见 [ORM查询-分区查询](https://goframe.org/docs/core/gdb-chaining-query-partition)。
- **时区与额外参数**：通过 `timezone` 配置项自动追加 `loc=<timezone>`（包含 `/` 的 IANA 时区会自动 URL 编码），通过 `extra` 追加额外连接参数（如 `parseTime=true&multiStatements=true`）。
- **历史兼容提示**：`mysql` 驱动在 `init()` 中虽暂时同时注册了 `mysql`、`mariadb`、`tidb` 三个名称，但源码已明确标注未来版本将移除 `mariadb` 与 `tidb` 的代注册。生产项目使用 MariaDB 或 TiDB 时，请直接引入各自独立的驱动包。

### `mariadb`

- **安装**：`go get github.com/gogf/gf/contrib/drivers/mariadb/v2@latest`
- **核心特性**：内嵌 `*mysql.Driver`（自动继承分区子句等能力），并针对 MariaDB 重写了 `TableFields` 方法——由于 MariaDB 内部将 `JSON` 列存储为带 `json_valid(...)` 检查约束的 `LONGTEXT`，驱动通过联查 `information_schema.COLUMNS` 与 `information_schema.CHECK_CONSTRAINTS` 自动识别 `json_valid` 约束并将字段类型准确映射为 `json`，保证 `gf gen dao` 代码生成与 JSON 字段类型转换行为正确。

### `tidb`

- **安装**：`go get github.com/gogf/gf/contrib/drivers/tidb/v2@latest`
- **核心特性**：内嵌 `*mysql.Driver`，注册驱动名 `tidb`（典型服务端口 `4000`），独立成包便于针对 TiDB 的 HTAP 与分布式事务特性持续扩展。

### `oceanbase`

- **安装**：`go get github.com/gogf/gf/contrib/drivers/oceanbase/v2@latest`
- **核心特性**：内嵌 `*mysql.Driver`，注册驱动名 `oceanbase`，对接 OceanBase 的 **MySQL 兼容模式**（典型连接端口 `2881`）。若用户名包含租户信息（如 `user@tenant`），建议采用分字段结构化配置（`user`/`pass`/`host`/`port`/`name`/`type: "oceanbase"`）避免 `link` 中多个 `@` 符号解析歧义。

## PostgreSQL 与 GaussDB（`pgsql` / `gaussdb`）

`pgsql` 与 `gaussdb`（openGauss / 华为云 GaussDB）均采用双引号 `"` 作为标识符引用符，共享高度一致的多 Schema 配置、方言特性与原生数组/UUID 类型映射，但在 Upsert 写入实现上存在关键差异。

### 多 Schema 与 DSN 连接参数

- **Catalog 与 Schema 分离**：配置项 `name` 对应数据库名（DSN 中 `dbname`），`namespace` 对应 Schema 名（自动拼接为 DSN 的 `search_path=<namespace>`）；未指定 `namespace` 时默认使用 `public` Schema。
- **默认连接选项**：默认拼接 `sslmode=disable`；配置 `timezone` 时自动追加 `timezone=<timezone>`；`extra` 中的键值对（如 `sslmode=require&connect_timeout=10`）会解析后以空格分隔的 `key=value` 追加到 DSN。

```yaml
database:
  default:
    type:      "pgsql"      # 或 "gaussdb"
    host:      "127.0.0.1"
    port:      "5432"
    user:      "postgres"
    pass:      "123456"
    name:      "mydb"       # 数据库 Catalog
    namespace: "app_schema" # Schema，自动拼接为 search_path=app_schema
    timezone:  "Asia/Shanghai"
```

### 方言行为

- **严格布尔字面量**：`GetBoolLiteral` 输出 `true` / `false`（而非 MySQL 的 `1` / `0`）。
- **共享行锁**：`GetLockSharedClause` 输出标准 `FOR SHARE`（而非 MySQL 历史语法 `LOCK IN SHARE MODE`）。
- **分页改写**：`DoFilter` 自动将 `LIMIT start,count` 改写为 `LIMIT count OFFSET start`。

### 原生类型映射矩阵

`pgsql` 与 `gaussdb` 驱动内置了完整的 PostgreSQL 扩展类型与数组扫描映射：

| 数据库类型 | SQL 数组/列类型 | 映射的 Go 本地类型 | 备注 |
| --- | --- | --- | --- |
| `uuid` | `uuid` | `uuid.UUID` | 使用 `github.com/google/uuid` |
| `_uuid` | `uuid[]` | `[]uuid.UUID` | 逐元素解析为 `uuid.UUID` 切片 |
| `_varchar` / `_text` / `_char` / `_bpchar` | `varchar[]` / `text[]` / `char[]` | `[]string` | — |
| `_numeric` / `_decimal` / `_money` | `numeric[]` / `decimal[]` / `money[]` | `[]float64` | — |
| `_int2` / `_int4` | `int2[]` / `int4[]` / `integer[]` | `[]int32` | `gaussdb` 额外支持 `_int1`（`int1[]` / `tinyint[]`）-> `[]int32` |
| `_int8` | `int8[]` / `bigint[]` | `[]int64` | — |
| `_float4` | `float4[]` / `real[]` | `[]float32` | — |
| `_float8` | `float8[]` / `double precision[]` | `[]float64` | — |
| `_bool` | `bool[]` / `boolean[]` | `[]bool` | — |
| `bytea` | `bytea` | `[]byte` | 写入与读取均直接透传原始字节切片，不经过数组花括号转换，确保二进制数据完整 |
| `_bytea` | `bytea[]` | `[][]byte` | — |
| `timetz` | `time with time zone` | `string` | 保留数字 UTC 时区偏移量（如 `12:30:00+08`），避免时区信息丢失 |

:::note
`_date`、`_timestamp`、`_timestamptz` 按文本元素映射为 `[]string`；`_json` 与 `_jsonb` 因底层 `pq` 无专用数组扫描器，按完整数组字面量文本 `string` 返回。
:::

### Upsert 写入差异：`pgsql` vs `gaussdb`

| 操作 | `pgsql` 实现方式 | `gaussdb` 实现方式 |
| --- | --- | --- |
| `Save` / `Replace` | 使用 `ON CONFLICT (...) DO UPDATE SET ...`（通过 `EXCLUDED` 引用待插入值），需通过 `OnConflict(...)` 指定冲突列。 | 因 GaussDB 语法限制，统一基于 `MERGE INTO` 实现；`USING` 子句中的占位符会自动按目标列类型进行显式强转（防止类型推断错误）。 |
| `InsertIgnore` | 基于 `ON CONFLICT DO NOTHING` / 标准插入处理。 | 同样基于 `MERGE INTO`（仅包含 `WHEN NOT MATCHED THEN INSERT` 分支）实现。 |
| 更新冲突键本身 | 由 PostgreSQL `ON CONFLICT DO UPDATE` 原生处理。 | GaussDB 的 `MERGE INTO` 不允许更新 `ON` 条件中的冲突列，若 `OnDuplicateMap` 包含冲突键，驱动会自动降级为 `UPDATE + INSERT`（`doUpdateThenInsert`）完成语义兼容。 |

## 达梦数据库（`dm`）

- **安装**：`go get github.com/gogf/gf/contrib/drivers/dm/v2@latest`
- **底层驱动**：`gitee.com/chunanyong/dm`（默认端口 `5236`）

### DSN 与动态时区偏移

- **`name` 必填**：`ConfigNode.Name` 不能为空，否则 `Open` 直接返回错误。未加双引号的 Schema 名称会自动折叠为大写（如 `test` -> `TEST`）；若需区分大小写，可使用双引号包裹（如 `"my_schema"`）。
- **IANA 时区自动换算**：`timezone` 配置支持 `Local` 或 `Asia/Shanghai`、`America/New_York` 等 IANA 时区名，驱动自动将其换算为达梦 DSN 所需的分钟偏移量 `timeZone=±minutes`（合法范围 `-720` 至 `+720` 分钟，超出范围返回 `CodeInvalidParameter`）。对于存在夏令时（DST）的时区，连接池每次建立新连接时都会按当前时刻动态计算并刷新会话偏移量。

### 标识符大小写与 `WherePri` 兼容

- **不自动加双引号**：`GetChars()` 返回空字符串 `("", "")`，避免达梦将自动加双引号的标识符当作大小写敏感处理。
- **大小写折叠与双引号保留**：`FoldIdentifier` 将未加引号的标识符折叠为大写以匹配达梦默认大写存储，同时完整保留显式双引号标识符的大小写语义（如 `"user"` 或 `"SYSDBA"."user"`）。
- **`columnNameCase` 兼容与 `Tables` 按 `Schema` 过滤**：元数据查询内部采用大小写不敏感的列名匹配，即使在 `extra` 中设置了达梦驱动参数 `columnNameCase=lower` 或 `upper`，`TableFields` 与 `WherePri` 仍可正常工作；自 `v2.10.7` 起，`Driver.Tables(ctx, schema...)` 会严格按折叠后的目标 `schema` 通过 `WHERE OWNER = ?` 过滤并读取 `TABLE_NAME`，避免返回登录账号可见的跨 `schema` 全部表（当 `schema` 为空时返回 `gcode.CodeInvalidParameter` 错误）。

### 写入原子性与 SQL 改写

- **基于 `MERGE INTO` 的 Upsert**：`Save`、`Replace` 与 `InsertIgnore` 均通过 `MERGE INTO` 实现（`InsertIgnore` 需存在主键/唯一约束或指定 `OnConflict`）。当批量写入多条记录拆分为多条语句时，若当前已在事务中则自动创建 `SAVEPOINT gf_records` 并在出错时回滚至保存点，否则自动开启本地事务包裹执行，保证批量写入的原子性。
- **`DoFilter` 自动改写**：
  - 自动将 MySQL 风格的 `GROUP_CONCAT([DISTINCT] expr [ORDER BY ...] [SEPARATOR str])` 改写为达梦标准的 `LISTAGG(...) WITHIN GROUP (...)`。
  - 在 `SELECT`、`WITH`、`INSERT`、`UPDATE`、`DELETE`、`MERGE` 等 DML 语句中，自动为达梦保留字 `INDEX` 加上双引号 `"INDEX"`（跳过字符串字面量、已引用标识符和注释）。

## SQL Server（`mssql`）

- **安装**：`go get github.com/gogf/gf/contrib/drivers/mssql/v2@latest`
- **底层驱动**：`github.com/microsoft/go-mssqldb`（默认端口 `1433`，支持 **SQL Server 2005 及以上版本**）

### DSN 默认参数与时间列要求

- **默认连接参数**：DSN 自动附带 `encrypt=disable`；若 `extra` 中未显式设置 `timezone`，则默认采用 `ConfigNode.Timezone`（为空时默认 `Local`）。如需开启 TLS 加密或自定义时区，可通过 `extra` 覆盖（如 `extra: "encrypt=true&timezone=Asia/Shanghai"`）。
- **自动时间维护列类型限制**：`created_at` / `updated_at` / `deleted_at` 等自动时间维护字段**必须使用 `datetime2` 或 `datetimeoffset` 类型**（旧版 `datetime` 不支持字符串形式的微秒级精度，会导致写入报错）。

### 类型映射、`LastInsertId` 与行锁改写

- **`uniqueidentifier` 混合字节序转换**：SQL Server 底层按小端前 8 字节 + 大端后 8 字节（COM/Win32 GUID 布局）传输 `UNIQUEIDENTIFIER`。`mssql` 驱动自动通过 `go-mssqldb` 的 `UniqueIdentifier.Scan` 完成字节序重排并转换为标准 RFC 4122 格式的 `uuid.UUID`。
- **自动支持 `LastInsertId()`**：执行普通 `INSERT` 时，若目标表包含 `IDENTITY` 自增列，驱动会自动在列清单后注入 `OUTPUT INSERTED."col"` 子句并以查询方式取回首行返回值作为 `LastInsertId()`。
- **`TableFields` 元数据查询优化**：支持数据表、视图及同库同义词的字段元数据解析；自 `v2.10.7` 起，通过 `DECLARE @object_id` 一次性解析目标对象 `ID` 后再筛选 `sys.columns`，大幅降低大型数据库中首次读取表结构元数据时的查询耗时。
- **基于 `MERGE` 的 Upsert**：`Save`、`Replace` 与 `InsertIgnore` 均基于 `MERGE` 实现（需主键或 `OnConflict`；事务内多条记录使用 `SAVEPOINT gf_merge` 保护）。
- **行锁子句自动转为表提示（Table Hints）**：由于 SQL Server 不支持末尾 `FOR UPDATE` 等子句，驱动会在 `DoFilter` 中自动将行锁子句移至主表名及别名之后并转换为等价的表提示：

| ORM 链式调用 / 标准锁子句 | SQL Server 改写后的表提示 |
| --- | --- |
| `LockUpdate()`（`FOR UPDATE`） | `WITH (UPDLOCK, ROWLOCK)` |
| `FOR UPDATE NOWAIT` | `WITH (UPDLOCK, ROWLOCK, NOWAIT)` |
| `FOR UPDATE SKIP LOCKED` | `WITH (UPDLOCK, ROWLOCK, READPAST)` |
| `LockShared()`（`LOCK IN SHARE MODE` / `FOR SHARE`） | `WITH (REPEATABLEREAD, ROWLOCK)` |
| `FOR SHARE NOWAIT` | `WITH (REPEATABLEREAD, ROWLOCK, NOWAIT)` |
| `FOR SHARE SKIP LOCKED` | `WITH (REPEATABLEREAD, ROWLOCK, READPAST)` |

## Oracle（`oracle`）

- **安装**：`go get github.com/gogf/gf/contrib/drivers/oracle/v2@latest`
- **底层驱动**：纯 Go 实现的 `github.com/sijms/go-ora/v2`（无需安装 Oracle Instant Client，零 CGO 依赖，默认端口 `1521`）

### DSN 与默认连接选项

- 默认内置选项：`CONNECTION TIMEOUT=60`、`PREFETCH_ROWS=25`。
- 开启 `debug: true` 时自动附加 `TRACE FILE=oracle_trace.log`。
- `extra` 中配置的任意参数（如 `extra: "CONNECTION TIMEOUT=30&PREFETCH_ROWS=100"`）会以**大小写不敏感**的方式覆盖同名默认选项。

### `LastInsertId`、Upsert 与精度保护

- **`RETURNING` 支持 `LastInsertId()`**：执行普通 `INSERT` 时，若目标表具有**整型主键**且插入数据中未显式传入主键值，驱动会自动追加 `RETURNING pk INTO ?` 子句获取自增/序列触发器生成的主键并作为 `LastInsertId()` 返回（非整型主键会返回 `gcode.CodeNotSupported`）。
- **基于 `MERGE` 的 Upsert**：`Save`、`Replace` 与 `InsertIgnore` 均通过 `MERGE` 实现（`InsertIgnore` 要求提供主键或唯一索引/`OnConflict`）。
- **`NUMBER(p,0)` 整数精度保护**：底层 `go-ora` 将所有 `NUMBER` 列的默认扫描类型报告为 `float64`，容易导致 19 位雪花 ID 等大整数丢失精度。`oracle` 驱动在 `ConvertColumnValueForLocal` 中对无小数位的 `NUMBER(p)` / `NUMBER(p,0)` 列自动解析为 `int64`（超出 `int64` 范围时尝试 `uint64`，更大数值保留精确十进制 `string`）。
- **跨 Schema 与双引号标识符**：`GetChars()` 返回空串，`FoldIdentifier` 将未引用标识符折叠为大写；同时支持 `OWNER.TABLE` 跨 Schema 查询（如 `SYSTEM.user`）与双引号大小写敏感标识符（如 `"user"`）。

## SQLite（纯 Go 版 `sqlite` vs CGO 版 `sqlitecgo`）

`GoFrame` 提供纯 Go 与 CGO 两个 SQLite 驱动包，核心对比如下：

| 对比维度 | `sqlite`（推荐） | `sqlitecgo` |
| --- | --- | --- |
| 安装命令 | `go get github.com/gogf/gf/contrib/drivers/sqlite/v2@latest` | `go get github.com/gogf/gf/contrib/drivers/sqlitecgo/v2@latest` |
| 导入路径 | `github.com/gogf/gf/contrib/drivers/sqlite/v2` | `github.com/gogf/gf/contrib/drivers/sqlitecgo/v2` |
| 底层驱动 | `github.com/glebarez/go-sqlite` + `modernc.org/sqlite v1.39.0` | `github.com/mattn/go-sqlite3` |
| CGO / 编译环境 | **纯 Go 零 CGO**，交叉编译友好，支持 `loong64`（龙芯）等架构 | 需开启 `CGO_ENABLED=1` 并安装 GCC，主要用于 32 位 Windows 等环境 |
| 注册的驱动名（`type`） | **`sqlite`** | **`sqlite`**（注意：不是 `sqlitecgo`！） |
| `extra` 参数拼接格式 | 按 `_pragma=k(v)` 拼接（如 `?_pragma=busy_timeout(5000)&_pragma=journal_mode(WAL)`） | 按 `_k=v` 拼接（如 `?_busy_timeout=5000&_journal_mode=WAL`） |

:::danger 重要提醒：切勿在同一工程中同时导入 `sqlite` 和 `sqlitecgo`
`contrib/drivers/sqlite/v2` 与 `contrib/drivers/sqlitecgo/v2` 在各自 `init()` 中注册的驱动名**均为 `"sqlite"`**（并非 `"sqlitecgo"`）。
- 无论选用哪一个包，配置文件中的 `type` 均应填写 `"sqlite"`，`link` 均应写为 `sqlite::@file(/path/to/db.sqlite3)`。
- 同一可执行程序中**绝对不要同时导入两个包**，否则后初始化的包会覆盖先前的驱动注册，导致预期外的行为差异。
:::

### `Save` 主键自动推断

`sqlite` 与 `sqlitecgo` 在执行 `Save()` 且未显式调用 `OnConflict(...)` 时，均会自动通过 `GetPrimaryKeys` 查询表主键并自动填充为 `ON CONFLICT` 冲突列。若待保存数据中未包含完整的主键字段，驱动会明确返回 `gcode.CodeMissingParameter` 提示指定 `OnConflict()` 或补全主键值。

## ClickHouse（`clickhouse`）

- **安装**：`go get github.com/gogf/gf/contrib/drivers/clickhouse/v2@latest`
- **底层驱动**：`github.com/ClickHouse/clickhouse-go/v2`（原生 TCP 协议端口通常为 `9000`）
- **DSN 说明**：自动生成 `clickhouse://user:pass@host:port/dbname?debug=<bool>`，密码自动进行 URL 转义，`extra` 参数直接追加至查询串（如 `dial_timeout=5s&max_execution_time=60`）。

### 明确的能力边界与限制

:::warning ClickHouse OLAP 引擎架构限制
ClickHouse 面向列式分析（OLAP）场景设计，以下事务与 OLTP 写入特性在 `clickhouse` 驱动中明确不支持：
1. **不支持事务**：调用 `Begin`、`BeginWithOptions`、`Transaction`、`TransactionWithOptions` 均会直接返回不支持错误；批量写入若中途某批失败，先前已写入的批次不会被回滚。
2. **不支持部分写入方法**：`InsertIgnore`、`InsertAndGetId`、`LastInsertId()` 以及直接调用 `DB.Replace()` 均返回不支持错误。
3. **链式 `Model.Save()` / `Model.Replace()` 语义**：内部通过 `DoInsert` 直接追加写入数据，依赖 ClickHouse 的 `ReplacingMergeTree` 表引擎在后台异步合并去重，而非同步原地覆盖。
4. **`RowsAffected()` 限制**：仅插入操作会返回本次写入的记录数；`UPDATE`、`DELETE` 等其他语句调用 `RowsAffected()` 会返回 `gcode.CodeNotSupported` 错误。
:::

### SQL 自动改写

- **Mutation 改写**：通过 ORM 链式操作生成的 `UPDATE table SET ... WHERE ...` 与 `DELETE FROM table WHERE ...` 会由 `DoFilter` 自动改写为 ClickHouse 原生 Mutation 语法：`ALTER TABLE table UPDATE ... WHERE ...` 与 `ALTER TABLE table DELETE WHERE ...`（仅针对框架生成的 ORM 语句，不改写任意原生 SQL）。
- **`UNION` 复合查询改写**：无 `ALL`/`DISTINCT` 修饰的 `UNION` 自动改写为 `UNION DISTINCT`；带有外层 `ORDER BY` / `LIMIT` 的复合查询自动包装为派生表以符合 ClickHouse 语法要求。

### 大整数、高精度小数与 UUID 类型支持

- **超大整数**：完整支持 `Int128`、`UInt128`、`Int256`、`UInt256`——写入时自动将整型、整值浮点、十进制字符串或 `big.Int`/`*big.Int` 绑定为 `*big.Int`，并严格校验有符号/无符号位宽范围（越界或非整数返回 `gcode.CodeInvalidParameter`）。
- **高精度小数**：完整支持 `Decimal`、`Decimal32`、`Decimal64`、`Decimal128`、`Decimal256`——基于 `github.com/shopspring/decimal` 按目标列精度进行四舍五入（远离零舍入）与整数位溢出校验，行为与 MySQL/PostgreSQL 保持一致。
- **`UUID`**：支持 `github.com/google/uuid` 的 `uuid.UUID` 直接透传绑定。

## 驱动特性对比速查表

| 驱动 | 事务支持 | `LastInsertId` | `Save` / Upsert 实现 | `Model.Partition()` | 标识符引号 |
| --- | --- | --- | --- | --- | --- |
| `mysql` / `mariadb` / `tidb` / `oceanbase` | 支持 | 支持 | `ON DUPLICATE KEY UPDATE` | **支持**（仅 `SELECT`） | `` ` `` |
| `pgsql` | 支持 | 支持（`RETURNING`） | `ON CONFLICT (...) DO UPDATE` | 忽略 | `"` |
| `gaussdb` | 支持 | 支持（`RETURNING`） | `MERGE INTO`（冲突键更新降级 `UPDATE+INSERT`） | 忽略 | `"` |
| `dm` | 支持 | 支持（`RETURNING` / `ROWID`） | `MERGE INTO`（多条自动事务/`SAVEPOINT`） | 忽略 | 无（自动大写折叠，保留双引号） |
| `mssql` | 支持 | 支持（`OUTPUT INSERTED`） | `MERGE` | 忽略 | `"` |
| `oracle` | 支持 | 支持（整型主键未传值时 `RETURNING`） | `MERGE` | 忽略 | 无（自动大写折叠，保留双引号） |
| `sqlite` / `sqlitecgo` | 支持 | 支持 | `ON CONFLICT`（支持自动推断主键） | 忽略 | `` ` `` |
| `clickhouse` | **不支持** | **不支持** | 链式追加写入（配合 `ReplacingMergeTree`） | 忽略 | 无（反引号/双引号由 SQL 保留） |

## 相关文档

- [ORM使用配置-配置文件](https://goframe.org/docs/core/gdb-config-file)
- [ORM查询-分区查询](https://goframe.org/docs/core/gdb-chaining-query-partition)
- [ORM链式操作-悲观锁 & 乐观锁](https://goframe.org/docs/core/gdb-chaining-locks)
- [ORM接口开发-驱动开发](https://goframe.org/docs/core/gdb-interface-driver)
