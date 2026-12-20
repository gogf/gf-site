---
title: "API Document"
url: "https://goframe.org/en/docs/components/net-goai"
markdown_url: "https://goframe.org/en/docs/components/net-goai.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Components"
category: "Components / Networking"
published: "2026-12-18"
updated: "2026-12-18"
description: "Complete introduction and standalone usage guide for GoFrame net/goai OpenAPIv3 generator, detailing goai.New(), every field of goai.Config (including CommonRequest, CommonResponse, IgnorePkgPath), and a complete programmatic example using oai.Add(goai.AddInput) without ghttp.Server."
keywords: ["GoFrame", "GoFrame Framework", "goai", "OpenAPIv3", "OpenAPI", "API Document", "Swagger", "OpenApiV3", "goai.Config", "CommonRequest", "CommonResponse", "CommonRequestDataField", "CommonResponseDataField", "IgnorePkgPath", "AddInput", "Programmatic Generation", "Network Component"]
---

# API Document

## Introduction

The `goai` component (`github.com/gogf/gf/v2/net/goai`) generates standard `OpenAPI 3.0` (`OpenAPIv3`) specifications from Go structs, struct tags, `gmeta.Meta` (`g.Meta`) metadata, and `gvalid` validation rules via reflection.

Inside `ghttp.Server`, `goai` powers automatic `/api.json` generation and embedded `Swagger UI` for strict routes. At the same time, `goai` is completely standalone and decoupled from `ghttp.Server`, enabling programmatic OpenAPI JSON generation inside CLI tools, CI/CD pipelines, schema diff scripts, or non-`ghttp` services via `goai.New()` and `oai.Add(...)`.

**API Reference**: [https://pkg.go.dev/github.com/gogf/gf/v2/net/goai](https://pkg.go.dev/github.com/gogf/gf/v2/net/goai)

:::tip
For automatic API documentation generation inside `ghttp.Server`, custom `x-` extensions, and Swagger UI customization, please refer to the [API Document](https://goframe.org/en/docs/web/api-document) section.
:::

## Core Objects and Configuration

### `OpenApiV3` and `goai.New()`

Calling `goai.New()` returns an `*goai.OpenApiV3` instance pre-populated with sensible defaults:

- `OpenAPI` defaults to `"3.0.0"`;
- Both `Config.ReadContentTypes` and `Config.WriteContentTypes` default to `[]string{"application/json"}`;
- Document-level metadata (`Info`, `Servers`, `Tags`, `Security`, `ExternalDocs`, and `Components`) can be configured directly on the struct;
- Call `oai.String()` or marshal via `encoding/json` (e.g., `json.MarshalIndent(oai, "", "  ")`) to produce the OpenAPI 3.0 JSON specification.

### `goai.Config` Complete Field Reference

`oai.Config` (type `goai.Config`) customizes global specification generation behavior before calling `oai.Add(...)`:

| Field | Type | Default | Description |
| --- | --- | --- | --- |
| `ReadContentTypes` | `[]string` | `[]string{"application/json"}` | Default request media types used when an operation does not specify MIME types explicitly. |
| `WriteContentTypes` | `[]string` | `[]string{"application/json"}` | Default response media types used when an operation does not specify MIME types explicitly. |
| `CommonRequest` | `any` | `nil` | Common outer request envelope struct applied to all paths. |
| `CommonRequestDataField` | `string` | `""` | Field name inside `CommonRequest` to be replaced with each endpoint's business request struct (e.g., `Data`, or nested path `Request.`). When empty, business fields are merged into the outer struct. |
| `CommonResponse` | `any` | `nil` | Common outer response envelope struct applied to all paths (e.g., `{code, message, data}`). |
| `CommonResponseDataField` | `string` | `""` | Field name inside `CommonResponse` to be replaced with each endpoint's business response struct (e.g., `Data`, or nested path `Response.`). When empty, business fields are merged into the outer struct. |
| `IgnorePkgPath` | `bool` | `false` | When `true`, omits the full Go package path prefix from `components.schemas` keys, producing shorter schema names (e.g., `pkg.Type` instead of `module.path.pkg.Type`). |

### `goai.AddInput` and `oai.Add(...)`

`(*OpenApiV3).Add(in AddInput) error` registers either a standalone schema or a complete operation path. Its parameter struct `goai.AddInput` has the following fields:

| Field | Type | Description |
| --- | --- | --- |
| `Path` | `string` | Custom endpoint path. When omitted, read automatically from the `path` tag in the request struct's `gmeta.Meta` (`g.Meta`). |
| `Prefix` | `string` | Route path prefix prepended to the request struct's `path` tag when `Path` is not explicitly provided. |
| `Method` | `string` | Custom HTTP method (e.g., `GET`, `POST`, `PUT`). When omitted, read automatically from the `method` tag in the request struct's metadata. |
| `Object` | `any` | Target object to inspect. Supports two kinds:<br />1. **Struct value or pointer**: registers the struct and its nested types under `components.schemas`;<br />2. **Standardized route function**: signature `func(ctx context.Context, req *Req) (res *Res, err error)`, registering both the operation under `paths` and related schemas under `components.schemas`. |

## Standalone Usage Example (Without `ghttp.Server`)

The complete example below demonstrates generating an OpenAPI 3.0 JSON specification programmatically with `goai.New()`, `oai.Config`, and `oai.Add(goai.AddInput{...})`, completely independent of `ghttp.Server`:

```go
package main

import (
	"context"
	"encoding/json"
	"fmt"

	"github.com/gogf/gf/v2/net/goai"
	"github.com/gogf/gf/v2/util/gmeta"
)

// CommonRes defines a shared outer response envelope.
type CommonRes struct {
	Code    int    `json:"code"    dc:"Business status code; 0 indicates success"`
	Message string `json:"message" dc:"Status message"`
	Data    any    `json:"data"    dc:"Business response payload"`
}

// CreateUserReq defines a standardized request struct.
type CreateUserReq struct {
	gmeta.Meta `path:"/users" method:"post" tags:"User" summary:"Create user" dc:"Create a new user account"`
	Username   string `json:"username" v:"required|length:3,32" dc:"Username"`
	Email      string `json:"email"    v:"required|email"       dc:"Email address"`
	Role       string `json:"role"     v:"in:admin,member" d:"member" dc:"User role"`
}

// CreateUserRes defines the business response struct.
type CreateUserRes struct {
	Id       int64  `json:"id"       dc:"Newly created user ID"`
	Username string `json:"username" dc:"Username"`
}

// GetUserReq demonstrates path and query parameters.
type GetUserReq struct {
	gmeta.Meta `path:"/users/{id}" method:"get" tags:"User" summary:"Get user details"`
	Id         int64 `json:"id"     in:"path"  v:"required|min:1" dc:"User ID"`
	Detail     bool  `json:"detail" in:"query" d:"false"          dc:"Include extended profile details"`
}

// GetUserRes defines the user detail response.
type GetUserRes struct {
	Id       int64  `json:"id"       dc:"User ID"`
	Username string `json:"username" dc:"Username"`
	Email    string `json:"email"    dc:"Email address"`
}

// AuditMeta demonstrates registering a standalone schema struct directly.
type AuditMeta struct {
	Operator  string `json:"operator"  dc:"Operator name"`
	Timestamp int64  `json:"timestamp" dc:"Operation Unix timestamp"`
}

// Standardized handler signatures (no ghttp.Server required).
func createUser(ctx context.Context, req *CreateUserReq) (res *CreateUserRes, err error) {
	return nil, nil
}

func getUser(ctx context.Context, req *GetUserReq) (res *GetUserRes, err error) {
	return nil, nil
}

func main() {
	oai := goai.New()

	// 1. Populate OpenAPI document metadata and servers.
	oai.Info = goai.Info{
		Title:       "User Service OpenAPI",
		Version:     "1.0.0",
		Description: "Programmatically generated OpenAPI 3.0 specification without ghttp.Server",
	}
	oai.Servers = &goai.Servers{
		{
			URL:         "https://api.example.com",
			Description: "Production Server",
		},
	}

	// 2. Configure goai.Config before calling Add.
	oai.Config.ReadContentTypes = []string{"application/json"}
	oai.Config.WriteContentTypes = []string{"application/json"}
	oai.Config.CommonResponse = CommonRes{}
	oai.Config.CommonResponseDataField = "Data"
	// CommonRequest and CommonRequestDataField can be configured similarly if needed:
	// oai.Config.CommonRequest = CommonReq{}
	// oai.Config.CommonRequestDataField = "Data"
	// Omit full package paths for cleaner schema names under components.schemas.
	oai.Config.IgnorePkgPath = true

	// 3. Register standardized route handlers with a shared path prefix.
	if err := oai.Add(goai.AddInput{
		Prefix: "/api/v1",
		Object: createUser,
	}); err != nil {
		panic(err)
	}
	if err := oai.Add(goai.AddInput{
		Prefix: "/api/v1",
		Object: getUser,
	}); err != nil {
		panic(err)
	}

	// 4. Register a standalone struct directly into components.schemas.
	if err := oai.Add(goai.AddInput{
		Object: AuditMeta{},
	}); err != nil {
		panic(err)
	}

	// 5. Export formatted OpenAPI 3.0 JSON (or use oai.String() for compact JSON).
	b, err := json.MarshalIndent(oai, "", "  ")
	if err != nil {
		panic(err)
	}
	fmt.Println(string(b))
}
```

:::tip
Always configure `oai.Config` fields (`CommonRequest`, `CommonResponse`, `IgnorePkgPath`, `ReadContentTypes`, `WriteContentTypes`, etc.) before calling `oai.Add(...)` so all paths and schemas are generated consistently.
:::

## Related Documentation

- [API Document](https://goframe.org/en/docs/web/api-document)
- [API Document - OpenAPIv3](https://goframe.org/en/docs/web/api-document-openapiv3)
- [API Document - Extending Response](https://goframe.org/en/docs/web/api-document-extendable-response)
- [API Document - Custom UI](https://goframe.org/en/docs/web/api-document-swagger-ui)
- [Metadata](https://goframe.org/en/docs/components/util-gmeta)
