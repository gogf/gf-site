---
slug: '/docs/cli/gen-tpl'
title: 'Template Generating'
sidebar_position: 6
hide_title: true
date: "2026-12-22"
last_update:
  date: "2026-12-22"
keywords: [GoFrame, GoFrame Framework, gf gen tpl, gf gen tpl init, Template Generation, Custom Templates, Code Generation, Database Table Metadata, gdb, Template Engine, Field Mapping, Type Mapping, Custom Tags, fileNameCase, fileNamePattern, template file name, jsonOmitempty, withOrmTag, CRUD, hack/config.yaml]
description: 'GoFrame CLI command gf gen tpl generates Go source files in batches from database table metadata and user-defined *.tpl templates. It supports recursive template scanning, table filtering, type and field mappings, custom struct tags, omitempty controls, ORM tag switching, fileNameCase/fileNamePattern output file naming, template file name expressions for custom suffixes, and gf gen tpl init to initialize built-in base and CRUD templates.'
---

## Introduction

The `gf gen tpl` command reads database table metadata and user-defined `*.tpl` templates to render and generate `Go` code files for each table. Unlike `gf gen dao`, which generates fixed `dao`, `do`, and `entity` structures, `gf gen tpl` places no restrictions on generated content or directory layout. You can write templates following your own project conventions to generate controllers, service interfaces, `CRUD` implementations, or any other table-based code.

`gf gen tpl` recursively scans all `*.tpl` files under `tplPath`, preserves the template directory structure as the output directory structure, and injects table metadata, field metadata, and tag-building options into templates. After generation, the tool automatically formats the output directory with `gofmt`.

### Generation Flow

1. Read the database configuration through `link` or `group` and fetch table and field metadata for the target tables.
2. Filter tables by `tables`, `tablesEx`, and `tableNamePattern`.
3. Resolve the `Go` type, import path, naming conversions, and custom tags of each field.
4. Iterate over every table and template file, render template content, and save output files under the corresponding relative template directory.

## Command Usage

```text
$ gf gen tpl -h
USAGE
    gf gen tpl [OPTION]

COMMAND
    init    initialize built-in template files

OPTION
    -p, --path                 directory path for generated files (default: "./output")
    -tp, --tplPath             directory path for template files
    -l, --link                 database configuration, the same as the ORM configuration of GoFrame
    -t, --tables               generate models only for given tables, multiple table names separated with ','
    -x, --tablesEx             generate models excluding given tables, multiple table names separated with ','
    -g, --group                specifying the configuration group name of database for generated ORM instance,
                               it's not necessary and the default value is "default" (default: "default")
    -f, --prefix               add prefix for all table of specified link/database tables
    -r, --removePrefix         remove specified prefix of the table, multiple prefix separated with ','
    -rf, --removeFieldPrefix   remove specified prefix of the field, multiple prefix separated with ','
    -j, --jsonCase             generated json tag case for model struct, cases are as follows:
                               | Case            | Example            |
                               |---------------- |--------------------|
                               | Camel           | AnyKindOfString    |
                               | CamelLower      | anyKindOfString    | default
                               | Snake           | any_kind_of_string |
                               | SnakeScreaming  | ANY_KIND_OF_STRING |
                               | SnakeFirstUpper | rgb_code_md5       |
                               | Kebab           | any-kind-of-string |
                               | KebabScreaming  | ANY-KIND-OF-STRING | (default: "CamelLower")
    -i, --importPrefix         custom import prefix for generated go files
    -tn, --tableNamePattern    regular expression pattern for filtering table names
    -s, --stdTime              use time.Time from stdlib instead of gtime.Time for generated time/date fields of tables
    -w, --withTime             add created time for auto produced go files
    -n, --gJsonSupport         use gJsonSupport to use *gjson.Json instead of string for generated json fields of tables
    -v, --overwriteDao         overwrite all dao files both inside/outside internal folder
    -c, --descriptionTag       add comment to description tag for each field
    -k, --noJsonTag            no json tag will be added for each field
    -m, --noModelComment       no model comment will be added for each field
    -a, --clear                delete all generated go files that do not exist in database
    -jo, --jsonOmitempty       add omitempty to all json tags
    -ja, --jsonOmitemptyAuto   automatically add omitempty to json tags for nullable fields
    -wo, --withOrmTag          add orm tag for entity fields (default: "true")
    -fc, --fileNameCase        generated file name case for table, cases are as follows:
                               | Case            | Example            |
                               |---------------- |--------------------|
                               | Camel           | AnyKindOfString    |
                               | CamelLower      | anyKindOfString    |
                               | Snake           | any_kind_of_string |
                               | SnakeScreaming  | ANY_KIND_OF_STRING |
                               | SnakeFirstUpper | RGB_CODE_MD5       |
                               | Kebab           | any-kind-of-string |
                               | KebabScreaming  | ANY-KIND-OF-STRING |
                               By default, the table output name is used unchanged.
    -fp, --fileNamePattern     custom output file name pattern rendered as a Go template, e.g. "{{.table.OutputName}}_{{.tpl.Name}}.go".
                               It takes precedence over Go template expressions in template file names like "{{.table.OutputName}}.gen.tpl".
                               The ".go" suffix is appended automatically when omitted.
                               Available template data: table, tables, tagInput and tpl (fields: Name, FileName,
                               RelativePath).
    -y, --typeMapping          custom local type mapping for generated struct attributes relevant to fields of table
    -fm, --fieldMapping        custom local type mapping for generated struct attributes relevant to specific fields of
                               table
    -h, --help                 more information about this command

EXAMPLE
    gf gen tpl
    gf gen tpl -l "mysql:root:12345678@tcp(127.0.0.1:3306)/test"
    gf gen tpl -p ./model -g user-center -t user,user_detail,user_login
    gf gen tpl -r user_
    gf gen tpl -fc CamelLower
    gf gen tpl -fp "{{.table.OutputName}}_{{.tpl.Name}}.go"
    gf gen tpl init

CONFIGURATION SUPPORT
    Options are also supported by configuration file.
    It's suggested using configuration file instead of command line arguments making producing.
    The configuration node name is "gfcli.gen.tpl", which also supports multiple databases, for example(config.yaml):
    gfcli:
      gen:
        tpl:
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
              tags:
                json: "field_name,omitempty"
                validate: "required"

TEMPLATE FILE NAMING
    A template file name may itself be a Go template expression, for example
    "{{.table.OutputName}}.gen.tpl" generates "table_user.gen.go", while ordinary
    template names keep the default "<output table name>.go" naming.
    fileNamePattern takes precedence over template file name expressions.
```

## Configuration

It is recommended to manage template generation rules under the `gfcli.gen.tpl` node in your project's `hack/config.yaml`. Multiple database configurations are supported.

### Configuration File Example

```yaml title="hack/config.yaml"
gfcli:
  gen:
    tpl:
      link: "mysql:root:12345678@tcp(127.0.0.1:3306)/test"
      path: "./internal"
      tplPath: "./templates"
      importPrefix: "github.com/example/project/internal"
      tables: "table_user,table_order"
      jsonCase: "CamelLower"
      fileNamePattern: "{{.table.OutputName}}_{{.tpl.Name}}.gen.go"
      descriptionTag: true
      jsonOmitemptyAuto: true
      withOrmTag: true
      typeMapping:
        decimal:
          type: decimal.Decimal
          import: github.com/shopspring/decimal
      fieldMapping:
        table_user.password:
          tags:
            json: "-"
            validate: "required,min=8"
        table_user.email:
          type: string
          tags:
            json: "email,omitempty"
            binding: "required,email"
```

### Parameter Description

| Name | Default | Description | Example |
| --- | --- | --- | --- |
| `gfcli.gen.tpl` | - | Template generation configuration node. Supports a single object or an array of configurations so multiple databases can have their own generation rules. | - |
| `tplPath` | - | Template directory path. Required. Recursively scans all `*.tpl` files in this directory; use `gf gen tpl init` to initialize built-in templates into this directory. | `./templates` |
| `path` | `./output` | Output directory for generated files. Relative template directories are preserved under this directory. | `./internal` |
| `link` | - | Database connection configuration in the same format as `GoFrame` `ORM` configuration. When omitted, falls back to project database configuration by `group`. | `mysql:root:12345678@tcp(127.0.0.1:3306)/test` |
| `group` | `default` | Database configuration group name used when reading project database configuration. | `default` |
| `tables` | - | Generate only for the specified tables. Separate multiple table names with `,` for exact table name matching. | `table_user,table_order` |
| `tablesEx` | - | Exclude the specified tables. Separate multiple table names with `,`. | `table_log` |
| `tableNamePattern` | - | Filter table names with a regular expression. | `^table_` |
| `prefix` | - | Add a prefix to all output table names, affecting both the default file name and `table.OutputName` in templates. | `api_` |
| `removePrefix` | - | Remove the specified prefix from output table names. | `table_` |
| `jsonCase` | `CamelLower` | Naming conversion rule for field `json` tag names. | `Snake` |
| `importPrefix` | - | Import path prefix for generated code, joined with the relative template directory to form `table.PackageName`. | `github.com/example/project/internal` |
| `stdTime` | `false` | Use stdlib `time.Time` instead of `*gtime.Time` for time/date fields. | `true` |
| `gJsonSupport` | `false` | Use `*gjson.Json` instead of `string` for `json`/`jsonb` fields. | `true` |
| `clear` | `false` | Delete the entire output directory `path` and recreate it before generation. Make sure `path` points to a dedicated output directory. | `true` |
| `fileNameCase` | - | Naming conversion rule for the table name in output file names. The raw output table name is used when omitted. | `CamelLower` |
| `fileNamePattern` | - | Render output file names with a `Go` template. Takes precedence over template file name expressions. See the [Generated File Names](#generated-file-names) section. | `{{.table.OutputName}}.gen.go` |

### Tags and Mapping Configuration

| Name | Default | Description | Example |
| --- | --- | --- | --- |
| `descriptionTag` | `false` | Add a `description` tag with the field comment in tags built by `BuildTags`. | `true` |
| `noJsonTag` | `false` | Do not emit the `json` tag in tags built by `BuildTags`. | `true` |
| `jsonOmitempty` | `false` | Add `omitempty` to the `json` tag of every field. | `true` |
| `jsonOmitemptyAuto` | `false` | Automatically add `omitempty` to the `json` tag only for nullable fields. | `true` |
| `withOrmTag` | `true` | Add an `orm` tag in tags built by `BuildTags`; enabled by default. | `false` |
| `typeMapping` | Built-in mapping from `decimal`, `money`, `numeric`, `smallmoney` to `float64` | Map database base field types to `Go` types, supporting `type` and `import`. | See configuration below |
| `fieldMapping` | - | Override `Go` type, import path, and struct tags for specific table fields. Keys prefer `table.field` and remain compatible with the legacy `field` form. Entries that only set `tags` do not clear the resolved type or import. | See configuration below |

The `typeMapping` and `fieldMapping` entry structure is as follows:

| Option | Type | Description |
| --- | --- | --- |
| `type` | `string` | Custom `Go` type name, such as `decimal.Decimal`. |
| `import` | `string` | Import path for the custom type, such as `github.com/shopspring/decimal`. |
| `tags` | `map[string]string` | Field-level custom tags such as `json`, `validate`, `binding`, and `example`. |

:::info
The `removeFieldPrefix`, `withTime`, `overwriteDao`, and `noModelComment` options inherited from `gen dao` in command help are reserved options and are not yet used by the template generation flow in the current version.
:::

## Generated File Names

By default, each template generates a file named `<output table name>.go` for each table, where the output table name is adjusted by `prefix` and `removePrefix`. Use `fileNameCase`, `fileNamePattern`, or template file name expressions to customize output file names. The priority is: `fileNamePattern` > template file name expression > `fileNameCase`/default table name.

### fileNameCase

`fileNameCase` converts the output table name using a naming rule. Supported rules are `Camel`, `CamelLower`, `Snake`, `SnakeScreaming`, `SnakeFirstUpper`, `Kebab`, and `KebabScreaming`. When omitted, the raw output table name is used unchanged.

```yaml
gfcli:
  gen:
    tpl:
      fileNameCase: "CamelLower"
```

For example, table `table_user` generates `tableUser.go` when `fileNameCase: "CamelLower"` is set.

### fileNamePattern

`fileNamePattern` renders a complete file name for every table and template file using a `Go` template. It shares the same template data available during template rendering:

| Variable | Description |
| --- | --- |
| `table` | Metadata object of the current table. |
| `tables` | All table metadata objects matching the current database filters. |
| `tagInput` | Tag build input configuration. |
| `tpl.Name` | Current template file name without the `.tpl` suffix. |
| `tpl.FileName` | Current template file name including the `.tpl` suffix. |
| `tpl.RelativePath` | Directory of the current template relative to `tplPath`, separated by `/`. |

The `.go` suffix is appended automatically when the rendered result does not end with `.go`. An empty result, a template parse failure, or a result containing path separators, `.`, or `..` returns an error. When both `fileNameCase` and `fileNamePattern` are configured, `fileNamePattern` takes precedence.

```yaml
gfcli:
  gen:
    tpl:
      # Generates table_user.gen.go
      fileNamePattern: "{{.table.OutputName}}.gen.go"
```

When multiple templates live in the same directory, include `tpl.Name` to generate distinct file names and avoid producing the same output path:

```yaml
gfcli:
  gen:
    tpl:
      fileNamePattern: "{{.table.OutputName}}_{{.tpl.Name}}.gen.go"
```

### Template File Name Expressions

In addition to `fileNamePattern`, a template file name may itself be a `Go` template expression, whose rendered result becomes the base output file name. For example, a template directory may contain:

```text
templates/
└── model/
    └── entity/
        ├── entity.tpl
        └── {{.table.OutputName}}.gen.tpl
```

Here `entity.tpl` is an ordinary template file name and keeps the default naming, while `{{.table.OutputName}}.gen.tpl` renders its file name from the expression. Generating for table `table_user` produces:

```text
output/model/entity/table_user.go
output/model/entity/table_user.gen.go
```

Template file name expressions support the same `table`, `tables`, `tagInput`, and `tpl` data as template content. The `.go` suffix is appended automatically when the rendered result does not end with `.go`. If the rendered result is empty, has a template syntax error, contains `/` or `\`, or equals `.` or `..`, the command returns an error and stops generation without writing an invalid file. When both are configured, `fileNamePattern` takes precedence over template file name expressions.

## Initialize Built-in Templates

Use `gf gen tpl init` to write the built-in base templates and `CRUD` example templates into `tplPath` in one step. When `tplPath` is omitted, it defaults to `./templates`.

```text
$ gf gen tpl init -h
USAGE
    gf gen tpl init [OPTION]

OPTION
    -tp, --tplPath   directory path for template files (default: "./templates")
    -f, --force      overwrite existing template files
    -h, --help       more information about this command

EXAMPLE
    gf gen tpl init
    gf gen tpl init -tp ./templates
    gf gen tpl init -tp ./templates -f
```

| Name | Default | Description |
| --- | --- | --- |
| `tplPath` | `./templates` | Output directory for template files. |
| `force` | `false` | Whether to overwrite existing template files. Existing files are skipped by default to avoid overwriting user modifications. |

The built-in templates include base templates and `CRUD` example templates. All built-in template file names use the `{{.table.OutputName}}.gen.tpl` expression, so generated files carry the `.gen.go` suffix by default:

```text
templates/
├── controller/
│   └── {{.table.OutputName}}.gen.tpl
├── dao/
│   ├── {{.table.OutputName}}.gen.tpl
│   └── internal/
│       └── {{.table.OutputName}}.gen.tpl
└── model/
    ├── do/
    │   └── {{.table.OutputName}}.gen.tpl
    └── entity/
        └── {{.table.OutputName}}.gen.tpl
```

The built-in `CRUD` templates do not use a `service` layer and follow the `controller -> dao -> model` layering:

- `controller`: only parses `ghttp.Request` parameters, validates primary key and pagination parameters, calls `dao`, and writes the response; it never executes database queries directly.
- `dao` and `dao/internal`: the `dao` template provides `Create`, `Update`, `Delete`, `Get`, and `List` data access methods, encapsulating table names, columns, and `g.DB()` access as the only layer that obtains the database object directly.
- `model/do` and `model/entity`: map write data and query results respectively.

The built-in `controller` and `dao` templates build import paths for `dao` and `model/entity` from `{{.table.ImportPrefix}}`, so `importPrefix` must be provided when generating code with them.

The built-in CRUD templates also provide server-side pagination and query support:

- `Get` / `Update` / `Delete`: read table primary key values from request parameters as the condition, supporting composite primary keys; tables without a primary key fall back to the `where` request parameter. `Update` removes primary key fields from the update data automatically.
- `List`: supports `page` (default `1`) and `size` (default `10`, maximum `100`) pagination parameters and allows any table field to be passed as a request parameter for equality filtering; returns `data.list`, `data.total`, `data.page`, and `data.size`, ordered by primary key descending by default.

The generated `dao` file is marked `DO NOT EDIT` in its header. To extend DAO methods, add a new `.go` file in the same `dao` package instead of editing the generated file.

Common command examples:

```bash
# Generate into the default ./templates and skip existing files
gf gen tpl init

# Generate into a custom directory
gf gen tpl init -tp ./templates

# Force overwrite existing template files
gf gen tpl init -tp ./templates -f

# Generate code using the initialized templates, producing files such as table_user.gen.go
gf gen tpl -tp ./templates -p ./internal -l "mysql:root:12345678@tcp(127.0.0.1:3306)/test" -t table_user -i github.com/example/project/internal
```

## Template Data

Templates use `GoFrame`'s `gview` component and can access the following data:

| Variable | Type | Description |
| --- | --- | --- |
| `.table` | `*Table` | Metadata of the current table. |
| `.tables` | `Tables` | Metadata of all tables being processed. |
| `.tagInput` | `TagBuildInput` | Tag build configuration that can be passed to `BuildTags`. |
| `.tpl` | `TemplateFile` | Current template file information with `Name`, `FileName`, and `RelativePath`. |

### Table Metadata

`Table` provides the following commonly used fields and methods:

| Field/Method | Description |
| --- | --- |
| `.Name` | Original table name in the database. |
| `.OutputName` | Output table name after applying `prefix` and `removePrefix`. |
| `.ImportPrefix` | Import path prefix of the current generation task, corresponding to `importPrefix`. |
| `.PackageName` | Import path for the current template output directory, built from `importPrefix` and the relative template directory. |
| `.Fields` | Field list of the current table. |
| `.Imports` | Import paths required by field types of the current table. |
| `.NameCase()` | Table name converted with `fileNameCase`. |
| `.NameCaseCamel()` | Table name in Camel case. |
| `.NameCaseCamelLower()` | Table name in lower Camel case. |
| `.NameCaseSnake()` | Table name in Snake case. |
| `.NameCaseKebabScreaming()` | Table name in uppercase Kebab case. |
| `.FileName()` | Default generated file name. |
| `.FieldsJsonStr(caseName)` | Serialize field default values to a `JSON` string using the given naming rule. |

### Field Metadata

Field objects embed `gdb.TableField` and provide type resolution and tag methods:

| Field/Method | Description |
| --- | --- |
| `.Name` / `.Type` / `.Null` / `.Key` / `.Default` / `.Extra` / `.Comment` | Basic database field metadata. |
| `.LocalType` | Resolved `Go` type name. |
| `.JsonCase` | `json` naming conversion rule used by the field. |
| `.CustomTags` | Field-level custom tag collection. |
| `.NameJsonCase()` | Field name converted with `jsonCase`. |
| `.NameCaseConvert(caseName)` | Convert the field name using the specified rule. |
| `.NameCaseCamel()` / `.NameCaseCamelLower()` / `.NameCaseSnake()` / `.NameCaseKebabScreaming()` | Common field naming conversion methods. |
| `.IsNullable()` | Whether the field allows `NULL`. |
| `.JsonTag(omitempty, omitemptyAuto)` | Generate the `json` tag value, preferring a custom `json` tag. |
| `.OrmTag()` | Generate the `orm` tag value, preferring a custom `orm` tag. |
| `.DescriptionTag()` | Generate the `description` tag value, preferring a custom `description` tag. |
| `.CustomTag(name)` | Read a custom tag value by name. |
| `.BuildTags(tagInput)` | Build struct tags according to `tagInput`. Standard tag order is `json`, `orm`, `description`; remaining custom tags are emitted in alphabetical order. |

### Template Example

The following template lives at `templates/model/entity/entity.tpl`:

```gotemplate
package entity
{{if .table.Imports}}
import ({{range $k,$v := .table.Imports}}
	"{{$k}}"{{end}}
)
{{end}}
// {{.table.NameCaseCamel}} is the golang structure for table {{.table.Name}}.
type {{.table.NameCaseCamel}} struct { {{range $i,$v := .table.Fields}}
	{{$v.NameCaseCamel}} {{$v.LocalType}} {{$v.BuildTags $.tagInput}} // {{$v.Comment}}{{end}}
}
```

With `descriptionTag: true`, `jsonOmitemptyAuto: true`, and the default `withOrmTag: true`, table `table_user` may generate code like:

```go
type TableUser struct {
	ID       uint   `json:"id" orm:"id" description:"User ID"` // User ID
	Password string `json:"-" orm:"password" description:"User Password" binding:"required" validate:"required,min=8"` // User Password
	Nickname string `json:"nickname,omitempty" orm:"nickname" description:"User Nickname" validate:"max=45"` // User Nickname
}
```

## CRUD Multi-Template Example

You can use `gf gen tpl init` directly to generate the built-in base templates and `CRUD` example templates. All built-in templates use the `{{.table.OutputName}}.gen.tpl` naming convention, do not use a `service` layer, and follow the `controller -> dao -> model` layering:

```text
templates/
├── controller/{{.table.OutputName}}.gen.tpl
├── dao/{{.table.OutputName}}.gen.tpl
├── dao/internal/{{.table.OutputName}}.gen.tpl
├── model/do/{{.table.OutputName}}.gen.tpl
└── model/entity/{{.table.OutputName}}.gen.tpl
```

- `controller`: only parses `ghttp.Request` parameters, validates primary key and pagination parameters, calls `dao`, and writes the response; it never executes database queries directly.
- `dao` and `dao/internal`: the `dao` template provides `Create`, `Update`, `Delete`, `Get`, and `List` data access methods, encapsulating table names, columns, and `g.DB()` access as the only layer that obtains the database object directly.
- `model/do` and `model/entity`: map write data and query results respectively.

The built-in `controller` and `dao` templates build import paths for `dao` and `model/entity` from `{{.table.ImportPrefix}}`, so `importPrefix` must be provided when generating code with the built-in `CRUD` templates:

```bash
gf gen tpl -l "mysql:root:12345678@tcp(127.0.0.1:3306)/test" -tp ./templates -p ./internal -t table_user -i github.com/example/project/internal
```

The command generates:

```text
internal/controller/table_user.gen.go
internal/dao/table_user.gen.go
internal/dao/internal/table_user.gen.go
internal/model/do/table_user.gen.go
internal/model/entity/table_user.gen.go
```

:::info
The `gf gen service` command is marked as deprecated. The built-in `CRUD` templates do not depend on that command and do not generate a `service` layer. If your project still keeps its own `service` layer, adjust the templates according to your project conventions.
:::

If you only need custom output naming for multiple templates, you can also use `{{.tpl.Name}}` in `fileNamePattern` to distinguish multiple templates in the same directory, for example `{{.table.OutputName}}_{{.tpl.Name}}.gen.go`.

## Notes

- `fileNamePattern` applies to every template file. When multiple templates share a directory, include distinguishing information such as `tpl.Name`; otherwise generation returns a duplicate output path error. Template file name expressions can also assign different output file names to different templates, and `fileNamePattern` still takes precedence.
- Rendered template file names are validated. Empty file names, template syntax errors, path separators, or `.`/`..` return an error directly without writing an invalid file.
- `gf gen tpl init` skips existing template files by default and overwrites them only when `-f`/`--force` is passed.
- When `clear` is `true`, the entire output directory `path` is deleted and recreated. Avoid pointing `path` at a directory containing other source files.
- Template files must be valid `Go` code parseable by `gofmt`; the tool formats the output directory after generation.
- `fieldMapping` keys should preferably use the `table.field` form such as `table_user.password`; the legacy `field` key remains supported as a fallback.
- `withOrmTag` defaults to `true`. To disable the `orm` tag, explicitly configure `withOrmTag: false` or pass `--withOrmTag=false` on the command line.
