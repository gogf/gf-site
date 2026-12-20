---
title: "Type Conversion - ScanList"
url: "https://goframe.org/en/docs/core/gconv-scan-list"
markdown_url: "https://goframe.org/en/docs/core/gconv-scan-list.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Core Components"
category: "Core Components / Type Conversion"
published: "2026-12-18"
updated: "2026-12-18"
description: "A comprehensive guide to gconv.ScanList in GoFrame for complex in-memory slice relational binding. Supports binding any struct or map slice into composite struct slices (*[]struct or *[]*struct) via 1:1 (HasOne) or 1:N (HasMany) relationships on named or embedded struct fields using = or : relation key mappings, ideal for microservice RPC and cache aggregation outside ORM."
keywords: ["GoFrame", "GoFrame framework", "type conversion", "gconv", "ScanList", "slice binding", "struct slice", "one-to-one", "one-to-many", "HasOne", "HasMany", "embedded struct", "data aggregation", "microservice aggregation", "RPC aggregation", "in-memory join"]
---

# Type Conversion - ScanList

## Overview

In real-world backend applications, you frequently need to assemble lists fetched from multiple independent sources—such as microservice RPC responses, batched Redis cache lookups, split database queries, or external API responses—into a single composite struct slice in memory.

`gconv.ScanList` (implemented in `util/gconv/gconv_scan_list.go`) provides this in-memory relational slice binding without depending on the database ORM. It converts and binds any struct slice or map slice into a target composite struct slice using **1:1 (HasOne)** or **1:N (HasMany)** relationships, eliminating boilerplate indexing and manual merge loops.

:::tip Relation to ORM `Model.ScanList`
The ORM's [Dynamic Association - ScanList](https://goframe.org/en/docs/core/gdb-chaining-relation-scan-list) follows the same relational binding model. When your data does not come directly from a `gdb.Model` query (for example, RPC calls, caches, or in-memory slices), call `gconv.ScanList` directly to achieve the same result.
:::

## Signature and Parameters

```go
func ScanList(
	structSlice any,
	structSlicePointer any,
	bindToAttrName string,
	relationAttrNameAndFields ...string,
) (err error)
```

| Parameter | Type | Required | Description |
| --- | --- | --- | --- |
| `structSlice` | `any` | Yes | Source slice to bind. Accepts struct slices (`[]T` / `[]*T`) or map slices (`[]map[string]any` / `g.List`, etc.), internally converted via `gconv.Maps`. If empty, returns `nil` immediately. |
| `structSlicePointer` | `any` | Yes | Pointer to the destination slice, which must be `*[]struct` or `*[]*struct`. If the target slice is empty (`len == 0`), `ScanList` allocates it to match the source length; otherwise, it binds into existing elements. |
| `bindToAttrName` | `string` | Yes | Target field name on each element of `structSlicePointer` (cannot be empty). If the field is a `struct` or `*struct`, `ScanList` performs **1:1** binding; if it is a `slice` or `array` (`[]struct` / `[]*struct`), it performs **1:N** binding. |
| `relationAttrNameAndFields` | `...string` | No | Relational mapping specification accepting 0, 1, or 2 string arguments (see table below). |

### Rules for `relationAttrNameAndFields`

| Arg Count | Example Call | Semantics & Use Case |
| --- | --- | --- |
| 0 args | `ScanList(src, &dst, "User")` | **Positional binding** (`src[i]` binds to `dst[i].User`), typically used to populate the primary entity field first. Cannot be omitted when the target field is a slice (1:N). |
| 1 arg | `ScanList(src, &dst, "UserDetail", "uid:Uid")` | Specifies only `relationFields`; the relation attribute is looked up directly on the **target slice element itself** (including embedded struct fields). |
| 2 args | `ScanList(src, &dst, "UserDetail", "User", "uid:Uid")` | First arg is `relationAttrName` (an existing sub-struct attribute on the target element; passing `"."` is equivalent to `""`, i.e., the element itself), second arg is `relationFields`. |

### Relation Key Mapping Format (`relationFields`)

`relationFields` maps a **source field** in `structSlice` to a **target attribute** on the destination struct, supporting three forms:

- **`=` separator (recommended)**: `"SourceFieldName=TargetAttrName"`, e.g., `"user_id=Uid"`;
- **`:` separator (legacy compatible)**: `"SourceFieldName:TargetAttrName"`, e.g., `"uid:Uid"`;
- **Single-name shorthand**: `"uid"`, equivalent to `"uid=uid"`, convenient when both sides share the same logical name.

:::info Case-Insensitive Intelligent Matching
Both sides of the relation key support GoFrame's intelligent key matching (case-insensitive and ignoring underscores/special characters). For example, `"user_id"` automatically matches `UserId`, `userId`, or `USER_ID`.
:::

## Usage Examples

### Example 1: Named Attribute Binding (1:1 and 1:N)

The following example aggregates user records, user details (1:1), and user scores (1:N) into a composite slice:

```go
package main

import (
	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/util/gconv"
)

type User struct {
	Uid  int
	Name string
}

type UserDetail struct {
	Uid     int
	Address string
}

type UserScore struct {
	Id     int
	Uid    int
	Course string
	Score  int
}

type UserAggregate struct {
	User       *User
	UserDetail *UserDetail
	UserScores []*UserScore
}

func main() {
	var (
		users = []*User{
			{Uid: 1, Name: "john"},
			{Uid: 2, Name: "alice"},
			{Uid: 3, Name: "bob"},
		}
		details = []*UserDetail{
			{Uid: 1, Address: "chengdu"},
			{Uid: 2, Address: "shanghai"},
		}
		scores = []*UserScore{
			{Id: 10, Uid: 1, Course: "math", Score: 100},
			{Id: 11, Uid: 1, Course: "english", Score: 88},
			{Id: 20, Uid: 2, Course: "math", Score: 95},
		}
		entities []*UserAggregate
	)

	// 1. Bind primary User entities positionally to initialize the target slice
	if err := gconv.ScanList(users, &entities, "User"); err != nil {
		panic(err)
	}
	// 2. 1:1 binding for UserDetail matching details.Uid against entities[i].User.Uid
	if err := gconv.ScanList(details, &entities, "UserDetail", "User", "uid=Uid"); err != nil {
		panic(err)
	}
	// 3. 1:N binding for UserScores (also supports ":" or single-name shorthand "uid")
	if err := gconv.ScanList(scores, &entities, "UserScores", "User", "uid:Uid"); err != nil {
		panic(err)
	}

	g.Dump(entities)
}
```

After execution, `entities` contains 3 items:

- `Uid=1` receives `UserDetail(chengdu)` and 2 `UserScores` entries;
- `Uid=2` receives `UserDetail(shanghai)` and 1 `UserScores` entry;
- `Uid=3` has no matching detail or scores, so `UserDetail` stays `nil` and `UserScores` remains empty.

:::note Both Value and Pointer Types Are Supported
The target slice may be either `[]*UserAggregate` or `[]UserAggregate`, and inner fields may likewise be pointers (`*User`, `[]*UserScore`) or values (`User`, `[]UserScore`).
:::

### Example 2: Embedded Struct Binding

When the destination struct embeds the primary entity anonymously, populate the target slice first with `gconv.Scan` (or `gconv.Structs`), then call `gconv.ScanList` with a single `relationFields` argument (no `relationAttrName` needed):

```go
package main

import (
	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/util/gconv"
)

type User struct {
	Uid  int
	Name string
}

type UserDetail struct {
	Uid     int
	Address string
}

type UserScore struct {
	Id    int
	Uid   int
	Score int
}

type UserView struct {
	User                   // Embedded primary struct (pointer *User is also supported)
	UserDetail UserDetail  // 1:1 binding
	UserScores []UserScore // 1:N binding
}

func main() {
	var (
		users = []User{
			{Uid: 1, Name: "john"},
			{Uid: 2, Name: "alice"},
		}
		details = []UserDetail{
			{Uid: 1, Address: "chengdu"},
		}
		scores = []UserScore{
			{Id: 10, Uid: 1, Score: 100},
			{Id: 11, Uid: 1, Score: 92},
			{Id: 20, Uid: 2, Score: 85},
		}
		views []UserView
	)

	// 1. Populate the embedded primary struct fields first with gconv.Scan
	if err := gconv.Scan(users, &views); err != nil {
		panic(err)
	}
	// 2. Pass a single relation arg "uid" to match Uid directly on UserView (including embedded User)
	if err := gconv.ScanList(details, &views, "UserDetail", "uid"); err != nil {
		panic(err)
	}
	if err := gconv.ScanList(scores, &views, "UserScores", "uid"); err != nil {
		panic(err)
	}

	g.Dump(views)
}
```

### Example 3: Microservice RPC and Cache Map Aggregation (Cross-Field Mapping)

In microservice architectures, field names often differ across services or cached JSON maps (e.g., `Id` in the user service vs. `buyer_id` in the order service). Use `"buyer_id=Id"` to map across different field names cleanly:

```go
package main

import (
	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/util/gconv"
)

type AccountDTO struct {
	Id       int64
	Nickname string
}

type OrderDTO struct {
	OrderNo string
	BuyerId int64
	Amount  int64
}

type AccountWithOrders struct {
	AccountDTO
	Orders []*OrderDTO
}

func main() {
	// Simulated account list from a user RPC service
	accounts := []AccountDTO{
		{Id: 101, Nickname: "tom"},
		{Id: 102, Nickname: "jerry"},
	}
	// Simulated map slice from cache or third-party API (foreign key is buyer_id)
	rawOrders := []map[string]any{
		{"order_no": "O-001", "buyer_id": 101, "amount": 500},
		{"order_no": "O-002", "buyer_id": 101, "amount": 1200},
		{"order_no": "O-003", "buyer_id": 102, "amount": 300},
	}

	var result []*AccountWithOrders
	if err := gconv.Scan(accounts, &result); err != nil {
		panic(err)
	}
	// Match rawOrders["buyer_id"] to AccountWithOrders.Id and bind into Orders
	if err := gconv.ScanList(rawOrders, &result, "Orders", "buyer_id=Id"); err != nil {
		panic(err)
	}

	g.Dump(result)
}
```

## Notes and Caveats

1. **Multiple Matches in 1:1 Binding**: When the target field is a `struct` or `*struct` and multiple source items match the same relation key, `ScanList` binds the first matching item.
2. **Empty Source Slice**: When `structSlice` has zero elements (e.g., a secondary RPC call returns an empty list), `ScanList` returns `nil` immediately without modifying existing bindings.
3. **Relation Key Required for 1:N Fields**: When `bindToAttrName` is a slice or array field, `relationFields` must be provided; otherwise `ScanList` returns `relationKey should not be empty as field "..." is slice`.
4. **Left vs. Right Order of Relation Key**: In `"SourceFieldName=TargetAttrName"`, the **left** side is the field name in `structSlice`, and the **right** side is the attribute name on the target element (or its `relationAttrName` sub-struct).

## Related Documentation

- [Type Conversion - Scan](https://goframe.org/en/docs/core/gconv-scan)
- [Type Conversion - Structs](https://goframe.org/en/docs/core/gconv-structs)
- [Dynamic Association - ScanList](https://goframe.org/en/docs/core/gdb-chaining-relation-scan-list)
