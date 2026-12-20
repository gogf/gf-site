---
title: "模型关联-静态关联-With特性"
url: "https://goframe.org/docs/core/gdb-chaining-relation-with"
markdown_url: "https://goframe.org/docs/core/gdb-chaining-relation-with.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "核心组件"
category: "核心组件 / 数据库ORM / ORM链式操作 / ORM链式操作-模型关联"
published: "2024-10-21"
updated: "2026-12-18"
description: "详细介绍GoFrame框架ORM中的With/WithAll静态模型关联特性，通过完整示例讲解表结构与模型定义、事务数据写入、单条与列表关联查询、where/order多字段排序/unscoped/chunk分批查询标签、嵌套分层批量查询、TableName接口自定义表名以及DB.With/TX.With快捷入口。"
keywords: ["GoFrame", "GoFrame框架", "With特性", "WithAll", "ORM", "gdb", "模型关联", "静态关联", "分批查询", "chunk", "递归关联", "TableName", "gmeta", "数据查询", "事务操作", "多字段排序", "unscoped"]
---

# 模型关联-静态关联-With特性

## 一、设计背景

大家都知道易用性和易维护性一直是 `GoFrame` 努力建设的方向，也是 `GoFrame` 有别于其他框架和组件的一大差异。`GoFrame` 没有采用其他 `ORM` 常见的 `BelongsTo`、`HasOne`、`HasMany`、`ManyToMany` 这样的模型关联设计，因为这类关联关系维护较繁琐（例如外键约束、额外的标签备注等），对开发者有一定心智负担。框架不倾向于向模型结构体中注入过多复杂的标签内容、关联属性或方法，并持续简化设计，目标是使模型关联查询尽可能易于理解、使用便捷。在之前推出了 `ScanList` 方案，建议大家在继续了解 `With` 特性之前先阅读 [模型关联-动态关联-ScanList](https://goframe.org/docs/core/gdb-chaining-relation-scan-list)。

经过一系列的项目实践，我们发现 `ScanList` 虽然从运行时业务逻辑的角度维护了模型关联关系，但在大量关联场景下编码仍然不够简洁。因此，框架进一步推出了可以通过模型结构体标签声明关联关系的 `With` 模型关联特性。可以把 `With` 特性看作 `ScanList` 与模型关联关系声明的一种结合与增强。

:::warning
`With` 特性目前属于实验性特性。
:::

## 二、举个例子

我们先来看一个简单的示例，便于大家更好理解 `With` 特性。该示例源自前面 `ScanList` 章节的同一业务场景的改进版。

### 1、表结构

```sql
# 用户表
CREATE TABLE `user` (
  `id` int(10) unsigned NOT NULL AUTO_INCREMENT,
  `name` varchar(45) NOT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8;

# 用户详情
CREATE TABLE `user_detail` (
  `uid` int(10) unsigned NOT NULL AUTO_INCREMENT,
  `address` varchar(45) NOT NULL,
  PRIMARY KEY (`uid`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8;

# 用户学分
CREATE TABLE `user_scores` (
  `id` int(10) unsigned NOT NULL AUTO_INCREMENT,
  `uid` int(10) unsigned NOT NULL,
  `score` int(10) unsigned NOT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8;
```

### 2、数据模型

根据表定义，我们可以得知：

1. 用户表与用户详情是 `1:1` 关系。
2. 用户表与用户学分是 `1:N` 关系。
3. 这里并没有单独演示 `N:N` 的关系，因为相比 `1:N` 只是多了一层关联或一次查询，最终处理方式与 `1:N` 类似。

那么 `Go` 的模型可定义如下：

```go
// 用户详情
type UserDetail struct {
	g.Meta  `orm:"table:user_detail"`
	Uid     int    `json:"uid"`
	Address string `json:"address"`
}

// 用户学分
type UserScores struct {
	g.Meta `orm:"table:user_scores"`
	Id     int `json:"id"`
	Uid    int `json:"uid"`
	Score  int `json:"score"`
}

// 用户信息
type User struct {
	g.Meta     `orm:"table:user"`
	Id         int           `json:"id"`
	Name       string        `json:"name"`
	UserDetail *UserDetail   `orm:"with:uid=id"`
	UserScores []*UserScores `orm:"with:uid=id"`
}
```

### 3、数据写入

为简化示例，我们这里创建 `5` 条用户数据，采用事务操作方式写入：

- 用户信息，`id` 为 `1-5`，`name` 为 `name_1` 到 `name_5`。
- 同时创建 `5` 条用户详情数据，`address` 为 `address_1` 到 `address_5`。
- 每个用户创建 `5` 条学分信息，学分为 `1-5`。

:::tip
在 `g.DB().Transaction` 闭包内执行数据库写入时，需要使用事务对象 `tx.Model(...)`（或者通过 `g.Model(...).Ctx(ctx)` 传入事务上下文 `ctx`），否则操作不会在当前事务中执行。
:::

```go
err := g.DB().Transaction(ctx, func(ctx context.Context, tx gdb.TX) error {
	for i := 1; i <= 5; i++ {
		// User.
		user := User{
			Name: fmt.Sprintf(`name_%d`, i),
		}
		lastInsertId, err := tx.Model(user).Data(user).OmitEmpty().InsertAndGetId()
		if err != nil {
			return err
		}
		// Detail.
		userDetail := UserDetail{
			Uid:     int(lastInsertId),
			Address: fmt.Sprintf(`address_%d`, lastInsertId),
		}
		_, err = tx.Model(userDetail).Data(userDetail).OmitEmpty().Insert()
		if err != nil {
			return err
		}
		// Scores.
		for j := 1; j <= 5; j++ {
			userScore := UserScores{
				Uid:   int(lastInsertId),
				Score: j,
			}
			_, err = tx.Model(userScore).Data(userScore).OmitEmpty().Insert()
			if err != nil {
				return err
			}
		}
	}
	return nil
})
```

执行成功后，数据库数据如下：

```text
mysql> show tables;
+----------------+
| Tables_in_test |
+----------------+
| user           |
| user_detail    |
| user_scores    |
+----------------+
3 rows in set (0.01 sec)

mysql> select * from `user`;
+----+--------+
| id | name   |
+----+--------+
|  1 | name_1 |
|  2 | name_2 |
|  3 | name_3 |
|  4 | name_4 |
|  5 | name_5 |
+----+--------+
5 rows in set (0.01 sec)

mysql> select * from `user_detail`;
+-----+-----------+
| uid | address   |
+-----+-----------+
|   1 | address_1 |
|   2 | address_2 |
|   3 | address_3 |
|   4 | address_4 |
|   5 | address_5 |
+-----+-----------+
5 rows in set (0.00 sec)

mysql> select * from `user_scores`;
+----+-----+-------+
| id | uid | score |
+----+-----+-------+
|  1 |   1 |     1 |
|  2 |   1 |     2 |
|  3 |   1 |     3 |
|  4 |   1 |     4 |
|  5 |   1 |     5 |
|  6 |   2 |     1 |
|  7 |   2 |     2 |
|  8 |   2 |     3 |
|  9 |   2 |     4 |
| 10 |   2 |     5 |
| 11 |   3 |     1 |
| 12 |   3 |     2 |
| 13 |   3 |     3 |
| 14 |   3 |     4 |
| 15 |   3 |     5 |
| 16 |   4 |     1 |
| 17 |   4 |     2 |
| 18 |   4 |     3 |
| 19 |   4 |     4 |
| 20 |   4 |     5 |
| 21 |   5 |     1 |
| 22 |   5 |     2 |
| 23 |   5 |     3 |
| 24 |   5 |     4 |
| 25 |   5 |     5 |
+----+-----+-------+
25 rows in set (0.00 sec)
```

### 4、数据查询

在 `With` 特性下，数据查询非常简便。例如，查询单条用户数据及其所有关联模型：

```go
// 重新展示模型定义，方便对照阅读
// 用户详情
type UserDetail struct {
	g.Meta  `orm:"table:user_detail"`
	Uid     int    `json:"uid"`
	Address string `json:"address"`
}

// 用户学分
type UserScores struct {
	g.Meta `orm:"table:user_scores"`
	Id     int `json:"id"`
	Uid    int `json:"uid"`
	Score  int `json:"score"`
}

// 用户信息
type User struct {
	g.Meta     `orm:"table:user"`
	Id         int           `json:"id"`
	Name       string        `json:"name"`
	UserDetail *UserDetail   `orm:"with:uid=id"`
	UserScores []*UserScores `orm:"with:uid=id"`
}

var user *User
// WithAll 会查询带有 with 标签的字段，这里将同时查询 UserDetail 和 UserScores 对应的表
err := g.Model(User{}).WithAll().Where("id", 3).Scan(&user)
```

以上语句将会查询用户 ID 为 `3` 的用户信息、用户详情以及用户学分信息，底层自动执行以下 `SQL` 语句：

```text
2021-05-02 22:29:52.634 [DEBU] [  2 ms] [default] SHOW FULL COLUMNS FROM `user`
2021-05-02 22:29:52.635 [DEBU] [  1 ms] [default] SELECT * FROM `user` WHERE `id`=3 LIMIT 1
2021-05-02 22:29:52.636 [DEBU] [  1 ms] [default] SHOW FULL COLUMNS FROM `user_detail`
2021-05-02 22:29:52.637 [DEBU] [  1 ms] [default] SELECT `uid`,`address` FROM `user_detail` WHERE `uid`=3 LIMIT 1
2021-05-02 22:29:52.643 [DEBU] [  6 ms] [default] SHOW FULL COLUMNS FROM `user_scores`
2021-05-02 22:29:52.644 [DEBU] [  0 ms] [default] SELECT `id`,`uid`,`score` FROM `user_scores` WHERE `uid`=3
```

执行后，通过 `g.Dump(user)` 打印的用户信息如下：

```js
{
    Id:         3,
    Name:       "name_3",
    UserDetail: {
        Uid:     3,
        Address: "address_3",
    },
    UserScores: [
        {
            Id:    11,
            Uid:   3,
            Score: 1,
        },
        {
            Id:    12,
            Uid:   3,
            Score: 2,
        },
        {
            Id:    13,
            Uid:   3,
            Score: 3,
        },
        {
            Id:    14,
            Uid:   3,
            Score: 4,
        },
        {
            Id:    15,
            Uid:   3,
            Score: 5,
        },
    ],
}
```

### 5、列表查询

来看一个通过 `With` 特性查询列表的示例：

```go
var users []*User
// With(UserDetail{}) 只查询 User 结构体中 UserDetail 对应的表
err := g.Model(users).With(UserDetail{}).Where("id>?", 3).Scan(&users)
```

执行后，通过 `g.Dump(users)` 打印用户数据如下：

```js
[
    {
        Id:         4,
        Name:       "name_4",
        UserDetail: {
            Uid:     4,
            Address: "address_4",
        },
        UserScores: [],
    },
    {
        Id:         5,
        Name:       "name_5",
        UserDetail: {
            Uid:     5,
            Address: "address_5",
        },
        UserScores: [],
    },
]
```

### 6、条件与多字段排序

通过 `With` 特性关联时可以指定关联的额外条件，以及在多数据结果下指定排序规则。其中 `order` 子标签支持逗号分隔的多字段排序。例如：

```go
type User struct {
	g.Meta     `orm:"table:user"`
	Id         int           `json:"id"`
	Name       string        `json:"name"`
	UserDetail *UserDetail   `orm:"with:uid=id, where:uid > 3"`
	UserScores []*UserScores `orm:"with:uid=id, where:score>1 and score<5, order:score desc, id asc"`
}
```

通过 `orm` 标签中的 `where` 子标签以及 `order` 子标签，可以灵活指定额外关联条件以及排序规则（当 `order` 后包含逗号分隔的多个排序字段时，如 `order:score desc, id asc`，ORM 会自动合并为 `ORDER BY score desc,id asc`）。

### 7、`unscoped` 标签

在 `with` 结构体标签中，支持使用 `unscoped` 特性以忽略关联表的软删除与自动时间维护过滤条件，例如：

```go
type User struct {
	g.Meta     `orm:"table:user"`
	Id         int           `json:"id"`
	Name       string        `json:"name"`
	UserDetail *UserDetail   `orm:"with:uid=id, unscoped:true"`
	UserScores []*UserScores `orm:"with:uid=id, unscoped:true"`
}
```

### 8、分批查询（`chunk` 标签）

在列表关联查询（包括多层嵌套关联）中，`With` 会收集当前层所有父记录的唯一关联键值并构造 `WHERE ... IN (...)` 批量查询。为避免关联键数量过大触发数据库对 `IN` 列表或参数个数的上限（例如 `Oracle` 的 `1000` 个表达式限制、`SQL Server` 的 `2100` 个参数限制），列表关联查询默认按 **`500`** 条（`defaultWithChunkSize = 500`）对 `IN` 键值自动分批查询并合并结果。

如果需要自定义单批查询的键值数量，可以在 `orm` 标签中通过 `chunk` 子标签进行配置；设置 `chunk:0` 可关闭分批：

```go
type User struct {
	g.Meta     `orm:"table:user"`
	Id         int           `json:"id"`
	Name       string        `json:"name"`
	UserDetail *UserDetail   `orm:"with:uid=id, chunk:200"` // 每批最多查询 200 个关联键
	UserScores []*UserScores `orm:"with:uid=id, chunk:0"`   // 关闭分批，单条 IN 查询全部关联键
}
```

:::tip
- 分批查询仅作用于取数阶段：各批次结果合并后再统一执行一次绑定，同一父记录下的子记录始终在同一批次内，且不会导致更深层的嵌套关联随批次数放大。
- `where`、`order`、`unscoped`、`cache` 均逐批生效，模型钩子（`Hook`）也会按每批查询触发一次。
:::

### 9、`orm` 关联子标签汇总

| 子标签 | 必填 | 示例 | 说明 |
| --- | --- | --- | --- |
| `with` | 是 | `with:uid=id` / `with:uid` | 指定关联表字段与当前结构体关联字段的映射关系 |
| `where` | 否 | `where:score>1 and score<5` | 为关联查询附加额外的 `WHERE` 过滤条件 |
| `order` | 否 | `order:score desc, id asc` | 为关联查询指定排序规则，支持逗号分隔多字段排序 |
| `unscoped` | 否 | `unscoped:true` | 为 `true` 时忽略关联表的软删除与自动时间维护特性 |
| `chunk` | 否 | `chunk:200` / `chunk:0` | 列表关联查询中单条 `IN` 条件的分批大小，默认 `500`，设为 `0` 关闭分批 |

## 三、详细说明

想必您一定对上面的某些使用方式比较好奇，比如 `gmeta` 包与 `TableName()` 表名解析、`With`/`WithAll` 与 `DB.With`/`TX.With`、`orm` 标签中的 `with` 语句等等，接下来我们逐一详细说明。

### 1、表名解析（`TableName()` 与 `gmeta`）

在使用 `With` 特性或向 `Model(...)` 直接传入结构体对象时，ORM 按以下**优先级顺序**解析结构体对应的数据表名：

1. **实现 `TableName() string` 接口（最高优先级）**：结构体可自定义 `TableName() string` 方法动态返回表名（例如直接复用代码生成的 `dao.UserDetail.Table()`）。
2. **嵌入 `g.Meta`（`gmeta.Meta`）并标注 `orm:"table:..."` 标签**：通过 `gmeta` 元数据静态指定表名，详情请参考章节 [元数据-gmeta](https://goframe.org/docs/components/util-gmeta)。
3. **自动转换为蛇形命名（默认兜底）**：若既未实现 `TableName() string`，也未嵌入 `g.Meta` 的 `table` 标签，则自动取结构体名称的蛇形命名（`snake_case`），例如 `UserDetail` 对应 `user_detail`，`UserScores` 对应 `user_scores`。

使用 `g.Meta` 指定表名示例：

```go
type UserDetail struct {
	g.Meta  `orm:"table:user_detail"`
	Uid     int    `json:"uid"`
	Address string `json:"address"`
}
```

使用 `TableName() string` 接口自定义表名示例：

```go
type UserDetail struct {
	Uid     int    `json:"uid"`
	Address string `json:"address"`
}

// 若在父结构体中使用指针字段（如 *UserDetail），建议使用指针接收者且不解引用接收者，
// 以避免对 nil 指针调用值接收者方法；若使用值类型字段（如 UserDetail），值接收者即可。
func (*UserDetail) TableName() string {
	return "user_detail"
}
```

### 2、模型关联指定

在如下结构体中：

```go
type User struct {
	g.Meta     `orm:"table:user"`
	Id         int           `json:"id"`
	Name       string        `json:"name"`
	UserDetail *UserDetail   `orm:"with:uid=id"`
	UserScores []*UserScores `orm:"with:uid=id"`
}
```

我们通过给指定的结构体属性绑定 `orm` 标签，并在 `orm` 标签中通过 `with` 语句指定当前结构体（数据表）与目标结构体（数据表）的关联关系，`with` 语句的语法如下：

```text
with:当前属性对应表关联字段=当前结构体对应数据表关联字段
```

并且字段名称**忽略大小写以及特殊字符匹配**，例如以下形式的关联关系都能够自动识别：

```text
with:UID=ID
with:Uid=Id
with:U_ID=id
```

如果两个表的关联字段名称相同，也可以只写一个字段名，例如：

```text
with:uid
```

在本示例中，`UserDetail` 属性对应的数据表为 `user_detail`，`UserScores` 属性对应的数据表为 `user_scores`，两者均使用 `uid` 与当前 `User` 结构体对应的 `user` 表的 `id` 字段进行关联。

### 3、`With` / `WithAll` 与快捷入口

#### 1）基本介绍

默认情况下，即使结构体属性中的 `orm` 标签带有 `with` 语句，`ORM` 组件也不会默认启用关联查询，而是需要显式调用 `With` 或 `WithAll` 方法来开启：

- `Model.With(objects ...any) *Model`：指定启用关联查询的属性对象，可多次链式调用，也可一次传入多个关联对象。
- `Model.WithAll() *Model`：启用操作对象中所有带有 `with` 语句的属性结构体关联查询。
- `DB.With(objects ...any) *Model` / `TX.With(object any) *Model`：在 `gdb.DB` 或事务对象 `gdb.TX` 上提供的快捷入口，用于直接基于主模型对象创建 `*gdb.Model`，随后再链式调用 `.With(...)` 或 `.WithAll()` 指定要加载的关联属性。

```go
// DB.With 快捷入口示例（先传入主模型 User{} 初始化主表，再链式指定关联模型）
var user *User
err := g.DB().With(User{}).With(UserDetail{}, UserScores{}).Where("id", 3).Scan(&user)

// 或结合 WithAll
err = g.DB().With(User{}).WithAll().Where("id", 3).Scan(&user)

// 在事务中使用 TX.With 快捷入口
err = g.DB().Transaction(ctx, func(ctx context.Context, tx gdb.TX) error {
	var u *User
	return tx.With(User{}).WithAll().Where("id", 3).Scan(&u)
})
```

:::tip
调用 `g.DB().With(User{})` 或 `tx.With(User{})` 时，首次调用用于根据 `User{}` 的元数据确定主表并返回 `*gdb.Model`，请不要把主模型与关联模型合并写在同一次 `g.DB().With(...)` 调用中，而应像上面那样链式调用 `.With(User{}).With(UserDetail{}, UserScores{})` 或 `.With(User{}).WithAll()`。
:::

在本示例中，`WithAll()` 自动启用了 `User` 中所有带有 `with` 标签的属性查询，它等价于：

```go
var user *User
err := g.Model(User{}).With(UserDetail{}, UserScores{}).Where("id", 3).Scan(&user)
```

也可以传入结构体属性字段值：

```go
var user *User
err := g.Model(User{}).With(User{}.UserDetail, User{}.UserScores).Where("id", 3).Scan(&user)
```

#### 2）仅关联用户详情模型

假如我们只需要查询用户详情，不需要查询用户学分，可以使用 `With` 仅指定 `UserDetail`：

```go
var user *User
err := g.Model(User{}).With(UserDetail{}).Where("id", 3).Scan(&user)
```

也可以这样写：

```go
var user *User
err := g.Model(User{}).With(User{}.UserDetail).Where("id", 3).Scan(&user)
```

执行后，通过 `g.Dump(user)` 打印用户数据如下：

```js
{
    "id": 3,
    "name": "name_3",
    "UserDetail": {
        "uid": 3,
        "address": "address_3"
    },
    "UserScores": []
}
```

#### 3）仅关联用户学分模型

我们也可以只关联查询用户学分信息，例如：

```go
var user *User
err := g.Model(User{}).With(UserScores{}).Where("id", 3).Scan(&user)
```

也可以这样写：

```go
var user *User
err := g.Model(User{}).With(User{}.UserScores).Where("id", 3).Scan(&user)
```

执行后，通过 `g.Dump(user)` 打印用户数据如下：

```js
{
    "id": 3,
    "name": "name_3",
    "UserDetail": null,
    "UserScores": [
        {
            "id": 11,
            "uid": 3,
            "score": 1
        },
        {
            "id": 12,
            "uid": 3,
            "score": 2
        },
        {
            "id": 13,
            "uid": 3,
            "score": 3
        },
        {
            "id": 14,
            "uid": 3,
            "score": 4
        },
        {
            "id": 15,
            "uid": 3,
            "score": 5
        }
    ]
}
```

#### 4）不关联任何模型查询

如果不需要关联查询，直接执行普通 `Scan` 即可：

```go
var user *User
err := g.Model(User{}).Where("id", 3).Scan(&user)
```

执行后，通过 `g.Dump(user)` 打印用户数据如下：

```js
{
    "id": 3,
    "name": "name_3",
    "UserDetail": null,
    "UserScores": []
}
```

## 四、使用限制

### 1、字段查询与过滤

可以看到，在上面的示例中并没有手动指定查询字段，但在打印的 `SQL` 日志中可以看到关联查询并不是简单的 `SELECT *`，而是执行了具体的字段列表查询。在 `With` 特性下，ORM 会自动按照关联模型对象的属性列表进行字段查询，属性名与数据表字段自动映射，并自动过滤掉无法映射到数据表的属性。

因此，在 `With` 特性下无法直接通过链式 `Fields` 仅查询关联结构体中的某几个字段。如果只需要查询并赋值部分字段，建议按业务场景对 `model` 数据结构进行裁剪，定义面向具体场景的精简结构体，而不是让单个大结构体复用所有场景。

举个例子，假如我们有一个与数据表字段一一对应的 `CMS` 内容实体 `Content`：

```go
type Content struct {
	Id         uint        `orm:"id,primary"       json:"id"`          // 自增ID
	Key        string      `orm:"key"              json:"key"`         // 唯一键名，用于程序硬编码，一般不常用
	Type       string      `orm:"type"             json:"type"`        // 内容模型: topic, ask, article等，具体由程序定义
	CategoryId uint        `orm:"category_id"      json:"category_id"` // 栏目ID
	UserId     uint        `orm:"user_id"          json:"user_id"`     // 用户ID
	Title      string      `orm:"title"            json:"title"`       // 标题
	Content    string      `orm:"content"          json:"content"`     // 内容
	Sort       uint        `orm:"sort"             json:"sort"`        // 排序，数值越低越靠前，默认为添加时的时间戳，可用于置顶
	Brief      string      `orm:"brief"            json:"brief"`       // 摘要
	Thumb      string      `orm:"thumb"            json:"thumb"`       // 缩略图
	Tags       string      `orm:"tags"             json:"tags"`        // 标签名称列表，以JSON存储
	Referer    string      `orm:"referer"          json:"referer"`     // 内容来源，例如github/gitee
	Status     uint        `orm:"status"           json:"status"`      // 状态 0: 正常, 1: 禁用
	ReplyCount uint        `orm:"reply_count"      json:"reply_count"` // 回复数量
	ViewCount  uint        `orm:"view_count"       json:"view_count"`  // 浏览数量
	ZanCount   uint        `orm:"zan_count"        json:"zan_count"`   // 赞
	CaiCount   uint        `orm:"cai_count"        json:"cai_count"`   // 踩
	CreatedAt  *gtime.Time `orm:"created_at"       json:"created_at"`  // 创建时间
	UpdatedAt  *gtime.Time `orm:"updated_at"       json:"updated_at"`  // 修改时间
}
```

内容列表页不需要展示庞大的 `Content` 正文字段，只需要展示几个摘要字段，此时可以单独定义一个精简的列表模型（字段裁剪）：

```go
type ContentListItem struct {
	Id         uint        `json:"id"`          // 自增ID
	CategoryId uint        `json:"category_id"` // 栏目ID
	UserId     uint        `json:"user_id"`     // 用户ID
	Title      string      `json:"title"`       // 标题
	CreatedAt  *gtime.Time `json:"created_at"`  // 创建时间
	UpdatedAt  *gtime.Time `json:"updated_at"`  // 修改时间
}
```

### 2、必须存在关联字段属性

由于 `With` 特性是通过识别数据结构关联关系并自动执行多条 `SQL` 查询来实现的，因此关联键字段必须存在于对应结构体的属性中，以便 ORM 自动提取关联字段值。简单来说，`with` 标签中指定的两个字段必须分别存在于父结构体与子结构体的属性上。

## 五、递归关联

如果关联的模型属性本身也带有 `with` 标签，ORM 会递归执行关联查询。`With` 特性支持无限层级的递归关联。

在列表查询场景下，从 `v2.10.6` 起，嵌套递归关联采用**按层批量查询**机制：每层会先收集所有父记录的关联对象，再按关联字段统一发出批量 `WHERE ... IN (...)` 查询（并受 `chunk` 标签与默认 `500` 条分批控制），无论是指针结构体（`*Struct`）、值结构体（`Struct`）还是子切片（`[]*Child` / `[]Child`），均避免了多层嵌套下的 `N+1` 查询问题；同时嵌套层的扫描错误也会正确向上返回，不再被静默忽略。

以下递归关联示例仅供参考：

```go
// 用户详情
type UserDetail struct {
	g.Meta  `orm:"table:user_detail"`
	Uid     int    `json:"uid"`
	Address string `json:"address"`
}

// 用户学分 - 必修课
type UserScoresRequired struct {
	g.Meta `orm:"table:user_scores"`
	Id     int `json:"id"`
	Uid    int `json:"uid"`
	Score  int `json:"score"`
}

// 用户学分 - 选修课
type UserScoresOptional struct {
	g.Meta `orm:"table:user_scores"`
	Id     int `json:"id"`
	Uid    int `json:"uid"`
	Score  int `json:"score"`
}

// 用户学分
type UserScores struct {
	g.Meta   `orm:"table:user_scores"`
	Id       int                  `json:"id"`
	Uid      int                  `json:"uid"`
	Required []UserScoresRequired `orm:"with:id, where:type=1"`
	Optional []UserScoresOptional `orm:"with:id, where:type=2"`
}

// 用户信息
type User struct {
	g.Meta     `orm:"table:user"`
	Id         int           `json:"id"`
	Name       string        `json:"name"`
	UserDetail *UserDetail   `orm:"with:uid=id"`
	UserScores []*UserScores `orm:"with:uid=id"`
}
```

## 六、模型示例

根据当前的数据表，下面给出更多常见的模型编写示例供参考。

### 1、关联模型嵌套

```go
type UserDetail struct {
	g.Meta  `orm:"table:user_detail"`
	Uid     int    `json:"uid"`
	Address string `json:"address"`
}

type UserScores struct {
	g.Meta `orm:"table:user_scores"`
	Id     int `json:"id"`
	Uid    int `json:"uid"`
	Score  int `json:"score"`
}

type User struct {
	g.Meta      `orm:"table:user"`
	*UserDetail `orm:"with:uid=id"`
	Id          int           `json:"id"`
	Name        string        `json:"name"`
	UserScores  []*UserScores `orm:"with:uid=id"`
}
```

嵌套的模型还支持继续嵌入结构体，ORM 会自动完成数据映射与赋值。例如：

```go
type UserDetail struct {
	Uid     int    `json:"uid"`
	Address string `json:"address"`
}

type UserDetailEmbedded struct {
	UserDetail
}

type UserScores struct {
	Id    int `json:"id"`
	Uid   int `json:"uid"`
	Score int `json:"score"`
}

type User struct {
	*UserDetailEmbedded `orm:"with:uid=id"`
	Id                  int           `json:"id"`
	Name                string        `json:"name"`
	UserScores          []*UserScores `orm:"with:uid=id"`
}
```

### 2、基础模型嵌套

```go
type UserDetail struct {
	g.Meta  `orm:"table:user_detail"`
	Uid     int    `json:"uid"`
	Address string `json:"address"`
}

type UserScores struct {
	g.Meta `orm:"table:user_scores"`
	Id     int `json:"id"`
	Uid    int `json:"uid"`
	Score  int `json:"score"`
}

type UserEmbedded struct {
	Id   int    `json:"id"`
	Name string `json:"name"`
}

type User struct {
	g.Meta `orm:"table:user"`
	UserEmbedded
	*UserDetail `orm:"with:uid=id"`
	UserScores  []*UserScores `orm:"with:uid=id"`
}
```

### 3、模型不带 `meta` 信息

模型中的 `g.Meta` 主要用于指定数据表名称。当结构体既未实现 `TableName() string` 方法也不存在 `g.Meta` 信息时，查询的数据表将会自动采用结构体名称的 `CaseSnake`（蛇形命名）。例如，`UserDetail` 将自动映射到 `user_detail` 表，`UserScores` 将自动映射到 `user_scores` 表。

```go
type UserDetail struct {
	Uid     int    `json:"uid"`
	Address string `json:"address"`
}

type UserScores struct {
	Id    int `json:"id"`
	Uid   int `json:"uid"`
	Score int `json:"score"`
}

type User struct {
	*UserDetail `orm:"with:uid=id"`
	Id          int           `json:"id"`
	Name        string        `json:"name"`
	UserScores  []*UserScores `orm:"with:uid=id"`
}
```

### 4、通过 `TableName()` 接口自定义表名

如果不希望在结构体中嵌入 `g.Meta`，也可以直接实现 `TableName() string` 接口自定义表名（适用于动态分表或复用 `dao` 表名常量）：

```go
type UserDetail struct {
	Uid     int    `json:"uid"`
	Address string `json:"address"`
}

func (*UserDetail) TableName() string {
	return "user_detail"
}

type UserScores struct {
	Id    int `json:"id"`
	Uid   int `json:"uid"`
	Score int `json:"score"`
}

func (*UserScores) TableName() string {
	return "user_scores"
}

type User struct {
	Id         int           `json:"id"`
	Name       string        `json:"name"`
	UserDetail *UserDetail   `orm:"with:uid=id"`
	UserScores []*UserScores `orm:"with:uid=id"`
}

func (User) TableName() string {
	return "user"
}
```

## 七、后续改进

- 目前 `With` 特性仅实现了查询操作，还不支持关联写入、更新等操作。
