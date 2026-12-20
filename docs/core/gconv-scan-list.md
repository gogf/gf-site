---
title: "类型转换-ScanList转换"
url: "https://goframe.org/docs/core/gconv-scan-list"
markdown_url: "https://goframe.org/docs/core/gconv-scan-list.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "核心组件"
category: "核心组件 / 类型转换"
published: "2026-12-18"
updated: "2026-12-18"
description: "详细介绍 `GoFrame` 框架类型转换组件中的 `gconv.ScanList` 复杂切片关联转换方法。支持将任意内存结构体切片或映射切片按一对一或一对多关联关系绑定到目标复合结构体切片的具名属性或匿名嵌入结构体上，支持等号与冒号两种关联键映射语法以及智能字段名称匹配，广泛适用于微服务远程调用结果聚合、批量缓存数据组装及多数据源内存合并等非数据库对象关系映射场景。"
keywords: ["GoFrame", "GoFrame框架", "类型转换", "gconv", "ScanList", "切片关联", "结构体切片", "一对一", "一对多", "HasOne", "HasMany", "匿名嵌入", "数据聚合", "微服务聚合", "RPC聚合", "内存关联"]
---

# 类型转换-ScanList转换

## 基本介绍

在实际开发中，我们经常需要将来自多个数据源的列表数据（例如多次微服务 `RPC` 调用结果、`Redis` 批量缓存查询结果、多张表分步查询结果或外部 `API` 响应列表）在内存中按关联字段组装成一个复合结构体切片。

`gconv.ScanList` 正是为此设计的切片关联转换方法（源码位于 `util/gconv/gconv_scan_list.go`）。它不依赖数据库 `ORM`，可以对任意内存中的结构体切片或 `map` 切片执行 **1:1（HasOne）** 与 **1:N（HasMany）** 关联绑定，大幅减少手写循环建索引、逐项赋值的模板代码。

:::tip 与 ORM `Model.ScanList` 的关系
数据库 `ORM` 的 [模型关联-动态关联-ScanList](https://goframe.org/docs/core/gdb-chaining-relation-scan-list) 底层同样基于切片关联组装思想；当数据并非直接来自单个 `gdb.Model` 查询（例如来自 `RPC`、缓存或内存集合）时，可以直接调用 `gconv.ScanList` 完成同样的聚合绑定。
:::

## 方法定义与参数说明

```go
func ScanList(
	structSlice any,
	structSlicePointer any,
	bindToAttrName string,
	relationAttrNameAndFields ...string,
) (err error)
```

| 参数名 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `structSlice` | `any` | 是 | 待绑定的源数据切片，支持结构体切片（`[]T` / `[]*T`）或 Map 切片（`[]map[string]any` / `g.List` 等），内部通过 `gconv.Maps` 转换；当源切片为空时直接返回 `nil` |
| `structSlicePointer` | `any` | 是 | 目标复合结构体切片的指针，必须为 `*[]struct` 或 `*[]*struct` 类型。若目标切片尚未初始化（长度为 `0`），`ScanList` 会按源切片长度自动分配；若已有元素，则在现有元素上执行关联绑定 |
| `bindToAttrName` | `string` | 是 | 目标结构体中用于接收绑定数据的属性名称（不可为空）。当该属性类型为 `struct` / `*struct` 时按 **1:1** 绑定；为 `[]struct` / `[]*struct`（或数组）时按 **1:N** 绑定 |
| `relationAttrNameAndFields` | `...string` | 否 | 关联关系描述，支持 0 个、1 个或 2 个字符串参数（详见下表） |

### `relationAttrNameAndFields` 可变参数规则

| 传参数量 | 形式 | 含义与适用场景 |
| --- | --- | --- |
| 0 个参数 | `ScanList(src, &dst, "User")` | **按索引位置逐一绑定**（`src[i]` 绑定到 `dst[i].User`），常用于首次填充主结构体属性。注意：目标属性为切片（1:N）时不能省略关联字段 |
| 1 个参数 | `ScanList(src, &dst, "UserDetail", "uid:Uid")` | 仅指定 `relationFields`，表示关联键位于**目标切片元素自身**（含匿名嵌入结构体属性）上 |
| 2 个参数 | `ScanList(src, &dst, "UserDetail", "User", "uid:Uid")` | 第 1 个参数为 `relationAttrName`（目标元素中已绑定的主属性名，传 `"."` 等价于 `""` 即元素自身），第 2 个参数为 `relationFields` |

### 关联键映射格式（`relationFields`）

`relationFields` 用于描述**源数据字段**与**目标结构体关联属性**之间的映射，支持以下三种写法：

- **`=` 分隔（推荐）**：`"源字段名=目标属性名"`，例如 `"user_id=Uid"`；
- **`:` 分隔（兼容旧写法）**：`"源字段名:目标属性名"`，例如 `"uid:Uid"`；
- **单字段简写**：`"uid"`，等价于 `"uid=uid"`，适用于两边字段名语义一致的场景。

:::info 智能字段匹配
关联键左右两端的字段名均支持 `GoFrame` 的智能匹配规则（不区分大小写，且自动忽略下划线等特殊字符），例如 `"user_id"` 可以自动匹配 `UserId`、`userId` 或 `USER_ID`。
:::

## 使用示例

### 示例 1：具名属性绑定（1:1 与 1:N，结构体值类型与指针类型）

下面的示例模拟聚合“用户基本信息 + 用户详情（1:1）+ 用户成绩列表（1:N）”三个来源的数据：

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

	// 1. 首次绑定主对象 User（按位置初始化 entities 切片）
	if err := gconv.ScanList(users, &entities, "User"); err != nil {
		panic(err)
	}
	// 2. 1:1 关联绑定 UserDetail：以 entities[i].User.Uid 匹配 details 的 Uid 字段
	if err := gconv.ScanList(details, &entities, "UserDetail", "User", "uid=Uid"); err != nil {
		panic(err)
	}
	// 3. 1:N 关联绑定 UserScores：支持 ":" 或单字段简写 "uid"
	if err := gconv.ScanList(scores, &entities, "UserScores", "User", "uid:Uid"); err != nil {
		panic(err)
	}

	g.Dump(entities)
}
```

执行后，`entities` 包含 3 个元素：

- `Uid=1` 绑定了 `UserDetail(chengdu)` 和 2 条 `UserScores` 记录；
- `Uid=2` 绑定了 `UserDetail(shanghai)` 和 1 条 `UserScores` 记录；
- `Uid=3` 没有匹配的详情与成绩，其 `UserDetail` 保持 `nil`、`UserScores` 为空切片。

:::note 值类型与指针类型均受支持
目标切片既可以是 `[]*UserAggregate`，也可以是值类型 `[]UserAggregate`；内部属性同样既可以是指针（`*User` / `[]*UserScore`），也可以是值类型（`User` / `[]UserScore`）。
:::

### 示例 2：匿名嵌入结构体关联

当目标复合结构体通过匿名嵌入（`Embedded Struct`）直接继承主实体的字段时，先使用 `gconv.Scan`（或 `gconv.Structs`）将主实体列表扫描到目标切片，之后调用 `gconv.ScanList` 时无需指定 `relationAttrName`，直接传入 `relationFields` 即可：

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
	User                   // 匿名嵌入主结构体（也支持 *User）
	UserDetail UserDetail  // 1:1 绑定
	UserScores []UserScore // 1:N 绑定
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

	// 1. 先通过 gconv.Scan 填充匿名嵌入的主结构体字段
	if err := gconv.Scan(users, &views); err != nil {
		panic(err)
	}
	// 2. 仅传 1 个关联参数 "uid"，自动在 UserView（含匿名嵌入的 User）上匹配 Uid 属性
	if err := gconv.ScanList(details, &views, "UserDetail", "uid"); err != nil {
		panic(err)
	}
	if err := gconv.ScanList(scores, &views, "UserScores", "uid"); err != nil {
		panic(err)
	}

	g.Dump(views)
}
```

### 示例 3：微服务 / RPC 与缓存 Map 切片聚合（跨字段名映射）

在微服务架构中，不同服务或缓存返回的字段命名往往不统一（例如用户服务主键为 `Id`，订单服务外键为 `buyer_id`，且反序列化后可能为 `[]map[string]any`）。此时使用 `"buyer_id=Id"` 即可清晰完成跨字段名关联：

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
	// 模拟从用户 RPC 获取的账号列表
	accounts := []AccountDTO{
		{Id: 101, Nickname: "tom"},
		{Id: 102, Nickname: "jerry"},
	}
	// 模拟从缓存或第三方 API 解析得到的 Map 切片（外键字段名为 buyer_id）
	rawOrders := []map[string]any{
		{"order_no": "O-001", "buyer_id": 101, "amount": 500},
		{"order_no": "O-002", "buyer_id": 101, "amount": 1200},
		{"order_no": "O-003", "buyer_id": 102, "amount": 300},
	}

	var result []*AccountWithOrders
	if err := gconv.Scan(accounts, &result); err != nil {
		panic(err)
	}
	// 将 rawOrders 中的 buyer_id 关联到 AccountWithOrders.Id，并绑定到 Orders 切片属性
	if err := gconv.ScanList(rawOrders, &result, "Orders", "buyer_id=Id"); err != nil {
		panic(err)
	}

	g.Dump(result)
}
```

## 注意事项

1. **1:1 绑定遇到多条匹配记录**：当目标属性为 `struct` 或 `*struct` 时，如果源切片中存在多条相同关联键的记录，`ScanList` 会自动取第一条匹配记录进行绑定。
2. **源切片为空时的行为**：当 `structSlice` 转换后长度为 `0`（例如次级 RPC 查询返回空列表）时，`ScanList` 会直接返回 `nil`，不会报错，也不会破坏目标切片中已绑定的其他字段。
3. **1:N 切片属性必须提供关联键**：如果目标 `bindToAttrName` 是切片或数组类型，必须传入有效的 `relationFields`，否则会返回错误 `relationKey should not be empty as field "..." is slice`。
4. **严格区分关联键左右顺序**：`"源字段名=目标属性名"` 中，**左侧**是本次传入的 `structSlice` 中的字段名，**右侧**是目标切片元素（或其 `relationAttrName` 子结构体）上的属性名，切勿写反。

## 相关文档

- [类型转换-Scan转换](https://goframe.org/docs/core/gconv-scan)
- [类型转换-Structs转换](https://goframe.org/docs/core/gconv-structs)
- [模型关联-动态关联-ScanList](https://goframe.org/docs/core/gdb-chaining-relation-scan-list)
