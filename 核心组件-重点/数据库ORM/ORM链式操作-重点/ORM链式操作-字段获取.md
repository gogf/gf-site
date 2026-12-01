---
title: "ORM链式操作-字段获取"
url: "https://goframe.org/核心组件-重点/数据库ORM/ORM链式操作-重点/ORM链式操作-字段获取"
markdown_url: "https://goframe.org/核心组件-重点/数据库ORM/ORM链式操作-重点/ORM链式操作-字段获取.md"
locale: "zh-Hans"
version: "1.16.x"
section: "文档"
category: "文档"
published: "2024-10-31"
updated: "2024-10-31"
description: "FieldsStr/FieldsExStr 字段获取"
---

# ORM链式操作-字段获取

## `FieldsStr/FieldsExStr` 字段获取

1. `FieldsStr` 用于获取指定表的字段，并可给定字段前缀，字段之间使用" `,`"符号连接成字符串返回；
2. `FieldsExStr` 用于获取指定表中例外的字段，并可给定字段前缀，字段之间使用" `,`"符号连接成字符串返回；

### `FieldsStr` 示例

1. 假如 `user` 表有4个字段 `uid`, `nickname`, `passport`, `password`。
2. 查询字段

```go
    // uid,nickname,passport,password
    db.Table("user").FieldsStr()
```

3. 查询字段给指定前缀

```go
    // gf_uid,gf_nickname,gf_passport,gf_password
    db.Table("user").FieldsStr("gf_")
```

### `FieldsExStr` 示例

1. 假如 `user` 表有4个字段 `uid`, `nickname`, `passport`, `password`。
2. 查询字段排除

```go
    // uid,nickname
    db.Table("user").FieldsExStr("passport, password")
```

3. 查询字段排除并给定前缀

```go
    // gf_uid,gf_nickname
    db.Table("user").FieldsExStr("passport, password", "gf_")
```
