---
title: "数据表PB-gen pbentity"
url: "https://goframe.org/docs/cli/gen-pbentity"
markdown_url: "https://goframe.org/docs/cli/gen-pbentity.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "开发工具"
category: "开发工具 / 代码生成-gen"
published: "2024-10-21"
updated: "2026-12-18"
description: "GoFrame框架提供的数据表结构至Protobuf3文件的自动转换工具gf gen pbentity，通过读取数据库表结构生成对应的proto消息定义文件。支持通过hack/config.yaml中的gfcli.gen.pbentity节点管理多数据库配置，提供goPackage、tablesEx、shardingPattern、nameCase、jsonCase、typeMapping与fieldMapping等丰富选项，将数据库类型灵活映射为Protobuf3类型及proto import，适用于gRPC微服务架构下的数据实体定义同步维护。"
keywords: ["GoFrame", "GoFrame框架", "gf gen pbentity", "pbentity", "proto3", "Protobuf", "gRPC服务", "数据表生成", "实体对象", "goPackage", "nameCase", "jsonCase", "typeMapping", "fieldMapping", "shardingPattern", "tablesEx", "hack/config.yaml"]
---

# 数据表PB-gen pbentity

:::tip
该功能特性从 `v2.4` 版本开始提供。
:::
## 基本介绍

该命令用于读取配置的数据库，根据数据表结构生成对应的 `Protobuf3`（`.proto`）实体消息定义文件。

## 命令使用

```text
$ gf gen pbentity -h
USAGE
    gf gen pbentity [OPTION]

OPTION
    -p, --path                 directory path for generated files storing (default: "manifest/protobuf/pbentity")
    -k, --package              package path for all entity proto files
    -g, --goPackage            go package path for all entity proto files
    -l, --link                 database configuration, the same as the ORM configuration of GoFrame
    -t, --tables               generate models only for given tables, multiple table names separated with ','
    -x, --tablesEx             generate models excluding given tables, multiple table names separated with ','
    -f, --prefix               add specified prefix for all entity names and entity proto files
    -r, --removePrefix         remove specified prefix of the table, multiple prefix separated with ','
    -rf, --removeFieldPrefix   remove specified prefix of the field, multiple prefix separated with ','
    -n, --nameCase             case for message attribute names, default is "Camel":
                               | Case            | Example            |
                               |---------------- |--------------------|
                               | Camel           | AnyKindOfString    | default
                               | CamelLower      | anyKindOfString    |
                               | Snake           | any_kind_of_string |
                               | SnakeScreaming  | ANY_KIND_OF_STRING |
                               | SnakeFirstUpper | rgb_code_md5       |
                               | Kebab           | any-kind-of-string |
                               | KebabScreaming  | ANY-KIND-OF-STRING |
    -j, --jsonCase             case for message json tag, cases are the same as "nameCase".
                               set it to "none" to ignore json tag generating. (default: "none")
    -o, --option               extra protobuf options
    -sp, --shardingPattern     sharding pattern for table name, e.g. "users_?" will replace tables "users_001,users_002,..." to "users" pbentity
    -y, --typeMapping          custom local type mapping for generated struct attributes relevant to fields of table
    -fm, --fieldMapping        custom local type mapping for generated struct attributes relevant to specific fields of table
    -h, --help                 more information about this command

EXAMPLE
    gf gen pbentity
    gf gen pbentity -l "mysql:root:12345678@tcp(127.0.0.1:3306)/test"
    gf gen pbentity -p ./protocol/demos/entity -t user,user_detail,user_login
    gf gen pbentity -r user_ -k github.com/gogf/gf/example/protobuf
    gf gen pbentity -r user_
```

:::tip
如果使用框架推荐的项目工程脚手架，并且系统安装了 `make` 工具，也可以使用 `make pbentity` 快捷指令。
:::

## 配置示例

推荐使用配置文件替代命令行参数进行管理。配置节点名称为 `gfcli.gen.pbentity`，支持配置数组以同时针对多个数据库执行代码生成：

```yaml title="hack/config.yaml"
gfcli:
  gen:
    pbentity:
      - link:    "mysql:root:12345678@tcp(127.0.0.1:3306)/test"
        path:    "manifest/protobuf/pbentity"
        tables:  "order,products"
        package: "demos"
      - link:      "mysql:root:12345678@tcp(127.0.0.1:3306)/primary"
        path:      "manifest/protobuf/pbentity"
        prefix:    "primary_"
        tables:    "user, user_detail"
        tablesEx:  "user_tmp"
        package:   "demos"
        goPackage: "myproject/api/pbentity"
        option:    |
          option java_package  = "protobuf/demos";
          option php_namespace = "protobuf/demos";
        typeMapping:
          json:
            type:   google.protobuf.Value
            import: google/protobuf/struct.proto
          jsonb:
            type:   google.protobuf.Value
            import: google/protobuf/struct.proto
```

:::warning
请务必注意 YAML 配置层级：`pbentity` 是 `gfcli.gen` 下的配置节点（即 `gfcli.gen.pbentity`），其值可以是单个对象或对象数组（`- link: ...`）。请勿误写为 `gf.gen.pbentity` 或 `- pbentity:`，否则配置不会生效。
:::

## 参数说明

| 名称 | 默认值 | 含义 | 示例 |
| --- | --- | --- | --- |
| `gfcli.gen.pbentity` | - | 代码生成配置节点，支持单个配置对象或由多个配置项构成的数组，以便针对多个数据库分别设置不同的生成规则。 | - |
| `path` | `manifest/protobuf/pbentity` | 生成 `.proto` 文件的存储 **目录** 路径。 | `protobuf/pbentity` |
| `package` | 自动识别 `go.mod`（`<module>/api/pbentity`） | 生成 `.proto` 文件的包路径。`package` 语句会取该路径的最后一段（`basename`）；当未指定 `goPackage` 时，同时作为 `option go_package` 的值。 | `myproject/api/pbentity` |
| `goPackage` | 同 `package` | 指定生成的 `.proto` 文件中 `option go_package` 的值。为空时默认取 `package` 的值。 | `myproject/api/pbentity` |
| `link` | - | 数据库连接配置，格式与框架 `ORM` 一致（如 `mysql:user:pass@tcp(127.0.0.1:3306)/db`）。未指定时默认读取项目配置中的默认数据库组（`g.DB()`）。具体请参考 [ORM使用配置](https://goframe.org/docs/core/gdb-config)。 | `mysql:root:12345678@tcp(127.0.0.1:3306)/test` |
| `tables` | - | 指定当前数据库中需要生成代码的数据表，多个表名以 `,` 分隔。为空时生成数据库中的所有表。 | `user, user_detail` |
| `tablesEx` | - | `Tables Excluding`，指定需要排除代码生成的数据表，多个表名以 `,` 分隔。 | `tmp_log, test_table` |
| `prefix` | - | 为生成的实体消息名称与 `.proto` 文件名添加指定前缀，用于区分不同数据库或防止同名表覆盖。 | `order_`<br />`user_` |
| `removePrefix` | - | 移除数据表名称中的指定前缀，多个前缀以 `,` 分隔。 | `gf_` |
| `removeFieldPrefix` | - | 移除字段名称中的指定前缀，多个前缀以 `,` 分隔。 | `f_` |
| `nameCase` | `Camel` | 生成的 `message` 属性字段名称格式，可选值为：`Camel`、`CamelLower`、`Snake`、`SnakeScreaming`、`SnakeFirstUpper`、`Kebab`、`KebabScreaming`。 | `Snake` |
| `jsonCase` | `none` | 生成的 `message` 字段 `[json_name = "..."]` 标签命名格式，可选项与 `nameCase` 相同。默认值为 `none`（即默认不生成 `json_name` 选项）；如需生成可指定为 `CamelLower`、`Snake` 等格式。 | `CamelLower` |
| `option` | - | 额外的 `proto option` 配置内容（将直接追加在 `option go_package` 之后，因此无需在此重复写 `option go_package`）。 | `option java_package = "com.example";` |
| `shardingPattern` | - | **从版本 `v2.9` 开始支持**。分表合并规则（字符串数组），使用 `?` 作为通配符匹配分片后缀（例如 `users_?`），将多个结构相同的分片表（如 `users_001`、`users_002`）合并为单个实体文件 `users.proto`。 | `["users_?", "orders_?"]` |
| `typeMapping` | 见下文 | 自定义 `gdb.LocalType` 或数据库字段类型到 `Protobuf3` 数据类型及 `proto import` 的映射。 | 见下文 |
| `fieldMapping` | - | 自定义指定表字段（`表名.字段名`）到 `Protobuf3` 数据类型及 `proto import` 的细粒度映射，优先级高于 `typeMapping`。 | 见下文 |

### 参数：`typeMapping`

`typeMapping` 用于自定义字段类型到 `Protobuf3` 消息字段类型及 `proto import` 的映射。

匹配顺序如下：
1. 先将数据库字段类型转换为 `GoFrame ORM` 的本地类型（`gdb.LocalType`），并在 `typeMapping` 中按小写名称查找。
2. 若转换后的本地类型为空或 `string`，则会继续尝试使用格式化后的原始数据库类型名（如 `json`、`jsonb`、`decimal` 等，小写）在 `typeMapping` 中查找。
3. 若均未命中，则默认回退为 `string`。

内置默认 `typeMapping` 映射表如下：

| 本地类型键名 | 默认 `Protobuf3` 类型 | 默认 `proto import` |
| --- | --- | --- |
| `string` | `string` | - |
| `date` | `google.protobuf.Timestamp` | `google/protobuf/timestamp.proto` |
| `datetime` | `google.protobuf.Timestamp` | `google/protobuf/timestamp.proto` |
| `int` | `int32` | - |
| `uint` | `uint32` | - |
| `int64` | `int64` | - |
| `uint64` | `uint64` | - |
| `[]int` | `repeated int32` | - |
| `[]int64` | `repeated int64` | - |
| `[]uint64` | `repeated uint64` | - |
| `int64-bytes` | `repeated int64` | - |
| `uint64-bytes` | `repeated uint64` | - |
| `float32` | `float` | - |
| `float64` | `double` | - |
| `[]byte` | `bytes` | - |
| `bool` | `bool` | - |

开发者可以在 `hack/config.yaml` 中覆盖默认映射或补充新的数据库类型映射，并通过 `import` 引入标准或自定义 `.proto` 文件（注意这里是 `Protobuf` 类型与 `.proto` 文件路径，而非 `Go` 包名）。例如，将 `json`/`jsonb` 映射为 `google.protobuf.Value`：

```yaml
typeMapping:
  json:
    type:   google.protobuf.Value
    import: google/protobuf/struct.proto
  jsonb:
    type:   google.protobuf.Value
    import: google/protobuf/struct.proto
  decimal:
    type:   string
```

### 参数：`fieldMapping`

`fieldMapping` 提供字段级别的细粒度 `Protobuf3` 类型映射，配置键格式为 `表名.字段名`（如果配置了 `removeFieldPrefix`，则字段名为移除前缀后的名称），优先级高于 `typeMapping`。

配置示例：

```yaml
fieldMapping:
  users.extra:
    type:   google.protobuf.Struct
    import: google/protobuf/struct.proto
  paid_orders.amount:
    type:   double
```

示例中，`users`、`paid_orders` 为数据表名，`extra`、`amount` 为字段名；`type` 表示生成的 `.proto` 消息字段类型，`import`（可选）表示该类型所需的 `.proto` 依赖文件，工具会自动在文件头部生成对应的 `import "...";` 语句。

### 参数：`shardingPattern`

当数据库中存在按规则拆分的同构分片表（如 `users_001`、`users_002`、`users_003`）时，可通过 `shardingPattern` 将它们合并生成为单个 `users.proto` 文件，避免生成大量重复的实体定义：

```yaml title="hack/config.yaml"
gfcli:
  gen:
    pbentity:
      - link: "mysql:root:12345678@tcp(127.0.0.1:3306)/test"
        shardingPattern:
          - "users_?"
          - "orders_?"
```

### 生成文件示例

以下是 `gf gen pbentity` 生成的 `.proto` 文件示例：

```protobuf title="manifest/protobuf/pbentity/table_user.proto"
// ==========================================================================
// Code generated and maintained by GoFrame CLI tool. DO NOT EDIT.
// ==========================================================================

syntax = "proto3";

package pbentity;

option go_package = "myproject/api/pbentity";

import "google/protobuf/timestamp.proto";

message TableUser {
    uint32                    Id       = 1; // User ID
    string                    Passport = 2; // User Passport
    string                    Password = 3; // User Password
    string                    Nickname = 4; // User Nickname
    google.protobuf.Timestamp CreateAt = 5; // Created Time
    google.protobuf.Timestamp UpdateAt = 6; // Updated Time
}
```

## 与 `gen dao` 中的 `entity` 差别

### 相同之处

- 两者生成的内容都是 `entity` 数据实体，即从数据集合（数据库表）中生成对应的数据结构供程序方便使用，并且都是单向生成（只能从数据表生成实体代码），以保证数据结构与数据库同步。
- `gen dao` 生成的 `entity` 数据实体对象对于 `Golang` 语言来说是通用的，但目前主要为 `HTTP` 协议服务。在 `HTTP` 服务中，`gen dao` 中生成的 `entity` 虽然是在 `internal` 目录下，但最终也会作为 `HTTP API` 返回的一部分服务客户端。

### 不同之处

- 在 `gRPC` 服务中，`gen dao` 生成的 `entity` 数据结构无法直接提供给 `gRPC` 接口使用，因为 `gRPC` 的数据结构需要使用 `.proto` 文件来定义。因此，在 `gRPC` 服务中需要使用 `gen pbentity` 生成的 `pbentity` `.proto` 文件（随后通过 `gf gen pb` 编译为 `Go` 代码）。同时，在纯 `gRPC` 微服务开发中，`gen dao` 生成的 `entity` 通常不再直接对外暴露。
- 取名 `pbentity` 而不是 `entity`，是为了防止与 `gen dao` 中的 `entity` 含义产生冲突。
