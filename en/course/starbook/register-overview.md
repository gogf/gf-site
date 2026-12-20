---
title: "2.1 Preface"
url: "https://goframe.org/en/course/starbook/register-overview"
markdown_url: "https://goframe.org/en/course/starbook/register-overview.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Tutorials"
category: "Tutorials / starbook / 第二章-用户注册"
published: "2024-11-24"
updated: "2026-12-18"
description: "Preface to the user registration feature of the StarBook project. Explains GoFrame's layered architecture and built-in ORM (gdb), provides installation and import instructions for MySQL as well as all official drivers including MariaDB, TiDB, GaussDB, and OceanBase (with the MariaDB standalone driver migration note), and verifies database connectivity using config.yaml and PingMaster."
keywords: ["StarBook", "User Registration", "GoFrame", "GoFrame Framework", "Code Layering", "MVC", "ORM", "gdb", "Database Driver", "MySQL Driver", "MariaDB Driver", "TiDB Driver", "GaussDB Driver", "OceanBase Driver", "SQL Injection", "Go Language"]
---

# 2.1 Preface

This chapter formally begins developing the **StarBook** project. We will build the first endpoint—user registration—to provide account registration functionality.

## Code Layering
---
The `GoFrame` framework features a clean and well-structured layered architecture. During development, you can follow the "three-step" workflow: first define the API contract in the `Api` layer, then receive `HTTP` requests in the `Controller` layer, and finally invoke the `Logic` layer to execute business logic and database operations. This is a practical variation of the `MVC` pattern.

![Flow](https://goframe.org/en/assets/images/%E6%B5%81%E7%A8%8B-5f11def3786f29636eb20bd7b940db13.png)

## ORM
---
`ORM` stands for `Object-Relational Mapping`. Its core function is to map database tables to objects, typically Go structs.

With this mapping, we can manipulate database tables through objects instead of writing raw `SQL` queries directly. This improves code readability and maintainability while also preventing common `SQL` injection vulnerabilities.

`GoFrame` provides built-in `ORM` functionality through the [gdb](https://goframe.org/en/docs/core/gdb) component, offering convenient and expressive `SQL` operations.

For example:

```go
ctx := gctx.New()
dao.Users.Ctx(ctx).Where("username", "admin").One()
```

This simple query operation causes the `ORM` to automatically generate the corresponding `SQL` statement:

```sql
SELECT * FROM users WHERE username = 'admin' LIMIT 1;
```

However, `ORM` only provides the table-mapping abstraction; actual communication with a database also requires a database driver.

## Database Driver
---
`GoFrame` is a modular framework. For better extensibility, database drivers are decoupled into independent driver packages so developers can install and import only the drivers required for their target databases.

### Installing Drivers
Install the `MySQL` driver:

```bash
$ go get -u github.com/gogf/gf/contrib/drivers/mysql/v2
```

Other official database drivers (under `contrib/drivers/` in `GoFrame v2.10.6`):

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

:::note About MariaDB and Dedicated Official Drivers
`GoFrame` provides dedicated official driver packages for `MariaDB` (`contrib/drivers/mariadb/v2`), `TiDB` (`contrib/drivers/tidb/v2`), `GaussDB` (`contrib/drivers/gaussdb/v2`), and `OceanBase` (`contrib/drivers/oceanbase/v2`). Notably, reusing the `mysql` driver (`contrib/drivers/mysql`) for `MariaDB` has been marked as `Deprecated`; if your project uses `MariaDB`, install and import `github.com/gogf/gf/contrib/drivers/mariadb/v2` directly instead.
:::

### Importing Drivers
Import the driver globally in `main.go`:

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

### Checking the Driver
Next, verify that the database driver is installed and working properly. Add the database configuration in `config.yaml` (clear any existing content first so it matches the following):

*manifest/config/config.yaml*
```yaml
server:
    address: ":8000"         # Server listening port
    openapiPath: "/api.json" # OpenAPI specification endpoint
    swaggerPath: "/swagger"  # Built-in Swagger UI endpoint

database:
  default:
    link:   "mysql:root:12345678@tcp(127.0.0.1:3306)/star?loc=Local"
    debug:  true
```

Modify `main.go` to check whether the database connection succeeds before starting the server:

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

	// Check if the database is reachable
	err = connDb()
	if err != nil {
		panic(err)
	}

	cmd.Main.Run(gctx.GetInitCtx())
}

// connDb checks whether the database connection is healthy
func connDb() error {
	err := g.DB().PingMaster()
	if err != nil {
		return errors.New("failed to connect to the database")
	}
	return nil
}
```

Run the project. If no error occurs, the database driver is installed and connected successfully:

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

`gf run main.go` is a hot-reload execution command provided by `GF CLI`. Whenever you modify any `.go` file in the project, it automatically stops the running process, rebuilds, and restarts the application, serving as a convenient replacement for `go run main.go`.
