---
title: "ORM接口开发-驱动开发"
url: "https://goframe.org/核心组件-重点/数据库ORM/ORM接口开发/ORM接口开发-驱动开发"
markdown_url: "https://goframe.org/核心组件-重点/数据库ORM/ORM接口开发/ORM接口开发-驱动开发.md"
locale: "zh-Hans"
version: "1.16.x"
section: "文档"
category: "文档"
published: "2024-10-31"
updated: "2024-10-31"
description: "我们可以通过 gdb 模块的接口设计实现：新增框架默认不支持的第三方数据库驱动、对已有支持的驱动进行定制化修改等。"
---

# ORM接口开发-驱动开发

我们可以通过 `gdb` 模块的接口设计实现：新增框架默认不支持的第三方数据库驱动、对已有支持的驱动进行定制化修改等。

### 驱动注册

之前我们有提到 `Driver` 的驱动接口，在实现该接口之后，我们可以通过以下方法注册自定义驱动到 `gdb` 模块：

```go
// Register registers custom database driver to gdb.
func Register(name string, driver Driver) error

```

其中的驱动名称 `name` 可以是已有的驱动名称，例如 `mysql`, `mssql`, `pgsql` 等等，当出现同名的驱动注册时，新的驱动将会覆盖老的驱动。

### 驱动实现

开发一个自定义的驱动并注册到 `gdb` 模块中非常简单，可以参考 `gdb` 模块源码中已对接的数据库类型代码示例：

1. [https://github.com/gogf/gf/blob/master/database/gdb/gdb\_driver\_mysql.go](https://github.com/gogf/gf/blob/master/database/gdb/gdb_driver_mysql.go)
2. [https://github.com/gogf/gf/blob/master/database/gdb/gdb\_driver\_mssql.go](https://github.com/gogf/gf/blob/master/database/gdb/gdb_driver_mssql.go)
3. [https://github.com/gogf/gf/blob/master/database/gdb/gdb\_driver\_pgsql.go](https://github.com/gogf/gf/blob/master/database/gdb/gdb_driver_pgsql.go)
4. [https://github.com/gogf/gf/blob/master/database/gdb/gdb\_driver\_oracle.go](https://github.com/gogf/gf/blob/master/database/gdb/gdb_driver_oracle.go)
5. [https://github.com/gogf/gf/blob/master/database/gdb/gdb\_driver\_sqlite.go](https://github.com/gogf/gf/blob/master/database/gdb/gdb_driver_sqlite.go)
6. 更多： [https://github.com/gogf/gf/blob/master/database/gdb](https://github.com/gogf/gf/blob/master/database/gdb)

需要说明的是，最常见的驱动开发或者修改方式是直接继承于现有 `*Core` 类型，因为在 `Driver` 接口中会传递该类型的对象，例如：

```go
// DriverMysql is the driver for mysql database.
type DriverMysql struct {
    *Core
}

// New creates and returns a database object for mysql.
// It implements the interface of gdb.Driver for extra database driver installation.
func (d *DriverMysql) New(core *Core, node *ConfigNode) (DB, error) {
    return &DriverMysql{
        Core: core,
    }, nil
}

```
