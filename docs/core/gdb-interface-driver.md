---
title: "ORM接口开发-驱动开发"
url: "https://goframe.org/docs/core/gdb-interface-driver"
markdown_url: "https://goframe.org/docs/core/gdb-interface-driver.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "核心组件"
category: "核心组件 / 数据库ORM / ORM接口开发"
published: "2024-10-21"
updated: "2026-12-18"
description: "在 GoFrame 框架中进行 ORM 数据库驱动开发与注册的完整指南。详细介绍如何通过嵌入 *gdb.Core 实现 gdb.Driver 与 gdb.DB 接口、使用 gdb.Register 注册驱动并享受 DriverWrapperDB 自动缓存，以及非 MySQL 方言驱动开发所需的执行重写、方言元信息与类型转换等全套扩展方法。"
keywords: ["GoFrame", "GoFrame框架", "数据库驱动", "自定义驱动", "接口开发", "驱动开发", "gdb模块", "Driver接口", "DB接口", "DriverWrapperDB", "方言扩展", "FormatUpsert", "DoFilter", "TableFields", "OrderRandomFunction", "FormatPartitionClause"]
---

# ORM接口开发-驱动开发

框架数据库组件的驱动机制使得上层业务使用的所有 `ORM` 方法保持统一，只需修改配置文件中的数据库类型即可无缝切换到不同数据库。

通过 `gdb` 的接口设计，开发者可以接入框架默认未支持的第三方数据库驱动，或对已有官方驱动进行定制化扩展。驱动开发并不需要从零实现底层通信协议，而是基于已有的第三方 `database/sql` 驱动，通过实现 `gdb.Driver` 与 `gdb.DB` 接口完成方言适配，确保上层业务操作的一致性。

## 驱动注册

在实现 `gdb.Driver` 接口后，通过 `gdb.Register` 方法将自定义驱动注册到 `gdb` 模块：

```go
// Register registers custom database driver to gdb.
func Register(name string, driver Driver) error
```

其中 `name` 可以是全新的驱动名称，也可以是已有驱动名称（如 `mysql`、`pgsql`、`mssql`、`oracle` 等）；当注册同名驱动时，新注册的驱动将会覆盖原有驱动。

:::note `DriverWrapperDB` 自动增强机制
`gdb.Register` 内部会自动使用 `DriverWrapper` 与 `DriverWrapperDB` 包装您注册的驱动（源码见 `database/gdb/gdb_driver_wrapper.go` 与 `database/gdb/gdb_driver_wrapper_db.go`），自动提供以下能力：

1. **`TableFields` 自动内存缓存**：`DriverWrapperDB.TableFields` 会自动校验表名、标记内部元数据查询上下文，并将 `TableFields` 结果缓存在 `Core` 的内部内存缓存（`innerMemCache`，按 `group@schema#table` 索引、进程生命周期内不过期）中，**自定义驱动无需自行实现表结构缓存**；
2. **`Tables` 内部查询标记**：`DriverWrapperDB.Tables` 自动注入内部 `SQL` 上下文标记，避免表列表元数据查询干扰业务 `CatchSQL`；
3. **`DoInsert` 写入前数据校验与转换**：`DriverWrapperDB.DoInsert` 自动校验写入列表非空，并对每条记录调用 `Core.ConvertDataForRecord` 完成字段类型转换后再交由具体驱动的 `DoInsert` 执行。
:::

## 驱动实现

官方 12+ 数据库驱动实现可作为最佳实践参考：[https://github.com/gogf/gf/tree/master/contrib/drivers](https://github.com/gogf/gf/tree/master/contrib/drivers)

在外部包中开发新数据库驱动时，最常见的方式是嵌入 `*gdb.Core` 并实现 `gdb.Driver` 接口（与官方 `contrib/drivers/mysql/mysql.go` 中的 `mysql.Driver` 保持一致的命名与结构）：

```go
package mydriver

import (
    "context"
    "database/sql"

    "github.com/gogf/gf/v2/database/gdb"
)

// Driver 是自定义数据库驱动结构体，通过嵌入 *gdb.Core 复用 DB 接口默认实现。
type Driver struct {
    *gdb.Core
}

func init() {
    if err := gdb.Register("mydriver", New()); err != nil {
        panic(err)
    }
}

// New 创建并返回一个实现 gdb.Driver 接口的驱动对象。
func New() gdb.Driver {
    return &Driver{}
}

// New 根据 Core 基础对象和节点配置创建数据库操作对象，实现 gdb.Driver 接口。
func (d *Driver) New(core *gdb.Core, node *gdb.ConfigNode) (gdb.DB, error) {
    return &Driver{
        Core: core,
    }, nil
}

// GetChars 返回该数据库用于转义标识符的左右安全引号字符。
func (d *Driver) GetChars() (charLeft string, charRight string) {
    return "`", "`"
}

// Open 根据配置节点创建并返回底层标准库 *sql.DB 连接池对象。
func (d *Driver) Open(config *gdb.ConfigNode) (*sql.DB, error) {
    // 根据 config 组装 DSN 并调用 sql.Open 打开底层驱动连接
    return sql.Open("mysql", config.Link)
}

// Tables 返回当前或指定 Schema 下的所有数据表名列表。
func (d *Driver) Tables(ctx context.Context, schema ...string) (tables []string, err error) {
    // 按目标数据库方言查询表列表
    return nil, nil
}

// TableFields 返回指定数据表的字段元数据映射。
// 注意：DriverWrapperDB 会自动为本方法的返回值提供内存缓存。
func (d *Driver) TableFields(
    ctx context.Context, table string, schema ...string,
) (fields map[string]*gdb.TableField, err error) {
    // 按目标数据库方言查询列元数据并组装 map[string]*gdb.TableField
    return nil, nil
}
```

:::tip 兼容方言复用
如果目标数据库兼容现有官方驱动协议（例如 `MariaDB`、`TiDB`、`OceanBase` 兼容 `MySQL` 协议），可以直接嵌入 `*mysql.Driver` 而非 `*gdb.Core`，仅覆盖有差异的少量方法即可。
:::

## 核心必选接口方法

任何新数据库驱动至少需要实现以下 4 个核心接口方法：

| 方法签名 | 说明 |
| --- | --- |
| `Open(config *gdb.ConfigNode) (*sql.DB, error)` | 根据节点配置构造 `DSN` 并创建底层 `*sql.DB` 连接池对象。 |
| `GetChars() (charLeft string, charRight string)` | 返回标识符安全转义符号（如 `MySQL` 为 `` "`","`" ``，`PgSQL`/`Oracle`/`DM` 为 `"\""` 与 `"\""`，`MSSQL` 为 `"["` 与 `"]"`）。 |
| `Tables(ctx context.Context, schema ...string) (tables []string, err error)` | 查询并返回当前或指定 `Schema` 下的所有数据表名列表（同时用于 `gf gen dao` 代码生成）。 |
| `TableFields(ctx context.Context, table string, schema ...string) (map[string]*gdb.TableField, error)` | 查询并返回指定表的字段元数据（`Index`、`Name`、`Type`、`Null`、`Key`、`Default`、`Extra`、`Comment`），结果由 `DriverWrapperDB` 自动缓存。 |

## 方言扩展接口方法（按需覆盖）

`*gdb.Core` 的默认实现以 `MySQL` 方言为基准。开发非 `MySQL` 方言驱动（如 `PostgreSQL`、`Oracle`、`SQL Server`、达梦 `DM`、`GaussDB`、`SQLite`、`ClickHouse` 等）时，可根据目标数据库特性按需覆盖以下三类 `DB` 接口方法：

### 1. 执行与写入重写方法

| 方法签名 | 说明 |
| --- | --- |
| `DoFilter(ctx context.Context, link gdb.Link, sql string, args []any) (newSql string, newArgs []any, err error)` | 在 `SQL` 执行前进行方言改写，如将 `?` 占位符转换为 `$1`/`@p1`/`:1`，改写 `LIMIT`/`OFFSET` 分页语法等。 |
| `DoInsert(ctx context.Context, link gdb.Link, table string, data gdb.List, option gdb.DoInsertOption) (result sql.Result, err error)` | 自定义批量插入与 `Save`/`Replace`/`InsertIgnore` 的 `SQL` 生成，如 `Oracle`/`MSSQL`/`DM` 的 `MERGE INTO`、`ClickHouse` 专用批量写入等。 |
| `FormatUpsert(columns []string, list gdb.List, option gdb.DoInsertOption) (string, error)` | 自定义 `Save` 操作的 Upsert 子句；默认生成 `MySQL` 的 `ON DUPLICATE KEY UPDATE`，`PostgreSQL`/`SQLite` 覆盖生成 `ON CONFLICT (...) DO UPDATE SET ...`。 |
| `DoExec(ctx context.Context, link gdb.Link, sql string, args ...any) (result sql.Result, err error)` | 覆盖写操作执行流程，例如 `PostgreSQL` 拼接 `RETURNING`、`MSSQL` 拼接 `OUTPUT INSERTED` 或 `Oracle`/`DM` 处理自增主键以支持 `LastInsertId`。 |
| `DoCommit(ctx context.Context, in gdb.DoCommitInput) (out gdb.DoCommitOutput, err error)` | 覆盖最底层的提交入口，用于定制特定数据库的执行、预处理或事务行为（参考 [ORM接口开发-回调处理](https://goframe.org/docs/core/gdb-interface-callback)）。 |

### 2. 方言元信息与子句方法

| 方法签名 | 默认实现（`Core`） | 说明与典型覆盖场景 |
| --- | --- | --- |
| `OrderRandomFunction() string` | `"RAND()"` | 返回 `Model.OrderRandom()` 使用的随机排序函数；`PgSQL`/`SQLite`/`GaussDB` 返回 `"RANDOM()"`，`Oracle` 返回 `"DBMS_RANDOM.VALUE()"`。 |
| `GetBoolLiteral(v bool) string` | `"1"` / `"0"` | 返回布尔值对应的 `SQL` 字面量；强布尔类型数据库（`PgSQL`/`GaussDB`/`ClickHouse`）覆盖返回 `"true"` / `"false"`。 |
| `GetLockSharedClause() string` | `"LOCK IN SHARE MODE"`（`gdb.LockInShareMode`） | 返回 `Model.LockShared()` 生成的共享锁子句；`PgSQL`/`GaussDB` 等覆盖返回 `"FOR SHARE"`（`gdb.LockForShare`）。 |
| `FormatPartitionClause(partitions []string) string` | `""`（空字符串） | 返回 `Model.Partition()` 生成的分区选择子句；`mysql.Driver`（及嵌入它的 `MariaDB`/`TiDB`/`OceanBase`）覆盖返回 `` PARTITION (`p0`,`p1`) ``，不支持该语法的方言保持返回空字符串避免语法误判。 |
| `FoldIdentifier(name string) string` | 原样返回 `name` | 将未加引号的标识符折叠为数据库内部存储的大小写形式，使字段名与 `TableFields` 准确匹配；`Oracle`/`DM`/`MSSQL` 覆盖返回 `strings.ToUpper(name)`。 |
| `GetTableNameForFields(table string) string` | 提取首表的裸表名 | 从 `Model` 表表达式（如 `"user u"` 或 `"owner.user u"`）中提取传给 `TableFields` 的表名；`Oracle`/`DM`/`MSSQL` 覆盖以保留 `"owner.table"` 形式的限定前缀。 |

### 3. 类型映射与值转换方法

| 方法签名 | 说明 |
| --- | --- |
| `CheckLocalTypeForField(ctx context.Context, fieldType string, fieldValue any) (gdb.LocalType, error)` | 将数据库字段类型名映射为 `gdb.LocalType`（如 `LocalTypeInt64`、`LocalTypeJsonb`、`LocalTypeUUID` 等），同时影响运行时类型转换与 `gf gen dao` 模型生成。 |
| `ConvertValueForField(ctx context.Context, fieldType string, fieldValue any) (any, error)` | 在写入（`INSERT`/`UPDATE`）前，将 `Go` 值按目标字段类型转换为底层驱动兼容的参数值。 |
| `ConvertValueForLocal(ctx context.Context, fieldType string, fieldValue any) (any, error)` | 在读取结果时，根据数据库字段类型名将驱动返回的原始值转换为更易用的 `Go` 类型。 |
| `ConvertColumnValueForLocal(ctx context.Context, columnType *sql.ColumnType, fieldValue any) (any, error)` | 在扫描结果集列时，基于完整的 `*sql.ColumnType` 元数据执行本地类型转换（默认优先根据 `ScanType()` 转换并回退到 `ConvertValueForLocal`；`Oracle`/`DM` 覆盖本方法以正确处理 `NUMBER` 等驱动上报 `ScanType` 与实际精度不匹配的类型）。 |
