---
title: "数据模型与业务模型"
url: "https://goframe.org/docs/design/project-models"
markdown_url: "https://goframe.org/docs/design/project-models.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "框架设计"
category: "框架设计 / 工程开发设计"
published: "2024-10-21"
updated: "2026-12-18"
description: "全面介绍GoFrame框架中的数据模型与业务模型分类与规范，包括由gf gen dao自动生成的Entity数据模型（含orm与json标签）、api层版本化接口输入输出模型（XxxReq/XxxRes）、model层业务输入输出模型（XxxInput/XxxOutput），以及采用do:true元数据标签与any字段类型简化DAO操作的DO领域模型。"
keywords: ["GoFrame", "GoFrame框架", "数据模型", "业务模型", "Entity", "DO模型", "接口输入输出模型", "业务输入输出模型", "ORM组件", "DAO操作", "CLI工具", "gen dao", "实体模型", "模块调用", "分层解耦"]
---

# 数据模型与业务模型

在之前的章节 [代码分层设计](https://goframe.org/docs/design/project-layer) 有提及到" **模型**"的概念。

这一章节，我们集中介绍一下在 `GoFrame` 中关于模型的定义以及对应的管理。

## 一、数据模型

**数据模型** 又叫做 **实体模型（`Entity`）**，主要是来自于底层持久化数据库的数据结构，例如：`MySQL`、`PostgreSQL`、`Redis`、`MongoDB`、`Kafka` 等等。这部分数据结构是由第三方系统维护的，可以通过工具对其集合数据结构进行识别，并自动化生成对应的程序数据模型代码。这部分数据模型的代码默认位于 `internal/model/entity` 目录下。开发者不需要手动在程序中维护数据模型，在 `GoFrame` 框架规范中，数据模型统一使用 `CLI` 工具（`gf gen dao`）统一维护、自动生成。

数据模型示例（`internal/model/entity/content.go`）：

```go
// =================================================================================
// Code generated and maintained by GoFrame CLI tool. DO NOT EDIT.
// =================================================================================

package entity

import (
	"github.com/gogf/gf/v2/os/gtime"
)

// Content is the golang structure for table content.
type Content struct {
	Id             uint        `json:"id"             orm:"id"               description:"自增ID"`
	Key            string      `json:"key"            orm:"key"              description:"唯一键名，用于程序硬编码，一般不常用"`
	Type           string      `json:"type"           orm:"type"             description:"内容模型：topic, ask, article等，具体由程序定义"`
	CategoryId     uint        `json:"categoryId"     orm:"category_id"      description:"栏目ID"`
	UserId         uint        `json:"userId"         orm:"user_id"          description:"用户ID"`
	AdoptedReplyId uint        `json:"adoptedReplyId" orm:"adopted_reply_id" description:"采纳的回复ID，问答模块有效"`
	Title          string      `json:"title"          orm:"title"            description:"标题"`
	Content        string      `json:"content"        orm:"content"          description:"内容"`
	Sort           uint        `json:"sort"           orm:"sort"             description:"排序，数值越低越靠前，默认为添加时的时间戳，可用于置顶"`
	Brief          string      `json:"brief"          orm:"brief"            description:"摘要"`
	Thumb          string      `json:"thumb"          orm:"thumb"            description:"缩略图"`
	Tags           string      `json:"tags"           orm:"tags"             description:"标签名称列表，以JSON存储"`
	Referer        string      `json:"referer"        orm:"referer"          description:"内容来源，例如github/gitee"`
	Status         uint        `json:"status"         orm:"status"           description:"状态 0: 正常, 1: 禁用"`
	ReplyCount     uint        `json:"replyCount"     orm:"reply_count"      description:"回复数量"`
	ViewCount      uint        `json:"viewCount"      orm:"view_count"       description:"浏览数量"`
	ZanCount       uint        `json:"zanCount"       orm:"zan_count"        description:"赞"`
	CaiCount       uint        `json:"caiCount"       orm:"cai_count"        description:"踩"`
	CreatedAt      *gtime.Time `json:"createdAt"      orm:"created_at"       description:"创建时间"`
	UpdatedAt      *gtime.Time `json:"updatedAt"      orm:"updated_at"       description:"修改时间"`
}
```

:::tip
`gf gen dao` 默认会为 `Entity` 的每个字段生成 `json` 与 `orm` 标签（`orm` 标签明确对应数据表列名），开启 `descriptionTag: true` 时还会自动将表字段注释写入 `description` 标签。更多参数详见：[数据规范-gen dao](https://goframe.org/docs/cli/gen-dao)。
:::

## 二、业务模型

业务模型主要包含两类：**接口输入/输出模型** 与 **业务输入/输出模型**。

### 接口输入/输出模型

接口输入/输出模型用于系统/服务间的接口交互，定义在 `api` 接口层中（推荐按 `api/<module>/v1/` 方式按模块与版本组织），供工程项目所有的层级调用，例如 `controller`、`logic`、`service`、`model` 中均可以调用 `api` 层的输入输出模型，但是 `api` 层仅用于与外部服务的接口交互，该模型中不能调用或者引用内部的模型（如 `internal/model`）。在 `GoFrame` 框架规范中，这部分输入输出模型名称以 `XxxReq` 和 `XxxRes` 格式命名。

接口输入/输出模型示例（`api/user/v1/user.go`）：

```go
package v1

import (
	"github.com/gogf/gf/v2/frame/g"
)

type RegisterReq struct {
	g.Meta   `path:"/user/register" method:"post" tags:"用户" summary:"执行注册请求"`
	Passport string `json:"passport" v:"required#请输入账号" dc:"账号"`
	Password string `json:"password" v:"required#请输入密码" dc:"密码"`
	Nickname string `json:"nickname" v:"required#请输入昵称" dc:"昵称"`
	Captcha  string `json:"captcha"  v:"required#请输入验证码" dc:"验证码"`
}

type RegisterRes struct {
	UserId uint `json:"userId" dc:"用户ID"`
}
```

### 业务输入/输出模型

**业务输入/输出模型** 用于服务 **内部** 模块/组件之间的方法调用交互，特别是 `controller -> service` 或者 `logic -> service` 之间的调用。这部分模型定义在 `internal/model` 模型层中。在 `GoFrame` 框架规范中，这部分输入输出模型名称通常以 `XxxInput` 和 `XxxOutput` 格式命名。

业务输入模型与业务输出模型示例（`internal/model/user.go`）：

```go
package model

// UserRegisterInput 创建用户入参
type UserRegisterInput struct {
	Passport string // 账号
	Password string // 密码（明文）
	Nickname string // 昵称
}

// UserLoginInput 用户登录入参
type UserLoginInput struct {
	Passport string // 账号
	Password string // 密码（明文）
}

// UserGetProfileOutput 获取用户资料出参
type UserGetProfileOutput struct {
	Id       uint           // 用户ID
	Nickname string         // 昵称
	Avatar   string         // 头像地址
	Gender   int            // 性别 0: 未设置 1: 男 2: 女
	Stats    map[string]int // 发布内容数量
}
```

### 特殊的业务模型 `DO`

在 `GoFrame` 有一类特殊的业务模型 `DO`（`Domain Object`），介于业务模型与数据模型之间，默认由 `gf gen dao` 自动生成并维护在 `internal/model/do` 目录下（`package do`），主要用于结合框架强大的 `ORM` 组件大大简化 `DAO` 数据访问操作。

`DO` 结构体通过 `g.Meta` 中的 `orm:"table:..., do:true"` 标签标识为数据转换对象，且普通属性统一采用 `any` 类型（时间等指针类型保留指针定义），使得未显式赋值的字段默认值为 `nil` 并被 `ORM` 自动忽略，从而避免 Go 零值（如 `0`、`""`）误覆盖数据或污染 `WHERE` 查询条件。

`DO` 模型示例（`internal/model/do/content.go`）：

```go
// =================================================================================
// Code generated and maintained by GoFrame CLI tool. DO NOT EDIT.
// =================================================================================

package do

import (
	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/os/gtime"
)

// Content is the golang structure of table content for DAO operations like Where/Data.
type Content struct {
	g.Meta         `orm:"table:content, do:true"`
	Id             any         // 自增ID
	Key            any         // 唯一键名，用于程序硬编码，一般不常用
	Type           any         // 内容模型：topic, ask, article等，具体由程序定义
	CategoryId     any         // 栏目ID
	UserId         any         // 用户ID
	AdoptedReplyId any         // 采纳的回复ID，问答模块有效
	Title          any         // 标题
	Content        any         // 内容
	Sort           any         // 排序，数值越低越靠前，默认为添加时的时间戳，可用于置顶
	Brief          any         // 摘要
	Thumb          any         // 缩略图
	Tags           any         // 标签名称列表，以JSON存储
	Referer        any         // 内容来源，例如github/gitee
	Status         any         // 状态 0: 正常, 1: 禁用
	ReplyCount     any         // 回复数量
	ViewCount      any         // 浏览数量
	ZanCount       any         // 赞
	CaiCount       any         // 踩
	CreatedAt      *gtime.Time // 创建时间
	UpdatedAt      *gtime.Time // 修改时间
}
```

## 三、其他模型

还有内部私有的模型，用于模块内部调用，例如在 `internal/logic` 各个业务模块内部定义的私有结构体，仅服务于当前模块内部逻辑，不对外公开。
