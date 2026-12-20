---
title: "时间维护-SoftTimeOption"
url: "https://goframe.org/docs/core/gdb-chaining-soft-time-option"
markdown_url: "https://goframe.org/docs/core/gdb-chaining-soft-time-option.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "核心组件"
category: "核心组件 / 数据库ORM / ORM链式操作 / ORM链式操作-时间维护"
published: "2024-11-13"
updated: "2026-12-18"
description: "详细介绍在GoFrame框架中使用Model.SoftTime与SoftTimeOption自定义ORM时间维护写入粒度的方法，涵盖SoftTimeOption结构体与方法签名、SoftTimeType全部粒度常量说明、bigint建表SQL以及毫秒级时间戳写入与软删除示例。"
keywords: ["GoFrame", "GoFrame框架", "ORM", "gdb", "时间维护", "SoftTimeOption", "SoftTimeType", "SoftTime", "时间粒度", "秒级时间戳", "毫秒级时间戳", "微秒级时间戳", "纳秒级时间戳", "bigint", "软删除"]
---

# 时间维护-SoftTimeOption

在前面的 [整型字段](https://goframe.org/docs/core/gdb-chaining-soft-time-numeric-fields) 示例中，整型时间字段默认写入的是秒级时间戳。如果希望自定义时间字段的写入类型或时间粒度（例如写入毫秒级、微秒级或纳秒级时间戳），可以通过 `Model.SoftTime` 方法传入 `gdb.SoftTimeOption` 来灵活控制。

## 方法与结构体定义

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

`SoftTimeType` 可选常量说明如下：

| 常量 | 值 | 说明 |
| --- | --- | --- |
| `gdb.SoftTimeTypeAuto` | `0` | 默认值，根据数据表字段类型自动识别（时间类型写入 `gtime.Now()`，整型写入秒级时间戳，布尔类型写入 `bool`） |
| `gdb.SoftTimeTypeTime` | `1` | 强制使用日期时间类型（`gtime.Now()`）写入，软删除条件使用 `IS NULL` |
| `gdb.SoftTimeTypeTimestamp` | `2` | 使用 Unix 秒级时间戳（`gtime.Timestamp()`）写入 |
| `gdb.SoftTimeTypeTimestampMilli` | `3` | 使用 Unix 毫秒级时间戳（`gtime.TimestampMilli()`）写入 |
| `gdb.SoftTimeTypeTimestampMicro` | `4` | 使用 Unix 微秒级时间戳（`gtime.TimestampMicro()`）写入 |
| `gdb.SoftTimeTypeTimestampNano` | `5` | 使用 Unix 纳秒级时间戳（`gtime.TimestampNano()`）写入 |

:::tip
如果表中 `created_at`/`updated_at` 为 `bigint` 整型，而 `deleted_at` 为布尔字段（如 `bit(1)` 或 `bool`），在配置毫秒/微秒/纳秒级 `SoftTimeType` 时，`deleted_at` 仍会自动保持布尔型软删除逻辑，不受时间戳粒度设置的影响。
:::

## 示例 SQL

这是后续示例代码中用到的 `MySQL` 表结构。由于需要写入比秒级更细粒度的数值，因此字段类型使用 `bigint` 来存储。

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
如果您尝试测试查看 `ORM` 操作执行的 `SQL` 语句，建议打开 `debug` 模式（相关文档：[调试模式](https://goframe.org/docs/core/gdb-senior-debugging)），`SQL` 语句将会自动打印到日志输出。
:::

## 使用示例

### `created_at` 写入时间

```go
// INSERT INTO `user`(`name`,`created_at`,`updated_at`,`deleted_at`) VALUES('john',1731484186556,1731484186556,0)
g.Model("user").SoftTime(gdb.SoftTimeOption{
	SoftTimeType: gdb.SoftTimeTypeTimestampMilli,
}).Data(g.Map{"name": "john"}).Insert()
```

### `updated_at` 更新与 `deleted_at` 软删除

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
