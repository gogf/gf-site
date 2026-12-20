---
title: "ORM链式操作-字段过滤"
url: "https://goframe.org/docs/core/gdb-chaining-fields-filtering"
markdown_url: "https://goframe.org/docs/core/gdb-chaining-fields-filtering.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "核心组件"
category: "核心组件 / 数据库ORM / ORM链式操作"
published: "2024-10-21"
updated: "2026-12-18"
description: "详细介绍在 GoFrame 框架中进行 ORM 数据库操作时的字段过滤机制，包括 Fields、FieldsPrefix、FieldsEx、FieldsExPrefix 在单表与 Join 联表查询中的字段筛选与排除用法，OmitEmpty 与 OmitNil 系列空值过滤方法、do 对象自动过滤以及内置表结构自动字段过滤特性。"
keywords: ["GoFrame", "GoFrame框架", "ORM", "ORM链式操作", "字段过滤", "Fields", "FieldsPrefix", "FieldsEx", "FieldsExPrefix", "联表字段排除", "OmitEmpty", "OmitEmptyWhere", "OmitEmptyData", "OmitNil", "OmitNilWhere", "OmitNilData", "do对象", "自动字段过滤"]
---

# ORM链式操作-字段过滤

## `Fields/FieldsEx` 字段过滤

相关方法定义：

```go
func (m *Model) Fields(fieldNamesOrMapStruct ...any) *Model
func (m *Model) FieldsPrefix(prefixOrAlias string, fieldNamesOrMapStruct ...any) *Model
func (m *Model) FieldsEx(fieldNamesOrMapStruct ...any) *Model
func (m *Model) FieldsExPrefix(prefixOrAlias string, fieldNamesOrMapStruct ...any) *Model
```

1. `Fields`：用于指定需要操作的表字段，可用于查询字段、写入字段、更新字段等过滤；支持字符串、字符串切片、`map`、`struct`、`gdb.Raw` 等参数。
2. `FieldsPrefix`：与 `Fields` 功能一致，但会为每个字段自动添加指定的表名或别名作为前缀，常用于多表 `Join` 联表查询。
3. `FieldsEx`：用于指定需要排除的例外字段，可用于查询字段、写入字段、更新字段等过滤；在 `Join` 联表查询中用于排除**主表**的指定字段。
4. `FieldsExPrefix`：与 `FieldsEx` 功能一致，但支持为排除字段指定表名或别名前缀，常用于在 `Join` 联表查询中精准排除主表或关联表的字段。

### `Fields` 示例

假设 `user` 表有 4 个字段：`uid`、`nickname`、`passport`、`password`。

1. 查询字段过滤

   ```go
   // SELECT `uid`,`nickname` FROM `user` ORDER BY `uid` asc
   g.Model("user").Fields("uid, nickname").Order("uid asc").All()
   ```

2. 写入字段过滤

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

3. 支持 `gdb.Raw` 输入

   ```go
   // SELECT 1 FROM `user` WHERE `id`=10
   g.Model("user").Fields(gdb.Raw("1")).Where("id", 10).Value()
   ```

### `FieldsPrefix` 示例

在多表 `Join` 联表查询中，使用 `FieldsPrefix` 可以方便地为不同表的查询字段自动添加前缀或别名，避免同名字段冲突：

```go
// SELECT `u`.`uid`,`u`.`nickname`,`ud`.`site` FROM `user` AS `u` LEFT JOIN `user_detail` AS `ud` ON (ud.uid=u.uid) WHERE `u`.`uid`=1
g.Model("user", "u").
    LeftJoin("user_detail", "ud", "ud.uid=u.uid").
    FieldsPrefix("u", "uid, nickname").
    FieldsPrefix("ud", "site").
    Where("u.uid", 1).
    All()
```

### `FieldsEx` 与 `FieldsExPrefix` 示例

假设 `user` 表有 4 个字段：`uid`、`nickname`、`passport`、`password`；`user_detail` 表有 3 个字段：`uid`、`site`、`address`。

1. 单表查询字段排除

   ```go
   // SELECT `uid`,`nickname` FROM `user`
   g.Model("user").FieldsEx("passport, password").All()
   ```

2. 写入字段排除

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

3. `Join` 联表查询字段排除

   在 `Join` 联表查询中，无需手写冗长的 `Fields` 列表即可直接使用 `FieldsEx`（排除主表字段）与 `FieldsExPrefix`（排除指定别名或表名的字段），`gdb` 会自动展开所有关联表的字段并剔除指定列：

   ```go
   // 使用 FieldsEx 排除主表 u 的 passport、password，使用 FieldsExPrefix 排除关联表 ud 的 uid
   // SELECT `u`.`uid`,`u`.`nickname`,`ud`.`site`,`ud`.`address` FROM `user` AS `u` LEFT JOIN `user_detail` AS `ud` ON (ud.uid=u.uid) WHERE `u`.`uid`=1
   g.Model("user", "u").
       LeftJoin("user_detail", "ud", "ud.uid=u.uid").
       FieldsEx("passport", "password").
       FieldsExPrefix("ud", "uid").
       Where("u.uid", 1).
       All()
   ```

   也可以对主表和关联表均使用 `FieldsExPrefix` 指定各自的前缀或表名（当配置了表前缀时，传入不带前缀的逻辑表名或带前缀的完整表名均可识别）：

   ```go
   // SELECT `u`.`uid`,`u`.`nickname`,`ud`.`site`,`ud`.`address` FROM `user` AS `u` LEFT JOIN `user_detail` AS `ud` ON (ud.uid=u.uid) WHERE `u`.`uid`=1
   g.Model("user").As("u").
       LeftJoin("user_detail", "ud", "ud.uid=u.uid").
       FieldsExPrefix("u", "passport", "password").
       FieldsExPrefix("ud", "uid").
       Where("u.uid", 1).
       All()
   ```

## `OmitEmpty` 空值过滤

当 `map`/`struct` 中存在空值（如 `nil`、`""`、`0`、空切片等）时，默认情况下 `gdb` 会将其当作正常输入参数处理，从而写入或更新到数据表，或参与 `WHERE` 条件拼接。`OmitEmpty` 特性可以在执行数据库操作前自动过滤这些空值字段。

相关方法：

```go
func (m *Model) OmitEmpty() *Model
func (m *Model) OmitEmptyWhere() *Model
func (m *Model) OmitEmptyData() *Model
```

`OmitEmpty` 方法会同时过滤 `Where` 及 `Data` 中的空值数据，而通过 `OmitEmptyWhere`/`OmitEmptyData` 方法可以分别只对 `Where` 条件或 `Data` 数据执行空值过滤。

### 写入/更新操作

空值会影响写入/更新操作方法（如 `Insert`、`Replace`、`Update`、`Save`）。例如（以 `map` 为例，`struct` 同理）：

```go
// UPDATE `user` SET `name`='john',`update_time`=null WHERE `id`=1
g.Model("user").Data(g.Map{
    "name":        "john",
    "update_time": nil,
}).Where("id", 1).Update()
```

通过 `OmitEmpty` 过滤空值后：

```go
// UPDATE `user` SET `name`='john' WHERE `id`=1
g.Model("user").OmitEmpty().Data(g.Map{
    "name":        "john",
    "update_time": nil,
}).Where("id", 1).Update()
```

对于 `struct` 数据参数，同样支持空值过滤：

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
注意：在批量写入/更新操作中 `OmitEmpty` 方法将会失效，因为在批量操作中必须保证每条写入记录的字段结构是一致的。
:::

关于 `omitempty` 标签与 `OmitEmpty` 方法：

1. 针对于 `struct` 的空值过滤，大家可能会想到 `omitempty` 标签。该标签常用于 `JSON` 序列化时的空值省略，也在部分第三方 `ORM` 库中用于控制 `struct` 到数据表字段的空值过滤。
2. 在 `GoFrame ORM` 中，不建议通过给 `struct` 添加 `omitempty` 标签来控制数据库字段过滤，而推荐使用 `OmitEmpty` 方法。标签一旦固定在 `struct` 定义上便无法按场景灵活切换；而使用 `OmitEmpty` 方法可以让开发者根据具体业务场景按需决定是否过滤空值，更加灵活可控。

### 数据查询操作

空值同样会影响查询操作中的 `Where` 条件参数，可以通过 `OmitEmpty` 或 `OmitEmptyWhere` 过滤条件中的空值：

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

## `OmitNil` 空值过滤

### 基本介绍

当 `map`/`struct` 中存在 `nil` 值时，默认情况下 `gdb` 会将其当作正常输入参数处理。`OmitNil` 特性可以在执行操作前过滤值为 `nil` 的字段。与 `OmitEmpty` 的区别在于，`OmitNil` **只会**过滤值为 `nil` 的字段，其他零值（如 `""`、`0`、`false`）不会被过滤。

相关方法：

```go
func (m *Model) OmitNil() *Model
func (m *Model) OmitNilWhere() *Model
func (m *Model) OmitNilData() *Model
```

`OmitNil` 方法会同时过滤 `Where` 及 `Data` 中的 `nil` 值数据，而通过 `OmitNilWhere`/`OmitNilData` 方法可以分别只对 `Where` 条件或 `Data` 数据执行 `nil` 值过滤。

### 使用 `do` 对象进行字段过滤

在标准 `GoFrame` 工程中，通过 `gf gen dao` 或 `make dao` 指令会自动根据数据库表结构生成 `dao`/`entity`/`do` 文件。`do` 结构体带有 `g.Meta` 的 `orm:"table:..., do:true"` 标签且字段类型为 `any` 或指针类型，当将其传入 `Data` 或 `Where` 时，`gdb` 会自动启用 `OmitNil` 机制过滤未赋值的 `nil` 字段，同时保留显式赋值的 `""`、`0` 等零值：

生成的 `do` 对象结构体定义示例：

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

数据写入：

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

数据查询：

```go
var user *entity.User
err = dao.User.Ctx(ctx).Where(do.User{
    Passport: in.Passport,
    Password: in.Password,
}).Scan(&user)
```

## 自动字段过滤（内置特性）

`gdb` 会自动读取并缓存数据表的字段结构信息，在写入、更新及查询条件解析时，会自动过滤掉输入参数（`map`/`struct`/`[]map` 等）中不属于目标数据表结构的无效字段，无需调用额外方法。

例如，假设 `user` 表仅有 4 个字段：`uid`、`nickname`、`passport`、`password`：

```go
// 不存在的字段 id 会被自动过滤，不会引发未知列 SQL 错误
// INSERT INTO `user`(`uid`,`passport`,`password`) VALUES(1,'john','123456')
r, err := g.Model("user").Data(g.Map{
    "id":       1,
    "uid":      1,
    "passport": "john",
    "password": "123456",
}).Insert()
```

:::note
自动字段过滤功能在 `GoFrame v2` 中已内置并默认开启，早期 `v1` 版本中的 `Model.Filter()` 方法已被彻底移除，请直接调用 `Data`/`Where` 等链式方法，无需再调用 `Filter()`。
:::
