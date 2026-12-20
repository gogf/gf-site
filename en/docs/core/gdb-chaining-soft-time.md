---
title: "ORM Model - Time Fields"
url: "https://goframe.org/en/docs/core/gdb-chaining-soft-time"
markdown_url: "https://goframe.org/en/docs/core/gdb-chaining-soft-time.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Core Components"
category: "Core Components / Database ORM / ORM链式操作 / ORM链式操作-时间维护"
published: "2024-11-24"
updated: "2026-12-18"
description: "Overview of the automatic time maintenance feature for ORM chaining operations in GoFrame's gdb module, covering default field naming conventions, supported time/integer/boolean field types, configuration customization, auto-fill skip rules for explicit values and FieldsEx, and automatic soft-delete activation."
keywords: ["GoFrame", "GoFrame Framework", "ORM", "Chaining Operations", "Time Maintenance", "gdb", "Auto-Fill", "Soft Delete", "created_at", "updated_at", "deleted_at", "create_at", "update_at", "delete_at", "timeMaintainDisabled", "FieldsEx", "Unscoped"]
---

# ORM Model - Time Fields

## Introduction

:::warning
Note that this feature only takes effect for ORM chaining operations.
:::

The `gdb` module supports automatic filling of creation, update, and soft-deletion times for data records, improving development and maintenance efficiency. To keep time field names and types consistent, the following conventions apply:

- The field type can be a time type, integer type, or boolean type, such as `date`, `time`, `datetime`, `timestamp`, `int`, `uint`, `bigint`, `bool` / `bit(1)`, etc.
- Field names can be customized via configuration. The built-in default naming conventions are:
  - `created_at` or `create_at`: automatically populated once when creating a record.
  - `updated_at` or `update_at`: automatically updated whenever a record is inserted or modified.
  - `deleted_at` or `delete_at`: used for soft deletion, written once when deleting a record, and automatically appended as a filter condition on queries and updates.

Field names are case-insensitive and ignore special separator characters (`-`, `_`, `.`, and spaces). For example, `CreatedAt`, `CreateAt`, `UpdatedAt`, `UpdateAt`, `DeletedAt`, and `DeleteAt` are all recognized automatically.

## Feature Configuration

Time field names can be customized in the database configuration file, and the feature can be completely disabled for a database instance using `timeMaintainDisabled`.

Corresponding configuration options:

```yaml
database:
  default:                      # Group name, customizable, default is "default"
    createdAt: "created_at"     # (Optional) Auto-create time field name
    updatedAt: "updated_time"   # (Optional) Auto-update time field name
    deletedAt: "is_deleted"     # (Optional) Soft-delete time field name
    timeMaintainDisabled: false # (Optional) Disable the time maintenance feature completely; if true, CreatedAt/UpdatedAt/DeletedAt are all disabled
```

:::tip
- For legacy projects that already use different column names for timestamps, you can flexibly customize the field names via configuration.
- When `createdAt`, `updatedAt`, or `deletedAt` is explicitly configured, ORM matches only the configured field name for that purpose instead of falling back to the built-in default names.
:::

For complete database configuration details, please refer to the [ORM - Configuration](https://goframe.org/en/docs/core/gdb-config) section.

## Feature Activation

When a data table contains any one or more of the default fields (`created_at`/`create_at`, `updated_at`/`update_at`, `deleted_at`/`delete_at`) or the corresponding custom field names defined in the configuration file, this feature is enabled automatically.

## Auto-Fill Skip Rules

In the following cases, ORM skips automatic filling for the corresponding time fields so that explicit application logic is preserved:

- **Explicit non-`nil` field value in `Data`**: During `Insert`/`Save`/`Replace`/`Update`, if `Data` already supplies a non-`nil` value for the corresponding time field (or a string `Update` expression already contains the update time field name), ORM keeps the supplied value instead of overwriting it.
- **Excluding time fields via `FieldsEx`**: When `created_at` or `updated_at` is excluded using `FieldsEx(...)` in a chained operation, ORM skips auto-filling that field.
- **Using `Unscoped()`**: Calling `Unscoped()` disables automatic time filling and soft-delete filtering for the current chained operation.

## Documentation

## Directory Index

- [Time Fields - Intro](https://goframe.org/en/docs/core/gdb-chaining-soft-time-example.md): Detailed guide to basic usage of datetime time fields in GoFrame ORM chaining operations, covering automatic created_at…
- [Time Fields - Integer Fields](https://goframe.org/en/docs/core/gdb-chaining-soft-time-numeric-fields.md): Detailed guide on using integer time fields (created_at, updated_at, deleted_at) in GoFrame ORM chaining operations,…
- [Time Fields - Boolean Fields](https://goframe.org/en/docs/core/gdb-chaining-soft-time-bool-fields.md): Detailed guide on using boolean fields for soft deletion in GoFrame ORM chaining operations, explaining Go bool…
- [Time Fields - SoftTimeOption](https://goframe.org/en/docs/core/gdb-chaining-soft-time-option.md): Detailed guide on using Model.SoftTime and SoftTimeOption in GoFrame to customize ORM time field writing granularity,…
