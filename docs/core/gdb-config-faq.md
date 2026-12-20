---
title: "ORM使用配置-常见问题"
url: "https://goframe.org/docs/core/gdb-config-faq"
markdown_url: "https://goframe.org/docs/core/gdb-config-faq.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "核心组件"
category: "核心组件 / 数据库ORM / ORM使用配置"
published: "2024-11-01"
updated: "2026-12-18"
description: "汇总GoFrame框架ORM数据库使用配置中的高频问题与最佳实践，涵盖配置文件数据库账号密码加密与自定义Driver解密方案、SQLite纯Go（sqlite）与CGO（sqlitecgo）双驱动的type与extra参数差异、PostgreSQL与GaussDB多Schema（name与namespace）配置以及达梦（dm）Schema大小写与IANA时区换算说明。"
keywords: ["GoFrame", "GoFrame框架", "ORM使用配置", "数据库加密", "自定义Driver", "sqlite", "sqlitecgo", "SQLite配置", "PostgreSQL", "GaussDB", "namespace", "search_path", "达梦DM", "dm驱动", "Schema大小写", "时区配置"]
---

# ORM使用配置-常见问题

## 如何实现数据库账号密码在配置文件中加密

在某些场景下，数据库的账号密码无法明文配置到配置文件中，需要进行一定的加密，并在连接数据库时对加密字段进行解密处理。这种需求可以通过自定义 `Driver` 来实现（关于 `Driver` 的详细介绍请参考章节：[ORM接口开发](https://goframe.org/docs/core/gdb-interface)）。以 `mysql` 为例，可以编写一个自定义 `Driver`，包裹框架社区组件中的 `mysql driver`，并覆盖它的 `Open` 方法在建立连接前完成密码解密。

完整可运行示例请参考：[https://goframe.org/examples/database/encoded-pass](https://goframe.org/examples/database/encoded-pass)

## `SQLite` 纯 Go 驱动（`sqlite`）与 CGO 驱动（`sqlitecgo`）该如何配置

`GoFrame` 针对 `SQLite` 提供了两个独立的社区驱动模块：

- **纯 Go 驱动**（推荐）：`github.com/gogf/gf/contrib/drivers/sqlite/v2`（底层基于 `glebarez/go-sqlite` 与 `modernc.org/sqlite`，无需 `CGO`，支持 `loong64` 等多架构跨平台编译）。
- **CGO 驱动**：`github.com/gogf/gf/contrib/drivers/sqlitecgo/v2`（底层基于 `mattn/go-sqlite3`，需要设置 `CGO_ENABLED=1` 并安装 GCC，常用于 32 位 Windows 等场景）。

配置时请务必注意以下三点：

1. **配置 `type` 均须填 `sqlite`**：两个驱动包在 `init()` 中向 `gdb` 注册的类型名称都是 `sqlite`（`gdb.Register("sqlite", New())`）。即使引入的是 `sqlitecgo`，配置文件中的 `type` 或 `link` 前缀也**必须写为 `sqlite`**，切勿写为 `sqlitecgo`。
2. **不可同时导入两个驱动包**：同一项目中请仅匿名导入其中一个模块，避免重复注册 `sqlite` 驱动引起覆盖或冲突。
3. **`extra` 参数的底层转换格式不同**：
   - `sqlite`（纯 Go）：将 `extra` 中的每个 `k=v` 自动转换为 `_pragma=k(v)`，例如 `extra: "busy_timeout=5000&journal_mode=WAL"` 会拼装为 `?_pragma=busy_timeout(5000)&_pragma=journal_mode(WAL)`。
   - `sqlitecgo`（CGO）：将 `extra` 中的每个 `k=v` 自动转换为 `_k=v`，例如 `extra: "busy_timeout=5000&journal_mode=WAL"` 会拼装为 `?_busy_timeout=5000&_journal_mode=WAL`。

```yaml
database:
  default:
    # 无论引入 sqlite 还是 sqlitecgo，前缀均必须为 sqlite
    link:  "sqlite::@file(/var/data/db.sqlite3)"
    extra: "busy_timeout=5000&journal_mode=WAL"
```

## `PostgreSQL` / `GaussDB` 如何配置多 Schema（`name` 与 `namespace`）

`PostgreSQL` 与 `GaussDB`（`openGauss`）同时存在**数据库（Catalog）**与**模式（Schema）**两级命名空间概念，在 `GoFrame` 配置中分别由 `name` 与 `namespace` 控制：

- **`name`**（或 `link` 中的 `/dbname`）：对应底层连接串的 `dbname`，指定要连接的数据库名称。
- **`namespace`**：对应底层连接串的 `search_path`，指定当前连接默认使用的 Schema（支持单 Schema 或逗号分隔的搜索路径）。

```yaml
database:
  default:
    # 方式 1：link 配合 namespace
    link:      "pgsql:postgres:123456@tcp(127.0.0.1:5432)/my_database"
    namespace: "app_schema"
  gauss:
    # 方式 2：分字段配置（GaussDB 用法相同）
    type:      "gaussdb"
    host:      "127.0.0.1"
    port:      "5432"
    user:      "gaussdb"
    pass:      "123456"
    name:      "my_database"
    namespace: "app_schema"
```

## 达梦（`dm`）数据库如何配置 Schema 大小写与时区

1. **Schema 大小写（`name`）**：达梦数据库默认会将未加双引号的标识符折叠为大写。`dm` 驱动在构造 DSN 与查询表元数据时，会对未加双引号的 `name` 自动转为大写（例如 `name: "test"` 会转为 `TEST`）；如果目标 Schema 是**大小写敏感**的小写或混合大小写名称，请用双引号包裹该名称（在 YAML 中可用单引号包住双引号），驱动会保留双引号内的原始大小写：

```yaml
database:
  # 普通不区分大小写 Schema（自动转为大写 TEST）
  default:
    type:     "dm"
    host:     "127.0.0.1"
    port:     "5236"
    user:     "SYSDBA"
    pass:     "123456"
    name:     "test"
    timezone: "Asia/Shanghai"

  # 大小写敏感 Schema（保留原始小写 my_schema）
  case_sensitive:
    type:     "dm"
    host:     "127.0.0.1"
    port:     "5236"
    user:     "SYSDBA"
    pass:     "123456"
    name:     '"my_schema"'
    timezone: "Local"
```

2. **时区配置（`timezone`）**：无需手动换算达梦底层 DSN 的分钟偏移量，直接在配置中填写 `Local`、`UTC` 或标准 IANA 时区名（如 `Asia/Shanghai`、`Europe/London`）。`dm` 驱动内部会调用 `time.LoadLocation` 自动换算为达梦 DSN 所需的 `timeZone=<offsetMinutes>` 参数（支持偏移范围 `-720` 至 `+720` 分钟，即 `UTC-12:00` 到 `UTC+12:00`，并在每次建立连接时自动适配夏令时）。

:::tip
更多配置项与 12 个官方驱动的特性说明，请参考 [ORM使用配置-配置文件](https://goframe.org/docs/core/gdb-config-file) 与 [ORM驱动支持与特性说明](https://goframe.org/docs/core/gdb-drivers)。
:::
