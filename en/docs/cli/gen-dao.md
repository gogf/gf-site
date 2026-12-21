---
title: "Dao/Do/Entity Generating"
url: "https://goframe.org/en/docs/cli/gen-dao"
markdown_url: "https://goframe.org/en/docs/cli/gen-dao.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Development Tools"
category: "Development Tools / 代码生成-gen"
published: "2024-11-24"
updated: "2026-12-21"
description: "Usage and configuration guide for GoFrame CLI's gf gen dao command, which automatically generates dao, do, entity, and optional table field definition Go files from database schemas. Built-in drivers support MySQL, MariaDB, TiDB, PostgreSQL, MSSQL, Oracle, SQLite, and ClickHouse out of the box, with Dameng (dm) enabled via -tags dm, plus wildcard table matching, fileNameCase, typeMapping, fieldMapping, shardingPattern, and genTable."
keywords: ["GoFrame", "GoFrame Framework", "gf gen dao", "gen dao", "Data Access Object", "Data Transformation Model", "Entity Model", "Go Code Generation", "ORM Configuration", "fileNameCase", "shardingPattern", "typeMapping", "fieldMapping", "genTable", "Database Drivers", "DM Driver", "hack/config.yaml"]
---

# Dao/Do/Entity Generating

The `gen dao` command is the most frequently used command in the `CLI` and is crucial for accurately implementing the framework's engineering specifications. It generates `dao` (Data Access Object), `do` (Data Transformation Object), `entity` (Entity Data Model), and optional `table` (table field definition) `Go` code files. Because this command has many parameters and options, managing generation rules via a configuration file is recommended.
:::tip
For an introduction to the framework's project engineering specifications, please see the section [Code Layering](https://goframe.org/en/docs/design/project-layer).
:::
## Usage

In most scenarios, simply run `gf gen dao` in the project's root directory. Below is the command-line help output:

```text
$ gf gen dao -h
USAGE
    gf gen dao [OPTION]

OPTION
    -p, --path                  directory path for generated files (default: "internal")
    -l, --link                  database configuration, the same as the ORM configuration of GoFrame
    -t, --tables                generate models only for given tables, multiple table names separated with ','
    -x, --tablesEx              generate models excluding given tables, multiple table names separated with ','
    -sp, --shardingPattern      sharding pattern for table name, e.g. "users_?" will be replace tables "users_001,
                                users_002,..." to "users" dao
    -g, --group                 specifying the configuration group name of database for generated ORM instance,
                                it's not necessary and the default value is "default" (default: "default")
    -f, --prefix                add prefix for all table of specified link/database tables
    -r, --removePrefix          remove specified prefix of the table, multiple prefix separated with ','
    -rf, --removeFieldPrefix    remove specified prefix of the field, multiple prefix separated with ','
    -j, --jsonCase              generated json tag case for model struct, cases are as follows:
                                | Case            | Example            |
                                |---------------- |--------------------|
                                | Camel           | AnyKindOfString    |
                                | CamelLower      | anyKindOfString    | default
                                | Snake           | any_kind_of_string |
                                | SnakeScreaming  | ANY_KIND_OF_STRING |
                                | SnakeFirstUpper | rgb_code_md5       |
                                | Kebab           | any-kind-of-string |
                                | KebabScreaming  | ANY-KIND-OF-STRING | (default: "CamelLower")
    -fc, --fileNameCase         generated go file name case for dao/table/do/entity files, cases are as follows:
                                | Case            | Example            |
                                |---------------- |--------------------|
                                | Snake           | any_kind_of_string | default
                                | SnakeFirstUpper | rgb_code_md5       | (default: "Snake")
    -i, --importPrefix          custom import prefix for generated go files
    -d, --daoPath               directory path for storing generated dao files under path (default: "dao")
    -tp, --tablePath            directory path for storing generated table files under path (default: "table")
    -o, --doPath                directory path for storing generated do files under path (default: "model/do")
    -e, --entityPath            directory path for storing generated entity files under path (default: "model/entity")
    -t0, --tplDaoTablePath      template file path for dao table file
    -t1, --tplDaoIndexPath      template file path for dao index file
    -t2, --tplDaoInternalPath   template file path for dao internal file
    -t3, --tplDaoDoPath         template file path for dao do file
    -t4, --tplDaoEntityPath     template file path for dao entity file
    -s, --stdTime               use time.Time from stdlib instead of gtime.Time for generated time/date fields of tables
    -w, --withTime              add created time for auto produced go files
    -n, --gJsonSupport          use gJsonSupport to use *gjson.Json instead of string for generated json fields of
                                tables
    -v, --overwriteDao          overwrite all dao files both inside/outside internal folder
    -c, --descriptionTag        add comment to description tag for each field
    -k, --noJsonTag             no json tag will be added for each field
    -m, --noModelComment        no model comment will be added for each field
    -a, --clear                 delete all generated go files that do not exist in database
    -gt, --genTable             generate table files
    -y, --typeMapping           custom local type mapping for generated struct attributes relevant to fields of table
    -fm, --fieldMapping         custom local type mapping for generated struct attributes relevant to specific fields of
                                table
    -h, --help                  more information about this command

EXAMPLE
    gf gen dao
    gf gen dao -l "mysql:root:12345678@tcp(127.0.0.1:3306)/test"
    gf gen dao -p ./model -g user-center -t user,user_detail,user_login
    gf gen dao -r user_

CONFIGURATION SUPPORT
    Options are also supported by configuration file.
    It's suggested using configuration file instead of command line arguments making producing.
    The configuration node name is "gfcli.gen.dao", which also supports multiple databases, for example(config.yaml):
    gfcli:
      gen:
        dao:
        - link:     "mysql:root:12345678@tcp(127.0.0.1:3306)/test"
          tables:   "order,products"
          jsonCase: "CamelLower"
        - link:   "mysql:root:12345678@tcp(127.0.0.1:3306)/primary"
          path:   "./my-app"
          prefix: "primary_"
          tables: "user, userDetail"
          typeMapping:
            decimal:
              type:   decimal.Decimal
              import: github.com/shopspring/decimal
            numeric:
              type: string
          fieldMapping:
            table_name.field_name:
              type:   decimal.Decimal
              import: github.com/shopspring/decimal
```
:::tip
If you are using the framework-recommended project scaffold and have the `make` tool installed, you can also use the `make dao` shortcut command.
:::
## Configuration Example

Configuration file example:

```yaml title="hack/config.yaml"
gfcli:
  gen:
    dao:
    - link:     "mysql:root:12345678@tcp(127.0.0.1:3306)/test"
      tables:   "order,products"
      jsonCase: "CamelLower"

    - link:   "mysql:root:12345678@tcp(127.0.0.1:3306)/primary"
      path:   "./my-app"
      prefix: "primary_"
      tables: "user, userDetail"

    # The sqlite driver is built in by default (pure Go, no CGO/gcc required on 64-bit platforms)
    - link: "sqlite::@file(./file.db)"
```

## Parameter Description

| Name | Default Value | Description | Example |
| --- | --- | --- | --- |
| `gfcli.gen.dao` | - | Configuration node for `dao` code generation. Supports either a single object or an array of objects to generate code for multiple databases with separate rules and output directories. | - |
| `link` | - | Database connection string in two parts: the database type (e.g., `mysql`, `pgsql`, `sqlite`, `oracle`) and the `dsn`. When omitted, it automatically falls back to `database.<group>` in the project's configuration file (`g.DB(group)`). Refer to [ORM - Configuration](https://goframe.org/en/docs/core/gdb-config). | `mysql:root:12345678@tcp(127.0.0.1:3306)/test` |
| `path` | `internal` | Output **directory** path for generated `dao`, `table`, and `model` files. | `./app` |
| `group` | `default` | Database configuration group name. Only one group name can be specified per entry, and it generally remains fixed once determined. | `default`<br />`order`<br />`user` |
| `prefix` | - | Prefix added to generated database objects and file names to distinguish different databases or identical table names across databases and prevent overwrites. | `order_`<br />`user_` |
| `removePrefix` | - | Removes specified prefixes from table names. Multiple prefixes are separated by `,`. | `gf_` |
| `removeFieldPrefix` | - | Removes specified prefixes from column names. Multiple prefixes are separated by `,`. **Since `v2.10.5`**, when prefixes are stripped, both `entity` and `do` structs automatically retain `orm:"original_column_name"` tags for accurate column mapping, and `fieldMapping` matches against the prefix-stripped field name. | `f_` |
| `tables` | - | Specifies tables in the database to generate code for. If empty, all tables in the database are generated. **Since `v2.10.0`, wildcard patterns are supported** using `*` and `?` (e.g., `user_*` matches all tables starting with `user_`; `user_*, order_*` matches multiple groups). | `user, user_detail`<br />`user_*, order_*` |
| `tablesEx` | - | `Tables Excluding`: specifies tables to exclude from code generation. **Since `v2.10.0`, wildcard patterns are supported**, where `*` matches any sequence of characters (including empty) and `?` matches a single character (e.g., `temp_*`, `test_?`). | `product, order`<br />`temp_*, test_?` |
| `jsonCase` | `CamelLower` | Naming rule for `json` tags on generated entity structs (case-insensitive). Options: `Camel`, `CamelLower`, `Snake`, `SnakeScreaming`, `SnakeFirstUpper`, `Kebab`, `KebabScreaming`. | `Snake` |
| `fileNameCase` | `Snake` | **Supported since `v2.10.1`** (short flag `-fc`). Controls the filename casing style for generated `dao`/`table`/`do`/`entity` `.go` files, commonly `Snake` or `SnakeFirstUpper` (also supports other `gstr.CaseType` values). | `SnakeFirstUpper` |
| `stdTime` | `false` | Uses the standard library's `time.Time` instead of GoFrame's `*gtime.Time` for date/time table columns. | `true` |
| `withTime` | `false` | Adds a creation timestamp comment to each auto-generated code file. | `true` |
| `gJsonSupport` | `false` | Uses `*gjson.Json` instead of `string` for `JSON` table columns. | `true` |
| `overwriteDao` | `false` | Whether to overwrite `dao` index files outside `dao/internal` on each generation. Note that those outer files may contain custom developer methods, so overwriting carries risk. | `true` |
| `importPrefix` | Auto-detected via `go.mod` | Custom `import` path prefix for generated `Go` files. Essential when running `gen dao` outside the project root or generating files into a custom directory. | `github.com/gogf/gf` |
| `descriptionTag` | `false` | Adds a `description` struct tag to each model field populated from the database column comment. | `true` |
| `noJsonTag` | `false` | Omits `json` tags from generated model struct fields. | `true` |
| `noModelComment` | `false` | Disables auto-generation of field comments derived from database column comments on model structs. | `true` |
| `clear` | `false` | Automatically deletes local `dao/do/entity/table` files whose tables no longer exist in the database. Use with caution! | `true` |
| `daoPath` | `dao` | Output directory for generated `DAO` files (relative to `path`). | `dao` |
| `doPath` | `model/do` | Output directory for generated `DO` files (relative to `path`). | `model/do` |
| `entityPath` | `model/entity` | Output directory for generated `Entity` files (relative to `path`). | `model/entity` |
| `tablePath` | `table` | Output directory for generated `Table` files (relative to `path`). | `table` |
| `tplDaoIndexPath` | - | Custom template file path for `DAO Index` files; refer to the source code for template variables. | - |
| `tplDaoInternalPath` | - | Custom template file path for `DAO Internal` files; refer to the source code for template variables. | - |
| `tplDaoDoPath` | - | Custom template file path for `DO` files; refer to the source code for template variables. | - |
| `tplDaoEntityPath` | - | Custom template file path for `Entity` files; refer to the source code for template variables. | - |
| `tplDaoTablePath` | - | Custom template file path for `Table` files; refer to the source code for template variables. | - |
| `typeMapping` | See below | **Supported since `v2.5`**. Customizes the mapping from database column types to generated `Go` field types. | See below |
| `fieldMapping` | - | **Supported since `v2.8`**. Customizes the mapping from specific table columns to generated `Go` field types. | See below |
| `shardingPattern` | - | **Supported since `v2.9`**. Configures table sharding patterns. | See below |
| `genTable` | `false` | **Supported since `v2.9.5`**. Generates a `Go` table field definition file for each table containing field names, types, indexes, nullability, etc., along with a `SetXxxTableFields` helper to register schema metadata on a `gdb.DB` instance. | `true` |

### Parameter: `tables`

The `tables` parameter specifies which database tables to generate code for. **Starting from version `v2.10.0`, wildcard patterns are supported** to match multiple tables concisely.

#### Wildcard Support

Supported wildcards:
- `*`: matches zero or more arbitrary characters
- `?`: matches any single character

#### Use Cases

When a database contains many tables sharing common prefixes or naming patterns, wildcards avoid listing every table manually and simplify maintenance:
- User tables: `user_info`, `user_profile`, `user_settings`, etc.
- Order tables: `order_main`, `order_detail`, `order_log`, etc.
- Product tables: `product_category`, `product_item`, `product_stock`, etc.

#### Configuration Examples

**Single wildcard pattern:**
```yaml
gfcli:
  gen:
    dao:
    - link: "mysql:root:12345678@tcp(127.0.0.1:3306)/test"
      tables: "user_*"  # Match all tables starting with 'user_'
```

**Multiple wildcard patterns:**
```yaml
gfcli:
  gen:
    dao:
    - link: "mysql:root:12345678@tcp(127.0.0.1:3306)/test"
      tables: "user_*, order_*, product_*"  # Match multiple table groups
```

**Mixed patterns and exact names:**
```yaml
gfcli:
  gen:
    dao:
    - link: "mysql:root:12345678@tcp(127.0.0.1:3306)/test"
      tables: "user_*, order_main, product_?"  # Mix wildcards and exact names
```

#### Matching Examples

Suppose the database contains the following tables:
```text
user_info
user_profile
user_settings
order_main
order_detail
product_a
product_b
admin_log
```

Matched results for different wildcard patterns:

| Pattern | Matched Tables |
| --- | --- |
| `user_*` | `user_info`, `user_profile`, `user_settings` |
| `order_*` | `order_main`, `order_detail` |
| `product_?` | `product_a`, `product_b` |
| `user_*, order_*` | `user_info`, `user_profile`, `user_settings`, `order_main`, `order_detail` |
| `*_log` | `admin_log` |

#### Notes

1. **Version requirement**: Wildcard matching requires `GoFrame CLI` version `>= v2.10.0`.
2. **Difference from `shardingPattern`**: Wildcards select which tables to generate, creating a separate `DAO` file for each matched table; `shardingPattern` groups multiple sharded tables into one logical table with a single `DAO` file.
3. **Precedence**: When both `tables` and `tablesEx` are configured, `tables` is matched first and then tables matching `tablesEx` are excluded.
4. **Performance**: Wildcard patterns query all table names in the database before filtering; for databases with a very large number of tables, prefer specific patterns.

### Parameter: `fileNameCase`

The `fileNameCase` parameter (short flag `-fc`) is **supported since `v2.10.1`** and controls the filename casing conversion applied to generated `dao`, `table`, `do`, and `entity` files. Its default value is `Snake`.

When table names contain alphanumeric abbreviations (such as `sys_i18n_message`), the default `Snake` conversion inserts underscores around digits, whereas `SnakeFirstUpper` preserves the original token boundaries:

| Table Name | `fileNameCase: "Snake"` (Default) | `fileNameCase: "SnakeFirstUpper"` |
| --- | --- | --- |
| `sys_i18n_message` | `sys_i_18_n_message.go` | `sys_i18n_message.go` |
| `SYS_I18N_MESSAGE` | `sys_i_18_n_message.go` | `sys_i18n_message.go` |
| `user_test` | `user_test_table.go` | `user_test_table.go` |

:::info
For all-uppercase table names (common in `Oracle` and `DM`), the generator lowercases the name before applying case conversion. For table names ending in `_test`, a `_table` suffix is automatically appended so the `Go` toolchain does not treat the generated file as a test file.
:::

### Parameter: `typeMapping`

The `typeMapping` parameter maps database column types to generated `Go` data types. Its built-in defaults are:

```yaml
decimal:
  type: float64
money:
  type: float64
numeric:
  type: float64
smallmoney:
  type: float64
uuid:
  type:   uuid.UUID
  import: github.com/google/uuid
```

Third-party packages can be imported using the `import` field, for example:

```yaml
decimal:
  type:   decimal.Decimal
  import: github.com/shopspring/decimal
```

:::info
1. When an `import` path is configured in `typeMapping` or `fieldMapping` (including the built-in `uuid` -> `github.com/google/uuid` mapping) and that dependency is not yet listed in your project's `go.mod`, `gf gen dao` automatically runs `go get <import>` to fetch it during code generation.
2. Starting from `v2.10.7`, imports configured in `typeMapping` are also automatically included in generated `DO` files, ensuring custom field types compile properly in both `DO` and `Entity` files.
:::

### Parameter: `fieldMapping`

The `fieldMapping` parameter provides fine-grained, column-level `Go` type mapping. Except for its `table_name.field_name` key format, its configuration fields are identical to `typeMapping`:

```yaml
paid_orders.amount:
  type:   decimal.Decimal
  import: github.com/shopspring/decimal
```

In this example, `paid_orders` is the table name, `amount` is the column name, `type` specifies the `Go` type name in generated code, and `import` specifies the third-party package to import.

:::tip
When `removeFieldPrefix` is also configured:
1. Use the **prefix-stripped field name** in `fieldMapping` (for example, if the raw column is `f_amount` and `removeFieldPrefix: "f_"`, configure `paid_orders.amount`).
2. Starting from `v2.10.5`, stripped fields retain `orm:"original_column_name"` tags in both `entity` and `do` structs so `ORM` queries and writes continue to map to the actual database column name.
:::

### Parameter: `shardingPattern`

The `shardingPattern` parameter configures database/table sharding rules. Added in version `v2.9`, it identifies and handles sharded tables (`Sharding Tables`) that share the same schema, such as time-sharded tables (`orders_202301`, `orders_202302`) or user-ID-sharded tables (`users_0001`, `users_0002`).

#### Parameter Description

- Type: String array
- Format: Use `?` as a wildcard to match the sharding suffix in table names
- Purpose: Group multiple tables matching the same pattern into a single logical table and generate sharding-enabled `DAO` code

#### How It Works

When `shardingPattern` is configured, `gen dao`:

1. Sorts all sharding patterns by length **descending** (since `v2.10.0`) so more specific longer patterns are matched first
2. Matches database table names against patterns and groups tables matching the same pattern into one logical table
3. Strips the sharding suffix from the logical table name
4. Generates sharding-enabled `DAO` code for that logical table

#### Parameter Example

Suppose the database contains the following tables:

```text
users_0001
users_0002
users_0003
products
```

Configure `shardingPattern` as follows:

```yaml title="hack/config.yaml"
gfcli:
  gen:
    dao:
      - link: "mysql:root:12345678@tcp(127.0.0.1:3306)/test"
        shardingPattern:
          - "users_?"
```

The generated output includes:

1. A single `users.go` `DAO` file instead of separate `DAO` files for each shard table
2. Sharding handler boilerplate in `users.go` to route operations across shard tables
3. A regular `products.go` `DAO` file for the `products` table

Generated `DAO` file example:
```go
// ...

type usersDao struct {
	*internal.UsersDao
}

var (
	// Users is a globally accessible object for table users_0001 operations.
	Users = usersDao{
		internal.NewUsersDao(usersShardingHandler),
	}
)

// usersShardingHandler is the handler for sharding operations.
// You can fill this sharding handler with your custom implementation.
func usersShardingHandler(m *gdb.Model) *gdb.Model {
	m = m.Sharding(gdb.ShardingConfig{
		Table: gdb.ShardingTableConfig{
			Enable: true,
			Prefix: "users_",
			// Replace Rule field with your custom sharding rule.
			// Or you can use "&gdb.DefaultShardingRule{}" for default sharding rule.
			Rule: nil,
		},
		Schema: gdb.ShardingSchemaConfig{},
	})
	return m
}

// ...
```
You must fill in the sharding `Rule` inside `usersShardingHandler` in the generated `DAO` file (and optionally configure `Schema` for database sharding). Calling a sharded `DAO` without configuring its sharding rule will return an error.

#### Multiple Sharding Patterns

Example specifying multiple sharding patterns simultaneously:

```yaml title="hack/config.yaml"
gfcli:
  gen:
    dao:
      - link: "mysql:root:12345678@tcp(127.0.0.1:3306)/test"
        shardingPattern:
          - "users_?"
          - "users_order_?"
          - "orders_?"
```

This handles sharded tables with `users_`, `users_order_`, and `orders_` prefixes, generating `users.go`, `users_order.go`, and `orders.go`. Starting from `v2.10.0`, overlapping patterns are automatically matched in descending order of pattern length, so a table like `users_order_0001` matches the more specific `users_order_?` instead of being misclassified by `users_?`.

#### Notes

1. Sharded tables belonging to the same logical table must have identical table schemas.
2. The sharding suffix can be numeric, date-based, or any other format matched by `?`.
3. The outer `dao` file is written only once (unless `overwriteDao` is enabled); re-run `gf gen dao` whenever the table schema changes to keep models synchronized.
4. Configure the sharding rule inside the generated `xxxShardingHandler` function. Refer to [ORM Sharding - Table Sharding Feature](https://goframe.org/en/docs/core/gdb-sharding-table).

### Parameter: `genTable`

The `genTable` parameter controls whether to generate database table field definition files. Added in version `v2.9.5`, it generates a `Go` file per table containing detailed metadata for every column (name, type, index, nullability, default, comment, etc.) along with a `SetXxxTableFields` helper function.

Registering table field definitions on a database instance lets `gdb` construct `SQL` without needing a live database connection, making it convenient to use `ToSQL` and `CatchSQL` to inspect generated `SQL`.

Generated `Table` file example:
```go
// =================================================================================
// This file is auto-generated by the GoFrame CLI tool. You may modify it as needed.
// =================================================================================

package table

import (
	"context"

	"github.com/gogf/gf/v2/database/gdb"
)

// User defines the fields of table "user" with their properties.
// This map is used internally by GoFrame ORM to understand table structure.
var User = map[string]*gdb.TableField{
	"id": {
		Index:   0,
		Name:    "id",
		Type:    "bigint",
		Null:    false,
		Key:     "PRI",
		Default: nil,
		Extra:   "auto_increment",
		Comment: "",
	},
	"tenant_id": {
		Index:   1,
		Name:    "tenant_id",
		Type:    "varchar(64)",
		Null:    false,
		Key:     "MUL",
		Default: nil,
		Extra:   "",
		Comment: "",
	},
	"username": {
		Index:   2,
		Name:    "username",
		Type:    "varchar(100)",
		Null:    false,
		Key:     "",
		Default: nil,
		Extra:   "",
		Comment: "",
	},
	"email": {
		Index:   3,
		Name:    "email",
		Type:    "varchar(150)",
		Null:    true,
		Key:     "",
		Default: nil,
		Extra:   "",
		Comment: "",
	},
	"created_at": {
		Index:   4,
		Name:    "created_at",
		Type:    "datetime(3)",
		Null:    false,
		Key:     "",
		Default: "CURRENT_TIMESTAMP(3)",
		Extra:   "DEFAULT_GENERATED",
		Comment: "",
	},
	"updated_at": {
		Index:   5,
		Name:    "updated_at",
		Type:    "datetime(3)",
		Null:    false,
		Key:     "",
		Default: "CURRENT_TIMESTAMP(3)",
		Extra:   "DEFAULT_GENERATED on update CURRENT_TIMESTAMP(3)",
		Comment: "",
	},
	"deleted_at": {
		Index:   6,
		Name:    "deleted_at",
		Type:    "datetime(3)",
		Null:    true,
		Key:     "MUL",
		Default: nil,
		Extra:   "",
		Comment: "",
	},
}

// SetUserTableFields registers the table fields definition to the database instance.
// db: database instance that implements gdb.DB interface.
// schema: optional schema/namespace name, especially for databases that support schemas.
func SetUserTableFields(ctx context.Context, db gdb.DB, schema ...string) error {
	return db.GetCore().SetTableFields(ctx, "user", User, schema...)
}
```

## Usage Example

Repository address: [https://github.com/gogf/focus-single](https://github.com/gogf/focus-single)

![](https://goframe.org/markdown/a02af38b70bb31224361565570e40789.png)

1. Files in the following `3` default directories (plus `/internal/table` when `genTable` is enabled) are generated by the `dao` command:

| Path | Description | Detailed Introduction |
| --- | --- | --- |
| `/internal/dao` | Data Access Object | Accesses the underlying data source in an object-oriented way based on the `ORM` component, typically used together with `entity` and `do`. Outer files in this directory can be extended by developers, while `dao/internal` is overwritten by the tool. |
| `/internal/model/do` | Data Transformation Model | Used for converting business models to data models; maintained by the tool and overwritten on every generation. Do not edit manually. Refer to:<br />- [Data and Business Models](https://goframe.org/en/docs/design/project-models)<br />- [Pain Points and Improvements In Business Project](https://goframe.org/en/docs/design/project-dao-improvement)<br />- [Utilizing Pointer Properties and Do Objects for Flexible Modification Interfaces](https://goframe.org/en/docs/core/gdb-practice-using-pointer-and-do-for-update-api) |
| `/internal/model/entity` | Data Model | Maintained by the tool and overwritten on every generation. Do not edit manually. |

2. Models in the `model` directory are divided into two categories: **Data Models** and **Business Models**.

**Data Models:** Automatically generated by the `CLI` tool in `model/entity`. Every database table has a corresponding one-to-one data model here; developers should not modify these files manually and instead regenerate them whenever database schemas change.

**Business Models:** Business-specific data structures defined as needed (such as `service` input/output structs and internal domain types), maintained manually by developers under the `model` directory.

3. Files in the `dao` directory are named after database tables, with one file and one `DAO` object per table. Operations on database tables adopt a standardized design requiring `ctx`, creating chainable ORM models via `Ctx` or `Transaction`.

![](https://goframe.org/markdown/f0da330685c6cfd82ba1c0254dfdbe39.png)

## Notes

### Database Driver Support

Database driver support in `gf gen dao` is as follows:

| Database Type | Support Mode | Notes |
| --- | --- | --- |
| `mysql` / `mariadb` / `tidb` | Built-in | Registered by `contrib/drivers/mysql/v2`; works out of the box |
| `pgsql` | Built-in | PostgreSQL driver; works out of the box |
| `mssql` | Built-in | SQL Server driver; works out of the box |
| `oracle` | Built-in | Pure `Go` driver (`go-ora`); requires no `CGO` or Oracle Instant Client |
| `sqlite` | Built-in | Pure `Go` driver (`modernc.org/sqlite`); requires no `CGO`/`gcc` on 64-bit platforms |
| `clickhouse` | Built-in | ClickHouse driver; works out of the box |
| `dm` (Dameng) | Build-tag opt-in (`v2.10.3+`) | Enabled via `-tags dm` with no source code edits; prebuilt GitHub Releases binaries do not include `-tags dm` |
| `gaussdb` / `oceanbase` / `sqlitecgo` | Manual import & rebuild | Requires adding the driver import in `cmd/gf/internal/cmd/cmd_gen_dao.go` and rebuilding locally |

- **Enabling Dameng (`dm`)**: No source modification is required—install the CLI directly with `-tags dm`:

```bash
go install -tags dm github.com/gogf/gf/cmd/gf/v2@latest
```

- **Enabling non-built-in drivers (`gaussdb`, `oceanbase`, `sqlitecgo`)**: Clone the `gf` repository, add an anonymous import for the desired driver package (e.g., `_ "github.com/gogf/gf/contrib/drivers/gaussdb/v2"`) in `cmd/gf/internal/cmd/cmd_gen_dao.go`, and rebuild/install `gf` (`sqlitecgo` is only needed for 32-bit platforms and requires `CGO_ENABLED=1` and `gcc`; for `oceanbase` in MySQL compatibility mode, you can also connect directly via the `mysql:` driver).

### About `bool` Type Corresponding to Database Table Fields

Since most databases do not have a native `bool` column type, we recommend using `bit(1)` to represent boolean fields rather than `tinyint(1)` or `int(1)`. Because `tinyint(1)`/`int(1)` spans `-127~127`, it is commonly used for status codes, whereas `bit(1)` spans `0/1` and maps cleanly to `false`/`true`.

For example, table fields:

![](https://goframe.org/markdown/50992d00a792555d2946d294975e9ec4.png)

Generated properties:

![](https://goframe.org/markdown/4bb766d64e607a33c1a6fbf20c742924.png)
