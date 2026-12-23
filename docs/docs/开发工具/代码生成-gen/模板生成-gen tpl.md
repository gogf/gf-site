---
slug: '/docs/cli/gen-tpl'
title: '模板生成-gen tpl'
sidebar_position: 6
hide_title: true
date: "2026-12-22"
last_update:
  date: "2026-12-22"
keywords: [GoFrame, GoFrame框架, gf gen tpl, gf gen tpl init, 模板生成, 自定义模板, 代码生成, 数据库表结构, gdb, 模板引擎, 字段映射, 类型映射, 自定义标签, fileNameCase, fileNamePattern, 模板文件名, jsonOmitempty, withOrmTag, CRUD, hack/config.yaml]
description: 'GoFrame框架CLI工具提供的模板化代码生成命令gf gen tpl，通过读取数据库表结构与用户自定义*.tpl模板批量生成Go代码文件。支持递归扫描模板目录、按表过滤、类型与字段映射、自定义结构体标签、omitempty控制、ORM标签开关、fileNameCase与fileNamePattern自定义输出文件名、模板文件名表达式自定义后缀，以及gf gen tpl init一键生成基础与CRUD内置模板。'
---

## 基本介绍

`gf gen tpl`命令通过读取数据库表结构与用户自定义的`*.tpl`模板，为每张表批量渲染生成`Go`代码文件。与`gf gen dao`固定生成`dao`、`do`、`entity`结构不同，`gf gen tpl`不限制生成内容与目录结构，开发者可以按照自身工程约定编写模板，生成控制器、业务接口、`CRUD`实现或其他按表重复的代码文件。

`gf gen tpl`会递归扫描`tplPath`目录下的所有`*.tpl`文件，保留模板目录结构作为输出目录结构，并把表元数据、字段元数据与标签构建配置注入模板。生成完成后，工具会自动对输出目录执行`gofmt`格式化。

### 生成流程

1. 通过`link`或`group`读取数据库配置，获取指定表的表结构与字段元数据。
2. 根据`tables`、`tablesEx`与`tableNamePattern`过滤需要生成的表。
3. 解析字段的`Go`类型、导入路径、命名转换结果与自定义标签。
4. 遍历每张表与每个模板文件，渲染模板内容并按模板相对目录保存输出文件。

## 命令使用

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

## 配置说明

推荐在项目`hack/config.yaml`中使用`gfcli.gen.tpl`配置节点管理模板生成规则，支持同时配置多个数据库。

### 配置文件示例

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

### 参数说明

| 名称 | 默认值 | 含义 | 示例 |
| --- | --- | --- | --- |
| `gfcli.gen.tpl` | - | 模板生成配置节点，支持单个配置对象或由多个配置项构成的数组，可为多个数据库分别设置生成规则。 | - |
| `tplPath` | - | 模板文件目录路径，必填。递归扫描该目录下的所有`*.tpl`文件；可使用`gf gen tpl init`一键生成内置模板到该目录。 | `./templates` |
| `path` | `./output` | 生成文件的输出目录。模板的相对目录结构会保留在该目录下。 | `./internal` |
| `link` | - | 数据库连接配置，格式与`GoFrame`的`ORM`配置一致。未配置时会按`group`回退读取项目数据库配置。 | `mysql:root:12345678@tcp(127.0.0.1:3306)/test` |
| `group` | `default` | 从项目数据库配置读取连接时使用的分组名称。 | `default` |
| `tables` | - | 仅生成指定表，多个表名使用`,`分隔，按表名精确匹配。 | `table_user,table_order` |
| `tablesEx` | - | 排除指定表，多个表名使用`,`分隔。 | `table_log` |
| `tableNamePattern` | - | 使用正则表达式过滤表名。 | `^table_` |
| `prefix` | - | 为输出表名统一增加前缀，同时影响默认文件名与模板中的`table.OutputName`。 | `api_` |
| `removePrefix` | - | 删除输出表名的指定前缀。 | `table_` |
| `jsonCase` | `CamelLower` | 字段`json`标签名称的命名转换规则。 | `Snake` |
| `importPrefix` | - | 生成代码的导入路径前缀，与模板相对目录拼接后作为`table.PackageName`。 | `github.com/example/project/internal` |
| `stdTime` | `false` | 时间类型字段使用标准库`time.Time`，而不是`*gtime.Time`。 | `true` |
| `gJsonSupport` | `false` | `json`/`jsonb`类型字段使用`*gjson.Json`，而不是`string`。 | `true` |
| `clear` | `false` | 生成前删除整个输出目录`path`再重新创建。请确保`path`指向专用输出目录。 | `true` |
| `fileNameCase` | - | 输出文件名的表名命名转换规则。未配置时使用原始输出表名。 | `CamelLower` |
| `fileNamePattern` | - | 使用`Go`模板自定义输出文件名，优先于模板文件名表达式，详见[生成文件名](#生成文件名)章节。 | `{{.table.OutputName}}.gen.go` |

### 标签与映射配置

| 名称 | 默认值 | 含义 | 示例 |
| --- | --- | --- | --- |
| `descriptionTag` | `false` | 在`BuildTags`生成的字段标签中添加`description`标签，值为字段注释。 | `true` |
| `noJsonTag` | `false` | 在`BuildTags`生成的字段标签中不输出`json`标签。 | `true` |
| `jsonOmitempty` | `false` | 为所有字段的`json`标签添加`omitempty`。 | `true` |
| `jsonOmitemptyAuto` | `false` | 仅为可空字段的`json`标签自动添加`omitempty`。 | `true` |
| `withOrmTag` | `true` | 在`BuildTags`生成的字段标签中添加`orm`标签，默认启用。 | `false` |
| `typeMapping` | 内置`decimal`、`money`、`numeric`、`smallmoney`映射为`float64` | 按数据库字段基础类型映射`Go`类型，支持`type`与`import`。 | 见下方配置 |
| `fieldMapping` | - | 按表与字段精准覆盖`Go`类型、导入路径及结构体标签，key优先使用`表名.字段名`，同时兼容旧的`字段名`写法。仅配置`tags`时不会清空已解析的类型与导入。 | 见下方配置 |

`typeMapping`与`fieldMapping`的配置项结构如下：

| 配置项 | 类型 | 含义 |
| --- | --- | --- |
| `type` | `string` | 自定义`Go`类型名称，例如`decimal.Decimal`。 |
| `import` | `string` | 自定义类型对应的导入路径，例如`github.com/shopspring/decimal`。 |
| `tags` | `map[string]string` | 字段级自定义标签，例如`json`、`validate`、`binding`、`example`。 |

:::info
命令行帮助中沿用自`gen dao`的`removeFieldPrefix`、`withTime`、`overwriteDao`、`noModelComment`为预留选项，当前版本尚未在模板生成流程中生效。
:::

## 生成文件名

默认情况下，每个模板为每张表生成的文件名为`<输出表名>.go`，其中输出表名由`prefix`与`removePrefix`调整。可以通过`fileNameCase`、`fileNamePattern`或模板文件名表达式自定义输出文件名，优先级为：`fileNamePattern` > 模板文件名表达式 > `fileNameCase`/默认表名。

### fileNameCase

`fileNameCase`对输出表名执行命名转换，支持`Camel`、`CamelLower`、`Snake`、`SnakeScreaming`、`SnakeFirstUpper`、`Kebab`、`KebabScreaming`。未配置时保持原始输出表名不变。

```yaml
gfcli:
  gen:
    tpl:
      fileNameCase: "CamelLower"
```

例如表名`table_user`在`fileNameCase: "CamelLower"`下生成的文件名为`tableUser.go`。

### fileNamePattern

`fileNamePattern`使用`Go`模板为每张表与每个模板文件渲染完整文件名，可用模板数据与模板渲染时一致，如下表所示：

| 变量 | 含义 |
| --- | --- |
| `table` | 当前表的元数据对象。 |
| `tables` | 当前数据库中符合条件的全部表元数据。 |
| `tagInput` | 标签构建输入配置。 |
| `tpl.Name` | 当前模板文件名（不含`.tpl`后缀）。 |
| `tpl.FileName` | 当前模板文件名（含`.tpl`后缀）。 |
| `tpl.RelativePath` | 当前模板文件相对`tplPath`的目录路径，使用`/`分隔。 |

渲染结果未以`.go`结尾时会自动补齐`.go`。渲染结果为空，或包含路径分隔符、`.`、`..`时命令会返回错误；模板解析失败也会返回错误。同时配置`fileNameCase`与`fileNamePattern`时，以`fileNamePattern`为准。

```yaml
gfcli:
  gen:
    tpl:
      # 生成 table_user.gen.go
      fileNamePattern: "{{.table.OutputName}}.gen.go"
```

同一目录下存在多个模板文件时，可以借助`tpl.Name`生成不同文件名，避免生成相同输出路径：

```yaml
gfcli:
  gen:
    tpl:
      fileNamePattern: "{{.table.OutputName}}_{{.tpl.Name}}.gen.go"
```

### 模板文件名表达式

除了`fileNamePattern`，模板文件名本身也可以写成`Go`模板表达式，渲染结果作为输出文件名的基础名称。例如模板目录中包含：

```text
templates/
└── model/
    └── entity/
        ├── entity.tpl
        └── {{.table.OutputName}}.gen.tpl
```

其中`entity.tpl`为普通模板文件名，保持默认命名；`{{.table.OutputName}}.gen.tpl`会按表达式渲染文件名。为表`table_user`生成后得到：

```text
output/model/entity/table_user.go
output/model/entity/table_user.gen.go
```

模板文件名表达式支持与模板内容相同的`table`、`tables`、`tagInput`与`tpl`数据，渲染结果未以`.go`结尾时会自动补齐`.go`。如果渲染结果为空、模板语法错误、包含`/`或`\`，或者结果为`.`、`..`，命令会返回错误并停止生成，不会写出非法文件名。同时配置`fileNamePattern`时，`fileNamePattern`优先于模板文件名表达式。

## 一键生成内置模板

使用`gf gen tpl init`可以将内置的基础模板与`CRUD`示例模板一键写入`tplPath`目录。未指定`tplPath`时默认写入`./templates`。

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

| 名称 | 默认值 | 含义 |
| --- | --- | --- |
| `tplPath` | `./templates` | 模板文件输出目录。 |
| `force` | `false` | 是否覆盖已存在的模板文件；默认跳过已存在文件，避免覆盖用户修改。 |

内置模板包含基础模板与`CRUD`示例模板。模板文件名统一使用`{{.table.OutputName}}.gen.tpl`表达式，因此默认生成带`.gen.go`后缀的文件：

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

内置`CRUD`模板不使用`service`层，遵循`controller -> dao -> model`分层：

- `controller`：只负责解析`ghttp.Request`、校验主键/分页参数、调用`dao`并输出响应，不直接执行数据库查询。
- `dao`与`dao/internal`：`dao`模板提供`Create`、`Update`、`Delete`、`Get`、`List`数据访问方法，封装表名、字段以及`g.DB()`访问，是唯一直接获取数据库对象的层。
- `model/do`与`model/entity`：分别用于写入数据与查询结果映射。

内置`controller`与`dao`模板通过`{{.table.ImportPrefix}}`拼接`dao`、`model/entity`的导入路径，因此使用内置模板生成代码时需要传入`importPrefix`。

内置 CRUD 模板还提供服务端分页与查询能力：

- `Get`/`Update`/`Delete`：从请求参数读取表主键作为查询条件，支持联合主键；无主键表回退读取`where`请求参数。`Update`会自动从更新数据中移除主键字段。
- `List`：支持`page`（默认`1`）、`size`（默认`10`，最大`100`）分页参数，并可将表中字段作为请求参数进行等值筛选；返回`data.list`、`data.total`、`data.page`、`data.size`，默认按主键倒序排列。

内置模板生成的`dao`文件头标记为`DO NOT EDIT`，如需扩展 DAO 方法，请在`dao`同包下新建独立的`.go`文件维护，不要直接修改生成文件。

常用命令示例：

```bash
# 生成到默认 ./templates，已有文件跳过
gf gen tpl init

# 生成到指定目录
gf gen tpl init -tp ./templates

# 强制覆盖已存在的模板文件
gf gen tpl init -tp ./templates -f

# 使用初始化后的模板生成代码，默认生成 table_user.gen.go 等文件
gf gen tpl -tp ./templates -p ./internal -l "mysql:root:12345678@tcp(127.0.0.1:3306)/test" -t table_user -i github.com/example/project/internal
```

## 模板数据

模板引擎使用`GoFrame`的`gview`组件，模板中可直接访问以下数据：

| 变量 | 类型 | 含义 |
| --- | --- | --- |
| `.table` | `*Table` | 当前表元数据。 |
| `.tables` | `Tables` | 当前处理的所有表元数据。 |
| `.tagInput` | `TagBuildInput` | 标签构建配置，可直接传给`BuildTags`方法。 |
| `.tpl` | `TemplateFile` | 当前模板文件信息，包含`Name`、`FileName`、`RelativePath`。 |

### 表元数据

`Table`提供以下常用字段与方法：

| 字段/方法 | 含义 |
| --- | --- |
| `.Name` | 数据库中的原始表名。 |
| `.OutputName` | 经过`prefix`与`removePrefix`处理后的输出表名。 |
| `.ImportPrefix` | 当前生成任务的导入路径前缀，对应`importPrefix`配置。 |
| `.PackageName` | 当前模板输出目录对应的导入路径，由`importPrefix`与模板相对目录拼接而成。 |
| `.Fields` | 当前表的字段列表。 |
| `.Imports` | 当前表字段类型需要的导入路径集合。 |
| `.NameCase()` | 按`fileNameCase`转换后的表名。 |
| `.NameCaseCamel()` | 驼峰形式表名。 |
| `.NameCaseCamelLower()` | 小驼峰形式表名。 |
| `.NameCaseSnake()` | 下划线形式表名。 |
| `.NameCaseKebabScreaming()` | 大写短横线形式表名。 |
| `.FileName()` | 默认生成文件名。 |
| `.FieldsJsonStr(caseName)` | 将字段默认值以指定命名规则序列化为`JSON`字符串。 |

### 字段元数据

字段对象内嵌`gdb.TableField`，并提供类型解析与标签方法：

| 字段/方法 | 含义 |
| --- | --- |
| `.Name` / `.Type` / `.Null` / `.Key` / `.Default` / `.Extra` / `.Comment` | 数据库字段的基础元数据。 |
| `.LocalType` | 解析后的`Go`类型名称。 |
| `.JsonCase` | 当前字段使用的`json`命名转换规则。 |
| `.CustomTags` | 字段级自定义标签集合。 |
| `.NameJsonCase()` | 按`jsonCase`转换后的字段名。 |
| `.NameCaseConvert(caseName)` | 按指定规则转换字段名。 |
| `.NameCaseCamel()` / `.NameCaseCamelLower()` / `.NameCaseSnake()` / `.NameCaseKebabScreaming()` | 字段名的常用命名转换方法。 |
| `.IsNullable()` | 字段是否允许为`NULL`。 |
| `.JsonTag(omitempty, omitemptyAuto)` | 生成`json`标签值，优先使用自定义`json`标签。 |
| `.OrmTag()` | 生成`orm`标签值，优先使用自定义`orm`标签。 |
| `.DescriptionTag()` | 生成`description`标签值，优先使用自定义`description`标签。 |
| `.CustomTag(name)` | 读取指定名称的自定义标签值。 |
| `.BuildTags(tagInput)` | 根据`tagInput`统一构建结构体标签字符串，标准标签顺序为`json`、`orm`、`description`，其余自定义标签按字母序输出。 |

### 模板示例

以下模板位于`templates/model/entity/entity.tpl`：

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

在`descriptionTag: true`、`jsonOmitemptyAuto: true`与默认`withOrmTag: true`下，表`table_user`可能生成类似以下代码：

```go
type TableUser struct {
	ID       uint   `json:"id" orm:"id" description:"User ID"` // User ID
	Password string `json:"-" orm:"password" description:"User Password" binding:"required" validate:"required,min=8"` // User Password
	Nickname string `json:"nickname,omitempty" orm:"nickname" description:"User Nickname" validate:"max=45"` // User Nickname
}
```

## CRUD 多模板示例

可以直接使用`gf gen tpl init`生成内置的基础模板与`CRUD`示例模板。内置模板统一使用`{{.table.OutputName}}.gen.tpl`命名，不使用`service`层，遵循`controller -> dao -> model`分层：

```text
templates/
├── controller/{{.table.OutputName}}.gen.tpl
├── dao/{{.table.OutputName}}.gen.tpl
├── dao/internal/{{.table.OutputName}}.gen.tpl
├── model/do/{{.table.OutputName}}.gen.tpl
└── model/entity/{{.table.OutputName}}.gen.tpl
```

- `controller`：只负责解析`ghttp.Request`、校验主键/分页参数、调用`dao`并输出响应，不直接执行数据库查询。
- `dao`与`dao/internal`：`dao`模板提供`Create`、`Update`、`Delete`、`Get`、`List`数据访问方法，封装表名、字段以及`g.DB()`访问，是唯一直接获取数据库对象的层。
- `model/do`与`model/entity`：分别用于写入数据与查询结果映射。

内置`controller`与`dao`模板通过`{{.table.ImportPrefix}}`拼接`dao`、`model/entity`的导入路径，因此使用内置`CRUD`模板生成代码时需要传入`importPrefix`：

```bash
gf gen tpl -l "mysql:root:12345678@tcp(127.0.0.1:3306)/test" -tp ./templates -p ./internal -t table_user -i github.com/example/project/internal
```

执行完成后将生成：

```text
internal/controller/table_user.gen.go
internal/dao/table_user.gen.go
internal/dao/internal/table_user.gen.go
internal/model/do/table_user.gen.go
internal/model/entity/table_user.gen.go
```

:::info
`gf gen service`命令已标记为废弃，内置`CRUD`模板不依赖该命令，也不生成`service`层。如果项目仍保留自己的`service`分层，可按项目规范自行调整模板。
:::

如果只需要自定义多模板输出命名，也可以在`fileNamePattern`中使用`{{.tpl.Name}}`区分同目录下的多个模板，例如`{{.table.OutputName}}_{{.tpl.Name}}.gen.go`。

## 注意事项

- `fileNamePattern`会应用于每个模板文件；同目录存在多个模板时必须包含`tpl.Name`等区分信息，否则会因生成相同输出文件路径而返回重名错误。也可以通过模板文件名表达式为不同模板指定不同输出文件名，且`fileNamePattern`优先级更高。
- 模板文件名表达式渲染结果会被校验，空文件名、模板语法错误、包含路径分隔符或`.`、`..`时会直接返回错误，不会写出非法文件。
- `gf gen tpl init`默认跳过已存在的模板文件，只有传入`-f`/`--force`时才会覆盖。
- `clear`为`true`时会先删除整个输出目录`path`再重新创建，请避免将`path`指向包含其他代码的目录。
- 模板文件必须是可被`gofmt`解析的`Go`代码；生成完成后工具会对输出目录执行格式化。
- `fieldMapping`的key推荐使用`表名.字段名`格式（例如`table_user.password`），旧的`字段名`key仍作为兼容回退逻辑生效。
- `withOrmTag`默认为`true`；如需关闭`orm`标签，可显式配置`withOrmTag: false`或命令行传入`--withOrmTag=false`。
