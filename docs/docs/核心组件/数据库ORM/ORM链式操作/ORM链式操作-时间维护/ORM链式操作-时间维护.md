---
slug: '/docs/core/gdb-chaining-soft-time'
title: 'ORM链式操作-时间维护'
sidebar_position: 11
hide_title: true
keywords: [GoFrame,GoFrame框架,ORM,链式操作,时间维护,gdb,自动填充,软删除,created_at,updated_at,deleted_at,create_at,update_at,delete_at,timeMaintainDisabled,FieldsEx,Unscoped]
description: '介绍GoFrame框架中gdb模块ORM链式操作的时间维护特性，包括默认时间字段命名约定、支持的时间/整型/布尔字段类型、配置文件自定义与关闭、自动填充跳过规则（显式传值与FieldsEx排除）以及软删除自动启用机制，帮助开发者高效管理数据记录的创建、更新和软删除时间。'
---

## 基本介绍

:::warning
需要注意，该特性仅对链式操作有效。
:::

`gdb` 模块支持对数据记录的写入、更新、删除时间自动填充，提高开发维护效率。为了便于时间字段名称、类型的统一维护，如果使用该特性，我们约定：

- 字段的类型可以为时间类型、数字整型或者布尔型，例如：`date`、`time`、`datetime`、`timestamp`、`int`、`uint`、`bigint`、`bool` / `bit(1)` 等。
- 字段的名称支持自定义设置，默认内置识别的名称约定为：
  - `created_at` 或 `create_at`：用于记录创建时填充，仅在写入时自动填充一次。
  - `updated_at` 或 `update_at`：用于记录修改时填充，每次记录写入或变更时自动更新。
  - `deleted_at` 或 `delete_at`：用于记录的软删除特性，仅在记录执行删除操作时写入一次，并在查询与更新时自动附加未删除过滤条件。

字段名称不区分大小写，且会自动忽略特殊连接字符（`-`、`_`、`.`、空格），例如 `CreatedAt`、`CreateAt`、`UpdatedAt`、`UpdateAt`、`DeletedAt`、`DeleteAt` 等均能自动识别。

## 特性配置

时间字段名称可以通过配置文件进行自定义修改，并可使用 `timeMaintainDisabled` 配置在数据库实例上完全关闭该特性。

在配置文件中对应配置项：

```yaml
database:
  default:                      # 分组名称，可自定义，默认为 default
    createdAt: "created_at"     # (可选) 自动创建时间字段名称
    updatedAt: "updated_time"   # (可选) 自动更新时间字段名称
    deletedAt: "is_deleted"     # (可选) 软删除时间字段名称
    timeMaintainDisabled: false # (可选) 是否完全关闭时间更新特性，为 true 时 CreatedAt/UpdatedAt/DeletedAt 都将失效
```

:::tip
- 特别是针对历史项目，当数据表本身已经存在不同的时间字段名称时，可以通过配置项灵活自定义时间字段名称。
- 当配置文件中显式指定了 `createdAt`、`updatedAt` 或 `deletedAt` 时，ORM 将优先仅匹配配置的字段名，不再回退匹配内置默认字段名。
:::

完整的数据库配置请参考 [ORM使用配置](../../ORM使用配置/ORM使用配置.md) 章节。

## 特性启用

当数据表包含默认名称（`created_at`/`create_at`、`updated_at`/`update_at`、`deleted_at`/`delete_at`）中的任意一个或多个字段，或者包含配置文件中对应的自定义配置字段时，该特性会自动启用。

## 自动填充跳过规则

在以下场景中，ORM 会自动跳过对对应时间字段的自动填充，避免覆盖业务方的显式控制：

- **显式指定时间字段值**：在执行 `Insert`/`Save`/`Replace`/`Update` 时，如果传入的 `Data` 中已经为对应时间字段显式提供了非 `nil` 值（或者字符串形式的 `Update` 语句中已包含更新时间字段名），ORM 将保留业务传入的值，不再自动覆盖填充。
- **通过 `FieldsEx` 排除时间字段**：当链式操作中通过 `FieldsEx` 显式排除了 `created_at` 或 `updated_at` 等时间字段时，ORM 会跳过对该时间字段的自动写入与更新。
- **使用 `Unscoped()`**：当链式操作调用了 `Unscoped()` 方法时，会完整忽略当前操作的自动时间维护及软删除过滤特性。

## 相关文档

import DocCardList from '@theme/DocCardList';

<DocCardList />
