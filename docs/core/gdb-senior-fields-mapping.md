---
title: "ORM高级特性-字段映射"
url: "https://goframe.org/docs/core/gdb-senior-fields-mapping"
markdown_url: "https://goframe.org/docs/core/gdb-senior-fields-mapping.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "核心组件"
category: "核心组件 / 数据库ORM / ORM高级特性"
published: "2024-10-21"
updated: "2026-12-18"
description: "详细介绍 GoFrame 框架 ORM 中的自动化字段映射与表结构元数据机制。当使用 Fields、Data、Scan 等方法传入 map 或 struct 参数时，ORM 自动忽略大小写与特殊字符匹配数据表字段；同时涵盖 DB.TableFields 接口设计、ClearTableFields/ClearTableFieldsAll 字段缓存管理、Core.SetTableFields 手动注册表字段元数据，以及完整的 Protobuf 多表查询实战示例。"
keywords: ["GoFrame", "GoFrame框架", "ORM", "gdb", "ORM高级特性", "字段映射", "数据表自动识别", "TableFields", "SetTableFields", "ClearTableFields", "ClearTableFieldsAll", "TableField", "Fields", "Scan", "字段缓存", "Protobuf", "SQL查询优化"]
---

# ORM高级特性-字段映射

## 基本介绍

在对数据进行查询、写入、更新并使用诸如 `Fields`、`Data`、`Scan` 等方法时，如果给定的参数为 `map` 或 `struct` 类型，给定参数的键名或属性名称将会自动按照**忽略大小写及特殊字符**的方式与数据表的字段进行自动识别映射（结构体存在 `orm` 标签时优先使用 `orm` 标签名）。

:::tip
这也是为什么使用数据库组件首次操作某张表时会出现 ``SHOW FULL COLUMNS FROM `xxx` ``（不同数据库方言语句略有差异）的原因：该元数据查询每张表只会执行一次，随后永久缓存到内存中。
:::

字段匹配规则示例：

| Map 键名 / Struct 属性名 | 数据表字段名 | 是否匹配 |
| --- | --- | --- |
| `nickname` | `nickname` | 匹配 |
| `NICKNAME` | `nickname` | 匹配 |
| `Nick-Name` | `nickname` | 匹配 |
| `nick_name` | `nickname` | 匹配 |
| `nick name` | `nickname` | 匹配 |
| `NickName` | `nickname` | 匹配 |
| `Nick-name` | `nickname` | 匹配 |

## 重要说明

### 接口设计

自动字段映射特性依赖于 `DB` 接口中定义的 `TableFields` 方法实现。如果不实现该接口，上层业务就需要手工维护结构体属性/键名与数据库列名之间的映射关系，维护成本较高。`GoFrame` 的目标是尽可能让开发者聚焦于业务逻辑，因此所有官方驱动均已完整实现 `TableFields` 接口：

```go
// TableFields returns detailed information about all fields in the specified table.
// The returned map keys are field names and values contain field metadata.
// As a map is unsorted, the TableField struct has an "Index" field marking its sequence
// in the fields.
//
// It uses internal memory cache to enhance performance, which never expires until manually
// cleared or the process restarts.
TableFields(ctx context.Context, table string, schema ...string) (fields map[string]*TableField, err error)
```

### 字段缓存与手动注册

每张数据表的字段元数据会在首次操作该表时自动查询并缓存在 `Core.innerMemCache` 中。如果在运行期间变更了表结构需要刷新缓存，或者在无数据库连接/二开分布式数据库场景下需要跳过元数据查询并手动预注册表结构，可使用 `Core` 提供的以下方法：

```go
// SetTableFields manually registers table fields metadata into internal memory cache.
func (c *Core) SetTableFields(
	ctx context.Context,
	table string,
	fields map[string]*TableField,
	schema ...string,
) error

// ClearTableFields removes certain cached table fields of current configuration group.
func (c *Core) ClearTableFields(ctx context.Context, table string, schema ...string) (err error)

// ClearTableFieldsAll removes all cached table fields of current configuration group.
func (c *Core) ClearTableFieldsAll(ctx context.Context) (err error)
```

上述方法均挂载在 `*gdb.Core` 对象上，可通过 `g.DB().GetCore()` 获取并调用：

```go
var (
	ctx  = gctx.New()
	core = g.DB().GetCore()
)

// 1. 清理单张表的字段缓存（表结构变更后重新加载）
err := core.ClearTableFields(ctx, "user")

// 2. 清理当前配置分组下全部表的字段缓存
err = core.ClearTableFieldsAll(ctx)

// 3. 手动预注册表字段元数据（跳过运行时元数据查询，支持离线 ToSQL 与冷启动优化）
err = core.SetTableFields(ctx, "user", map[string]*gdb.TableField{
	"id":   {Index: 0, Name: "id", Type: "int(10) unsigned", Key: "PRI"},
	"name": {Index: 1, Name: "name", Type: "varchar(64)"},
})
```

关于 `Core.SetTableFields` 与 `gf gen dao -genTable` 自动化代码生成注册工作流的详细介绍，请参考 [ORM高级特性-表字段元数据注册](https://goframe.org/docs/core/gdb-senior-table-fields)。

## 使用示例

下面通过一个查询医生信息的实际接口示例，展示自动字段映射如何减少冗余字段查询并自动完成结果填充：

1. 数据库中存在两张表：`user`（用户基础表，约 `30` 个字段）和 `doctor_user`（医生业务扩展表，约 `80` 多个字段），两张表通过 `doctor_user.user_id = user.id` 形成一对一关系。
2. 对应的 `gRPC / Protobuf` 接口返回数据结构定义如下（为方便演示有所简化）：

1）`GetDoctorInfoRes`

```go
// 查询接口返回数据结构
type GetDoctorInfoRes struct {
	UserInfo   *UserInfo   `protobuf:"bytes,1,opt,name=UserInfo,proto3" json:"UserInfo,omitempty"`
	DoctorInfo *DoctorInfo `protobuf:"bytes,2,opt,name=DoctorInfo,proto3" json:"DoctorInfo,omitempty"`
}
```

2）`UserInfo`

```go
// 用户基础信息
type UserInfo struct {
	Id     uint32 `protobuf:"varint,1,opt,name=id,proto3" json:"id,omitempty"`
	Avatar string `protobuf:"bytes,2,opt,name=avatar,proto3" json:"avatar,omitempty"`
	Name   string `protobuf:"bytes,3,opt,name=name,proto3" json:"name,omitempty"`
	Sex    int32  `protobuf:"varint,4,opt,name=sex,proto3" json:"sex,omitempty"`
}
```

3）`DoctorInfo`

```go
// 医生信息
type DoctorInfo struct {
	Id       uint32 `protobuf:"varint,1,opt,name=id,proto3" json:"id,omitempty"`
	Name     string `protobuf:"bytes,3,opt,name=name,proto3" json:"name,omitempty"`
	Hospital string `protobuf:"bytes,4,opt,name=hospital,proto3" json:"hospital,omitempty"`
	Section  string `protobuf:"bytes,6,opt,name=section,proto3" json:"section,omitempty"`
	Title    string `protobuf:"bytes,8,opt,name=title,proto3" json:"title,omitempty"`
}
```

3. 查询接口实现代码

```go
// 查询医生信息
func (s *Service) GetDoctorInfo(ctx context.Context, req *pb.GetDoctorInfoReq) (res *pb.GetDoctorInfoRes, err error) {
	// Protobuf 返回数据结构
	res = &pb.GetDoctorInfoRes{}

	// 1. 查询医生扩展信息（Scan 会自动依据 DoctorInfo 结构体属性过滤查询字段）
	// SELECT `id`,`name`,`hospital`,`section`,`title` FROM `doctor_user` WHERE `user_id`=xxx LIMIT 1
	err = dao.PrimaryDoctorUser.
		Ctx(ctx).
		Where(dao.PrimaryDoctorUser.Columns().UserId, req.Id).
		Scan(&res.DoctorInfo)
	if err != nil {
		return nil, err
	}

	// 2. 查询基础用户信息（Scan 会自动依据 UserInfo 结构体属性过滤查询字段）
	// SELECT `id`,`avatar`,`name`,`sex` FROM `user` WHERE `id`=xxx LIMIT 1
	err = dao.PrimaryUser.
		Ctx(ctx).
		Where(dao.PrimaryUser.Columns().Id, req.Id).
		Scan(&res.UserInfo)
	if err != nil {
		return nil, err
	}
	return res, nil
}
```

当调用 `GetDoctorInfo`（例如 `req.Id = 1`）执行查询时，将会向数据库发起两条精简字段的 `SQL` 查询：

```sql
SELECT `id`,`name`,`hospital`,`section`,`title` FROM `doctor_user` WHERE `user_id`=1 LIMIT 1
SELECT `id`,`avatar`,`name`,`sex` FROM `user` WHERE `id`=1 LIMIT 1
```

可以看到：

- 使用 `Scan` 方法时（参数类型为 `*struct`、`**struct`、`*[]struct` 或 `*[]*struct`），如果未显式指定 `Fields`/`FieldsEx`，`ORM` 会自动按照目标结构体属性与数据表字段做映射匹配并仅查询匹配到的列，随后将查询结果自动转换赋值到目标结构体属性（未匹配到的属性保持零值）。
- 如果使用 `One`/`All` 查询而非 `Scan`，也可以显式调用 `Fields(pb.DoctorInfo{})` 传入结构体或结构体指针，同样只会查询与表字段匹配成功的列，不存在于表中的结构体属性会被自动过滤。
