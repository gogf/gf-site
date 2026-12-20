---
title: "ORM Model - Fields Filtering"
url: "https://goframe.org/en/docs/core/gdb-chaining-fields-filtering"
markdown_url: "https://goframe.org/en/docs/core/gdb-chaining-fields-filtering.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Core Components"
category: "Core Components / Database ORM / ORM链式操作"
published: "2024-11-24"
updated: "2026-12-18"
description: "Detailed guide on field filtering in GoFrame ORM operations. Covers Fields, FieldsPrefix, FieldsEx, and FieldsExPrefix for single-table and JOIN queries, OmitEmpty and OmitNil empty/nil value filtering methods, automatic nil filtering with generated DO structs, and built-in table schema field filtering."
keywords: ["GoFrame", "GoFrame Framework", "ORM", "ORM Chaining Operations", "Field Filtering", "Fields", "FieldsPrefix", "FieldsEx", "FieldsExPrefix", "Join Field Exclusion", "OmitEmpty", "OmitEmptyWhere", "OmitEmptyData", "OmitNil", "OmitNilWhere", "OmitNilData", "DO Object", "Automatic Field Filtering"]
---

# ORM Model - Fields Filtering

## `Fields/FieldsEx` Field Filtering

Method signatures:

```go
func (m *Model) Fields(fieldNamesOrMapStruct ...any) *Model
func (m *Model) FieldsPrefix(prefixOrAlias string, fieldNamesOrMapStruct ...any) *Model
func (m *Model) FieldsEx(fieldNamesOrMapStruct ...any) *Model
func (m *Model) FieldsExPrefix(prefixOrAlias string, fieldNamesOrMapStruct ...any) *Model
```

1. `Fields`: Specifies the table columns to operate on (queries, inserts, updates). Accepts strings, string slices, `map`, `struct`, and `gdb.Raw`.
2. `FieldsPrefix`: Works like `Fields`, but automatically prepends the given table name or alias prefix to each column, making it convenient for multi-table `Join` queries.
3. `FieldsEx`: Specifies columns to exclude from queries, inserts, or updates. In `Join` queries, it excludes columns from the **main table**.
4. `FieldsExPrefix`: Works like `FieldsEx`, but targets a specific table name or alias prefix, making it easy to exclude columns from either the main table or joined tables in `Join` queries.

### `Fields` Examples

Suppose the `user` table has 4 columns: `uid`, `nickname`, `passport`, `password`.

1. Query field filtering

   ```go
   // SELECT `uid`,`nickname` FROM `user` ORDER BY `uid` asc
   g.Model("user").Fields("uid, nickname").Order("uid asc").All()
   ```

2. Write field filtering

   ```go
   m := g.Map{
       "uid":      10000,
       "nickname": "John Guo",
       "passport": "john",
       "password": "123456",
   }
   // INSERT INTO `user`(`nickname`,`passport`,`password`) VALUES('John Guo','john','123456')
   g.Model("user").Fields("nickname,passport,password").Data(m).Insert()
   ```

3. Using `gdb.Raw`

   ```go
   // SELECT 1 FROM `user` WHERE `id`=10
   g.Model("user").Fields(gdb.Raw("1")).Where("id", 10).Value()
   ```

### `FieldsPrefix` Example

In `Join` queries, `FieldsPrefix` automatically prefixes each selected column with its table name or alias to avoid column ambiguity:

```go
// SELECT `u`.`uid`,`u`.`nickname`,`ud`.`site` FROM `user` AS `u` LEFT JOIN `user_detail` AS `ud` ON (ud.uid=u.uid) WHERE `u`.`uid`=1
g.Model("user", "u").
    LeftJoin("user_detail", "ud", "ud.uid=u.uid").
    FieldsPrefix("u", "uid, nickname").
    FieldsPrefix("ud", "site").
    Where("u.uid", 1).
    All()
```

### `FieldsEx` and `FieldsExPrefix` Examples

Suppose the `user` table has columns `uid`, `nickname`, `passport`, `password`, and the `user_detail` table has columns `uid`, `site`, `address`.

1. Single-table query field exclusion

   ```go
   // SELECT `uid`,`nickname` FROM `user`
   g.Model("user").FieldsEx("passport, password").All()
   ```

2. Write field exclusion

   ```go
   m := g.Map{
       "uid":      10000,
       "nickname": "John Guo",
       "passport": "john",
       "password": "123456",
   }
   // INSERT INTO `user`(`nickname`,`passport`,`password`) VALUES('John Guo','john','123456')
   g.Model("user").FieldsEx("uid").Data(m).Insert()
   ```

3. Field exclusion in `Join` queries

   In `Join` queries, you can exclude columns directly with `FieldsEx` (for the main table) and `FieldsExPrefix` (for any aliased or named table) without listing all remaining columns manually. `gdb` automatically expands the prefixed columns of all joined tables and omits the excluded ones:

   ```go
   // Exclude passport and password from main table `u`, and uid from joined table `ud`
   // SELECT `u`.`uid`,`u`.`nickname`,`ud`.`site`,`ud`.`address` FROM `user` AS `u` LEFT JOIN `user_detail` AS `ud` ON (ud.uid=u.uid) WHERE `u`.`uid`=1
   g.Model("user", "u").
       LeftJoin("user_detail", "ud", "ud.uid=u.uid").
       FieldsEx("passport", "password").
       FieldsExPrefix("ud", "uid").
       Where("u.uid", 1).
       All()
   ```

   You can also use `FieldsExPrefix` for both the main table and joined tables (when a table prefix is configured, both the unprefixed table name and the prefixed table name are recognized):

   ```go
   // SELECT `u`.`uid`,`u`.`nickname`,`ud`.`site`,`ud`.`address` FROM `user` AS `u` LEFT JOIN `user_detail` AS `ud` ON (ud.uid=u.uid) WHERE `u`.`uid`=1
   g.Model("user").As("u").
       LeftJoin("user_detail", "ud", "ud.uid=u.uid").
       FieldsExPrefix("u", "passport", "password").
       FieldsExPrefix("ud", "uid").
       Where("u.uid", 1).
       All()
   ```

## `OmitEmpty` Empty Value Filtering

When a `map` or `struct` contains empty values (such as `nil`, `""`, `0`, or empty slices), `gdb` treats them as normal input values by default and writes them into the table or includes them in `WHERE` clauses. `OmitEmpty` automatically filters out empty fields before executing the database operation.

Related methods:

```go
func (m *Model) OmitEmpty() *Model
func (m *Model) OmitEmptyWhere() *Model
func (m *Model) OmitEmptyData() *Model
```

`OmitEmpty` filters empty values from both `Where` and `Data`, whereas `OmitEmptyWhere` and `OmitEmptyData` apply empty-value filtering specifically to `Where` conditions or `Data` payloads, respectively.

### Insert/Update Operations

Empty values affect write operations such as `Insert`, `Replace`, `Update`, and `Save`. For example (shown with `map`, same applies to `struct`):

```go
// UPDATE `user` SET `name`='john',`update_time`=null WHERE `id`=1
g.Model("user").Data(g.Map{
    "name":        "john",
    "update_time": nil,
}).Where("id", 1).Update()
```

Filtering empty values with `OmitEmpty`:

```go
// UPDATE `user` SET `name`='john' WHERE `id`=1
g.Model("user").OmitEmpty().Data(g.Map{
    "name":        "john",
    "update_time": nil,
}).Where("id", 1).Update()
```

Empty value filtering also applies to `struct` arguments:

```go
type User struct {
    Id         int    `orm:"id"`
    Passport   string `orm:"passport"`
    Password   string `orm:"password"`
    NickName   string `orm:"nickname"`
    CreateTime string `orm:"create_time"`
    UpdateTime string `orm:"update_time"`
}
user := User{
    Id:         1,
    NickName:   "john",
    UpdateTime: gtime.Now().String(),
}
// INSERT INTO `user`(`id`,`nickname`,`update_time`) VALUES(1,'john','2019-10-01 12:00:00')
g.Model("user").OmitEmpty().Data(user).Insert()
```

:::warning
Note that `OmitEmpty` does not take effect on batch insert/update operations because every record in a batch statement must share a uniform set of columns.
:::

Regarding the `omitempty` tag vs. the `OmitEmpty` method:

1. For `struct` empty-value filtering, developers often think of the `omitempty` tag commonly used in `JSON` serialization or some third-party `ORM` libraries.
2. In `GoFrame ORM`, we recommend using the `OmitEmpty` method rather than `omitempty` struct tags. A struct tag permanently binds the behavior to the struct definition, whereas `OmitEmpty` lets you decide dynamically per operation based on the business scenario.

### Query Operations

Empty values also affect `Where` conditions. Use `OmitEmpty` or `OmitEmptyWhere` to ignore empty condition fields:

```go
// SELECT * FROM `user` WHERE `passport`='john' LIMIT 1
r, err := g.Model("user").Where(g.Map{
    "nickname": "",
    "passport": "john",
}).OmitEmpty().One()
```

```go
type User struct {
    Id         int    `orm:"id"`
    Passport   string `orm:"passport"`
    Password   string `orm:"password"`
    NickName   string `orm:"nickname"`
    CreateTime string `orm:"create_time"`
    UpdateTime string `orm:"update_time"`
}
user := User{
    Passport: "john",
}
// SELECT * FROM `user` WHERE `passport`='john' LIMIT 1
r, err := g.Model("user").OmitEmpty().Where(user).One()
```

## `OmitNil` Nil Value Filtering

### Overview

When a `map` or `struct` contains `nil` values, `gdb` treats them as normal parameters by default. `OmitNil` filters out fields whose value is `nil` before executing the operation. Unlike `OmitEmpty`, `OmitNil` **only** omits `nil` values; other zero values such as `""`, `0`, or `false` are preserved.

Related methods:

```go
func (m *Model) OmitNil() *Model
func (m *Model) OmitNilWhere() *Model
func (m *Model) OmitNilData() *Model
```

`OmitNil` filters `nil` values from both `Where` and `Data`, whereas `OmitNilWhere` and `OmitNilData` apply `nil`-value filtering specifically to `Where` conditions or `Data` payloads, respectively.

### Using `do` Objects for Field Filtering

In a standard `GoFrame` project, running `gf gen dao` or `make dao` generates `dao`, `entity`, and `do` files from your database schema. Generated `do` structs include `g.Meta` tagged with `orm:"table:..., do:true"` and define fields as `any` or pointer types. When passed to `Data` or `Where`, `gdb` automatically enables `OmitNil` filtering to omit unassigned `nil` fields while preserving explicitly assigned zero values like `""` or `0`:

Generated `do` struct example:

```go
// User is the golang structure of table user for DAO operations like Where/Data.
type User struct {
    g.Meta   `orm:"table:user, do:true"`
    Id       any         // User ID
    Passport any         // User Passport
    Password any         // User Password
    Nickname any         // User Nickname
    CreateAt *gtime.Time // Created Time
    UpdateAt *gtime.Time // Updated Time
}
```

Data insertion:

```go
err = dao.User.Transaction(ctx, func(ctx context.Context, tx gdb.TX) error {
    _, err = dao.User.Ctx(ctx).Data(do.User{
        Passport: in.Passport,
        Password: in.Password,
        Nickname: in.Nickname,
    }).Insert()
    return err
})
```

Data query:

```go
var user *entity.User
err = dao.User.Ctx(ctx).Where(do.User{
    Passport: in.Passport,
    Password: in.Password,
}).Scan(&user)
```

## Automatic Field Filtering (Built-in)

`gdb` automatically loads and caches table schema metadata and strips unknown fields that do not exist in the target table from input parameters (`map`, `struct`, `[]map`, etc.) during write and query operations, requiring no extra method call.

For example, suppose the `user` table only has 4 columns: `uid`, `nickname`, `passport`, `password`:

```go
// The non-existent `id` field is filtered out automatically without causing an unknown column SQL error
// INSERT INTO `user`(`uid`,`passport`,`password`) VALUES(1,'john','123456')
r, err := g.Model("user").Data(g.Map{
    "id":       1,
    "uid":      1,
    "passport": "john",
    "password": "123456",
}).Insert()
```

:::note
Automatic field filtering is built in and enabled by default in `GoFrame v2`. The legacy `v1` `Model.Filter()` method has been completely removed; simply use `Data` and `Where` directly without calling `Filter()`.
:::
