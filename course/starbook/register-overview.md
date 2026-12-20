---
title: "2.1.前置说明"
url: "https://goframe.org/course/starbook/register-overview"
markdown_url: "https://goframe.org/course/starbook/register-overview.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "实战教程"
category: "实战教程 / starbook / 第二章-用户注册"
published: "2024-11-16"
updated: "2026-12-18"
description: "星辰英语本项目的用户注册功能前置说明，详细阐述了 GoFrame 框架的代码分层设计与 ORM（gdb）核心原理，提供 MySQL 以及 MariaDB、TiDB、GaussDB、OceanBase 等全部官方数据库驱动的安装与导入说明（含 MariaDB 独立驱动迁移提示），并演示如何通过配置文件与 PingMaster 检查数据库连接。"
keywords: ["星辰英语本", "用户注册", "GoFrame", "GoFrame框架", "代码分层", "MVC思想", "ORM", "gdb", "数据库驱动", "MySQL驱动", "MariaDB驱动", "TiDB驱动", "GaussDB驱动", "OceanBase驱动", "SQL注入", "Go语言"]
---

# 2.1.前置说明

本章将正式开发**星辰英语本**项目，我们将开发第一个接口：用户注册，以提供用户注册功能。

## 代码分层
---
`GoFrame` 框架具有出色的代码分层设计，软件结构清晰明了。在开发过程中，可以遵循“三板斧”法则：首先在 `Api` 层定义接口信息，然后由 `Controller` 层接收 `HTTP` 接口请求，最后调用 `Logic` 层完成具体逻辑和数据库交互。这实际上是 `MVC` 思想的一类变种。

![流程](https://goframe.org/assets/images/%E6%B5%81%E7%A8%8B-5f11def3786f29636eb20bd7b940db13.png)

## ORM
---
`ORM` 全名 `Object-Relational Mapping`，其核心功能是将数据表映射为对象，在 `Go` 语言里一般是结构体。

经过映射后，我们可以通过操作对象来处理数据表，而避免直接编写 `SQL` 语句。这不仅提高了代码的可读性和维护性，还从安全性上避免了常见的 `SQL` 注入问题。

`GoFrame` 通过 [gdb](https://goframe.org/docs/core/gdb) 组件内置了 `ORM` 功能，提供了便捷常用的 `SQL` 操作。

举一个例子：

```go
ctx := gctx.New()
dao.Users.Ctx(ctx).Where("username", "admin").One()
```

这是一个简单的查询操作，`ORM` 会根据它自动生成 `SQL` 语句：

```sql
SELECT * FROM users WHERE username = 'admin' LIMIT 1;
```

`ORM` 仅仅提供了数据表映射功能，实际上与数据库交互还需要用到数据库驱动。

## 数据库驱动
---
`GoFrame` 是一款组件化的框架，为了更好的扩展性，数据库驱动做了解耦化处理，用户可以根据自己的需求选择不同的数据库驱动，从而实现对不同数据库的支持。

### 安装驱动
安装 `MySQL` 驱动：

```bash
$ go get -u github.com/gogf/gf/contrib/drivers/mysql/v2
```

其他官方数据库驱动（基于 `GoFrame v2.10.6` `contrib/drivers/`）：

```bash
go get -u github.com/gogf/gf/contrib/drivers/clickhouse/v2
go get -u github.com/gogf/gf/contrib/drivers/dm/v2
go get -u github.com/gogf/gf/contrib/drivers/gaussdb/v2
go get -u github.com/gogf/gf/contrib/drivers/mariadb/v2
go get -u github.com/gogf/gf/contrib/drivers/mssql/v2
go get -u github.com/gogf/gf/contrib/drivers/oceanbase/v2
go get -u github.com/gogf/gf/contrib/drivers/oracle/v2
go get -u github.com/gogf/gf/contrib/drivers/pgsql/v2
go get -u github.com/gogf/gf/contrib/drivers/sqlite/v2
go get -u github.com/gogf/gf/contrib/drivers/sqlitecgo/v2
go get -u github.com/gogf/gf/contrib/drivers/tidb/v2
```

:::note MariaDB 及新增独立驱动说明
`GoFrame` 已为 `MariaDB`（`contrib/drivers/mariadb/v2`）、`TiDB`（`contrib/drivers/tidb/v2`）、`GaussDB`（`contrib/drivers/gaussdb/v2`）以及 `OceanBase`（`contrib/drivers/oceanbase/v2`）提供了独立的官方数据库驱动包。其中，`contrib/drivers/mysql` 驱动中原本用于兼容 `MariaDB` 的逻辑已被标记为 `Deprecated`（废弃），若您的项目使用 `MariaDB`，请直接安装并引入 `github.com/gogf/gf/contrib/drivers/mariadb/v2`，不要再复用 `mysql` 驱动。
:::

### 引入驱动
全局引入驱动：

*main.go*
```go
package main

import (
	_ "github.com/gogf/gf/contrib/drivers/mysql/v2"

	"github.com/gogf/gf/v2/os/gctx"

	"star/internal/cmd"
)

func main() {
	cmd.Main.Run(gctx.GetInitCtx())
}
```

### 检查驱动
完成后，我们需要检查一下数据库驱动是否安装成功。在配置文件中加入数据库配置，如果里面有内容则全部清除，保持和下面的一致：

*manifest/config/config.yaml*
```yaml
server:
    address: ":8000"         # 服务监听端口
    openapiPath: "/api.json" # OpenAPI接口文档地址
    swaggerPath: "/swagger"  # 内置SwaggerUI展示地址

database:
  default:
    link:   "mysql:root:12345678@tcp(127.0.0.1:3306)/star?loc=Local"
    debug:  true
```

修改主函数，在程序运行前检查数据库是否正常连接：

*main.go*
```go
package main

import (
	"errors"

	_ "github.com/gogf/gf/contrib/drivers/mysql/v2"

	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/os/gctx"

	"star/internal/cmd"
)

func main() {
	var err error

	// 检查数据库是否能连接
	err = connDb()
	if err != nil {
		panic(err)
	}

	cmd.Main.Run(gctx.GetInitCtx())
}

// connDb 检查数据库连接是否正常
func connDb() error {
	err := g.DB().PingMaster()
	if err != nil {
		return errors.New("连接到数据库失败")
	}
	return nil
}
```

运行项目，如果没有报错，说明数据库驱动安装成功：

```bash
$ gf run main.go
build: .\main.go
go build -o .\main.exe  .\main.go
.\main.exe 
build running pid: 24612
2024-11-07 16:42:51.197 [INFO] {f89117371ba305188476a74abc958a23} swagger ui is serving at address: http://127.0.0.1:8000/swagger/
2024-11-07 16:42:51.197 [INFO] pid[24612]: http server started listening on [:8000]
2024-11-07 16:42:51.197 [INFO] {f89117371ba305188476a74abc958a23} openapi specification is serving at address: http://127.0.0.1:8000/api.json

  ADDRESS | METHOD |   ROUTE    |                        HANDLER                        |    MIDDLEWARE
----------|--------|------------|-------------------------------------------------------|--------------------
  :8000   | ALL    | /api.json  | github.com/gogf/gf/v2/net/ghttp.(*Server).openapiSpec |
----------|--------|------------|-------------------------------------------------------|--------------------
  :8000   | ALL    | /swagger/* | github.com/gogf/gf/v2/net/ghttp.(*Server).swaggerUI   | HOOK_BEFORE_SERVE
----------|--------|------------|-------------------------------------------------------|--------------------
```

`gf run main.go` 是 `GF CLI` 提供的程序运行命令，当开发者修改了项目中的 `go` 文件时，该命令将停止原有程序，自动编译并运行当前程序，可用作替代 `go run main.go`。
