---
title: "Step3 - Write API Definition"
url: "https://goframe.org/en/quick/scaffold-api-definition"
markdown_url: "https://goframe.org/en/quick/scaffold-api-definition.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Project Scaffold"
category: "Project Scaffold / 接口开发"
published: "2024-11-24"
updated: "2026-12-18"
description: "Define CRUD APIs in the project's api directory following RESTful design principles and standard HTTP Methods. Use g.Meta to manage endpoint metadata including route paths, request methods, and summaries, define detailed validation rules on request structs, adopt v1 API versioning for future compatibility, and leverage GoFrame's flexible parameter reception."
keywords: ["GoFrame", "API definition", "RESTful", "HTTP Method", "versioning", "parameter validation", "user management", "metadata management", "response data", "Golang"]
---

# Step3 - Write API Definition

In the project's `api` directory, let's start defining our `CRUD` endpoints.
- We design our APIs in a `RESTful` style, making full use of `GET/POST/PUT/DELETE` `HTTP` methods—standardized endpoints designed this way are clean and elegant.
- Likewise, we start with version `v1` by default. Using version numbers is a good development practice that makes maintaining backward compatibility much easier in the future.

![user api definition](https://goframe.org/en/assets/images/QQ_1732094808338-5f9ffafa066a9807c0f608bb42264581.png)

## Create API
```go title="api/user/v1/user.go"
type CreateReq struct {
    g.Meta `path:"/user" method:"post" tags:"User" summary:"Create user"`
    Name   string `v:"required|length:3,10" dc:"user name"`
    Age    uint   `v:"required|between:18,200" dc:"user age"`
}
type CreateRes struct {
    Id int64 `json:"id" dc:"user id"`
}
```
Brief overview:
- In API definitions, `g.Meta` is used to manage endpoint metadata via struct tags on the embedded `g.Meta` field. The metadata here includes `path` (route path), `method` (request method), `tags` (API grouping for generated documentation), and `summary` (API summary). These fields come from the `OpenAPIv3` specification; we won't go into full detail here, so just understand their basic purpose. For more details, refer to [API Documentation - OpenAPIv3](https://goframe.org/en/docs/web/api-document-openapiv3).
- The `Name` and `Age` fields define the input parameters for our endpoint. The `dc` tag is short for `description`, describing what the parameter means; the `v` tag is short for `valid`, defining the parameter's validation rules. Here we use `3` built-in validation rules:
  - `required`: The parameter is mandatory.
  - `length`: Validates the parameter's string length.
  - `between`: Validates the parameter's numeric range.
  - You only need a high-level understanding here; for all available validation rules, see [Data Validation - Rules](https://goframe.org/en/docs/core/gvalid-rules).
- In the request struct `CreateReq`, we do not specify how parameters are submitted because `GoFrame` supports flexible parameter reception—it automatically detects `Query String/Form/Json/Xml` formats and maps submitted inputs onto the request struct.
- Only the response struct includes `json` tags because returned data is typically serialized to `json` for frontend consumption, where `snake_case` field names better match frontend conventions.

:::tip
In `RESTful` API design, we typically use the `POST` `HTTP Method` for creation/write operations and `PUT` for update operations.
:::

## Delete API

```go title="api/user/v1/user.go"
type DeleteReq struct {
    g.Meta `path:"/user/{id}" method:"delete" tags:"User" summary:"Delete user"`
    Id     int64 `v:"required" dc:"user id"`
}
type DeleteRes struct{}
```

Here, the `path` route tag uses `/user/{id}`, where `{id}` represents a field-matching path parameter passed through the `URL Path` with the parameter name `id`. Notice that we defined an `Id` field in the request struct—the `id` parameter matched from the route is mapped directly onto `Id` **case-insensitively**.

For example, in `/user/1`, the value of `id` is `1`; in `/user/100`, the value of `id` is `100`.

## Update API

```go title="api/user/v1/user.go"
// Status marks user status.
type Status int

const (
    StatusOK       Status = 0 // User is OK.
    StatusDisabled Status = 1 // User is disabled.
)

type UpdateReq struct {
    g.Meta `path:"/user/{id}" method:"put" tags:"User" summary:"Update user"`
    Id     int64   `v:"required" dc:"user id"`
    Name   *string `v:"length:3,10" dc:"user name"`
    Age    *uint   `v:"between:18,200" dc:"user age"`
    Status *Status `v:"in:0,1" dc:"user status"`
}
type UpdateRes struct{}
```

Here:
- We define a user status type `Status` using the idiomatic `Golang` convention for `enums`. Just familiarize yourself with the pattern here.
- Validation for `Status` uses the `in:0,1` rule, which verifies that any provided `Status` value must match one of our two defined constants: `StatusOK/StatusDisabled` (`0/1`).
- Optional update fields use pointer types to prevent zero values from interfering with partial updates. For instance, if `Status` were not a pointer, its zero value would be `0`, making it difficult for business logic to tell whether the caller explicitly wanted to update the status to `0` or simply omitted the field. With a pointer, an omitted parameter defaults to `nil`, making it straightforward to handle in business logic.

## Query API (Single)

```go title="api/user/v1/user.go"
type GetOneReq struct {
    g.Meta `path:"/user/{id}" method:"get" tags:"User" summary:"Get one user"`
    Id     int64 `v:"required" dc:"user id"`
}
type GetOneRes struct {
    *entity.User `dc:"user"`
}
```

Here, the response uses the `*entity.User` struct—the `entity` generated earlier by `make dao`—whose fields correspond one-to-one with the database table columns.

## Query API (List)

```go title="api/user/v1/user.go"
type GetListReq struct {
    g.Meta `path:"/user" method:"get" tags:"User" summary:"Get users"`
    Age    *uint   `v:"between:18,200" dc:"user age"`
    Status *Status `v:"in:0,1" dc:"user status"`
}
type GetListRes struct {
    List []*entity.User `json:"list" dc:"user list"`
}
```
This endpoint queries users filtered by `Age` and `Status` and returns multiple records via `List []*entity.User`.

## Learning Summary

Example source code for this chapter: https://github.com/gogf/quick-demo/blob/main/api/user/v1/user.go

As you can see, defining `api` endpoints in a `GoFrame` scaffolded project is remarkably elegant, with built-in support for automatic data validation, metadata injection, flexible route configuration, and more. This style of API definition enables automatic API documentation generation—treating code as documentation and keeping code and docs consistently in sync.

And this isn't even all of `GoFrame`'s charm—just a single petal on the rose. In the next step, we will use the scaffolding CLI tool to automatically generate the corresponding `controller` code for us.
