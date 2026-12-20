---
title: "Model Association - With"
url: "https://goframe.org/en/docs/core/gdb-chaining-relation-with"
markdown_url: "https://goframe.org/en/docs/core/gdb-chaining-relation-with.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Core Components"
category: "Core Components / Database ORM / ORM链式操作 / ORM链式操作-模型关联"
published: "2024-11-24"
updated: "2026-12-18"
description: "Comprehensive guide to GoFrame ORM's With/WithAll static model association feature, covering table and struct definitions, transactional inserts, single and list association queries, where/multi-field order/unscoped/chunk sub-tags, per-layer batched nested queries, TableName() custom table resolution, and DB.With/TX.With entry points."
keywords: ["GoFrame", "GoFrame Framework", "With Feature", "WithAll", "ORM", "gdb", "Model Association", "Static Association", "Batch Chunking", "chunk", "Recursive Association", "TableName", "gmeta", "Data Query", "Transaction", "Multi-field Sorting", "unscoped"]
---

# Model Association - With

## 1. Design Background

Usability and maintainability have always been central goals of `GoFrame`, setting it apart from many other frameworks and libraries. `GoFrame` does not adopt traditional `ORM` association patterns such as `BelongsTo`, `HasOne`, `HasMany`, and `ManyToMany`, which often require verbose foreign-key annotations and heavy boilerplate that increase cognitive load. Instead, `GoFrame` minimizes invasive tags and methods on model structs so that association queries stay clear and easy to maintain. Before diving into `With`, it is recommended to read [Model Association - ScanList](https://goframe.org/en/docs/core/gdb-chaining-relation-scan-list).

In real-world projects, we found that while `ScanList` keeps association logic explicit at runtime, writing repetitive binding code for many associations can still be tedious. To simplify this further, `GoFrame` introduced the `With` feature, allowing lightweight declarative model associations directly on struct fields while building on top of `ScanList`.

:::warning
The `With` feature is currently experimental.
:::

## 2. An Example

Let's walk through an example based on the same domain as the `ScanList` chapter to illustrate how `With` works.

### 1. Table Structure

```sql
# User Table
CREATE TABLE `user` (
  `id` int(10) unsigned NOT NULL AUTO_INCREMENT,
  `name` varchar(45) NOT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8;

# User Detail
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
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8;
```

### 2. Data Model

From the table definitions:

1. `user` and `user_detail` have a `1:1` relationship.
2. `user` and `user_scores` have a `1:N` relationship.
3. `N:N` relationships are omitted here because they simply involve one additional association or query and are handled in the same way as `1:N`.

The `Go` models can be defined as follows:

```go
// User Detail
type UserDetail struct {
	g.Meta  `orm:"table:user_detail"`
	Uid     int    `json:"uid"`
	Address string `json:"address"`
}

// User Scores
type UserScores struct {
	g.Meta `orm:"table:user_scores"`
	Id     int `json:"id"`
	Uid    int `json:"uid"`
	Score  int `json:"score"`
}

// User Information
type User struct {
	g.Meta     `orm:"table:user"`
	Id         int           `json:"id"`
	Name       string        `json:"name"`
	UserDetail *UserDetail   `orm:"with:uid=id"`
	UserScores []*UserScores `orm:"with:uid=id"`
}
```

### 3. Data Insertion

To keep the example simple, we create `5` users inside a transaction:

- `5` users with `id` `1-5` and `name` from `name_1` to `name_5`.
- `5` user detail records with `address` from `address_1` to `address_5`.
- `5` score records per user with `score` `1-5`.

:::tip
Inside a `g.DB().Transaction` callback, always execute queries via `tx.Model(...)` (or pass the transaction context via `g.Model(...).Ctx(ctx)`), otherwise the writes will not participate in the transaction.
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

After execution, the database contains:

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

### 4. Data Query

Querying a single record together with all associated models is concise with `WithAll`:

```go
// Shown again for convenient reference
// User Detail
type UserDetail struct {
	g.Meta  `orm:"table:user_detail"`
	Uid     int    `json:"uid"`
	Address string `json:"address"`
}

// User Scores
type UserScores struct {
	g.Meta `orm:"table:user_scores"`
	Id     int `json:"id"`
	Uid    int `json:"uid"`
	Score  int `json:"score"`
}

// User Information
type User struct {
	g.Meta     `orm:"table:user"`
	Id         int           `json:"id"`
	Name       string        `json:"name"`
	UserDetail *UserDetail   `orm:"with:uid=id"`
	UserScores []*UserScores `orm:"with:uid=id"`
}

var user *User
// WithAll queries all fields tagged with "with", loading both UserDetail and UserScores tables
err := g.Model(User{}).WithAll().Where("id", 3).Scan(&user)
```

This retrieves user `3` along with their detail and score records by executing the following `SQL` statements automatically:

```text
2021-05-02 22:29:52.634 [DEBU] [  2 ms] [default] SHOW FULL COLUMNS FROM `user`
2021-05-02 22:29:52.635 [DEBU] [  1 ms] [default] SELECT * FROM `user` WHERE `id`=3 LIMIT 1
2021-05-02 22:29:52.636 [DEBU] [  1 ms] [default] SHOW FULL COLUMNS FROM `user_detail`
2021-05-02 22:29:52.637 [DEBU] [  1 ms] [default] SELECT `uid`,`address` FROM `user_detail` WHERE `uid`=3 LIMIT 1
2021-05-02 22:29:52.643 [DEBU] [  6 ms] [default] SHOW FULL COLUMNS FROM `user_scores`
2021-05-02 22:29:52.644 [DEBU] [  0 ms] [default] SELECT `id`,`uid`,`score` FROM `user_scores` WHERE `uid`=3
```

Output of `g.Dump(user)`:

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

### 5. List Query

Here is an example of querying a list of records with `With`:

```go
var users []*User
// With(UserDetail{}) only queries the table corresponding to UserDetail
err := g.Model(users).With(UserDetail{}).Where("id>?", 3).Scan(&users)
```

Output of `g.Dump(users)`:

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

### 6. Conditions and Multi-Field Sorting

You can attach extra filter conditions and sorting rules to an association. The `order` sub-tag supports multiple comma-separated sort fields:

```go
type User struct {
	g.Meta     `orm:"table:user"`
	Id         int           `json:"id"`
	Name       string        `json:"name"`
	UserDetail *UserDetail   `orm:"with:uid=id, where:uid > 3"`
	UserScores []*UserScores `orm:"with:uid=id, where:score>1 and score<5, order:score desc, id asc"`
}
```

Use the `where` and `order` sub-tags in `orm` to specify extra association filters and ordering. When `order` contains comma-separated sort columns (such as `order:score desc, id asc`), ORM merges them into `ORDER BY score desc,id asc`.

### 7. `unscoped` Tag

The `with` struct tag supports `unscoped` to disable soft-delete and automatic time maintenance filtering on the associated table:

```go
type User struct {
	g.Meta     `orm:"table:user"`
	Id         int           `json:"id"`
	Name       string        `json:"name"`
	UserDetail *UserDetail   `orm:"with:uid=id, unscoped:true"`
	UserScores []*UserScores `orm:"with:uid=id, unscoped:true"`
}
```

### 8. Batch Chunking (`chunk` Tag)

In list association queries (including nested associations), `With` collects all unique parent relation keys at the current layer and executes a batched `WHERE ... IN (...)` query. To avoid hitting database `IN`-list or parameter limits (such as Oracle's `1000` expressions limit or SQL Server's `2100` parameters limit), list association queries automatically split the `IN` key list into chunks of **`500`** keys by default (`defaultWithChunkSize = 500`) and merge the results.

You can customize the chunk size per field with the `chunk` sub-tag, or set `chunk:0` to disable chunking:

```go
type User struct {
	g.Meta     `orm:"table:user"`
	Id         int           `json:"id"`
	Name       string        `json:"name"`
	UserDetail *UserDetail   `orm:"with:uid=id, chunk:200"` // Query at most 200 relation keys per chunk
	UserScores []*UserScores `orm:"with:uid=id, chunk:0"`   // Disable chunking and query all keys in a single IN
}
```

:::tip
- Chunking applies only to data fetching: results from all chunks are merged and bound once, keeping all child records of a given parent in the same chunk while ensuring deeper nested relations stay batched per layer rather than multiplying with chunk count.
- `where`, `order`, `unscoped`, and `cache` apply to each chunk query, and model hooks (`Hook`) fire once per chunk query.
:::

### 9. Summary of `orm` Association Sub-Tags

| Sub-Tag | Required | Example | Description |
| --- | --- | --- | --- |
| `with` | Yes | `with:uid=id` / `with:uid` | Maps the related table column to the current struct's association column |
| `where` | No | `where:score>1 and score<5` | Adds extra `WHERE` conditions to the association query |
| `order` | No | `order:score desc, id asc` | Specifies ordering for the association query; supports comma-separated multiple fields |
| `unscoped` | No | `unscoped:true` | When `true`, disables soft-delete and automatic time filtering for the associated table |
| `chunk` | No | `chunk:200` / `chunk:0` | Maximum number of relation keys per `IN` batch in list queries; defaults to `500`, `0` disables chunking |

## 3. Detailed Explanation

Let's dive deeper into table name resolution (`TableName()` and `gmeta`), `with` tag syntax, `With`/`WithAll`, and the `DB.With`/`TX.With` shortcut entry points.

### 1. Table Name Resolution (`TableName()` and `gmeta`)

When using `With` or passing a struct directly to `Model(...)`, ORM resolves the database table name in the following **priority order**:

1. **`TableName() string` interface (highest priority)**: Implement `TableName() string` on the struct to return a custom or dynamic table name (for example, returning `dao.UserDetail.Table()`).
2. **Embedded `g.Meta` (`gmeta.Meta`) with `orm:"table:..."` tag**: Statically declare the table name via metadata. See [Metadata](https://goframe.org/en/docs/components/util-gmeta) for details.
3. **Snake-case struct name (fallback)**: If neither `TableName() string` nor a `g.Meta` `table` tag is present, ORM automatically converts the struct name to `snake_case` (e.g., `UserDetail` -> `user_detail`, `UserScores` -> `user_scores`).

Example using `g.Meta`:

```go
type UserDetail struct {
	g.Meta  `orm:"table:user_detail"`
	Uid     int    `json:"uid"`
	Address string `json:"address"`
}
```

Example implementing `TableName() string`:

```go
type UserDetail struct {
	Uid     int    `json:"uid"`
	Address string `json:"address"`
}

// When the parent struct uses a pointer field (e.g., *UserDetail), prefer a pointer receiver
// without dereferencing it to avoid nil-pointer dereferences; for value fields (UserDetail),
// a value receiver works directly.
func (*UserDetail) TableName() string {
	return "user_detail"
}
```

### 2. Model Association Specification

Given the struct below:

```go
type User struct {
	g.Meta     `orm:"table:user"`
	Id         int           `json:"id"`
	Name       string        `json:"name"`
	UserDetail *UserDetail   `orm:"with:uid=id"`
	UserScores []*UserScores `orm:"with:uid=id"`
}
```

Bind an `orm` tag on the target struct field using the `with` directive to specify how the associated table connects to the current struct's table:

```text
with:related_table_field=current_struct_field
```

Field matching is **case-insensitive and ignores special characters**, so all of the following are recognized automatically:

```text
with:UID=ID
with:Uid=Id
with:U_ID=id
```

If both tables use the same association column name, you can write it once:

```text
with:uid
```

In this example, `UserDetail` maps to `user_detail` and `UserScores` maps to `user_scores`; both join their `uid` column to the `id` column of `user`.

### 3. `With` / `WithAll` and Shortcut Entry Points

#### 1) Overview

By default, even when struct fields carry `with` tags, ORM does not run association queries unless you explicitly enable them via `With` or `WithAll`:

- `Model.With(objects ...any) *Model`: Enables association queries for the specified target objects. Can be chained multiple times or given multiple objects in one call.
- `Model.WithAll() *Model`: Enables association queries for all fields carrying a `with` tag.
- `DB.With(objects ...any) *Model` / `TX.With(object any) *Model`: Shortcut entry points on `gdb.DB` and `gdb.TX` that initialize a `*gdb.Model` from the primary model's metadata, after which you chain `.With(...)` or `.WithAll()` to select associations.

```go
// DB.With shortcut: pass the primary model User{} first, then chain association models
var user *User
err := g.DB().With(User{}).With(UserDetail{}, UserScores{}).Where("id", 3).Scan(&user)

// Or combine with WithAll
err = g.DB().With(User{}).WithAll().Where("id", 3).Scan(&user)

// TX.With shortcut inside a transaction
err = g.DB().Transaction(ctx, func(ctx context.Context, tx gdb.TX) error {
	var u *User
	return tx.With(User{}).WithAll().Where("id", 3).Scan(&u)
})
```

:::tip
When calling `g.DB().With(User{})` or `tx.With(User{})`, the initial `With` call resolves the primary table from `User{}` and returns the `*gdb.Model`. Do not mix the primary model and association models in that first `DB.With(...)` call—chain `.With(User{}).With(UserDetail{}, UserScores{})` or `.With(User{}).WithAll()` instead.
:::

In our example, `WithAll()` enables every `with`-tagged field on `User` and is equivalent to:

```go
var user *User
err := g.Model(User{}).With(UserDetail{}, UserScores{}).Where("id", 3).Scan(&user)
```

Or referencing the struct fields directly:

```go
var user *User
err := g.Model(User{}).With(User{}.UserDetail, User{}.UserScores).Where("id", 3).Scan(&user)
```

#### 2) Associating Only `UserDetail`

To query only user details without user scores:

```go
var user *User
err := g.Model(User{}).With(UserDetail{}).Where("id", 3).Scan(&user)
```

Or:

```go
var user *User
err := g.Model(User{}).With(User{}.UserDetail).Where("id", 3).Scan(&user)
```

Output of `g.Dump(user)`:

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

#### 3) Associating Only `UserScores`

To query only user scores:

```go
var user *User
err := g.Model(User{}).With(UserScores{}).Where("id", 3).Scan(&user)
```

Or:

```go
var user *User
err := g.Model(User{}).With(User{}.UserScores).Where("id", 3).Scan(&user)
```

Output of `g.Dump(user)`:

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

#### 4) Querying Without Associations

If no association query is needed, simply call `Scan` without `With`/`WithAll`:

```go
var user *User
err := g.Model(User{}).Where("id", 3).Scan(&user)
```

Output of `g.Dump(user)`:

```js
{
    "id": 3,
    "name": "name_3",
    "UserDetail": null,
    "UserScores": []
}
```

## 4. Usage Restrictions

### 1. Field Querying and Filtering

Notice in the SQL logs above that even though we did not manually specify `Fields(...)`, ORM queried explicit column lists rather than `SELECT *`. Under `With`, ORM automatically selects columns matching the associated struct's fields and filters out unmapped attributes.

Consequently, you cannot cherry-pick a subset of fields on an associated struct via `Fields(...)`. When a scenario only needs a subset of columns, define a trimmed struct tailored to that scenario instead of reusing a single monolithic entity struct everywhere.

For example, suppose a CMS has a full `Content` entity struct mapping every table column:

```go
type Content struct {
	Id         uint        `orm:"id,primary"       json:"id"`          // Auto-increment ID
	Key        string      `orm:"key"              json:"key"`         // Unique key name
	Type       string      `orm:"type"             json:"type"`        // Content type: topic, ask, article, etc.
	CategoryId uint        `orm:"category_id"      json:"category_id"` // Category ID
	UserId     uint        `orm:"user_id"          json:"user_id"`     // User ID
	Title      string      `orm:"title"            json:"title"`       // Title
	Content    string      `orm:"content"          json:"content"`     // Body content
	Sort       uint        `orm:"sort"             json:"sort"`        // Sort order, lower value comes first
	Brief      string      `orm:"brief"            json:"brief"`       // Summary
	Thumb      string      `orm:"thumb"            json:"thumb"`       // Thumbnail
	Tags       string      `orm:"tags"             json:"tags"`        // Tag list stored as JSON
	Referer    string      `orm:"referer"          json:"referer"`     // Source referer, e.g., github/gitee
	Status     uint        `orm:"status"           json:"status"`      // Status: 0 normal, 1 disabled
	ReplyCount uint        `orm:"reply_count"      json:"reply_count"` // Reply count
	ViewCount  uint        `orm:"view_count"       json:"view_count"`  // View count
	ZanCount   uint        `orm:"zan_count"        json:"zan_count"`   // Like count
	CaiCount   uint        `orm:"cai_count"        json:"cai_count"`   // Dislike count
	CreatedAt  *gtime.Time `orm:"created_at"       json:"created_at"`  // Creation time
	UpdatedAt  *gtime.Time `orm:"updated_at"       json:"updated_at"`  // Update time
}
```

A content list view does not need the large `Content` body column—define a lean list item struct instead:

```go
type ContentListItem struct {
	Id         uint        `json:"id"`          // Auto-increment ID
	CategoryId uint        `json:"category_id"` // Category ID
	UserId     uint        `json:"user_id"`     // User ID
	Title      string      `json:"title"`       // Title
	CreatedAt  *gtime.Time `json:"created_at"`  // Creation time
	UpdatedAt  *gtime.Time `json:"updated_at"`  // Update time
}
```

### 2. Association Key Fields Must Exist on Both Structs

Because `With` executes multiple SQL queries by inspecting struct fields, the key columns referenced in the `with` tag must exist as fields on the corresponding parent and child structs so ORM can read and match their values automatically.

## 5. Recursive Association

If an associated struct also contains fields with `with` tags, ORM recursively loads nested associations to arbitrary depth.

Starting from `v2.10.6`, recursive associations on list queries use **per-layer batched querying**: at each level, ORM gathers all related structs across parent records and issues batched `WHERE ... IN (...)` queries per layer (respecting `chunk` and the default `500`-key batch limit). This eliminates nested `N+1` queries for pointer structs (`*Struct`), value structs (`Struct`), and child slices (`[]*Child` / `[]Child`), and properly propagates errors from nested relation scans instead of silently ignoring them.

Reference example for recursive association:

```go
// User Detail
type UserDetail struct {
	g.Meta  `orm:"table:user_detail"`
	Uid     int    `json:"uid"`
	Address string `json:"address"`
}

// User Scores - Required Courses
type UserScoresRequired struct {
	g.Meta `orm:"table:user_scores"`
	Id     int `json:"id"`
	Uid    int `json:"uid"`
	Score  int `json:"score"`
}

// User Scores - Optional Courses
type UserScoresOptional struct {
	g.Meta `orm:"table:user_scores"`
	Id     int `json:"id"`
	Uid    int `json:"uid"`
	Score  int `json:"score"`
}

// User Scores
type UserScores struct {
	g.Meta   `orm:"table:user_scores"`
	Id       int                  `json:"id"`
	Uid      int                  `json:"uid"`
	Required []UserScoresRequired `orm:"with:id, where:type=1"`
	Optional []UserScoresOptional `orm:"with:id, where:type=2"`
}

// User Information
type User struct {
	g.Meta     `orm:"table:user"`
	Id         int           `json:"id"`
	Name       string        `json:"name"`
	UserDetail *UserDetail   `orm:"with:uid=id"`
	UserScores []*UserScores `orm:"with:uid=id"`
}
```

## 6. Model Examples

Below are additional model definition patterns for the same tables.

### 1. Embedded Associated Models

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

Embedded associated structs can also embed other structs and still be populated automatically:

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

### 2. Embedded Base Model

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

### 3. Models Without `meta` Information

When a struct neither implements `TableName() string` nor embeds `g.Meta`, ORM automatically converts the struct name to `CaseSnake` (`snake_case`) as the table name. For example, `UserDetail` maps to `user_detail` and `UserScores` maps to `user_scores`.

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

### 4. Custom Table Name via `TableName()` Interface

If you prefer not to embed `g.Meta`, implement `TableName() string` directly (useful for dynamic sharded table names or reusing generated `dao` table constants):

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

## 7. Future Improvements

- Currently, the `With` feature supports query operations only and does not support association writes or updates.
