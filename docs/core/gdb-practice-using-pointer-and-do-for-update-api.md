---
title: "利用指针属性和do对象实现灵活的修改接口"
url: "https://goframe.org/docs/core/gdb-practice-using-pointer-and-do-for-update-api"
markdown_url: "https://goframe.org/docs/core/gdb-practice-using-pointer-and-do-for-update-api.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "核心组件"
category: "核心组件 / 数据库ORM / ORM最佳实践"
published: "2024-10-21"
updated: "2026-12-18"
description: "介绍如何在GoFrame框架中利用指针类型的请求参数结合gf gen dao生成的do对象实现灵活的局部修改API接口。当请求未传递某个可选字段时指针为nil，do对象在执行Update操作时会自动过滤nil字段，从而优雅地支持单项或多项字段的按需更新。"
keywords: ["GoFrame", "GoFrame框架", "ORM", "gdb", "do对象", "gf gen dao", "指针属性", "API接口", "用户信息修改", "数据库更新", "请求参数", "业务逻辑", "nil自动过滤", "局部更新", "最佳实践"]
---

# 利用指针属性和do对象实现灵活的修改接口

框架自带的 `gf gen dao` 开发工具会自动生成 `do`（Data Object）对象代码，该对象主要用于查询、修改、写入等操作时对 `nil` 字段的自动过滤。

本文介绍一种常见且高效的实践方式：通过**指针类型请求参数**结合 **`do` 对象**，快速实现灵活、简洁的局部修改 `API` 接口。

## 数据结构

以下是示例使用的用户表结构：

```sql
CREATE TABLE `user` (
    `id`         int(10) unsigned NOT NULL AUTO_INCREMENT COMMENT '用户ID',
    `passport`   varchar(32) NOT NULL COMMENT '账号',
    `password`   varchar(32) NOT NULL COMMENT '密码',
    `nickname`   varchar(32) NOT NULL COMMENT '昵称',
    `status`     varchar(32) NOT NULL COMMENT '状态',
    `brief`      varchar(512) NOT NULL COMMENT '备注信息',
    `created_at` datetime DEFAULT NULL COMMENT '创建时间',
    `updated_at` datetime DEFAULT NULL COMMENT '修改时间',
    PRIMARY KEY (`id`),
    UNIQUE KEY `uniq_passport` (`passport`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8;
```

其中的用户状态，使用自定义枚举类型定义：

```go
type Status string

const (
    StatusEnabled  Status = "enabled"
    StatusDisabled Status = "disabled"
)
```

通过 `gf gen dao` 命令自动生成的 `do.User` 对象如下（注意 `g.Meta` 上标准的 `orm:"table:user, do:true"` 元数据标签）：

```go
type User struct {
    g.Meta    `orm:"table:user, do:true"`
    Id        any         // 用户ID
    Passport  any         // 账号
    Password  any         // 密码
    Nickname  any         // 昵称
    Status    any         // 状态
    Brief     any         // 备注信息
    CreatedAt *gtime.Time // 创建时间
    UpdatedAt *gtime.Time // 修改时间
}
```

## 请求 `API` 定义

下面实现一个用户信息修改的运维管理接口，通过用户账号（`Passport`）更新用户信息。该 `API` 的请求结构定义如下：

```go
type UpdateReq struct {
    g.Meta   `path:"/user/{Passport}" method:"post" summary:"修改用户信息"`
    Passport string  `v:"required" dc:"用户账号"`
    Password *string `dc:"修改用户密码"`
    Nickname *string `dc:"修改用户昵称"`
    Status   *Status `dc:"修改用户状态"`
    Brief    *string `dc:"修改用户描述"`
}
```

其中，用户的可修改信息包括密码、昵称、状态和备注描述，调用方可能仅修改其中一项，也可能同时修改多项。这里将可选字段定义为**指针类型**，以区分“未传递该字段（`nil`）”与“传递了空值（如 `""`）”两种语义，从而实现：**传递该参数时执行修改，不传递时不修改**。

## 业务逻辑实现

为了简化示例，这里直接在控制器中将请求中的指针属性赋值给 `do.User`。当调用端未传递某个可选参数时，对应指针属性为 `nil`；将其赋值给 `do.User` 后该字段仍为 `nil`，在执行数据库 `Update` 操作时，`gdb` 会识别 `do:true` 标签并自动过滤掉所有 `nil` 字段，仅生成包含非空参数的 `UPDATE` 语句：

```go
func (c *Controller) Update(ctx context.Context, req *v1.UpdateReq) (res *v1.UpdateRes, err error) {
    _, err = dao.User.Ctx(ctx).Data(do.User{
        Password: req.Password,
        Nickname: req.Nickname,
        Status:   req.Status,
        Brief:    req.Brief,
    }).Where(do.User{
        Passport: req.Passport,
    }).Update()
    return
}
```
