---
title: "Data and Business Models"
url: "https://goframe.org/en/docs/design/project-models"
markdown_url: "https://goframe.org/en/docs/design/project-models.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Framework Design"
category: "Framework Design / 工程开发设计"
published: "2024-11-24"
updated: "2026-12-18"
description: "Comprehensive guide to data models and business models in the GoFrame framework, covering CLI-generated Entity models with orm and json tags, versioned api layer Req/Res models, internal model layer Input/Output structs, and DO domain objects using do:true metadata and any fields to simplify DAO operations."
keywords: ["GoFrame", "GoFrame Framework", "Data Model", "Business Model", "Entity", "DO Model", "Interface Input/Output Model", "Business Input/Output Model", "ORM Component", "DAO Operation", "CLI Tool", "gen dao", "Entity Model", "Module Call", "Layer Decoupling"]
---

# Data and Business Models

In the previous section [Code Layering](https://goframe.org/en/docs/design/project-layer), the concept of "**model**" was mentioned.

In this section, we will focus on introducing the definition and management of models in `GoFrame`.

## 1. Data Model

**Data Model**, also known as **Entity Model (`Entity`)**, comes from the schemas of underlying persistent data stores such as `MySQL`, `PostgreSQL`, `Redis`, `MongoDB`, `Kafka`, etc. These schemas are maintained by external systems, and CLI tools can inspect them to automatically generate the corresponding Go data model structs under `internal/model/entity`. Developers do not maintain data models manually; under GoFrame conventions, they are generated and maintained uniformly via `gf gen dao`.

Example of a Data Model (`internal/model/entity/content.go`):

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
	Id             uint        `json:"id"             orm:"id"               description:"Auto-increment ID"`
	Key            string      `json:"key"            orm:"key"              description:"Unique key name for programmatic lookup"`
	Type           string      `json:"type"           orm:"type"             description:"Content type: topic, ask, article, etc."`
	CategoryId     uint        `json:"categoryId"     orm:"category_id"      description:"Category ID"`
	UserId         uint        `json:"userId"         orm:"user_id"          description:"User ID"`
	AdoptedReplyId uint        `json:"adoptedReplyId" orm:"adopted_reply_id" description:"Adopted reply ID for Q&A"`
	Title          string      `json:"title"          orm:"title"            description:"Title"`
	Content        string      `json:"content"        orm:"content"          description:"Content body"`
	Sort           uint        `json:"sort"           orm:"sort"             description:"Sort order; lower values appear first"`
	Brief          string      `json:"brief"          orm:"brief"            description:"Summary"`
	Thumb          string      `json:"thumb"          orm:"thumb"            description:"Thumbnail URL"`
	Tags           string      `json:"tags"           orm:"tags"             description:"Tag list stored as JSON"`
	Referer        string      `json:"referer"        orm:"referer"          description:"Content source such as github/gitee"`
	Status         uint        `json:"status"         orm:"status"           description:"Status: 0 normal, 1 disabled"`
	ReplyCount     uint        `json:"replyCount"     orm:"reply_count"      description:"Reply count"`
	ViewCount      uint        `json:"viewCount"      orm:"view_count"       description:"View count"`
	ZanCount       uint        `json:"zanCount"       orm:"zan_count"        description:"Upvote count"`
	CaiCount       uint        `json:"caiCount"       orm:"cai_count"        description:"Downvote count"`
	CreatedAt      *gtime.Time `json:"createdAt"      orm:"created_at"       description:"Creation time"`
	UpdatedAt      *gtime.Time `json:"updatedAt"      orm:"updated_at"       description:"Update time"`
}
```

:::tip
By default, `gf gen dao` generates both `json` and `orm` tags for every `Entity` field (mapping each field explicitly to its database column). When `descriptionTag: true` is enabled, table column comments are also written into the `description` tag. For details, see [Dao/Do/Entity Generating](https://goframe.org/en/docs/cli/gen-dao).
:::

## 2. Business Model

The business model mainly includes two types: **Interface Input/Output Model** and **Business Input/Output Model**.

### Interface Input/Output Model

Interface Input/Output Models are used for interface interactions between systems and services. They are defined in the `api` layer (organized by module and version such as `api/<module>/v1/`) and can be referenced by all internal layers (`controller`, `logic`, `service`, `model`). However, the `api` layer is strictly for external contracts and must never import or reference internal packages such as `internal/model`. Under GoFrame conventions, these structs are named `XxxReq` and `XxxRes`.

Example of Interface Input/Output Models (`api/user/v1/user.go`):

```go
package v1

import (
	"github.com/gogf/gf/v2/frame/g"
)

type RegisterReq struct {
	g.Meta   `path:"/user/register" method:"post" tags:"User" summary:"Register a new user"`
	Passport string `json:"passport" v:"required#Please enter account" dc:"Account"`
	Password string `json:"password" v:"required#Please enter password" dc:"Password"`
	Nickname string `json:"nickname" v:"required#Please enter nickname" dc:"Nickname"`
	Captcha  string `json:"captcha"  v:"required#Please enter captcha" dc:"Captcha"`
}

type RegisterRes struct {
	UserId uint `json:"userId" dc:"User ID"`
}
```

### Business Input/Output Model

**Business Input/Output Models** are used for **internal** method calls across modules and components, especially `controller -> service` and `logic -> service` invocations. They are defined in `internal/model` and follow the naming convention `XxxInput` and `XxxOutput`.

Example of Business Input and Output Models (`internal/model/user.go`):

```go
package model

// UserRegisterInput defines the input parameters for user registration.
type UserRegisterInput struct {
	Passport string // Account name
	Password string // Plain-text password
	Nickname string // Display nickname
}

// UserLoginInput defines the input parameters for user login.
type UserLoginInput struct {
	Passport string // Account name
	Password string // Plain-text password
}

// UserGetProfileOutput defines the output data for user profile queries.
type UserGetProfileOutput struct {
	Id       uint           // User ID
	Nickname string         // Display nickname
	Avatar   string         // Avatar URL
	Gender   int            // Gender: 0 unset, 1 male, 2 female
	Stats    map[string]int // Published content counts
}
```

### Special Business Model `DO`

`GoFrame` introduces a special model type called `DO` (`Domain Object`), positioned between business models and data models. Automatically generated and maintained by `gf gen dao` under `internal/model/do` (`package do`), `DO` works seamlessly with GoFrame's `ORM` component to make `DAO` operations concise and safe.

Each `DO` struct embeds `g.Meta` with the `orm:"table:..., do:true"` tag and uses `any` for standard scalar fields (keeping pointer types such as `*gtime.Time` intact). Because unset fields default to `nil`, GoFrame's `ORM` automatically skips them in `Where` and `Data` calls—preventing Go zero values (such as `0` or `""`) from accidentally overwriting columns or altering query filters.

Example of a `DO` Model (`internal/model/do/content.go`):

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
	Id             any         // Auto-increment ID
	Key            any         // Unique key name for programmatic lookup
	Type           any         // Content type: topic, ask, article, etc.
	CategoryId     any         // Category ID
	UserId         any         // User ID
	AdoptedReplyId any         // Adopted reply ID for Q&A
	Title          any         // Title
	Content        any         // Content body
	Sort           any         // Sort order; lower values appear first
	Brief          any         // Summary
	Thumb          any         // Thumbnail URL
	Tags           any         // Tag list stored as JSON
	Referer        any         // Content source such as github/gitee
	Status         any         // Status: 0 normal, 1 disabled
	ReplyCount     any         // Reply count
	ViewCount      any         // View count
	ZanCount       any         // Upvote count
	CaiCount       any         // Downvote count
	CreatedAt      *gtime.Time // Creation time
	UpdatedAt      *gtime.Time // Update time
}
```

## 3. Other Models

There are also internal private models used strictly within a single module—for example, private structs defined inside business packages under `internal/logic` that serve internal logic only and are not exposed externally.
