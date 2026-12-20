---
title: "ORM Senior - Field Mapping"
url: "https://goframe.org/en/docs/core/gdb-senior-fields-mapping"
markdown_url: "https://goframe.org/en/docs/core/gdb-senior-fields-mapping.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Core Components"
category: "Core Components / Database ORM / ORM高级特性"
published: "2024-11-24"
updated: "2026-12-18"
description: "A detailed guide to automatic field mapping and table metadata management in GoFrame ORM. Explains case- and symbol-insensitive matching when passing maps or structs to Fields, Data, and Scan; covers DB.TableFields, refreshing field caches with ClearTableFields/ClearTableFieldsAll, manual metadata registration with Core.SetTableFields, and a complete Protobuf query example."
keywords: ["GoFrame", "GoFrame Framework", "ORM", "gdb", "ORM Senior Features", "Field Mapping", "Automatic Table Recognition", "TableFields", "SetTableFields", "ClearTableFields", "ClearTableFieldsAll", "TableField", "Fields", "Scan", "Field Cache", "Protobuf", "SQL Optimization"]
---

# ORM Senior - Field Mapping

## Introduction

When querying, inserting, or updating data using methods such as `Fields`, `Data`, or `Scan` with a `map` or `struct` argument, `gdb` automatically maps keys or struct attribute names to database table columns **case-insensitively and ignoring separator characters** (if a struct field defines an `orm` tag, the tag name takes precedence).

:::tip
This is why you see a metadata query such as ``SHOW FULL COLUMNS FROM `xxx` `` (or the equivalent catalog query for other dialects) the first time your process accesses a table. That query executes only once per table and the result is cached permanently in memory.
:::

Examples of matching rules:

| Map Key / Struct Field | Table Column | Match |
| --- | --- | --- |
| `nickname` | `nickname` | Yes |
| `NICKNAME` | `nickname` | Yes |
| `Nick-Name` | `nickname` | Yes |
| `nick_name` | `nickname` | Yes |
| `nick name` | `nickname` | Yes |
| `NickName` | `nickname` | Yes |
| `Nick-name` | `nickname` | Yes |

## Important Notes

### Interface Design

Automatic field mapping relies on the `TableFields` method on the `DB` interface. Without it, application code would have to maintain manual column-to-attribute mappings everywhere. To keep developers focused on business logic, every official driver implements `TableFields`:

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

### Field Cache & Manual Registration

Each table's column metadata is queried automatically on first access and cached in `Core.innerMemCache`. When table schemas change at runtime, or when you want to pre-register table metadata manually (for example, in offline `ToSQL` testing or with custom/distributed databases), use the following methods on `*gdb.Core`:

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

Access `*gdb.Core` from any `DB` instance via `g.DB().GetCore()`:

```go
var (
	ctx  = gctx.New()
	core = g.DB().GetCore()
)

// 1. Clear cached field metadata for a single table (e.g. after DDL changes)
err := core.ClearTableFields(ctx, "user")

// 2. Clear cached field metadata for all tables in the current config group
err = core.ClearTableFieldsAll(ctx)

// 3. Manually pre-register table field metadata (skips runtime catalog query)
err = core.SetTableFields(ctx, "user", map[string]*gdb.TableField{
	"id":   {Index: 0, Name: "id", Type: "int(10) unsigned", Key: "PRI"},
	"name": {Index: 1, Name: "name", Type: "varchar(64)"},
})
```

For full coverage of `Core.SetTableFields` and automated generation via `gf gen dao -genTable`, see [ORM Senior - Table Fields Registration](https://goframe.org/en/docs/core/gdb-senior-table-fields).

## Usage Example

Consider an endpoint that fetches profile information for a doctor:

1. The database has two tables: `user` (basic user profile with ~`30` columns) and `doctor_user` (doctor-specific profile with `80+` columns), linked one-to-one via `doctor_user.user_id = user.id`.
2. The `gRPC / Protobuf` response types are defined as follows (simplified for clarity):

1) `GetDoctorInfoRes`

```go
// Query response data structure
type GetDoctorInfoRes struct {
	UserInfo   *UserInfo   `protobuf:"bytes,1,opt,name=UserInfo,proto3" json:"UserInfo,omitempty"`
	DoctorInfo *DoctorInfo `protobuf:"bytes,2,opt,name=DoctorInfo,proto3" json:"DoctorInfo,omitempty"`
}
```

2) `UserInfo`

```go
// Basic user information
type UserInfo struct {
	Id     uint32 `protobuf:"varint,1,opt,name=id,proto3" json:"id,omitempty"`
	Avatar string `protobuf:"bytes,2,opt,name=avatar,proto3" json:"avatar,omitempty"`
	Name   string `protobuf:"bytes,3,opt,name=name,proto3" json:"name,omitempty"`
	Sex    int32  `protobuf:"varint,4,opt,name=sex,proto3" json:"sex,omitempty"`
}
```

3) `DoctorInfo`

```go
// Doctor profile information
type DoctorInfo struct {
	Id       uint32 `protobuf:"varint,1,opt,name=id,proto3" json:"id,omitempty"`
	Name     string `protobuf:"bytes,3,opt,name=name,proto3" json:"name,omitempty"`
	Hospital string `protobuf:"bytes,4,opt,name=hospital,proto3" json:"hospital,omitempty"`
	Section  string `protobuf:"bytes,6,opt,name=section,proto3" json:"section,omitempty"`
	Title    string `protobuf:"bytes,8,opt,name=title,proto3" json:"title,omitempty"`
}
```

3. Endpoint implementation

```go
// GetDoctorInfo retrieves both doctor and base user information
func (s *Service) GetDoctorInfo(ctx context.Context, req *pb.GetDoctorInfoReq) (res *pb.GetDoctorInfoRes, err error) {
	// Protobuf response object
	res = &pb.GetDoctorInfoRes{}

	// 1. Query doctor extension info (Scan automatically filters columns by DoctorInfo fields)
	// SELECT `id`,`name`,`hospital`,`section`,`title` FROM `doctor_user` WHERE `user_id`=xxx LIMIT 1
	err = dao.PrimaryDoctorUser.
		Ctx(ctx).
		Where(dao.PrimaryDoctorUser.Columns().UserId, req.Id).
		Scan(&res.DoctorInfo)
	if err != nil {
		return nil, err
	}

	// 2. Query basic user info (Scan automatically filters columns by UserInfo fields)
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

Calling `GetDoctorInfo` (for example with `req.Id = 1`) sends two minimal `SQL` queries selecting only the needed columns:

```sql
SELECT `id`,`name`,`hospital`,`section`,`title` FROM `doctor_user` WHERE `user_id`=1 LIMIT 1
SELECT `id`,`avatar`,`name`,`sex` FROM `user` WHERE `id`=1 LIMIT 1
```

Key takeaways:

- When calling `Scan` (accepting `*struct`, `**struct`, `*[]struct`, or `*[]*struct`) without explicit `Fields`/`FieldsEx`, `gdb` automatically selects only table columns that match the target struct's attributes and converts and assigns the query results into the struct (leaving unmatched attributes at their zero values).
- When using `One` or `All` instead of `Scan`, you can explicitly pass a struct value or pointer to `Fields(pb.DoctorInfo{})` to get the same automatic column filtering, with non-existent table columns filtered out automatically.
