---
title: "Time Fields - SoftTimeOption"
url: "https://goframe.org/en/docs/core/gdb-chaining-soft-time-option"
markdown_url: "https://goframe.org/en/docs/core/gdb-chaining-soft-time-option.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Core Components"
category: "Core Components / Database ORM / ORM链式操作 / ORM链式操作-时间维护"
published: "2024-11-24"
updated: "2026-12-18"
description: "Detailed guide on using Model.SoftTime and SoftTimeOption in GoFrame to customize ORM time field writing granularity, including struct and method signatures, SoftTimeType constants, bigint MySQL table schema, and examples for millisecond timestamp inserts, updates, and soft deletes."
keywords: ["GoFrame", "GoFrame Framework", "ORM", "gdb", "Time Maintenance", "SoftTimeOption", "SoftTimeType", "SoftTime", "Time Granularity", "Unix Timestamp", "Millisecond Timestamp", "Microsecond Timestamp", "Nanosecond Timestamp", "bigint", "Soft Delete"]
---

# Time Fields - SoftTimeOption

In the previous [Time Fields - Integer Fields](https://goframe.org/en/docs/core/gdb-chaining-soft-time-numeric-fields) example, integer time fields write Unix second-level timestamps by default. If you want to customize the time value type or granularity (such as writing millisecond, microsecond, or nanosecond timestamps), you can pass `gdb.SoftTimeOption` via `Model.SoftTime`.

## Method and Struct Definitions

```go
// SoftTimeType custom defines the soft time field type.
type SoftTimeType int

const (
	SoftTimeTypeAuto           SoftTimeType = 0 // (Default)Auto detect the field type by table field type.
	SoftTimeTypeTime           SoftTimeType = 1 // Using datetime as the field value.
	SoftTimeTypeTimestamp      SoftTimeType = 2 // In unix seconds.
	SoftTimeTypeTimestampMilli SoftTimeType = 3 // In unix milliseconds.
	SoftTimeTypeTimestampMicro SoftTimeType = 4 // In unix microseconds.
	SoftTimeTypeTimestampNano  SoftTimeType = 5 // In unix nanoseconds.
)

// SoftTimeOption is the option to customize soft time feature for Model.
type SoftTimeOption struct {
	SoftTimeType SoftTimeType // The value type for soft time field.
}

// SoftTime sets the SoftTimeOption to customize soft time feature for Model.
func (m *Model) SoftTime(option SoftTimeOption) *Model
```

The available `SoftTimeType` constants are summarized below:

| Constant | Value | Description |
| --- | --- | --- |
| `gdb.SoftTimeTypeAuto` | `0` | Default. Automatically detects behavior from the column type (writes `gtime.Now()` for time types, Unix seconds for integer types, and `bool` for boolean types). |
| `gdb.SoftTimeTypeTime` | `1` | Uses datetime (`gtime.Now()`) as the field value, with `IS NULL` for soft-delete filtering. |
| `gdb.SoftTimeTypeTimestamp` | `2` | Uses Unix seconds (`gtime.Timestamp()`). |
| `gdb.SoftTimeTypeTimestampMilli` | `3` | Uses Unix milliseconds (`gtime.TimestampMilli()`). |
| `gdb.SoftTimeTypeTimestampMicro` | `4` | Uses Unix microseconds (`gtime.TimestampMicro()`). |
| `gdb.SoftTimeTypeTimestampNano` | `5` | Uses Unix nanoseconds (`gtime.TimestampNano()`). |

:::tip
If `created_at`/`updated_at` are `bigint` columns while `deleted_at` is a boolean column (such as `bit(1)` or `bool`), specifying a millisecond/microsecond/nanosecond `SoftTimeType` still preserves boolean soft-delete behavior for `deleted_at`.
:::

## Example SQL

Here is the `MySQL` table schema used in the following examples. Since timestamps finer than seconds exceed 32-bit integer range, `bigint` is used for storage.

```sql
CREATE TABLE `user` (
  `id` int(10) unsigned NOT NULL AUTO_INCREMENT,
  `name` varchar(45) NOT NULL,
  `status` tinyint DEFAULT 0,
  `created_at` bigint unsigned DEFAULT NULL,
  `updated_at` bigint unsigned DEFAULT NULL,
  `deleted_at` bigint unsigned DEFAULT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8;
```

:::tip
To inspect the actual `SQL` statements executed by `ORM` operations, enable `debug` mode (see [ORM Senior - Debug Mode](https://goframe.org/en/docs/core/gdb-senior-debugging)), and the `SQL` statements will be printed to the log output automatically.
:::

## Usage Examples

### `created_at` Creation Time

```go
// INSERT INTO `user`(`name`,`created_at`,`updated_at`,`deleted_at`) VALUES('john',1731484186556,1731484186556,0)
g.Model("user").SoftTime(gdb.SoftTimeOption{
	SoftTimeType: gdb.SoftTimeTypeTimestampMilli,
}).Data(g.Map{"name": "john"}).Insert()
```

### `updated_at` Update and `deleted_at` Soft Delete

```go
// UPDATE `user` SET `name`='john guo',`updated_at`=1731484190123 WHERE (`id`=1) AND `deleted_at`=0
g.Model("user").SoftTime(gdb.SoftTimeOption{
	SoftTimeType: gdb.SoftTimeTypeTimestampMilli,
}).Data(g.Map{"name": "john guo"}).Where("id", 1).Update()

// UPDATE `user` SET `deleted_at`=1731484195456 WHERE (`id`=1) AND `deleted_at`=0
g.Model("user").SoftTime(gdb.SoftTimeOption{
	SoftTimeType: gdb.SoftTimeTypeTimestampMilli,
}).Where("id", 1).Delete()
```
