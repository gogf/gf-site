---
title: "时间维护-布尔字段"
url: "https://goframe.org/docs/core/gdb-chaining-soft-time-bool-fields"
markdown_url: "https://goframe.org/docs/core/gdb-chaining-soft-time-bool-fields.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "核心组件"
category: "核心组件 / 数据库ORM / ORM链式操作 / ORM链式操作-时间维护"
published: "2024-11-13"
updated: "2024-11-20"
description: "介绍GoFrame框架中时间字段为布尔字段的支持，通过示例展示如何使用布尔类型的deleted_at字段进行数据软删除。提供MySQL表结构定义以及在GoFrame中使用ORM组件进行创建记录和软删除操作的示例。"
keywords: ["GoFrame", "GoFrame框架", "时间字段", "布尔字段", "ORM组件", "自动识别", "MySQL表结构", "软删除", "deleted_at", "debug模式"]
---

# 时间维护-布尔字段

从`v2.8`版本开始，
如果时间字段`created_at`、 `updated_at`、 `deleted_at`为布尔字段，ORM组件会自动识别支持，并写入布尔类型数值（写入数值通过`0`和`1`表示）。
通常布尔字段为`deleted_at`字段，我们这里只演示`deleted_at`字段类型为`bool`的情况。

## 示例SQL
这是后续示例代码中用到的`MySQL`表结构。

```sql
CREATE TABLE `user` (
  `id` int(10) unsigned NOT NULL AUTO_INCREMENT,
  `name` varchar(45) NOT NULL,
  `status` tinyint DEFAULT 0,
  `created_at` int(10) unsigned DEFAULT NULL,
  `updated_at` int(10) unsigned DEFAULT NULL,
  `deleted_at` bit(1) DEFAULT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8;
```

我们建议使用`bit(1)`来表示字段的`bool`类型，而非`tinyint(1)`或者`int(1)`。因为`tinyint(1)/int(1)`字段类型表示的范围是`-127~127`，通常可能会被用作状态字段类型。而`bit(1)`的类型范围为`0/1`，可以很好的表示`bool`类型的两个值`false/true`。

:::tip
如果您尝试测试查看`ORM`操作执行的`SQL`语句，建议您打开`debug`模式（相关文档：[调试模式](https://goframe.org/docs/core/gdb-senior-debugging)），`SQL`语句将会自动打印到日志输出。
:::

## `created_at` 写入时间

```go
// INSERT INTO `user`(`name`,`created_at`,`updated_at`,`deleted_at`) VALUES('john',1731481488,1731481488,0)
g.Model("user").Data(g.Map{"name": "john"}).Insert()
```

## `deleted_at` 数据软删除

```go
// UPDATE `user` SET `deleted_at`=1 WHERE (`id`=10) AND `deleted_at`=0
g.Model("user").Where("id", 10).Delete()
```

查询的时候会发生一些变化，例如：

```go
// SELECT * FROM `user` WHERE (id>1) AND `deleted_at`=0
g.Model("user").Where("id>?", 1).All()
```
