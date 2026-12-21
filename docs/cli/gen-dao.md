---
title: "数据规范-gen dao"
url: "https://goframe.org/docs/cli/gen-dao"
markdown_url: "https://goframe.org/docs/cli/gen-dao.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "开发工具"
category: "开发工具 / 代码生成-gen"
published: "2024-10-21"
updated: "2026-12-21"
description: "GoFrame框架的gf gen dao命令用于根据数据库表结构自动生成dao数据访问对象、do数据转化模型、entity实体数据模型及可选的table字段定义Go代码文件。默认内置支持MySQL、MariaDB、TiDB、PostgreSQL、MSSQL、Oracle、SQLite与ClickHouse，支持通过-tags dm条件编译启用达梦驱动，并提供tables/tablesEx通配符、fileNameCase、typeMapping、fieldMapping、shardingPattern与genTable等完整能力。"
keywords: ["GoFrame", "GoFrame框架", "gf gen dao", "gen dao", "数据访问对象", "数据转化模型", "entity实体", "Go代码生成", "ORM配置", "fileNameCase", "shardingPattern", "typeMapping", "fieldMapping", "genTable", "数据库驱动", "达梦dm", "hack/config.yaml"]
---

# 数据规范-gen dao

`gen dao` 命令是 `CLI` 中最频繁使用、也是框架工程规范能否准确落地的关键命令。该命令用于生成 `dao`（数据访问对象）、`do`（数据转化模型）、`entity`（实体数据模型）以及可选的 `table`（表字段定义）的 `Go` 代码文件。由于该命令的参数、选项较多，推荐使用配置文件来管理生成规则。
:::tip
关于框架项目工程规范介绍请查看 [代码分层设计](https://goframe.org/docs/design/project-layer) 章节。
:::
## 使用方式

大部分场景下，进入项目根目录执行 `gf gen dao` 即可。以下为命令行帮助信息：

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
如果使用框架推荐的项目工程脚手架，并且系统安装了 `make` 工具，也可以使用 `make dao` 快捷指令。
:::
## 配置示例

文件配置示例：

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

    # sqlite 驱动已默认内置（纯 Go 实现，64 位系统无需 CGO/gcc），可直接配置使用
    - link: "sqlite::@file(./file.db)"
```

## 参数说明

| 名称 | 默认值 | 含义 | 示例 |
| --- | --- | --- | --- |
| `gfcli.gen.dao` | - | `dao` 代码生成配置项，支持单个配置对象或由多个配置项构成的数组，支持多个数据库同时生成。不同的数据库可以设置不同的生成规则，例如生成到不同的位置或目录。 | - |
| `link` | - | 数据库连接配置，分为两部分：第一部分表示数据库类型（如 `mysql`、`pgsql`、`sqlite`、`oracle` 等），第二部分为连接数据库的 `dsn` 信息。未传递 `link` 时，会自动回退读取项目配置文件中的 `database.<group>` 配置（`g.DB(group)`）。具体请参考 [ORM使用配置](https://goframe.org/docs/core/gdb-config) 章节。 | `mysql:root:12345678@tcp(127.0.0.1:3306)/test` |
| `path` | `internal` | 生成 `dao`、`table` 和 `model` 文件的存储 **目录** 地址。 | `./app` |
| `group` | `default` | 在数据库配置中的数据库分组名称。只能配置一个名称。数据库在配置文件中的分组名称往往确定之后便不再修改。 | `default`<br />`order`<br />`user` |
| `prefix` | - | 生成数据库对象及文件的前缀，以便区分不同数据库或者不同数据库中的相同表名，防止数据表同名覆盖。 | `order_`<br />`user_` |
| `removePrefix` | - | 删除数据表的指定前缀名称，多个前缀以 `,` 号分隔。 | `gf_` |
| `removeFieldPrefix` | - | 删除字段名称的指定前缀名称，多个前缀以 `,` 号分隔。**从版本 `v2.10.5` 开始**，移除字段前缀后，`do` 结构体与 `entity` 结构体均会自动保留 `orm:"原字段名"` 标签以保证字段映射准确，且 `fieldMapping` 按去前缀后的字段名进行匹配。 | `f_` |
| `tables` | - | 指定当前数据库中需要执行代码生成的数据表。如果为空，表示数据库的所有表都会生成。**从版本 `v2.10.0` 开始，支持通配符模式**，可以使用 `*` 和 `?` 通配符匹配多个表名，例如 `user_*` 匹配所有以 `user_` 开头的表，`user_*, order_*` 匹配多组表。 | `user, user_detail`<br />`user_*, order_*` |
| `tablesEx` | - | `Tables Excluding`，指定当前数据库中需要排除代码生成的数据表。**从版本 `v2.10.0` 开始，支持通配符模式**，可以使用 `*` 匹配任意数量字符（包括空字符），使用 `?` 匹配单个字符，例如 `temp_*` 排除所有以 `temp_` 开头的临时表，`test_?` 排除如 `test_1`、`test_a` 等单字符后缀的表。 | `product, order`<br />`temp_*, test_?` |
| `jsonCase` | `CamelLower` | 指定 `model` 中生成的数据实体对象中 `json` 标签名称规则，参数不区分大小写。参数可选为：`Camel`、`CamelLower`、`Snake`、`SnakeScreaming`、`SnakeFirstUpper`、`Kebab`、`KebabScreaming`。具体介绍请参考命令行帮助示例。 | `Snake` |
| `fileNameCase` | `Snake` | **从版本 `v2.10.1` 开始支持**（短参数 `-fc`）。指定生成的 `dao`/`table`/`do`/`entity` `.go` 文件名称格式，常用可选值为 `Snake`、`SnakeFirstUpper` 等（同样支持 `gstr.CaseType` 的其他命名风格）。 | `SnakeFirstUpper` |
| `stdTime` | `false` | 当数据表字段类型为时间类型时，代码生成的属性类型使用标准库的 `time.Time` 而不是框架的 `*gtime.Time` 类型。 | `true` |
| `withTime` | `false` | 为每个自动生成的代码文件增加生成时间注释。 | `true` |
| `gJsonSupport` | `false` | 当数据表字段类型为 `JSON` 类型时，代码生成的属性类型使用 `*gjson.Json` 类型。 | `true` |
| `overwriteDao` | `false` | 每次生成 `dao` 代码时是否重新生成覆盖 `dao/internal` 目录外层的文件。注意 `dao/internal` 目录外层的文件可能由开发者自定义扩展了功能，覆盖可能会产生风险。 | `true` |
| `importPrefix` | 通过 `go.mod` 自动检测 | 用于指定生成 `Go` 文件的 `import` 路径前缀。特别是针对于不是在项目根目录下使用 `gen dao` 命令，或者想要将代码文件生成到自定义的其他目录，这个时候配置该参数十分必要。 | `github.com/gogf/gf` |
| `descriptionTag` | `false` | 用于指定是否为数据模型结构体属性增加 `description` 标签，内容为对应的数据表字段注释。 | `true` |
| `noJsonTag` | `false` | 生成的数据模型中，字段不带有 `json` 标签。 | `true` |
| `noModelComment` | `false` | 用于指定是否关闭数据模型结构体属性的注释自动生成，内容为数据表对应字段的注释。 | `true` |
| `clear` | `false` | 自动删除数据库中不存在对应数据表的本地 `dao/do/entity/table` 代码文件。请谨慎使用该参数！ | `true` |
| `daoPath` | `dao` | 代码生成的 `DAO` 文件存放目录（相对于 `path`）。 | `dao` |
| `doPath` | `model/do` | 代码生成的 `DO` 文件存放目录（相对于 `path`）。 | `model/do` |
| `entityPath` | `model/entity` | 代码生成的 `Entity` 文件存放目录（相对于 `path`）。 | `model/entity` |
| `tablePath` | `table` | 代码生成的 `Table` 文件存放目录（相对于 `path`）。 | `table` |
| `tplDaoIndexPath` | - | 自定义 `DAO Index` 代码生成模板文件路径，使用该参数请参考源码。 | - |
| `tplDaoInternalPath` | - | 自定义 `DAO Internal` 代码生成模板文件路径，使用该参数请参考源码。 | - |
| `tplDaoDoPath` | - | 自定义 `DO` 代码生成模板文件路径，使用该参数请参考源码。 | - |
| `tplDaoEntityPath` | - | 自定义 `Entity` 代码生成模板文件路径，使用该参数请参考源码。 | - |
| `tplDaoTablePath` | - | 自定义 `Table` 代码生成模板文件路径，使用该参数请参考源码。 | - |
| `typeMapping` | 见下文 | **从版本 `v2.5` 开始支持**。用于自定义数据表字段类型到生成的 `Go` 文件中对应属性类型的映射。 | 见下文 |
| `fieldMapping` | - | **从版本 `v2.8` 开始支持**。用于自定义数据表具体字段到生成的 `Go` 文件中对应属性类型的映射。 | 见下文 |
| `shardingPattern` | - | **从版本 `v2.9` 开始支持**。用于自定义数据表分表规则。 | 见下文 |
| `genTable` | `false` | **从版本 `v2.9.5` 开始支持**。用于控制是否生成数据库表字段定义文件。每个表会生成一个对应的 `Go` 文件，包含该表所有字段的详细定义（字段名、类型、索引、是否为空等），并提供 `SetXxxTableFields` 函数将表字段定义注册到数据库实例中。 | `true` |

### 参数：`tables`

参数 `tables` 用于指定需要生成代码的数据表。**从版本 `v2.10.0` 开始，支持通配符模式**，可以使用通配符来匹配多个表名，简化配置。

#### 通配符支持

支持的通配符：
- `*`：匹配任意数量的字符（包括空字符）
- `?`：匹配单个字符

#### 使用场景

当数据库中存在大量具有相同前缀或模式的表时，使用通配符可以避免逐一列举表名，简化配置并提高维护效率。例如：
- 用户相关表：`user_info`、`user_profile`、`user_settings` 等
- 订单相关表：`order_main`、`order_detail`、`order_log` 等
- 产品相关表：`product_category`、`product_item`、`product_stock` 等

#### 配置示例

**单个通配符模式：**
```yaml
gfcli:
  gen:
    dao:
    - link: "mysql:root:12345678@tcp(127.0.0.1:3306)/test"
      tables: "user_*"  # 匹配所有以 'user_' 开头的表
```

**多个通配符模式：**
```yaml
gfcli:
  gen:
    dao:
    - link: "mysql:root:12345678@tcp(127.0.0.1:3306)/test"
      tables: "user_*, order_*, product_*"  # 匹配多组表
```

**混合使用：**
```yaml
gfcli:
  gen:
    dao:
    - link: "mysql:root:12345678@tcp(127.0.0.1:3306)/test"
      tables: "user_*, order_main, product_?"  # 混合使用通配符和精确表名
```

#### 通配符示例

假设数据库中有以下表：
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

不同通配符配置的匹配结果：

| 配置 | 匹配的表 |
| --- | --- |
| `user_*` | `user_info`, `user_profile`, `user_settings` |
| `order_*` | `order_main`, `order_detail` |
| `product_?` | `product_a`, `product_b` |
| `user_*, order_*` | `user_info`, `user_profile`, `user_settings`, `order_main`, `order_detail` |
| `*_log` | `admin_log` |

#### 注意事项

1. **版本要求**：通配符模式支持需要 `GoFrame CLI` 版本 `>= v2.10.0`。
2. **区别于分表**：通配符模式与 `shardingPattern` 参数不同。通配符用于选择需要生成代码的表，每个匹配的表都会生成独立的 `DAO` 文件；而 `shardingPattern` 用于将多个分片表识别为一个逻辑表，只生成一个 `DAO` 文件。
3. **优先级**：如果同时配置了 `tables` 和 `tablesEx`，会先匹配 `tables` 的通配符，然后排除 `tablesEx` 指定的表。
4. **性能考虑**：通配符模式会扫描数据库中的所有表进行匹配，如果数据库表数量非常多，建议使用更具体的模式以提高性能。

### 参数：`fileNameCase`

参数 `fileNameCase`（短参数 `-fc`）**从版本 `v2.10.1` 开始支持**，用于控制生成的 `dao`、`table`、`do`、`entity` 源码文件名的命名转换风格，默认值为 `Snake`。

当表名中包含数字与字母混合的缩写词（如 `sys_i18n_message`）时，默认的 `Snake` 转换会在数字边界插入下划线，而使用 `SnakeFirstUpper` 可保留原有词段结构：

| 数据表名 | `fileNameCase: "Snake"`（默认） | `fileNameCase: "SnakeFirstUpper"` |
| --- | --- | --- |
| `sys_i18n_message` | `sys_i_18_n_message.go` | `sys_i18n_message.go` |
| `SYS_I18N_MESSAGE` | `sys_i_18_n_message.go` | `sys_i18n_message.go` |
| `user_test` | `user_test_table.go` | `user_test_table.go` |

:::info
对于全大写表名（常见于 `Oracle`、`DM` 等数据库），工具会先将其转为小写后再应用命名转换；对于以 `_test` 结尾的表名，工具会自动追加 `_table` 后缀，避免生成的 `.go` 文件被 `Go` 编译器误识别为单元测试文件。
:::

### 参数：`typeMapping`

参数 `typeMapping` 支持配置数据库字段类型对应的 `Go` 数据类型，内置默认值为：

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

该配置支持通过 `import` 配置项引入第三方包，例如：

```yaml
decimal:
  type:   decimal.Decimal
  import: github.com/shopspring/decimal
```

:::info
1. 当 `typeMapping` 或 `fieldMapping` 中配置了 `import`（包括内置默认的 `uuid` -> `github.com/google/uuid`），且当前项目 `go.mod` 尚未引入该依赖包时，`gf gen dao` 会在代码生成过程中自动执行 `go get <import>` 拉取缺失依赖。
2. 自 `v2.10.7` 起，`typeMapping` 中配置的 `import` 会同步自动写入生成的 `DO` 文件，确保自定义字段类型在 `DO` 与 `Entity` 中均能正常编译。
:::

### 参数：`fieldMapping`

参数 `fieldMapping` 提供细粒度的字段类型映射配置，支持配置指定数据库字段生成的 `Go` 数据类型。除了配置名称格式为 `表名.字段名` 外，配置内容与 `typeMapping` 一致。配置示例：

```yaml
paid_orders.amount:
  type:   decimal.Decimal
  import: github.com/shopspring/decimal
```

示例中，`paid_orders` 为表名称，`amount` 为字段名称，`type` 表示生成的 `Go` 代码中对应的数据类型名称，`import` 表示生成的代码中需要引入的第三方包。

:::tip
如果同时配置了 `removeFieldPrefix` 移除字段前缀，那么：
1. `fieldMapping` 中的字段名需使用**去除前缀后的字段名**（例如原始列名为 `f_amount`、`removeFieldPrefix: "f_"` 时，配置键应为 `paid_orders.amount`）。
2. 自 `v2.10.5` 起，不仅 `entity` 结构体，连同 `do` 结构体中去除了前缀的字段也会自动保留 `orm:"原字段名"` 标签，确保 `ORM` 读写仍正确对应底层数据表列名。
:::

### 参数：`shardingPattern`

参数 `shardingPattern` 用于配置分库分表规则。该参数在 `v2.9` 版本中新增，用于识别和处理分片表（`Sharding Tables`）。分片表是指按照某种规则拆分的多个具有相同结构的数据表，例如按照时间分片的 `orders_202301`、`orders_202302` 等表，或者按照用户 ID 分片的 `users_0001`、`users_0002` 等表。

#### 参数说明

- 类型：字符串数组
- 格式：使用 `?` 作为通配符来匹配表名中的分片部分
- 作用：将多个匹配同一模式的表识别为同一个逻辑表，并生成支持分片的 `DAO` 代码

#### 工作原理

当使用 `shardingPattern` 参数时，`gen dao` 命令会：

1. 将所有分片模式按模式长度**降序**排列（自 `v2.10.0` 起），确保更具体的长模式优先匹配
2. 根据模式匹配数据库中的表名，将匹配同一模式的多个表识别为同一个逻辑表
3. 移除表名中的分片标识符部分
4. 为该逻辑表生成支持分片的 `DAO` 代码

#### 参数示例

假设数据库中有以下表：

```text
users_0001
users_0002
users_0003
products
```

使用以下 `shardingPattern` 配置：

```yaml title="hack/config.yaml"
gfcli:
  gen:
    dao:
      - link: "mysql:root:12345678@tcp(127.0.0.1:3306)/test"
        shardingPattern:
          - "users_?"
```

生成的结果将包含：

1. 一个名为 `users.go` 的 `DAO` 文件，而不是为每个分片表生成单独的 `DAO` 文件
2. 该 `DAO` 文件中会包含分片配置代码，自动处理对不同分片表的操作
3. 产品表会正常生成 `products.go` 的 `DAO` 文件

生成的 `DAO` 文件示例：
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
其中，您需要自行填充 `DAO` 文件中 `usersShardingHandler` 函数里 `Sharding` 的分表规则（`Rule`），也可以按需设定分库规则（`Schema`）。如果生成了分表 `DAO` 文件但未设置分表规则，直接调用 `DAO` 对象将会报错。

#### 多个分片模式

可以同时指定多个分片模式的配置示例：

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

这将同时处理 `users_`、`users_order_` 与 `orders_` 前缀的分片表，分别生成 `users.go`、`users_order.go` 和 `orders.go` 的 `DAO` 文件。自 `v2.10.0` 起，工具会自动按模式长度降序匹配重叠规则，因此像 `users_order_0001` 会优先命中更具体的 `users_order_?`，不会被较短的 `users_?` 误匹配。

#### 注意事项

1. 分片表必须具有相同的表结构。
2. 分片标识符可以是数字、日期或其他格式，只要能用 `?` 通配符匹配即可。
3. 生成的 `DAO` 代码仅在首次生成（或开启 `overwriteDao`）时写入 `dao` 入口文件，后续新增分片表时可重新执行 `gf gen dao` 保持模型同步。
4. 您需要在生成的 `DAO` 文件的 `xxxShardingHandler` 函数中指定分表规则，具体请参考章节：[ORM分库分表-分表特性](https://goframe.org/docs/core/gdb-sharding-table)。

### 参数：`genTable`

参数 `genTable` 用于控制是否生成数据库表字段定义文件。该参数在 `v2.9.5` 版本中新增，每个表会生成一个对应的 `Go` 文件，文件中包含了该表所有字段的详细定义，如字段名、类型、索引、是否为空等信息。这些生成的文件主要用于 `gdb` 内部理解表结构，其中包含一个 `SetXxxTableFields` 函数。

向数据库实例中注册表字段信息可以让 `gdb` 构建 `SQL` 不再依赖于实体数据库连接，方便用户使用 `ToSQL` 和 `CatchSQL` 直接获取最终 `SQL`。

生成 `Table` 文件示例：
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

## 使用示例

仓库地址：[https://github.com/gogf/focus-single](https://github.com/gogf/focus-single)

![](https://goframe.org/markdown/a02af38b70bb31224361565570e40789.png)

1、以下 `3` 个默认目录（开启 `genTable` 时还包括 `/internal/table`）的文件由 `dao` 命令生成：

| 路径 | 说明 | 详细介绍 |
| --- | --- | --- |
| `/internal/dao` | 数据操作对象 | 通过对象方式访问底层数据源，底层基于 `ORM` 组件实现。往往需要结合 `entity` 和 `do` 共同使用。该目录下的外层文件开发者可扩展修改，`dao/internal` 由工具覆盖维护。 |
| `/internal/model/do` | 数据转换模型 | 数据转换模型用于业务模型到数据模型的转换，由工具维护，用户不能修改。工具每次生成代码文件将会覆盖该目录。关于 `do` 文件的介绍请参考：<br />- [数据模型与业务模型](https://goframe.org/docs/design/project-models)<br />- [DAO-工程痛点及改进](https://goframe.org/docs/design/project-dao-improvement)<br />- [利用指针属性和do对象实现灵活的修改接口](https://goframe.org/docs/core/gdb-practice-using-pointer-and-do-for-update-api) |
| `/internal/model/entity` | 数据模型 | 数据模型由工具维护，用户不能修改。工具每次生成代码文件将会覆盖该目录。 |

2、`model` 中的模型分为两类：**数据模型** 和 **业务模型**。

**数据模型：** 通过 `CLI` 工具自动生成 `model/entity` 目录文件，数据库的数据表都会生成到该目录下，这个目录下的文件对应的模型为数据模型。数据模型即与数据表一一对应的数据结构，开发者往往不需要去修改并且也不应该去修改，数据模型只有在数据表结构变更时通过 `CLI` 工具自动更新。数据模型由 `CLI` 工具生成及统一维护。

**业务模型：** 业务模型即是与业务相关的数据结构，按需定义，例如 `service` 的输入输出数据结构定义、内部的一些数据结构定义等。业务模型由开发者根据业务需要自行定义维护，定义到 `model` 目录下。

3、`dao` 中的文件按照数据表名称进行命名，一个数据表一个文件及其一个对应的 `DAO` 对象。操作数据表即是通过 `DAO` 对象以及相关操作方法实现。`dao` 操作采用规范化设计，必须传递 `ctx` 参数，并在生成的代码中必须通过 `Ctx` 或者 `Transaction` 方法创建对象来链式操作数据表。

![](https://goframe.org/markdown/f0da330685c6cfd82ba1c0254dfdbe39.png)

## 注意事项

### 数据库驱动支持说明

`gf gen dao` 对各数据库驱动的支持情况如下：

| 数据库类型 | 支持方式 | 说明 |
| --- | --- | --- |
| `mysql` / `mariadb` / `tidb` | 默认内置 | 由 `contrib/drivers/mysql/v2` 统一注册，开箱即用 |
| `pgsql` | 默认内置 | PostgreSQL 驱动，开箱即用 |
| `mssql` | 默认内置 | SQL Server 驱动，开箱即用 |
| `oracle` | 默认内置 | 基于纯 `Go` 的 `go-ora` 实现，无需 `CGO` 或 Oracle 客户端，开箱即用 |
| `sqlite` | 默认内置 | 基于纯 `Go` 的 `modernc.org/sqlite` 实现，64 位系统无需 `CGO`/`gcc`，开箱即用 |
| `clickhouse` | 默认内置 | ClickHouse 驱动，开箱即用 |
| `dm`（达梦） | 条件编译启用（`v2.10.3+`） | 通过构建标签 `-tags dm` 启用，无需修改源码；GitHub Releases 预编译二进制默认未启用 |
| `gaussdb` / `oceanbase` / `sqlitecgo` | 手动引入重编译 | 需在 `cmd/gf/internal/cmd/cmd_gen_dao.go` 中引入对应驱动包后本地编译 |

- **启用达梦（`dm`）驱动**：无需修改任何源码，直接使用 `-tags dm` 通过 `go install` 安装即可：

```bash
go install -tags dm github.com/gogf/gf/cmd/gf/v2@latest
```

- **启用未内置驱动（`gaussdb`、`oceanbase`、`sqlitecgo`）**：克隆 `gf` 仓库后，在 `cmd/gf/internal/cmd/cmd_gen_dao.go` 中匿名引入对应驱动包（如 `_ "github.com/gogf/gf/contrib/drivers/gaussdb/v2"`）并重新编译安装 `gf` CLI（其中 `sqlitecgo` 仅面向 32 位系统且需要 `CGO_ENABLED=1` 与 `gcc`；使用 `oceanbase` 的 MySQL 兼容模式时也可直接通过 `mysql:` 协议连接）。

### 关于 `bool` 类型对应的数据表字段

由于大部分数据库类型都没有原生的 `bool` 类型字段，我们推荐使用 `bit(1)` 来表示字段的 `bool` 类型，而非 `tinyint(1)` 或者 `int(1)`。因为 `tinyint(1)/int(1)` 字段类型表示的范围是 `-127~127`，通常可能会被用作状态字段类型；而 `bit(1)` 的类型范围为 `0/1`，可以很好地表示 `bool` 类型的两个值 `false/true`。

例如，表字段：

![](https://goframe.org/markdown/50992d00a792555d2946d294975e9ec4.png)

生成的属性：

![](https://goframe.org/markdown/4bb766d64e607a33c1a6fbf20c742924.png)
