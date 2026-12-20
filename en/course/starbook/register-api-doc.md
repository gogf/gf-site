---
title: "2.5 API Documentation"
url: "https://goframe.org/en/course/starbook/register-api-doc"
markdown_url: "https://goframe.org/en/course/starbook/register-api-doc.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Tutorials"
category: "Tutorials / starbook / 第二章-用户注册"
published: "2024-11-24"
updated: "2026-12-18"
description: "Explains how to automatically generate API documentation for frontend teams using GoFrame's built-in OpenAPIv3 and Swagger UI support. Demonstrates adding path, method, sm, tags, and dc tags to Api request structs to publish /swagger and /api.json, and summarizes common OpenAPIv3 tags including the body:\"*\" tag added in GoFrame v2.10.4 for top-level JSON array request bodies."
keywords: ["GoFrame", "GoFrame Framework", "API Documentation", "Auto Generation", "API Tools", "Registration API", "Swagger", "Swagger UI", "OpenAPI", "OpenAPIv3", "goai", "g.Meta", "Struct Tags", "body Tag", "requestBody", "JSON Array", "User API", "JSON Specification"]
---

# 2.5 API Documentation

When handing finished APIs over to the frontend team, clear API documentation is essential. Fortunately, `GoFrame` has built-in automatic API documentation generation that saves significant time. Simply add a few extra struct tags when defining your `api` structs to generate clean, interactive documentation.

*api/users/v1/users.go*
```go
package v1

import "github.com/gogf/gf/v2/frame/g"

type RegisterReq struct {
	g.Meta   `path:"users/register" method:"post" sm:"Register" tags:"User"`
	Username string `json:"username" v:"required|length:3,12" dc:"Username"`
	Password string `json:"password" v:"required|length:6,16" dc:"Password"`
	Email    string `json:"email" v:"required|email" dc:"Email"`
}

type RegisterRes struct {
}
```

Open [http://127.0.0.1:8000/swagger](http://127.0.0.1:8000/swagger) in your browser:

![swagger](https://goframe.org/en/assets/images/swagger-214fd70c562c675e795b376b815ccde1.png)

Another endpoint, [http://127.0.0.1:8000/api.json](http://127.0.0.1:8000/api.json), serves the OpenAPI specification in `JSON` format, which can be imported directly into popular API tools.

In addition to `sm`, `tags`, and `dc`, `GoFrame` provides the following common `OpenAPIv3` tags:

| Common OpenAPIv3 Tag | Description                                                                                                          | Note                                                                                           |
| -------------------- | -------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------- |
| `path`               | Combines with the route group prefix to form the endpoint URI path                                                   | Used in `g.Meta` for endpoint metadata                                                         |
| `tags`               | Tag group to which the endpoint belongs for categorization                                                           | Used in `g.Meta` for endpoint metadata                                                         |
| `method`             | HTTP request method: `GET/PUT/POST/DELETE...` (case-insensitive)                                                     | Used in `g.Meta` for endpoint metadata                                                         |
| `deprecated`         | Marks the endpoint as deprecated                                                                                     | Used in `g.Meta` for endpoint metadata                                                         |
| `summary`            | Short summary of the endpoint or parameter                                                                           | Shorthand: `sm`                                                                                |
| `description`        | Detailed description of the endpoint or parameter                                                                    | Shorthand: `dc`                                                                                |
| `in`                 | Location from which the parameter is submitted                                                                       | `header/path/query/cookie`                                                                     |
| `body`               | Marks a slice field to receive a top-level `JSON` array request body and generate an `array` `requestBody` (`v2.10.4+`) | Only supports `body:"*"`; at most one field per request struct, and cannot be combined with `in` |
| `default`            | Default value of the parameter                                                                                       | Shorthand: `d`                                                                                 |
| `mime`               | `MIME` type of the endpoint, such as `multipart/form-data`; usually configured globally, defaults to `application/json` | Used in `g.Meta` for endpoint metadata                                                         |
| `type`               | Parameter type; usually inferred automatically, set manually only for special cases such as `file`                   | Only for parameter fields                                                                      |

:::tip Top-Level JSON Array Request Body Tag `body:"*"` (`v2.10.4+`)
When a batch endpoint needs to accept a top-level `JSON` array directly (such as `[{"word":"apple","definition":"a fruit"}]`) without wrapping it inside an outer JSON object, add the `body:"*"` tag to a slice field in the request struct. `GoFrame` automatically binds and validates the request body and generates an `array` schema for `requestBody` in `OpenAPIv3`:

```go
type BatchItem struct {
	Word       string `json:"word" v:"required" dc:"Word"`
	Definition string `json:"definition" v:"required" dc:"Definition"`
}

type BatchCreateReq struct {
	g.Meta `path:"words/batch" method:"post" sm:"Batch create words" tags:"Word"`
	Items  []BatchItem `json:"items" body:"*" v:"required" dc:"Batch word list (receives the entire JSON array request body)"`
}
```

For more `OpenAPIv3` protocol tags and customization options, see [API Documentation - OpenAPIv3](https://goframe.org/en/docs/web/api-document-openapiv3).
:::
