---
title: "Model Association - ScanList"
url: "https://goframe.org/en/docs/core/gdb-chaining-relation-scan-list"
markdown_url: "https://goframe.org/en/docs/core/gdb-chaining-relation-scan-list.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Core Components"
category: "Core Components / Database ORM / ORM链式操作 / ORM链式操作-模型关联"
published: "2024-11-24"
updated: "2026-12-18"
description: "Detailed guide to GoFrame ORM's dynamic model association via ScanList, featuring complete 1:1 and 1:N examples for users, user details, and user scores, covering transactional writes, single-record Scan, multi-record Model.ScanList and Result.ScanList binding, and ListItemValues/ListItemValuesUnique."
keywords: ["GoFrame", "GoFrame Framework", "ORM", "gdb", "Model Association", "Dynamic Association", "ScanList", "Result.ScanList", "Model.ScanList", "ListItemValues", "ListItemValuesUnique", "One-to-One", "One-to-Many", "Transaction", "Data Binding"]
---

# Model Association - ScanList

The `ORM` in `GoFrame` does not adopt traditional association patterns such as `BelongsTo`, `HasOne`, `HasMany`, or `ManyToMany` found in other `ORMs`. Those designs often require heavy foreign-key annotations and boilerplate that increase cognitive load. Instead, `GoFrame` avoids injecting overly complex tags or methods into model structs and strives to keep association queries straightforward and easy to maintain.

:::warning
The `ScanList` dynamic model association feature has been available since `GoFrame v1.13.6` and is currently experimental. If you prefer declaring static associations via struct tags, see [Model Association - With](https://goframe.org/en/docs/core/gdb-chaining-relation-with).
:::

Let's walk through a complete example of `ScanList` dynamic model associations.

## Data Structure

To keep the example concise, each table contains only 3-4 fields to clearly demonstrate the relationships.

```sql
# User Table
CREATE TABLE `user` (
  `uid` int(10) unsigned NOT NULL AUTO_INCREMENT,
  `name` varchar(45) NOT NULL,
  PRIMARY KEY (`uid`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8;

# User Details
CREATE TABLE `user_detail` (
  `uid` int(10) unsigned NOT NULL AUTO_INCREMENT,
  `address` varchar(45) NOT NULL,
  PRIMARY KEY (`uid`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8;

# User Scores
CREATE TABLE `user_scores` (
  `id` int(10) unsigned NOT NULL AUTO_INCREMENT,
  `uid` int(10) unsigned NOT NULL,
  `score` int(10) unsigned NOT NULL,
  `course` varchar(45) NOT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8;
```

## Data Model

From the table definitions:

1. `user` and `user_detail` have a `1:1` relationship.
2. `user` and `user_scores` have a `1:N` relationship.
3. `N:N` relationships are not demonstrated separately because they simply involve one extra association or query and follow the same pattern as `1:N`.

The `Go` models can be defined as follows:

```go
// User Table
type EntityUser struct {
	Uid  int    `orm:"uid"`
	Name string `orm:"name"`
}

// User Details
type EntityUserDetail struct {
	Uid     int    `orm:"uid"`
	Address string `orm:"address"`
}

// User Scores
type EntityUserScores struct {
	Id     int    `orm:"id"`
	Uid    int    `orm:"uid"`
	Score  int    `orm:"score"`
	Course string `orm:"course"`
}

// Composite Model for User Information
type Entity struct {
	User       *EntityUser
	UserDetail *EntityUserDetail
	UserScores []*EntityUserScores
}
```

Here, `EntityUser`, `EntityUserDetail`, and `EntityUserScores` map to the `user`, `user_detail`, and `user_scores` tables respectively, while `Entity` is a composite struct aggregating all information for a user.

## Data Insertion

Use a standard database transaction to insert data atomically across related tables:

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

## Data Query

### Single Data Record

Querying a single composite record is straightforward with `Scan`, which automatically binds results into either a single struct attribute or a slice attribute:

```go
// Define user entity
var user Entity
// Query basic user data
// SELECT * FROM `user` WHERE `name`='john'
err := g.Model("user").Scan(&user.User, "name", "john")
if err != nil {
	return err
}
// Query user detail data
// SELECT * FROM `user_detail` WHERE `uid`=1
err = g.Model("user_detail").Scan(&user.UserDetail, "uid", user.User.Uid)
if err != nil {
	return err
}
// Query user scores data
// SELECT * FROM `user_scores` WHERE `uid`=1
err = g.Model("user_scores").Scan(&user.UserScores, "uid", user.User.Uid)
if err != nil {
	return err
}
```

`Scan` has been covered in previous sections and is not repeated here.

### Multiple Data Records

To query multiple records and bind them into a slice of composite models, use `ScanList`. You specify the mapping between query result columns and target struct attributes, and `ScanList` iterates over the slice to perform `1:1` or `1:N` binding automatically:

```go
// Define user list
var users []Entity
// Query basic user data
// SELECT * FROM `user`
err := g.Model("user").ScanList(&users, "User")
if err != nil {
	return err
}
// Query user detail data
// SELECT * FROM `user_detail` WHERE `uid` IN(1,2)
err = g.Model("user_detail").
	WhereIn("uid", gdb.ListItemValuesUnique(users, "User", "Uid")).
	ScanList(&users, "UserDetail", "User", "uid:Uid")
if err != nil {
	return err
}
// Query user scores data
// SELECT * FROM `user_scores` WHERE `uid` IN(1,2)
err = g.Model("user_scores").
	WhereIn("uid", gdb.ListItemValuesUnique(users, "User", "Uid")).
	ScanList(&users, "UserScores", "User", "uid:Uid")
if err != nil {
	return err
}
```

### Using `Result.ScanList` on an Existing `gdb.Result`

In addition to `Model.ScanList`, the `gdb.Result` type also exposes `Result.ScanList`. This is useful when you already hold a `gdb.Result`—for instance from `All()`, `GetAll()`, a raw SQL query, or a cache—and want to bind it dynamically onto a target struct slice:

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

## Core Methods

Two main APIs are involved in the examples above:

### 1. `Model.ScanList` and `Result.ScanList`

Method definitions:

```go
// Model.ScanList executes the query and binds the result set into a struct slice containing complex struct attributes.
func (m *Model) ScanList(structSlicePointer any, bindToAttrName string, relationAttrNameAndFields ...string) (err error)

// Result.ScanList converts `r` to a struct slice which contains other complex struct attributes.
// Note that `structSlicePointer` must be of type `*[]struct` or `*[]*struct`.
func (r Result) ScanList(structSlicePointer any, bindToAttrName string, relationAttrNameAndFields ...string) (err error)
```

Binding rules and examples:

- `ScanList(&users, "User")`: Binds the queried user records to the `User` attribute of each element in `users`.
- `ScanList(&users, "UserDetail", "User", "uid:Uid")`: Binds the queried user detail records to the `UserDetail` attribute of each element in `users`, matching against the `User` attribute via `uid:Uid` (`uid=Uid` is also supported, or simply `"uid"` when the column name and attribute name are identical). Here `uid` is the column name in the query result and `Uid` is the attribute name on the `User` struct.
- `ScanList(&users, "UserScores", "User", "uid:Uid")`: Binds the queried user score records to the `UserScores` attribute of each element in `users`, matching against `User` via `uid:Uid`. Because `UserScores` is a slice (`[]*EntityUserScores`), `ScanList` automatically recognizes the `1:N` relationship and binds all matching items.
- **Embedded structs**: If `Entity` embeds `EntityUser` anonymously instead of declaring a named `User` field, omit `relationAttrName` and pass only the relation fields—for example, `ScanList(&users, "UserDetail", "uid")` or `ScanList(&users, "UserScores", "uid")`.

:::tip
If no matching associated record exists for a parent item, the corresponding pointer or slice attribute is not initialized and remains `nil`.
:::

### 2. `ListItemValues` / `ListItemValuesUnique`

Method definitions:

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

`ListItemValuesUnique` differs from `ListItemValues` by deduplicating values so the returned `[]any` slice contains no duplicates. Both extract field/key values from a slice of `struct` or `map` elements, making it convenient to build `WHERE ... IN (...)` queries:

- `gdb.ListItemValuesUnique(users, "Uid")`: Extracts the `Uid` field from every element in `users` and returns deduplicated values as `[]any`.
- `gdb.ListItemValuesUnique(users, "User", "Uid")`: Extracts the nested `Uid` field from the `User` attribute of every element in `users` and returns deduplicated values as `[]any`.
