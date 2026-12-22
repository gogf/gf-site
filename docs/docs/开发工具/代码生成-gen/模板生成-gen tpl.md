---
slug: '/docs/cli/gen-tpl'
title: '模板生成-gen tpl'
sidebar_position: 6
hide_title: true
date: "2026-12-22"
last_update:
  date: "2026-12-22"
keywords: [GoFrame, GoFrame框架, gf gen tpl, 模板生成, 自定义模板, 代码生成, 数据库表结构, gdb, 模板引擎, 字段映射, 类型映射, 自定义标签, fileNameCase, fileNamePattern, jsonOmitempty, withOrmTag, CRUD, hack/config.yaml]
description: 'GoFrame框架CLI工具提供的模板化代码生成命令gf gen tpl，通过读取数据库表结构与用户自定义*.tpl模板批量生成Go代码文件。支持递归扫描模板目录、按表过滤、类型与字段映射、自定义结构体标签、omitempty控制、ORM标签开关，以及fileNameCase与fileNamePattern自定义输出文件名，可用于生成完整CRUD等多文件工程代码。'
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
| `tplPath` | - | 模板文件目录路径，必填。递归扫描该目录下的所有`*.tpl`文件。 | `./templates` |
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
| `fileNamePattern` | - | 使用`Go`模板自定义输出文件名，详见[生成文件名](#生成文件名)章节。 | `{{.table.OutputName}}.gen.go` |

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

默认情况下，每个模板为每张表生成的文件名为`<输出表名>.go`，其中输出表名由`prefix`与`removePrefix`调整。可以通过`fileNameCase`与`fileNamePattern`自定义输出文件名。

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

渲染结果未以`.go`结尾时会自动补齐`.go`。渲染结果为空，或包含路径分隔符、`.`、`..`时命令会返回错误。同时配置`fileNameCase`与`fileNamePattern`时，以`fileNamePattern`为准。

```yaml
gfcli:
  gen:
    tpl:
      # 生成 table_user.gen.go
      fileNamePattern: "{{.table.OutputName}}.gen.go"
```

同一目录下存在多个模板文件时，可以借助`tpl.Name`生成不同文件名，避免互相覆盖：

```yaml
gfcli:
  gen:
    tpl:
      fileNamePattern: "{{.table.OutputName}}_{{.tpl.Name}}.gen.go"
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

以生成`CRUD`相关的控制器与服务接口为例，可以在`templates`目录下组织多个模板：

```text
templates/
└── controller/
    ├── controller.tpl
    └── service.tpl
```

`controller.tpl`示例：

```gotemplate
package controller

import "context"

// {{.table.NameCaseCamel}}Controller handles HTTP requests for table {{.table.Name}}.
type {{.table.NameCaseCamel}}Controller struct{}

// New{{.table.NameCaseCamel}} creates and returns a new controller.
func New{{.table.NameCaseCamel}}() *{{.table.NameCaseCamel}}Controller {
	return &{{.table.NameCaseCamel}}Controller{}
}

// List returns records of table {{.table.Name}}.
func (c *{{.table.NameCaseCamel}}Controller) List(ctx context.Context) error {
	return nil
}
```

`service.tpl`示例：

```gotemplate
package controller

import "context"

// {{.table.NameCaseCamel}}Service defines business operations for table {{.table.Name}}.
type {{.table.NameCaseCamel}}Service interface {
	List(ctx context.Context) error
}
```

配置`fileNamePattern`为`{{.table.OutputName}}_{{.tpl.Name}}.gen.go`后执行生成命令：

```bash
gf gen tpl -l "mysql:root:12345678@tcp(127.0.0.1:3306)/test" -tp ./templates -p ./internal -t table_user -i github.com/example/project/internal -fp '{{.table.OutputName}}_{{.tpl.Name}}.gen.go'
```

执行完成后将生成：

```text
internal/controller/table_user_controller.gen.go
internal/controller/table_user_service.gen.go
```

## 注意事项

- `fileNamePattern`会应用于每个模板文件；同目录存在多个模板时必须包含`tpl.Name`等区分信息，否则后生成的模板会覆盖先生成的文件。
- `clear`为`true`时会先删除整个输出目录`path`再重新创建，请避免将`path`指向包含其他代码的目录。
- 模板文件必须是可被`gofmt`解析的`Go`代码；生成完成后工具会对输出目录执行格式化。
- `fieldMapping`的key推荐使用`表名.字段名`格式（例如`table_user.password`），旧的`字段名`key仍作为兼容回退逻辑生效。
- `withOrmTag`默认为`true`；如需关闭`orm`标签，可显式配置`withOrmTag: false`或命令行传入`--withOrmTag=false`。
