---
title: "模型关联-动态关联-ScanList"
url: "https://goframe.org/docs/core/gdb-chaining-relation-scan-list"
markdown_url: "https://goframe.org/docs/core/gdb-chaining-relation-scan-list.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "核心组件"
category: "核心组件 / 数据库ORM / ORM链式操作 / ORM链式操作-模型关联"
published: "2024-10-21"
updated: "2026-12-18"
description: "详细介绍GoFrame框架ORM中的动态模型关联方案ScanList，通过用户、用户详情、用户学分的1:1与1:N完整示例，讲解事务写入、单条Scan查询、多条Model.ScanList与Result.ScanList动态关联绑定，以及ListItemValues与ListItemValuesUnique方法定义和用法。"
keywords: ["GoFrame", "GoFrame框架", "ORM", "gdb", "模型关联", "动态关联", "ScanList", "Result.ScanList", "Model.ScanList", "ListItemValues", "ListItemValuesUnique", "一对一关联", "一对多关联", "事务处理", "数据绑定"]
---

# 模型关联-动态关联-ScanList

`GoFrame` 的 `ORM` 没有采用其他 `ORM` 常见的 `BelongsTo`、`HasOne`、`HasMany`、`ManyToMany` 这样的模型关联设计，因为这类关联关系维护较繁琐（例如外键约束、额外的标签备注等），对开发者有一定心智负担。因此 `GoFrame` 不倾向于向模型结构体中注入过多复杂的标签内容、关联属性或方法，并一如既往地简化设计，目标是使模型关联查询尽可能易于理解、使用便捷。

:::warning
`GoFrame ORM` 提供的 `ScanList` 动态模型关联方案从 `v1.13.6` 版本开始提供，目前属于实验性特性。如果希望在模型结构体中通过标签声明静态关联，也可以参考 [模型关联-静态关联-With特性](https://goframe.org/docs/core/gdb-chaining-relation-with)。
:::

下面通过一个完整示例介绍 `ScanList` 动态模型关联的用法。

## 数据结构

为简化示例，我们这里设计的表尽可能简单，每张表仅包含 3-4 个字段，方便阐述关联关系。

```sql
# 用户表
CREATE TABLE `user` (
  `uid` int(10) unsigned NOT NULL AUTO_INCREMENT,
  `name` varchar(45) NOT NULL,
  PRIMARY KEY (`uid`)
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
  `course` varchar(45) NOT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8;
```

## 数据模型

根据表定义，我们可以得知：

1. 用户表与用户详情是 `1:1` 关系。
2. 用户表与用户学分是 `1:N` 关系。
3. 这里并没有单独演示 `N:N` 的关系，因为相比于 `1:N` 的查询只是多了一次关联或一次查询，最终处理方式和 `1:N` 类似。

那么 `Go` 的模型可定义如下：

```go
// 用户表
type EntityUser struct {
	Uid  int    `orm:"uid"`
	Name string `orm:"name"`
}

// 用户详情
type EntityUserDetail struct {
	Uid     int    `orm:"uid"`
	Address string `orm:"address"`
}

// 用户学分
type EntityUserScores struct {
	Id     int    `orm:"id"`
	Uid    int    `orm:"uid"`
	Score  int    `orm:"score"`
	Course string `orm:"course"`
}

// 组合模型，用户信息
type Entity struct {
	User       *EntityUser
	UserDetail *EntityUserDetail
	UserScores []*EntityUserScores
}
```

其中，`EntityUser`、`EntityUserDetail`、`EntityUserScores` 分别对应用户表、用户详情表、用户学分表的数据模型；`Entity` 是一个组合模型，对应一个用户的完整关联信息。

## 数据写入

写入数据时使用数据库事务即可保证多表数据一致性：

```go
err := g.DB().Transaction(ctx, func(ctx context.Context, tx gdb.TX) error {
	r, err := tx.Model("user").Save(EntityUser{
		Name: "john",
	})
	if err != nil {
		return err
	}
	uid, err := r.LastInsertId()
	if err != nil {
		return err
	}
	_, err = tx.Model("user_detail").Save(EntityUserDetail{
		Uid:     int(uid),
		Address: "Beijing DongZhiMen #66",
	})
	if err != nil {
		return err
	}
	_, err = tx.Model("user_scores").Save(g.Slice{
		EntityUserScores{Uid: int(uid), Score: 100, Course: "math"},
		EntityUserScores{Uid: int(uid), Score: 99, Course: "physics"},
	})
	return err
})
```

## 数据查询

### 单条数据记录

查询单条模型数据比较简单，直接使用 `Scan` 方法即可，该方法会自动识别将查询结果绑定到单个对象属性还是切片属性中。例如：

```go
// 定义用户对象
var user Entity
// 查询用户基础数据
// SELECT * FROM `user` WHERE `name`='john'
err := g.Model("user").Scan(&user.User, "name", "john")
if err != nil {
	return err
}
// 查询用户详情数据
// SELECT * FROM `user_detail` WHERE `uid`=1
err = g.Model("user_detail").Scan(&user.UserDetail, "uid", user.User.Uid)
if err != nil {
	return err
}
// 查询用户学分数据
// SELECT * FROM `user_scores` WHERE `uid`=1
err = g.Model("user_scores").Scan(&user.UserScores, "uid", user.User.Uid)
if err != nil {
	return err
}
```

`Scan` 方法在之前的章节中已有详细介绍，此处不再赘述。

### 多条数据记录

查询多条数据记录并将结果绑定到数据模型切片中，需要使用 `ScanList` 方法。该方法需要指定结果字段与目标模型属性的关联关系，底层会遍历切片并自动完成 `1:1` 或 `1:N` 数据绑定。例如：

```go
// 定义用户列表
var users []Entity
// 查询用户基础数据
// SELECT * FROM `user`
err := g.Model("user").ScanList(&users, "User")
if err != nil {
	return err
}
// 查询用户详情数据
// SELECT * FROM `user_detail` WHERE `uid` IN(1,2)
err = g.Model("user_detail").
	WhereIn("uid", gdb.ListItemValuesUnique(users, "User", "Uid")).
	ScanList(&users, "UserDetail", "User", "uid:Uid")
if err != nil {
	return err
}
// 查询用户学分数据
// SELECT * FROM `user_scores` WHERE `uid` IN(1,2)
err = g.Model("user_scores").
	WhereIn("uid", gdb.ListItemValuesUnique(users, "User", "Uid")).
	ScanList(&users, "UserScores", "User", "uid:Uid")
if err != nil {
	return err
}
```

### 对已有 `gdb.Result` 使用 `Result.ScanList`

除了链式模型上的 `Model.ScanList`，`gdb.Result` 结果集类型本身也提供了 `Result.ScanList` 方法，适用于已经通过 `All()`、`GetAll()`、原生 SQL 或缓存拿到 `gdb.Result` 后，再动态绑定到组合结构体切片的场景：

```go
var users []Entity

userRes, err := g.Model("user").All()
if err != nil {
	return err
}
if err = userRes.ScanList(&users, "User"); err != nil {
	return err
}

detailRes, err := g.Model("user_detail").
	WhereIn("uid", gdb.ListItemValuesUnique(users, "User", "Uid")).
	All()
if err != nil {
	return err
}
if err = detailRes.ScanList(&users, "UserDetail", "User", "uid:Uid"); err != nil {
	return err
}

scoreRes, err := g.Model("user_scores").
	WhereIn("uid", gdb.ListItemValuesUnique(users, "User", "Uid")).
	All()
if err != nil {
	return err
}
if err = scoreRes.ScanList(&users, "UserScores", "User", "uid:Uid"); err != nil {
	return err
}
```

## 核心方法说明

上述示例主要涉及以下两个核心 API：

### 1. `Model.ScanList` 与 `Result.ScanList`

方法定义：

```go
// Model.ScanList 执行查询并将结果集绑定到包含复杂结构体属性的目标结构体切片中。
func (m *Model) ScanList(structSlicePointer any, bindToAttrName string, relationAttrNameAndFields ...string) (err error)

// Result.ScanList 将已有的查询结果集 `r` 绑定到包含复杂结构体属性的目标结构体切片中。
// 参数 `structSlicePointer` 必须为 `*[]struct` 或 `*[]*struct` 类型。
func (r Result) ScanList(structSlicePointer any, bindToAttrName string, relationAttrNameAndFields ...string) (err error)
```

参数与绑定规则说明：

- `ScanList(&users, "User")`：将查询到的用户信息数组数据绑定到 `users` 列表中每一项的 `User` 属性上。
- `ScanList(&users, "UserDetail", "User", "uid:Uid")`：将查询到的用户详情数组数据绑定到 `users` 列表中每一项的 `UserDetail` 属性上，并与 `User` 属性通过 `uid:Uid`（也支持 `uid=Uid`；若字段名与属性名相同，也可简写为 `"uid"`）建立关联。其中前面的 `uid` 表示当前查询结果集中的字段名，后面的 `Uid` 表示目标关联对象 `User` 中的属性名。
- `ScanList(&users, "UserScores", "User", "uid:Uid")`：将查询到的用户学分数组数据绑定到 `users` 列表中每一项的 `UserScores` 属性上，并与 `User` 属性通过 `uid:Uid` 建立关联。由于 `UserScores` 是切片类型 `[]*EntityUserScores`，方法内部会自动识别为 `1:N` 关系并完成多条数据绑定。
- **嵌入结构体场景**：如果 `Entity` 直接以匿名嵌入方式包含 `EntityUser`（而非命名为 `User` 字段），可以省略 `relationAttrName` 参数，直接传入关联字段，例如 `ScanList(&users, "UserDetail", "uid")` 或 `ScanList(&users, "UserScores", "uid")`。

:::tip
需要提醒的是，如果关联数据中不存在与当前父记录匹配的记录，对应的指针或切片属性不会被初始化，将保持为 `nil`。
:::

### 2. `ListItemValues` / `ListItemValuesUnique`

方法定义：

```go
// ListItemValues retrieves and returns the elements of all item struct/map with key `key`.
// Note that the parameter `list` should be type of slice which contains elements of map or struct,
// or else it returns an empty slice.
//
// The parameter `list` supports types like:
// []map[string]any
// []map[string]sub-map
// []struct
// []struct:sub-struct
// Note that the sub-map/sub-struct makes sense only if the optional parameter `subKey` is given.
func ListItemValues(list any, key any, subKey ...any) (values []any)

// ListItemValuesUnique retrieves and returns the unique elements of all struct/map with key `key`.
// Note that the parameter `list` should be type of slice which contains elements of map or struct,
// or else it returns an empty slice.
// See gutil.ListItemValuesUnique.
func ListItemValuesUnique(list any, key string, subKey ...any) []any
```

`ListItemValuesUnique` 与 `ListItemValues` 的区别在于前者会自动过滤重复值，保证返回的 `[]any` 切片不包含重复元素。两者均用于从包含 `struct` 或 `map` 的切片中提取指定属性/键的值，方便构造后续的 `WHERE ... IN (...)` 查询条件：

- `gdb.ListItemValuesUnique(users, "Uid")`：提取 `users` 切片中每一项的 `Uid` 属性，去重后返回 `[]any`。
- `gdb.ListItemValuesUnique(users, "User", "Uid")`：提取 `users` 切片中每一项的 `User` 属性下的 `Uid` 子属性，去重后返回 `[]any`。
