---
title: "DB Table To Protobuf"
url: "https://goframe.org/en/docs/cli/gen-pbentity"
markdown_url: "https://goframe.org/en/docs/cli/gen-pbentity.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Development Tools"
category: "Development Tools / 代码生成-gen"
published: "2024-11-24"
updated: "2026-12-18"
description: "Automatically convert database table schemas into Protobuf3 (.proto) message definition files using GoFrame CLI's gf gen pbentity command. Supports multi-database configuration under gfcli.gen.pbentity in hack/config.yaml, customizable goPackage, tablesEx, shardingPattern, nameCase, jsonCase, and Protobuf3 typeMapping/fieldMapping with proto imports, making it ideal for keeping gRPC microservice data entities synchronized with database tables."
keywords: ["GoFrame", "GoFrame Framework", "gf gen pbentity", "pbentity", "proto3", "Protobuf", "gRPC Service", "Database Table Generation", "Entity Object", "goPackage", "nameCase", "jsonCase", "typeMapping", "fieldMapping", "shardingPattern", "tablesEx", "hack/config.yaml"]
---

# DB Table To Protobuf

:::tip
This feature is available starting from version `v2.4`.
:::
## Introduction

This command reads the configured database and generates the corresponding `Protobuf3` (`.proto`) entity message definition files based on the database table schemas.

## Command Usage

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
If you are using the framework's recommended project scaffold and have the `make` tool installed, you can also use the `make pbentity` shortcut command.
:::

## Configuration Example

It is recommended to manage generation rules via a configuration file instead of command-line flags. The configuration node is `gfcli.gen.pbentity`, which supports an array of configurations for generating entities from multiple databases:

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
Pay close attention to the YAML hierarchy: `pbentity` is a key under `gfcli.gen` (i.e., `gfcli.gen.pbentity`), and its value can be either a single object or a YAML list of objects (`- link: ...`). Do NOT write `gf.gen.pbentity` or `- pbentity:`, otherwise the configuration will not take effect.
:::

## Parameter Description

| Name | Default Value | Description | Example |
| --- | --- | --- | --- |
| `gfcli.gen.pbentity` | - | Configuration node for `pbentity` generation. Supports either a single object or an array of objects to apply different generation rules across multiple databases. | - |
| `path` | `manifest/protobuf/pbentity` | Output **directory** path for generated `.proto` files. | `protobuf/pbentity` |
| `package` | Auto-detected from `go.mod` (`<module>/api/pbentity`) | Package path for generated `.proto` files. The `package` declaration uses its last path segment (`basename`), and if `goPackage` is empty, it is also used as the value of `option go_package`. | `myproject/api/pbentity` |
| `goPackage` | Same as `package` | Sets the `option go_package` value in generated `.proto` files. Defaults to the `package` value when omitted. | `myproject/api/pbentity` |
| `link` | - | Database connection string in the same format as GoFrame `ORM` (e.g., `mysql:user:pass@tcp(127.0.0.1:3306)/db`). When omitted, falls back to the project's default database configuration (`g.DB()`). Refer to [ORM - Configuration](https://goframe.org/en/docs/core/gdb-config). | `mysql:root:12345678@tcp(127.0.0.1:3306)/test` |
| `tables` | - | Specific database tables to generate code for, separated by `,`. If empty, all tables in the database are generated. | `user, user_detail` |
| `tablesEx` | - | `Tables Excluding`: specific database tables to exclude from generation, separated by `,`. | `tmp_log, test_table` |
| `prefix` | - | Adds a specified prefix to all generated message names and `.proto` file names to distinguish tables across databases or avoid naming conflicts. | `order_`<br />`user_` |
| `removePrefix` | - | Removes specified prefixes from table names. Multiple prefixes are separated by `,`. | `gf_` |
| `removeFieldPrefix` | - | Removes specified prefixes from column names. Multiple prefixes are separated by `,`. | `f_` |
| `nameCase` | `Camel` | Naming case for generated `message` fields. Supported values: `Camel`, `CamelLower`, `Snake`, `SnakeScreaming`, `SnakeFirstUpper`, `Kebab`, `KebabScreaming`. | `Snake` |
| `jsonCase` | `none` | Naming case for `[json_name = "..."]` field options in generated `message` definitions, using the same options as `nameCase`. Defaults to `none` (no `json_name` option is generated); set it to `CamelLower`, `Snake`, etc., to emit `json_name` options. | `CamelLower` |
| `option` | - | Additional `proto option` lines appended immediately after `option go_package` (do not duplicate `option go_package` here). | `option java_package = "com.example";` |
| `shardingPattern` | - | **Supported since `v2.9`**. String array of sharding patterns using `?` as a wildcard (e.g., `users_?`), merging identically structured sharded tables (such as `users_001`, `users_002`) into a single `users.proto` file. | `["users_?", "orders_?"]` |
| `typeMapping` | See below | Custom mapping from `gdb.LocalType` or database column types to `Protobuf3` types and optional `.proto` imports. | See below |
| `fieldMapping` | - | Fine-grained mapping from specific columns (`table_name.field_name`) to `Protobuf3` types and optional `.proto` imports; takes precedence over `typeMapping`. | See below |

### Parameter: `typeMapping`

`typeMapping` customizes how database column types map to `Protobuf3` message field types and `.proto` import paths.

Resolution order:
1. First, the database column type is converted to GoFrame ORM's local type (`gdb.LocalType`) and looked up in `typeMapping` (lowercased).
2. If the local type is empty or `string`, the generator also looks up the lowercased formatted database column type name (such as `json`, `jsonb`, `decimal`, etc.) in `typeMapping`.
3. If neither matches, the field falls back to `string`.

Built-in default `typeMapping` entries:

| Local Type Key | Default `Protobuf3` Type | Default `proto import` |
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

You can override defaults or add custom database type mappings in `hack/config.yaml`, optionally specifying a `.proto` file path in `import` (note that these are `Protobuf3` types and `.proto` import paths, NOT Go package paths). For example, mapping `json`/`jsonb` to `google.protobuf.Value`:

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

### Parameter: `fieldMapping`

`fieldMapping` provides column-level `Protobuf3` type mapping using the key format `table_name.field_name` (if `removeFieldPrefix` is configured, use the field name after prefix removal). It takes precedence over `typeMapping`.

Example configuration:

```yaml
fieldMapping:
  users.extra:
    type:   google.protobuf.Struct
    import: google/protobuf/struct.proto
  paid_orders.amount:
    type:   double
```

In this example, `users` and `paid_orders` are table names, `extra` and `amount` are column names, `type` specifies the `Protobuf3` field type, and `import` (optional) specifies the `.proto` file to import—the generator automatically emits the corresponding `import "...";` line at the top of the file.

### Parameter: `shardingPattern`

When a database contains identically structured sharded tables (e.g., `users_001`, `users_002`, `users_003`), you can configure `shardingPattern` to merge them into a single `users.proto` entity definition instead of generating duplicate files:

```yaml title="hack/config.yaml"
gfcli:
  gen:
    pbentity:
      - link: "mysql:root:12345678@tcp(127.0.0.1:3306)/test"
        shardingPattern:
          - "users_?"
          - "orders_?"
```

### Generated File Example

Below is an example `.proto` file generated by `gf gen pbentity`:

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

## Differences from `gen dao`'s `entity`

### Similarities

- Both generate `entity` data structures from database tables for convenient use in application code, and both follow one-way generation (from database schema to code) to keep entity definitions synchronized with the database.
- The `entity` structs generated by `gen dao` are standard `Go` structs primarily used in `HTTP` services. Even though they reside under `internal`, they are frequently embedded into `HTTP API` response structures.

### Differences

- In `gRPC` services, Go `entity` structs generated by `gen dao` cannot be directly used in `gRPC` service definitions because `gRPC` contracts must be declared in `.proto` files. Therefore, `gRPC` microservices use `gen pbentity` to generate `.proto` entity definitions (and then compile them with `gf gen pb`), whereas `gen dao`'s `entity` structs are typically not exposed directly.
- Naming it `pbentity` instead of `entity` avoids conceptual and naming ambiguity with `gen dao`'s `entity`.
