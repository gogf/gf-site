---
title: "ORM时区处理"
url: "https://goframe.org/docs/core/gdb-timezone"
markdown_url: "https://goframe.org/docs/core/gdb-timezone.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "核心组件"
category: "核心组件 / 数据库ORM"
published: "2024-10-21"
updated: "2026-12-18"
description: "详细介绍GoFrame框架ORM组件中的时区处理原理与最佳实践，涵盖ConfigNode.Timezone统一多驱动时区配置（支持MySQL/PostgreSQL/GaussDB/MSSQL/达梦DM）、MySQL中loc参数与服务端会话变量time_zone的区分与兼容机制，以及time.Time参数在不同时区配置下的转换示例。"
keywords: ["GoFrame", "GoFrame框架", "ORM时区处理", "gdb", "ConfigNode.Timezone", "timezone配置", "MySQL时区", "time_zone", "loc参数", "time.Time", "time.Parse", "time.ParseInLocation", "数据库驱动", "时区转换", "parseTime"]
---

# ORM时区处理

## 基本介绍

时区处理是数据库开发中经常遇到的问题，因此这里专门介绍 `ORM` 中的时区转换原理与推荐配置。下面我们先以 `MySQL` 数据库为例说明底层驱动对 `time.Time` 参数的转换逻辑（假设本地应用时区为 `+8`，数据库服务端时区也为 `+8`）。

`MySQL` 驱动底层使用的是第三方包 [https://github.com/go-sql-driver/mysql](https://github.com/go-sql-driver/mysql)，其中有一个核心连接参数 `loc`：

![](https://goframe.org/markdown/86813361650854a9b17490267709df8a.png)

它的含义是：当你向数据库提交 `time.Time` 类型参数（以及在 `parseTime=true` 下扫描时间列）时，驱动使用 `loc` 指定的时区进行转换。连接数据库时若传入 `loc=Local`，驱动会自动将提交的 `time.Time` 参数转换为本地程序所在时区；若未手动设置 `loc`，默认按 `UTC` 时区处理。

## 使用 `timezone` 统一配置多驱动时区

相比在不同数据库的 `link` 中分别记忆与拼接方言参数，`gdb` 提供了统一的节点配置项 `timezone`（对应 `ConfigNode.Timezone`），支持配置 `Local`、`UTC` 或标准 IANA 时区名称（例如 `Asia/Shanghai`、`America/New_York`），各官方驱动会自动将其转换为对应的底层 DSN 参数：

| 驱动类型 | `ConfigNode.Timezone` 底层转换行为 |
| --- | --- |
| `mysql` / `mariadb` / `tidb` / `oceanbase` | 若包含 `/`（如 `Asia/Shanghai`），自动进行 URL 转义（`Asia%2FShanghai`）并拼接为 `&loc=<timezone>` |
| `pgsql` / `gaussdb` | 自动拼接为连接串参数 `timezone=<timezone>` |
| `mssql` | 自动设置驱动 `timezone` 参数（若 `timezone` 与 `extra` 均未指定，默认使用 `Local`） |
| `dm`（达梦） | 通过 `time.LoadLocation` 加载时区，自动换算为达梦 DSN 所需的分钟偏移量 `&timeZone=<minutes>`（范围 `-720` 至 `720`，连接建立时自动适配夏令时） |

**配置示例：**

```yaml
database:
  default:
    link:     "mysql:root:12345678@tcp(127.0.0.1:3306)/test"
    timezone: "Asia/Shanghai"
    extra:    "parseTime=true"
```

:::tip
当 `link` 中本身带有 `?` 查询参数时，查询参数会覆盖独立的 `extra` 配置项；若希望同时使用 `timezone` 与 `extra`，建议如上例所示将 `link` 保持为不含 `?` 的基础连接串，或将所有查询参数统一写在 `link` 中。更多多驱动细节可参考 [ORM驱动支持与特性说明](https://goframe.org/docs/core/gdb-drivers) 与 [ORM使用配置-配置文件](https://goframe.org/docs/core/gdb-config-file)。
:::

### MySQL `timezone`（`loc`）与会话变量 `time_zone` 的区别

在 `MySQL` 驱动连接串中，存在两个名称相近但作用不同的参数：

- **`loc`（对应 `ConfigNode.Timezone`）**：Go 驱动客户端参数，决定 Go `time.Time` 序列化为 SQL 参数及反序列化时所使用的时区（例如 `Local`、`UTC`、`Asia%2FShanghai`）。
- **`time_zone`**：MySQL 服务端会话系统变量（等价于连接后执行 `SET time_zone = '...'`，例如 `time_zone=%27%2B08%3A00%27` 或 `time_zone=%27%2B00%3A00%27`），决定 MySQL 服务端 `NOW()`、`TIMESTAMP` 等函数的会话时区。

`gdb` 在解析 `link` / `extra` 中的查询参数并映射到 `ConfigNode` 时，会自动排除 `time_zone`（不区分大小写，如 `time_zone`、`TIME_ZONE`、`Time_Zone`），避免 `gconv.Struct` 的模糊匹配误将 MySQL 会话变量 `time_zone` 写入 `ConfigNode.Timezone` 从而污染 `loc` 参数。因此你可以安全地同时指定客户端 `loc` 与服务端 `time_zone`：

```yaml
database:
  default:
    link: "mysql:root:12345678@tcp(127.0.0.1:3306)/test?loc=UTC&time_zone=%27%2B00%3A00%27&parseTime=true"
```

## 转换示例

### 示例 1：设置 `loc=Local`（或 `timezone: "Local"`）

**配置文件**

```yaml
database:
  default:
    link: "mysql:root:12345678@tcp(127.0.0.1:3306)/test?loc=Local"
```

**代码示例**

```go
t1, _ := time.Parse("2006-01-02 15:04:05", "2020-10-27 10:00:00")
t2, _ := time.Parse("2006-01-02 15:04:05", "2020-10-27 11:00:00")
_, err := db.Model("user").Ctx(ctx).Where("create_time>? and create_time<?", t1, t2).One()
// SELECT * FROM `user` WHERE create_time>'2020-10-27 18:00:00' AND create_time<'2020-10-27 19:00:00'
```

这里由于通过 `time.Parse` 创建的 `time.Time` 时间对象是 `UTC` 时区，提交到数据库执行时将会被底层 `driver` 转换为 `+8` 时区。

```go
t1, _ := time.ParseInLocation("2006-01-02 15:04:05", "2020-10-27 10:00:00", time.Local)
t2, _ := time.ParseInLocation("2006-01-02 15:04:05", "2020-10-27 11:00:00", time.Local)
_, err := db.Model("user").Ctx(ctx).Where("create_time>? and create_time<?", t1, t2).One()
// SELECT * FROM `user` WHERE create_time>'2020-10-27 10:00:00' AND create_time<'2020-10-27 11:00:00'
```

这里由于通过 `time.ParseInLocation` 创建的 `time.Time` 时间对象是 `+8` 时区，与 `loc=Local` 的时区一致，因此提交到数据库执行时不会被底层 `driver` 修改。

:::warning
在写入（`Insert` / `Update`）数据中包含 `time.Time` 参数时，同样会遵循相同的时区转换规则。
:::

### 示例 2：不设置 `loc` 与 `timezone` 参数

**配置文件**

```yaml
database:
  default:
    link: "mysql:root:12345678@tcp(127.0.0.1:3306)/test"
```

**代码示例**

```go
t1, _ := time.Parse("2006-01-02 15:04:05", "2020-10-27 10:00:00")
t2, _ := time.Parse("2006-01-02 15:04:05", "2020-10-27 11:00:00")
_, err := db.Model("user").Ctx(ctx).Where("create_time>? and create_time<?", t1, t2).One()
// SELECT * FROM `user` WHERE create_time>'2020-10-27 10:00:00' AND create_time<'2020-10-27 11:00:00'
```

这里由于 `time.Parse` 创建的 `time.Time` 是 `UTC` 时区，与未指定 `loc` 时的默认 `UTC` 一致，因此不会被底层 `driver` 修改。

```go
t1, _ := time.ParseInLocation("2006-01-02 15:04:05", "2020-10-27 10:00:00", time.Local)
t2, _ := time.ParseInLocation("2006-01-02 15:04:05", "2020-10-27 11:00:00", time.Local)
_, err := db.Model("user").Ctx(ctx).Where("create_time>? and create_time<?", t1, t2).One()
// SELECT * FROM `user` WHERE create_time>'2020-10-27 02:00:00' AND create_time<'2020-10-27 03:00:00'
```

这里由于 `time.ParseInLocation` 创建的 `time.Time` 是 `+8` 时区，在未设置 `loc` 时会被底层 `driver` 自动转换为 `UTC` 时区（减去 8 小时）。

:::warning
在写入数据中包含 `time.Time` 参数时，同样需要注意时区转换问题。
:::

## 改进建议

建议在配置中显式统一配置时区：使用统一的 `timezone` 配置项（如 `timezone: "Local"` 或 `timezone: "Asia/Shanghai"`），或在 `MySQL` 的 `link` 参数中显式指定 `loc`（例如 `loc=Local&parseTime=true`）。以下是一个可供参考的配置：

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
