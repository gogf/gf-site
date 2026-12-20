---
title: "ORM - Timezone"
url: "https://goframe.org/en/docs/core/gdb-timezone"
markdown_url: "https://goframe.org/en/docs/core/gdb-timezone.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Core Components"
category: "Core Components / Database ORM"
published: "2024-11-24"
updated: "2026-12-18"
description: "A detailed guide to timezone handling in GoFrame ORM, covering unified multi-driver configuration via ConfigNode.Timezone (MySQL, PostgreSQL, GaussDB, MSSQL, and Dameng DM), the distinction and compatibility between MySQL loc and session variable time_zone, and concrete time.Time conversion examples."
keywords: ["GoFrame", "GoFrame Framework", "ORM Timezone", "gdb", "ConfigNode.Timezone", "timezone configuration", "MySQL timezone", "time_zone", "loc parameter", "time.Time", "time.Parse", "time.ParseInLocation", "database driver", "timezone conversion", "parseTime"]
---

# ORM - Timezone

## Introduction

Because timezone behavior is one of the most frequently asked questions in database development, this chapter explains how timezone conversion works in `ORM` and how to configure it reliably. We start with `MySQL` as an example to illustrate how the underlying driver converts `time.Time` values (assuming both the local application and the database server are in `+08:00`).

The `MySQL` driver relies on the third-party package [https://github.com/go-sql-driver/mysql](https://github.com/go-sql-driver/mysql), which exposes a key DSN parameter `loc`:

![](https://goframe.org/markdown/86813361650854a9b17490267709df8a.png)

In short, `loc` determines the timezone used by the driver when converting submitted `time.Time` arguments (and when parsing time columns with `parseTime=true`). When you pass `loc=Local`, the driver converts submitted `time.Time` values to the process's local timezone; when omitted, it defaults to `UTC`.

## Unified Timezone Configuration with `timezone`

Instead of manually writing dialect-specific DSN parameters for each database, `gdb` provides a unified node field `timezone` (mapped to `ConfigNode.Timezone`). It accepts `Local`, `UTC`, or standard IANA timezone names (such as `Asia/Shanghai` or `America/New_York`), and each official driver translates it into the appropriate underlying DSN parameter automatically:

| Driver Type | Underlying `ConfigNode.Timezone` Behavior |
| --- | --- |
| `mysql` / `mariadb` / `tidb` / `oceanbase` | Automatically URL-escapes `/` (e.g., `Asia/Shanghai` -> `Asia%2FShanghai`) and appends `&loc=<timezone>` |
| `pgsql` / `gaussdb` | Automatically appends `timezone=<timezone>` to the connection string |
| `mssql` | Sets the driver `timezone` parameter (defaults to `Local` when neither `timezone` nor `extra` sets one) |
| `dm` (Dameng) | Loads the location via `time.LoadLocation` and converts it to DM's signed minute offset `&timeZone=<minutes>` (range `-720` to `720`, adjusting for DST when each connection opens) |

**Configuration Example:**

```yaml
database:
  default:
    link:     "mysql:root:12345678@tcp(127.0.0.1:3306)/test"
    timezone: "Asia/Shanghai"
    extra:    "parseTime=true"
```

:::tip
If `link` includes `?` query parameters, those parameters override the separate `extra` field. To combine `timezone` with `extra`, keep `link` free of a `?` query string as shown above, or place all parameters directly in `link`. For more driver details, see [ORM - Drivers & Features](https://goframe.org/en/docs/core/gdb-drivers) and [ORM Configuration - File](https://goframe.org/en/docs/core/gdb-config-file).
:::

### MySQL `timezone` (`loc`) vs Session Variable `time_zone`

In MySQL connection strings, two similar-looking parameters serve distinct purposes:

- **`loc` (controlled by `ConfigNode.Timezone`)**: A client-side Go driver setting that defines the timezone used to encode/decode Go `time.Time` values (e.g., `Local`, `UTC`, `Asia%2FShanghai`).
- **`time_zone`**: A MySQL server session variable (equivalent to running `SET time_zone = '...'`, such as `time_zone=%27%2B08%3A00%27` or `time_zone=%27%2B00%3A00%27`) that controls server-side functions like `NOW()` and `TIMESTAMP` interpretation.

When `gdb` parses query parameters from `link` / `extra` into `ConfigNode`, it explicitly ignores `time_zone` (case-insensitively: `time_zone`, `TIME_ZONE`, `Time_Zone`) so that `gconv.Struct`'s fuzzy matching does not overwrite `ConfigNode.Timezone` and corrupt `loc`. You can safely specify both client `loc` and server `time_zone` together:

```yaml
database:
  default:
    link: "mysql:root:12345678@tcp(127.0.0.1:3306)/test?loc=UTC&time_zone=%27%2B00%3A00%27&parseTime=true"
```

## Conversion Examples

### Example 1: Setting `loc=Local` (or `timezone: "Local"`)

**Configuration File**

```yaml
database:
  default:
    link: "mysql:root:12345678@tcp(127.0.0.1:3306)/test?loc=Local"
```

**Code Example**

```go
t1, _ := time.Parse("2006-01-02 15:04:05", "2020-10-27 10:00:00")
t2, _ := time.Parse("2006-01-02 15:04:05", "2020-10-27 11:00:00")
_, err := db.Model("user").Ctx(ctx).Where("create_time>? and create_time<?", t1, t2).One()
// SELECT * FROM `user` WHERE create_time>'2020-10-27 18:00:00' AND create_time<'2020-10-27 19:00:00'
```

Because `time.Parse` produces `time.Time` values in `UTC`, the underlying driver shifts them to `+08:00` when sending them to the database.

```go
t1, _ := time.ParseInLocation("2006-01-02 15:04:05", "2020-10-27 10:00:00", time.Local)
t2, _ := time.ParseInLocation("2006-01-02 15:04:05", "2020-10-27 11:00:00", time.Local)
_, err := db.Model("user").Ctx(ctx).Where("create_time>? and create_time<?", t1, t2).One()
// SELECT * FROM `user` WHERE create_time>'2020-10-27 10:00:00' AND create_time<'2020-10-27 11:00:00'
```

Because `time.ParseInLocation` produces `time.Time` values already in `+08:00` (matching `loc=Local`), the underlying driver leaves them unchanged.

:::warning
Write operations (`Insert` / `Update`) containing `time.Time` arguments follow the exact same timezone conversion rules.
:::

### Example 2: Omitting `loc` and `timezone`

**Configuration File**

```yaml
database:
  default:
    link: "mysql:root:12345678@tcp(127.0.0.1:3306)/test"
```

**Code Example**

```go
t1, _ := time.Parse("2006-01-02 15:04:05", "2020-10-27 10:00:00")
t2, _ := time.Parse("2006-01-02 15:04:05", "2020-10-27 11:00:00")
_, err := db.Model("user").Ctx(ctx).Where("create_time>? and create_time<?", t1, t2).One()
// SELECT * FROM `user` WHERE create_time>'2020-10-27 10:00:00' AND create_time<'2020-10-27 11:00:00'
```

Because `time.Parse` creates `UTC` values—matching the default `UTC` when `loc` is unset—the underlying driver leaves them unchanged.

```go
t1, _ := time.ParseInLocation("2006-01-02 15:04:05", "2020-10-27 10:00:00", time.Local)
t2, _ := time.ParseInLocation("2006-01-02 15:04:05", "2020-10-27 11:00:00", time.Local)
_, err := db.Model("user").Ctx(ctx).Where("create_time>? and create_time<?", t1, t2).One()
// SELECT * FROM `user` WHERE create_time>'2020-10-27 02:00:00' AND create_time<'2020-10-27 03:00:00'
```

Because `time.ParseInLocation` creates `+08:00` values, the driver converts them to `UTC` (subtracting 8 hours) when `loc` is unset.

:::warning
Be equally mindful of timezone conversion when writing records that contain `time.Time` arguments.
:::

## Recommendations

Always configure timezones explicitly and consistently: use the unified `timezone` field (such as `timezone: "Local"` or `timezone: "Asia/Shanghai"`), or explicitly pass `loc` in MySQL `link` strings (for example `loc=Local&parseTime=true`). Reference configuration:

```yaml
database:
  logger:
    level:  "all"
    stdout: true
  default:
    link:     "mysql:root:12345678@tcp(192.168.1.10:3306)/mydb"
    timezone: "Asia/Shanghai"
    extra:    "parseTime=true"
    debug:    true
  order:
    link:     "mysql:root:12345678@tcp(192.168.1.20:3306)/order?loc=Local&parseTime=true"
    debug:    true
```
