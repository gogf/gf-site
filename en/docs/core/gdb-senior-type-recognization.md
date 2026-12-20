---
title: "ORM Senior - Type Recognition"
url: "https://goframe.org/en/docs/core/gdb-senior-type-recognization"
markdown_url: "https://goframe.org/en/docs/core/gdb-senior-type-recognization.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Core Components"
category: "Core Components / Database ORM / ORM高级特性"
published: "2024-11-24"
updated: "2026-12-18"
description: "A detailed explanation of automatic column type recognition in GoFrame ORM based on gdb_core_structure.go and gdb_core_underlying.go. Covers the two-stage recognition pipeline, the complete mapping table from SQL column types to LocalType and Go types (decimal/money as string, date/time as formatted string, datetime/timestamp as *gtime.Time, bit(1)/bit(N), unsigned, real, int128/int256, year write formatting, and tinyint(1) behavior)."
keywords: ["GoFrame", "GoFrame Framework", "ORM", "gdb", "Type Recognition", "CheckLocalTypeForField", "ConvertValueForLocal", "ConvertColumnValueForLocal", "LocalType", "decimal", "gtime.Time", "bit", "unsigned", "int128", "year", "tinyint", "Database Type Mapping"]
---

# ORM Senior - Type Recognition

## Introduction

When querying data with `GoFrame ORM`, each column value is wrapped in a generic `gdb.Value` (`*gvar.Var`), while `gdb` automatically recognizes the database column type and converts the underlying value into the appropriate `Go` type.

For example:

- Signed `int` columns are recognized as `int` (and `int unsigned` as `uint`);
- `varchar` / `char` / `text` columns are recognized as `string`;
- `decimal` / `money` columns are kept as `string` to prevent floating-point precision loss;
- `datetime` / `timestamp` columns are recognized as `*gtime.Time`.

This makes query results immediately ready for `JSON` encoding in API responses or scanning into Go structs.

## Type Recognition Mechanism

In `GoFrame v2.10` (implemented in `database/gdb/gdb_core_underlying.go` and `database/gdb/gdb_core_structure.go`), scanned result-set values go through a two-stage pipeline:

1. **Driver `ScanType` fast path (`Core.ConvertColumnValueForLocal` / `columnValueToLocalValue`)**:
   When the underlying SQL driver reports a basic Go built-in `columnType.ScanType()` (`bool`, `int`/`int8`/`int16`/`int32`/`int64`, `uint`/`uint8`/`uint16`/`uint32`/`uint64`, `float32`/`float64`) — provided `DatabaseTypeName() != ""` or `scanType == reflect.TypeOf(value)` — `gdb` converts the value directly to that Go built-in type. (Certain drivers such as `Oracle` override `ConvertColumnValueForLocal` to handle imprecise reported scan types like `NUMBER`.)
2. **Column type mapping path (`CheckLocalTypeForField` + `ConvertValueForLocal`)**:
   For nullable wrappers (`sql.Null*`), byte slices (`[]byte` / `sql.RawBytes`), temporal types, decimals, bit fields, oversized integers, and custom types, `gdb` calls `CheckLocalTypeForField` to resolve a `gdb.LocalType` constant and converts the value in `ConvertValueForLocal`.

## Database Type to Go Type Mapping

The table below summarizes the standard mapping rules defined in `Core.CheckLocalTypeForField` and `Core.ConvertValueForLocal`:

:::tip
For the authoritative implementation, inspect the source code: [database/gdb/gdb_core_structure.go](https://github.com/gogf/gf/blob/master/database/gdb/gdb_core_structure.go) and [database/gdb/gdb.go](https://github.com/gogf/gf/blob/master/database/gdb/gdb.go). Individual official drivers also extend mappings for dialect-specific types (such as `PostgreSQL` arrays/`UUID` and `ClickHouse` big integers).
:::

| Database Column Type | `gdb.LocalType` Constant | Mapped Go Type | Notes |
| --- | --- | --- | --- |
| `char`, `varchar`, `*char`, `*character`, `*text` | `LocalTypeString` | `string` | Character and text types |
| `binary`, `varbinary`, `blob`, `tinyblob`, `mediumblob`, `longblob` | `LocalTypeBytes` | `[]byte` | Binary byte slices |
| `int`, `tinyint`, `smallint` / `small_int`, `mediumint` / `medium_int`, `serial` | `LocalTypeInt` | `int` | Signed integers (see `tinyint(1)` note below) |
| Above integer types with `unsigned` modifier (e.g., `int(10) unsigned`) | `LocalTypeUint` | `uint` | Unsigned integers |
| `bigint` / `big_int`, `bigserial` | `LocalTypeInt64` | `int64` | 64-bit signed integers |
| `bigint unsigned` and other 64-bit unsigned integers | `LocalTypeUint64` | `uint64` | 64-bit unsigned integers |
| `int128`, `int256`, `uint128`, `uint256` | `LocalTypeBigInt` | `string` | Arbitrary/wide integers (e.g., `ClickHouse`), stored as `string` to avoid overflow |
| `real` | `LocalTypeFloat32` | `float32` | Single-precision floating-point |
| `float`, `double` | `LocalTypeFloat64` | `float64` | Double-precision floating-point |
| `decimal`, `numeric`, `money`, `smallmoney` | `LocalTypeString` | `string` | Fixed-point/monetary types preserved as `string` to prevent precision loss |
| `bit(1)` | `LocalTypeBool` | `bool` | Single-bit boolean |
| `bit(N)` (`N > 1` or unspecified length, signed) | `LocalTypeInt64Bytes` | `int64` | Big-endian decoded into `int64` |
| `bit(N) unsigned` (`N > 1`) | `LocalTypeUint64Bytes` | `uint64` | Big-endian decoded into `uint64` |
| `bool` / native boolean types containing `bool` | `LocalTypeBool` | `bool` | Native boolean type |
| `date` | `LocalTypeDate` | `string` | Formatted date string `"Y-m-d"` (e.g., `"2024-01-02"`) |
| `time` | `LocalTypeTime` | `string` | Formatted time string `"H:i:s"` (e.g., `"15:04:05"`) |
| `datetime`, `timestamp`, `timestamptz` | `LocalTypeDatetime` | `*gtime.Time` | `GoFrame` time object (not stdlib `time.Time`) |
| `year` | `LocalTypeString` (default fallback) | `string` / integer (by driver `ScanType`) | Reads as driver integer or `string`; on write, `ConvertValueForField` formats `time.Time`/`*gtime.Time` as `"2006"` |
| `json`, `jsonb` | `LocalTypeJson` / `LocalTypeJsonb` | `string` | Stored as JSON string; automatically unmarshaled when scanning into basic slice types |
| Other unmatched types | `LocalTypeString` | `string` | Default fallback to `string` |

## Special Types & Notes

1. **`decimal` / `numeric` / `money` / `smallmoney` map to `string`**:
   To avoid IEEE-754 floating-point rounding errors on monetary or high-precision values, `gdb` maps these column types to `LocalTypeString` (`string`). Call `val.Float64()` explicitly when float conversion is acceptable, or pass the raw string directly to a decimal arithmetic library.

2. **Date & Time Types (`date`, `time`, `datetime`, `timestamp`, `year`)**:
   - `date` converts to a `"Y-m-d"` string, `time` converts to an `"H:i:s"` string, and `datetime` / `timestamp` / `timestamptz` convert to `*gtime.Time`. When scanning into structs via `Scan`, all of these convert seamlessly into `*gtime.Time`, `time.Time`, or `string` fields.
   - For `year` columns, `Core.ConvertValueForField` automatically formats `time.Time`, `*time.Time`, `gtime.Time`, and `*gtime.Time` write arguments into the 4-digit `"2006"` year string; on reads, the value is returned as an integer or `string` depending on the driver's `ScanType`.

3. **Booleans: `bit(1)` vs. MySQL `tinyint(1)` / `int(1)`**:
   - `bit(1)` is recognized as `LocalTypeBool` (`bool`) in `CheckLocalTypeForField`, whereas `bit(N)` (`N > 1`) is decoded to `int64` or `uint64` (when `unsigned`).
   - In `GoFrame v2.10`, `tinyint(1)` and `int(1)` are recognized as `int` (`uint` when `unsigned`) rather than `bool`, preventing multi-state integer columns (such as `0`/`1`/`2`/`3` status codes) from being coerced to booleans. If you use `tinyint(1)` as a boolean flag in MySQL, you can still call `record["flag"].Bool()` or scan directly into a `bool` struct field; if you want native ORM-level `bool` recognition, use `bit(1)` (MySQL) or native `boolean` (PostgreSQL, etc.).

4. **Driver-Specific Extended Types**:
   Drivers such as `PostgreSQL` and `GaussDB` additionally recognize array types (`_int4` -> `[]int32`, `_varchar` -> `[]string`, `_bool` -> `[]bool`, etc.) and `uuid` (`LocalTypeUUID` / `LocalTypeUUIDSlice`), while `ClickHouse` supports `int128`/`int256`/`uint128`/`uint256` (`LocalTypeBigInt` -> `string`).

:::tip Related Documentation
- To learn how to invoke `gdb.Value` conversion helpers in application code, see [ORM Senior - Type Conversion](https://goframe.org/en/docs/core/gdb-senior-type-converting).
- To customize bidirectional serialization and deserialization for domain types, see [ORM Senior - Custom Type Conversion](https://goframe.org/en/docs/core/gdb-senior-custom-type-converting).
:::
