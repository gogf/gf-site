---
title: "ORM高级特性-类型识别"
url: "https://goframe.org/docs/core/gdb-senior-type-recognization"
markdown_url: "https://goframe.org/docs/core/gdb-senior-type-recognization.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "核心组件"
category: "核心组件 / 数据库ORM / ORM高级特性"
published: "2024-10-21"
updated: "2026-12-18"
description: "详细解析 GoFrame 框架 ORM 查询结果自动类型识别机制，结合 gdb_core_structure.go 与 gdb_core_underlying.go 源码说明两阶段识别流程、完整数据库字段类型到 LocalType 及 Go 变量类型的映射关系表（涵盖 decimal/money 转 string、date/time 转格式化 string、datetime/timestamp 转 *gtime.Time、bit(1)/bit(N)、unsigned、real、int128/int256、year 写入转换及 tinyint(1) 处理说明）。"
keywords: ["GoFrame", "GoFrame框架", "ORM", "gdb", "类型识别", "CheckLocalTypeForField", "ConvertValueForLocal", "ConvertColumnValueForLocal", "LocalType", "decimal", "gtime.Time", "bit", "unsigned", "int128", "year", "tinyint", "数据库类型映射"]
---

# ORM高级特性-类型识别

## 基本介绍

使用 `GoFrame ORM` 查询数据时，单列字段值会被封装为泛型对象 `gdb.Value`（即 `*gvar.Var`），同时 `gdb` 会依据数据库列类型信息将底层值自动识别并转换为对应的 `Go` 变量类型存入泛型对象中。

例如：

- 当字段类型为有符号 `int` 时，查询结果值会被识别为 `int` 类型（无符号 `int unsigned` 为 `uint`）；
- 当字段类型为 `varchar` / `char` / `text` 时，会被识别为 `string` 类型；
- 当字段类型为 `decimal` / `money` 时，会被保留为 `string` 类型以防止浮点精度丢失；
- 当字段类型为 `datetime` / `timestamp` 时，会被识别为 `*gtime.Time` 类型。

这一特性使查询结果在编码为 `JSON` 直接返回给客户端，或后续执行 `Scan` 映射到结构体时都非常友好。

## 类型识别机制

在 `GoFrame v2.10` 中，扫描结果集行数据时（源码位于 `database/gdb/gdb_core_underlying.go` 与 `database/gdb/gdb_core_structure.go`），类型识别按两阶段执行：

1. **驱动 `ScanType` 快速路径（`Core.ConvertColumnValueForLocal` / `columnValueToLocalValue`）**：
   当底层 SQL 驱动通过 `*sql.ColumnType.ScanType()` 返回了 Go 内置基础类型（`bool`、`int`/`int8`/`int16`/`int32`/`int64`、`uint`/`uint8`/`uint16`/`uint32`/`uint64`、`float32`/`float64`），且列声明了数据库类型或值类型一致时，`gdb` 会直接按该基础类型转换（部分驱动如 `Oracle` 会覆写 `ConvertColumnValueForLocal` 以修正 `NUMBER` 类型的精度识别）。
2. **字段类型映射路径（`CheckLocalTypeForField` + `ConvertValueForLocal`）**：
   对于可空包装类型（如 `sql.Null*`）、字节切片（`[]byte` / `sql.RawBytes`）、时间日期、定点数、位字段、大整数及自定义类型，`gdb` 会调用 `CheckLocalTypeForField` 解析出对应的 `gdb.LocalType` 常量，再由 `ConvertValueForLocal` 转为具体的 Go 类型。

## 数据库类型与 Go 类型映射表

以下以 `Core.CheckLocalTypeForField` 与 `Core.ConvertValueForLocal` 的标准映射规则为例，列出常见数据库字段类型与 `Go` 变量类型的对应关系：

:::tip
完整且最新的映射实现请以源码为准：[database/gdb/gdb_core_structure.go](https://github.com/gogf/gf/blob/master/database/gdb/gdb_core_structure.go) 与 [database/gdb/gdb.go](https://github.com/gogf/gf/blob/master/database/gdb/gdb.go)。各官方驱动也会针对自身特有类型（如 `PostgreSQL` 数组与 `UUID`、`ClickHouse` 超大整型等）做扩展覆盖。
:::

| 数据库字段类型 | `gdb.LocalType` 常量 | 映射后的 Go 类型 | 说明 |
| --- | --- | --- | --- |
| `char`、`varchar`、`*char`、`*character`、`*text` | `LocalTypeString` | `string` | 字符串与文本类型 |
| `binary`、`varbinary`、`blob`、`tinyblob`、`mediumblob`、`longblob` | `LocalTypeBytes` | `[]byte` | 二进制字节切片 |
| `int`、`tinyint`、`smallint` / `small_int`、`mediumint` / `medium_int`、`serial` | `LocalTypeInt` | `int` | 有符号整型（见下方 `tinyint(1)` 说明） |
| 上述整型带 `unsigned` 修饰（如 `int(10) unsigned`） | `LocalTypeUint` | `uint` | 无符号整型 |
| `bigint` / `big_int`、`bigserial` | `LocalTypeInt64` | `int64` | 64 位有符号整型 |
| `bigint unsigned` 等 64 位无符号整型 | `LocalTypeUint64` | `uint64` | 64 位无符号整型 |
| `int128`、`int256`、`uint128`、`uint256` | `LocalTypeBigInt` | `string` | 超大整数（如 `ClickHouse`），转 `string` 避免 64 位溢出 |
| `real` | `LocalTypeFloat32` | `float32` | 单精度浮点数 |
| `float`、`double` | `LocalTypeFloat64` | `float64` | 双精度浮点数 |
| `decimal`、`numeric`、`money`、`smallmoney` | `LocalTypeString` | `string` | 定点数与金额类型，保留 `string` 防止浮点精度丢失 |
| `bit(1)` | `LocalTypeBool` | `bool` | 单比特位布尔类型 |
| `bit(N)`（`N > 1` 或未指定长度，有符号） | `LocalTypeInt64Bytes` | `int64` | 按大端字节序解码为 `int64` |
| `bit(N) unsigned`（`N > 1`） | `LocalTypeUint64Bytes` | `uint64` | 按大端字节序解码为 `uint64` |
| `bool` / 包含 `bool` 的原生布尔类型 | `LocalTypeBool` | `bool` | 原生布尔类型 |
| `date` | `LocalTypeDate` | `string` | 格式化日期字符串 `"Y-m-d"`（如 `"2024-01-02"`） |
| `time` | `LocalTypeTime` | `string` | 格式化时间字符串 `"H:i:s"`（如 `"15:04:05"`） |
| `datetime`、`timestamp`、`timestamptz` | `LocalTypeDatetime` | `*gtime.Time` | `GoFrame` 时间对象（而非标准库 `time.Time`） |
| `year` | `LocalTypeString`（默认回退） | `string` / 整型（依驱动 `ScanType`） | 读取按驱动基本类型或默认 `string`；写入支持 `time.Time`/`*gtime.Time` 转 `"2006"` |
| `json`、`jsonb` | `LocalTypeJson` / `LocalTypeJsonb` | `string` | 查询值默认转 JSON 字符串；`Scan` 到基础切片时支持自动反序列化 |
| 其他未匹配类型 | `LocalTypeString` | `string` | 默认兜底映射为 `string` |

## 特殊类型与注意事项

1. **`decimal` / `numeric` / `money` / `smallmoney` 映射为 `string`**：
   为了避免金融金额与高精度数值在转为 IEEE-754 浮点数时产生精度误差，源码将这些类型统一映射为 `LocalTypeString`（`string`）。业务代码在仅需展示或近似计算时可通过 `val.Float64()` 转换，涉及精确运算时可直接将字符串交由 `decimal` 类库处理。

2. **日期时间类型（`date`、`time`、`datetime`、`timestamp`、`year`）**：
   - `date` 自动格式化为 `"Y-m-d"` 字符串，`time` 自动格式化为 `"H:i:s"` 字符串，`datetime` / `timestamp` / `timestamptz` 自动转换为 `*gtime.Time` 对象。在执行 `Scan` 映射到结构体时，同样支持自动赋值给 `*gtime.Time`、`time.Time` 或 `string` 字段。
   - `year` 字段在写入阶段（`Core.ConvertValueForField`）专门支持传入 `time.Time`、`*time.Time`、`gtime.Time`、`*gtime.Time`，会自动格式化为 4 位年份字符串 `"2006"`；读取阶段则视底层驱动的 `ScanType` 返回整型或默认 `string`。

3. **布尔类型：`bit(1)` 与 MySQL `tinyint(1)` / `int(1)`**：
   - `bit(1)` 会在 `CheckLocalTypeForField` 中自动识别为 `LocalTypeBool`（`bool`），`bit(N)`（`N > 1`）按是否带 `unsigned` 解码为 `uint64` 或 `int64`。
   - 在 `MySQL` 中，`tinyint(1)` 与 `int(1)` 在 `v2.10` 核心映射逻辑中统一识别为整型 `int`（带 `unsigned` 为 `uint`），不会强行转为 `bool`，以避免将存储多值状态码（如 `0`/`1`/`2`/`3`）的 `tinyint(1)` 字段错误截断为布尔值。若业务确实将 `tinyint(1)` 用作布尔标志，仍可在读取时调用 `record["flag"].Bool()` 或在 `Scan` 到结构体 `bool` 属性时自动转换；若希望数据库与 ORM 层原生按 `bool` 识别，建议使用 `bit(1)`（MySQL）或原生 `boolean`（PostgreSQL 等）。

4. **特定数据库驱动的扩展类型**：
   例如 `PostgreSQL` / `GaussDB` 驱动还内置识别数组类型（如 `_int4` -> `[]int32`、`_varchar` -> `[]string`、`_bool` -> `[]bool`）以及 `uuid`（`LocalTypeUUID` / `LocalTypeUUIDSlice`）；`ClickHouse` 驱动支持 `int128`/`int256`/`uint128`/`uint256`（`LocalTypeBigInt` -> `string`）。

:::tip 相关文档
- 如需了解如何在业务代码中调用 `gdb.Value` 的各类转换方法，请参考 [ORM高级特性-类型转换](https://goframe.org/docs/core/gdb-senior-type-converting)。
- 如需定制自定义 Go 类型的读取反序列化与写入序列化，请参考 [ORM高级特性-自定义类型转换](https://goframe.org/docs/core/gdb-senior-custom-type-converting)。
:::
