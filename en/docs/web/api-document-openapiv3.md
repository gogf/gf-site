---
title: "API Document - OpenAPIv3"
url: "https://goframe.org/en/docs/web/api-document-openapiv3"
markdown_url: "https://goframe.org/en/docs/web/api-document-openapiv3.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Web Server"
category: "Web Server / API Documentation"
published: "2024-11-24"
updated: "2026-12-18"
description: "A complete guide to automatic OpenAPIv3 API documentation generation with GoFrame's goai component. Covers g.Meta metadata and protocol tags, response tags, x- extension tags, whole-body body:\"*\" request bodies, deepObject query serialization for objects, automatic Go type mappings including uuid.UUID, type enums, validation rule conversion, goai.Config options, and custom api.json authentication."
keywords: ["OpenAPIv3", "GoFrame", "GoFrame Framework", "goai", "API Documentation", "Standardized Routing", "g.Meta", "swagger", "body tag", "deepObject", "uuid.UUID", "Type Enums", "CommonResponse", "goai.Config", "Validation Rules", "API Authentication"]
---

# API Document - OpenAPIv3

:::tip
The `OpenAPIv3` protocol is primarily used with standardized routing. Before reading this guide, please familiarize yourself with standardized routing: [Standard Router](https://goframe.org/en/docs/web/router-registering-strict-router).
:::

## I. `OpenAPIv3`

For the full `OpenAPIv3` specification, refer to [https://swagger.io/specification/](https://swagger.io/specification/).

`GoFrame` automatically generates `OpenAPIv3` documentation from standardized router request/response structs via the `net/goai` package (`OpenApiV3.OpenAPI` defaults to `"3.0.0"`, while also supporting select `OpenAPI 3.1` features such as sibling `description` alongside `$ref`).

## II. `g.Meta` Metadata

Endpoint metadata is declared by embedding `g.Meta` inside request/response structs and setting `struct tag` attributes on it.

For details on the metadata component, see [Metadata - gmeta](https://goframe.org/en/docs/components/util-gmeta).

## III. Common Protocol Tags

Struct field tags on request and response types support the `OpenAPIv3` specification directly. Once you add protocol tags, they are automatically emitted into the generated `OpenAPIv3` specification. Most attributes are inferred automatically by `Server` and `goai`, so very few tags need to be specified manually.

### 1. Basic Tags

Commonly used tags include:

| Tag | Short Alias | Description | Scope & Remarks |
| --- | --- | --- | --- |
| `path` | - | Combined with router group prefix to form the endpoint URI path | `g.Meta` (request struct) |
| `tags` | - | API classification tags, comma-separated | `g.Meta` (request struct) |
| `method` | - | HTTP method: `ALL/GET/PUT/POST/DELETE/...` (case-insensitive), supports comma-separated combinations like `GET,POST` | `g.Meta` (request struct) |
| `deprecated` | - | Marks the endpoint or parameter as deprecated (`true`/`false`) | `g.Meta` or parameter field |
| `summary` | `sm`, `sum` | Short summary of the endpoint or parameter | `g.Meta` or parameter field |
| `description` | `dc`, `des` | Detailed description of the endpoint or parameter | `g.Meta` or parameter field |
| `in` | - | Parameter location: `header` / `path` / `query` / `cookie` | Parameter field |
| `body` | - | When set to `*`, binds the field to the entire HTTP request body (such as a JSON array) | Parameter field (see Section IV) |
| `default` | `d` | Default value of the parameter | Parameter field |
| `example` | `eg` | Single example value for the parameter or field | Parameter field |
| `examples` | `egs` | Multiple named examples for the parameter | Parameter field |
| `externalDocs` | `ed` | External documentation reference | `g.Meta` or parameter field |
| `mime` | - | Request or response `MIME` type (e.g., `multipart/form-data`), comma-separated; defaults to `goai.Config.ReadContentTypes` (`application/json`) | `g.Meta` (request/response struct) |
| `required` | - | Controls `requestBody.required`; defaults to `false` (`#3796`) | `g.Meta` (request struct) |
| `security` | - | Security scheme names for the endpoint, comma-separated (e.g., `security:"apiKey1,apiKey2"`); supports `http` and `apiKey` schemes defined in `Components.SecuritySchemes` | `g.Meta` (request struct) |
| `style` / `explode` | - | Parameter serialization style; object-typed `query` parameters default to `style:"deepObject"` and `explode:"true"` | Parameter field (overridable) |
| `type` | - | Parameter type override; rarely needed as special Go types (such as `*ghttp.UploadFile`, `uuid.UUID`, `[]byte`) are inferred automatically | Parameter field |

:::tip
For additional standard OpenAPI tags, refer to the `OpenAPIv3` specification: [https://swagger.io/specification/](https://swagger.io/specification/).
:::

### 2. Response Struct `g.Meta` Tags

Response structs also support the following `g.Meta` tags:

| Tag | Short Alias | Description | Remarks |
| --- | --- | --- | --- |
| `status` | - | Sets the default HTTP response status code | On response struct `g.Meta`; defaults to `200` |
| `responseExample` | `resEg` | Specifies an external file path for default response examples (searched in `gres` first, then the local filesystem; supports `json/xml/yaml/ini`) | On response struct `g.Meta` |

`responseExample` (`resEg`) accepts either a `JSON` array or a `JSON` object:

**Array**

```json
[
    {
        "code": 0,
        "message": "Success",
        "data": null
    },
    {
        "code": 1,
        "message": "Internal Server Error",
        "data": null
    }
]
```

**Object**

```json
{
    "success": {
        "code": 0,
        "message": "Success",
        "data": null
    },
    "error": {
        "code": 1,
        "message": "Internal Server Error",
        "data": null
    }
}
```

To document multiple HTTP response status codes (such as `201`, `400`, `403`, `500`) with distinct schemas and examples on a single endpoint, see [API Document - Extending Response](https://goframe.org/en/docs/web/api-document-extendable-response).

### 3. Extension Tags (`x-*`)

In the `OpenAPI` specification, any tag prefixed with `x-` is a custom extension field. Extension tags can be placed on `g.Meta` or on individual struct fields as regular Go struct tags and are emitted as top-level properties in the generated JSON. For example:

```go
package main

import (
	"context"

	"github.com/gogf/gf/v2/errors/gcode"
	"github.com/gogf/gf/v2/errors/gerror"
	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/net/ghttp"
)

type GetListReq struct {
	g.Meta `path:"/user" tags:"User" method:"get" x-group:"User/Info" summary:"Get user list with basic info."`
	Page   int `dc:"Page number" d:"1" x-sort:"1"`
	Size   int `dc:"Size for per page." d:"10" x-sort:"2"`
}
type GetListRes struct{}

type Controller struct{}

func (c *Controller) GetList(ctx context.Context, req *GetListReq) (res *GetListRes, err error) {
	return nil, gerror.NewCode(gcode.CodeNotImplemented)
}

func main() {
	s := g.Server()
	s.Group("/", func(group *ghttp.RouterGroup) {
		group.Bind(new(Controller))
	})
	s.SetOpenApiPath("/api.json")
	s.SetSwaggerPath("/swagger")
	s.SetPort(8199)
	s.Run()
}
```

After running the server, visit [http://127.0.0.1:8199/swagger/](http://127.0.0.1:8199/swagger/) to view the documentation UI, or [http://127.0.0.1:8199/api.json](http://127.0.0.1:8199/api.json) to inspect the generated `OpenAPIv3` specification:

```json
{
    "openapi": "3.0.0",
    "components": {
        "schemas": {
            "main.GetListReq": {
                "properties": {
                    "Page": {
                        "default": 1,
                        "description": "Page number",
                        "format": "int",
                        "type": "integer",
                        "x-sort": "1"
                    },
                    "Size": {
                        "default": 10,
                        "description": "Size for per page.",
                        "format": "int",
                        "type": "integer",
                        "x-sort": "2"
                    }
                },
                "type": "object",
                "x-group": "User/Info"
            },
            "main.GetListRes": {
                "properties": {},
                "type": "object"
            }
        }
    },
    "info": {
        "title": "",
        "version": ""
    },
    "paths": {
        "/user": {
            "get": {
                "parameters": [
                    {
                        "description": "Page number",
                        "in": "query",
                        "name": "Page",
                        "schema": {
                            "default": 1,
                            "description": "Page number",
                            "format": "int",
                            "type": "integer",
                            "x-sort": "1"
                        },
                        "x-sort": "1"
                    },
                    {
                        "description": "Size for per page.",
                        "in": "query",
                        "name": "Size",
                        "schema": {
                            "default": 10,
                            "description": "Size for per page.",
                            "format": "int",
                            "type": "integer",
                            "x-sort": "2"
                        },
                        "x-sort": "2"
                    }
                ],
                "responses": {
                    "200": {
                        "content": {
                            "application/json": {
                                "schema": {
                                    "$ref": "#/components/schemas/main.GetListRes",
                                    "description": ""
                                }
                            }
                        },
                        "description": ""
                    }
                },
                "summary": "Get user list with basic info.",
                "tags": [
                    "User"
                ],
                "x-group": "User/Info"
            },
            "x-group": "User/Info"
        }
    }
}
```

As shown above, the custom `x-*` extension fields are included on the generated `Schema`, `Parameter`, `Operation`, and `Path` objects.

## IV. Request Body, Parameter, and Type Mapping

### 1. Whole-Body Request Tag `body:"*"` (Since `v2.10.6`)

Starting in `GoFrame v2.10.6` (`#4898`, `#4932`), both `ghttp` standardized routing and `goai` support tagging a request struct field with `body:"*"` to bind the entire HTTP request body directly (for example, a top-level JSON array `[{"role":"user","content":"hi"}]`) without requiring an outer wrapper object.

**`OpenAPIv3` Generation Behavior**:

1. **Direct `requestBody` Schema**: The field tagged with `body:"*"` is excluded from `parameters`; its own schema is emitted directly as `requestBody.content.<mime>.schema` (e.g., `type: "array"`), bypassing both outer request struct wrapping and `CommonRequest`;
2. **Description and Required Promotion**: The field's `dc` / `description` is copied to `requestBody.description`. Unconditional `v:"required"` / `valid:"required"` on the field (or `required:"true"` on `g.Meta`) sets `requestBody.required: true` (conditional rules such as `required-if` or `required-with` are not promoted);
3. **Implicit `query` Location for Remaining Fields**: Any other field on the same request struct that has no explicit `in` tag and does not match a path parameter (like `{id}`) is automatically documented as `in: "query"`.

**Usage Constraints**:

- Currently `"*"` (`gtag.BodyValueAll`) is the only valid value for the `body` tag; any other value produces an error during both handler registration and OpenAPI generation;
- At most one field per request struct may carry `body:"*"`, and it cannot be combined with an `in` tag;
- In `ghttp` standardized router registration, a `body:"*"` field must be a slice type (such as `[]Item` or `*[]Item`), and cannot be an upload file type (`*ghttp.UploadFile` / `ghttp.UploadFiles`), a fixed-size array, a struct, or a `map` (object bodies are already bound to normal struct fields, and file uploads use `multipart/form-data` fields);
- `GET` and `DELETE` operations do not emit a `requestBody`.

Example:

```go
type ChatMessage struct {
	Role    string `json:"role"    v:"required" dc:"Sender role"`
	Content string `json:"content" v:"required" dc:"Message content"`
}

type BatchChatReq struct {
	g.Meta   `path:"/batch/chat/{id}" method:"post" mime:"application/json" summary:"Send batch chat messages"`
	Id       int           `json:"id"       dc:"Session ID"`                     // Auto-detected as in:"path" (required: true)
	Source   string        `json:"source"   dc:"Request source"`                 // Auto-detected as in:"query"
	Messages []ChatMessage `json:"messages" body:"*" v:"required" dc:"Messages"` // Emitted directly as top-level array requestBody
}

type BatchChatRes struct {
	Results []string `json:"results" dc:"Response results"`
}
```

The generated `post` operation for `/batch/chat/{id}` looks like:

```json
{
    "parameters": [
        {
            "description": "Session ID",
            "in": "path",
            "name": "id",
            "required": true,
            "schema": {
                "description": "Session ID",
                "format": "int",
                "type": "integer"
            }
        },
        {
            "description": "Request source",
            "in": "query",
            "name": "source",
            "schema": {
                "description": "Request source",
                "format": "string",
                "type": "string"
            }
        }
    ],
    "requestBody": {
        "description": "Messages",
        "required": true,
        "content": {
            "application/json": {
                "schema": {
                    "description": "Messages",
                    "format": "[]main.ChatMessage",
                    "items": {
                        "$ref": "#/components/schemas/main.ChatMessage",
                        "description": ""
                    },
                    "type": "array"
                }
            }
        }
    }
}
```

### 2. Default Serialization for Object `Query` Parameters (Since `v2.10.3`)

Starting in `GoFrame v2.10.3` (`#4813`), whenever a parameter has `in: "query"` and its schema type is `object` (such as a nested struct or `map`), `goai` automatically sets the following OpenAPI 3.0 serialization attributes:

- `style: "deepObject"`
- `explode: true`

This ensures client code generators (such as `openapi-generator`) serialize nested query objects properly as `?options[includeDeleted]=true&options[status]=1`.

If you explicitly specify `style` or `explode` via struct tags, `goai` preserves your explicit values and does not overwrite them:

```go
type FilterOptions struct {
	IncludeDeleted bool `json:"includeDeleted"`
	Status         int  `json:"status"`
}

type SearchReq struct {
	g.Meta  `path:"/search" method:"get"`
	Keyword string        `json:"keyword"`                                         // Plain string: no style/explode added
	Options FilterOptions `json:"options" in:"query"`                              // Auto-sets style: "deepObject", explode: true
	Custom  FilterOptions `json:"custom"  in:"query" style:"form" explode:"false"` // Preserves explicit style: "form", explode: false
}
```

### 3. Automatic Go Type Mapping Rules

When converting Go types into `OpenAPIv3` `type` and `format` attributes, `goai` (`net/goai/goai.go`) automatically handles pointer dereferencing and maps special Go types out of the box:

| Go Type | OpenAPI `type` | OpenAPI `format` | Notes |
| --- | --- | --- | --- |
| `uuid.UUID` | `string` | `uuid.UUID` | Automatically mapped to string (`#4604`), e.g. `github.com/google/uuid` |
| `time.Time` / `gtime.Time` | `string` | `time.Time` / `gtime.Time` | Time types are mapped to string |
| `[]byte` (`[]uint8`) | `string` | `binary` | Byte slices are mapped to binary strings |
| `*ghttp.UploadFile` / `ghttp.UploadFile` | `file` | `*ghttp.UploadFile` / `ghttp.UploadFile` | Single file uploads are recognized automatically without `type:"file"` |
| `ghttp.UploadFiles` / `[]*ghttp.UploadFile` | `array` | `ghttp.UploadFiles` / `[]*ghttp.UploadFile` | Multi-file uploads are mapped to arrays with `items.type: "file"` |
| `string` | `string` | `string` | String type |
| `bool` | `boolean` | `bool` | Boolean type |
| `int*` / `uint*` | `integer` | Corresponding Go type (e.g., `int64`) | Integer types |
| `float32` / `float64` | `number` | `float32` / `float64` | Floating-point types |
| `slice` / `array` | `array` | Corresponding Go type | Array/slice types with generated `items` |
| `struct` / `map` | `object` | Corresponding Go type | Named structs are registered under `components.schemas` and referenced via `$ref`; maps emit `additionalProperties` |

### 4. `$ref` Sibling `description` Support (`OpenAPI 3.1` Feature)

In `goai` (`#3978`), when a struct field references another named struct schema, `SchemaRef` serializes both `$ref` and the field's own `description`:

```json
{
    "$ref": "#/components/schemas/main.UserInfo",
    "description": "Currently authenticated user info"
}
```

This follows the `OpenAPI 3.1` specification, which allows `description` alongside `$ref`. Note that `OpenApiV3.OpenAPI` still defaults to `"3.0.0"`; if downstream tooling expects `3.1`, you can set `s.GetOpenApi().OpenAPI = "3.1.0"`.

### 5. Automatic Type Enums Mapping

`goai` integrates with `gf gen enums` and `gtag` enum registration: once package-level named enum types are scanned by `gf gen enums` and registered at startup via `gtag.SetGlobalEnums(...)`, `goai` queries `gtag.GetEnumsByType("<pkgPath>.<TypeName>")` and automatically populates the OpenAPI `enum` field.

This works for value types (`Status`), pointer types (`*Status`), and slice types (`[]Status`, `[]*Status`, where `enum` is placed on `items.enum`):

```go
type UserStatus string

const (
	UserStatusNormal   UserStatus = "normal"
	UserStatusDisabled UserStatus = "disabled"
)

type ListUserReq struct {
	g.Meta   `path:"/users" method:"get"`
	Status   UserStatus   `json:"status"   dc:"Single status filter"`   // Generates enum: ["normal", "disabled"]
	Statuses []UserStatus `json:"statuses" dc:"Multiple status filter"` // Generates items.enum: ["normal", "disabled"]
}
```

For details on generating enum metadata automatically, see [Enums Maintenance - gen enums](https://goframe.org/en/docs/cli/gen-enums).

## V. Automatic Validation Rule Conversion

`GoFrame`'s `goai` component automatically translates GoFrame struct validation tags (`v` / `valid`) into corresponding `OpenAPIv3` schema constraints, keeping validation logic and API documentation synchronized.

### 1. Supported Validation Rules

| Validation Rule | Description | `OpenAPIv3` Representation |
| --- | --- | --- |
| `required` | Required field | `Parameter` (`query/header/cookie/path`): parameter-level `required: true`; `Schema` object properties: collected into parent object's `required: ["field", ...]` array; `body:"*"` field: promoted to `requestBody.required: true` |
| `min:{value}` | Minimum numeric value | `minimum: {value}` |
| `max:{value}` | Maximum numeric value | `maximum: {value}` |
| `length:{min},{max}` | String length range | `minLength: {min}`, `maxLength: {max}` |
| `min-length:{len}` | Minimum string length | `minLength: {len}` |
| `max-length:{len}` | Maximum string length | `maxLength: {len}` |
| `between:{min},{max}` | Numeric range | `minimum: {min}`, `maximum: {max}` |
| `in:{v1},{v2},...` | Allowed enum values | `enum: [{v1}, {v2}, ...]` (placed on `items.enum` for slice fields) |

### 2. Example

```go
type CreateUserReq struct {
	g.Meta `path:"/user" method:"post" summary:"Create user"`
	Name   string   `v:"required|length:2,30"    dc:"Username"`
	Age    int      `v:"required|between:18,60"  dc:"Age"`
	Email  string   `v:"required|email"          dc:"Email address"`
	Score  int      `v:"min:0|max:100"           dc:"Score"`
	Type   string   `v:"in:admin,user,guest"     dc:"User type"`
	Tags   []string `v:"in:vip,beta,internal"    dc:"User tags"`
}
```

Because this is a `POST` request whose fields form an object request body schema (`main.CreateUserReq`), the generated `OpenAPIv3` schema contains:

- Parent object `required` array: `["Name", "Age", "Email"]` (not property-level `required: true`);
- `Name` property: `minLength: 2`, `maxLength: 30`;
- `Age` property: `minimum: 18`, `maximum: 60`;
- `Score` property: `minimum: 0`, `maximum: 100`;
- `Type` property: `enum: ["admin", "user", "guest"]`;
- `Tags` property: `type: "array"`, `items.enum: ["vip", "beta", "internal"]`.

### 3. Notes

- `min`, `max`, and `between` are converted to `minimum` and `maximum` only for numeric fields (`integer` / `number`);
- `min-length`, `max-length`, and `length` are converted to `minLength` and `maxLength`;
- `required` produces `required: true` on `Parameter` objects (`query`, `header`, `cookie`, and `path`, where `path` parameters are always `required: true`), whereas on object `Schema` properties it populates the parent schema's `required: [...]` string array;
- `in` is converted into an `enum` array: integer values if all items are numeric, otherwise strings. When applied to slice fields (such as `[]string` or `[]any`), `enum` is automatically moved to `items.enum` (`#4746`).

## VI. Extending `OpenAPIv3` Information and `goai.Config`

Core routes and schemas are generated automatically. To further customize the specification, obtain the `*goai.OpenApiV3` instance via `s.GetOpenApi()` and configure its metadata (`Info`, `Servers`, `Tags`, `Components.SecuritySchemes`, etc.) or `oai.Config`.

### 1. `goai.Config` Reference

| Field | Type | Default | Description |
| --- | --- | --- | --- |
| `ReadContentTypes` | `[]string` | `[]string{"application/json"}` | Default `Content-Type` list for requests and responses when no `mime` tag is set on `g.Meta` |
| `WriteContentTypes` | `[]string` | `[]string{"application/json"}` | Default output `MIME` types |
| `CommonRequest` | `any` | `nil` | Shared outer request wrapper struct applied to all paths (bypassed when a request uses `body:"*"`) |
| `CommonRequestDataField` | `string` | `""` | Field name in `CommonRequest` replaced by each endpoint's business request struct; supports dot-separated nested paths (e.g., `Data`, `Request.Body`); merges fields directly if empty |
| `CommonResponse` | `any` | `nil` | Shared outer response wrapper struct applied to all paths (e.g., `{code, message, data}`) |
| `CommonResponseDataField` | `string` | `""` | Field name in `CommonResponse` replaced by each endpoint's business response struct; supports dot-separated nested paths (e.g., `Data`, `Response.Data`); merges fields directly if empty |
| `IgnorePkgPath` | `bool` | `false` | When `true`, omits the full Go package path prefix from `components.schemas` names (e.g., `v1.UserReq` instead of `github.com.org.app.api.v1.UserReq`) |

### 2. Configuration Example

```go
package main

import (
	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/net/ghttp"
	"github.com/gogf/gf/v2/net/goai"
)

type CommonRes struct {
	Code    int    `json:"code"    dc:"Business status code"`
	Message string `json:"message" dc:"Response message"`
	Data    any    `json:"data"    dc:"Response payload"`
}

func enhanceOpenAPIDoc(s *ghttp.Server) {
	oai := s.GetOpenApi()
	oai.Config.CommonResponse = CommonRes{}
	oai.Config.CommonResponseDataField = `Data`
	oai.Config.IgnorePkgPath = true

	// Configure basic OpenAPI document metadata
	oai.Info.Title = `Order Service API`
	oai.Info.Version = `v1.0.0`
	oai.Info.Description = `OpenAPIv3 documentation automatically generated by GoFrame`

	// Optional: define security schemes used by g.Meta `security:"apiKey"`
	oai.Components.SecuritySchemes = goai.SecuritySchemes{
		"apiKey": goai.SecuritySchemeRef{
			Value: &goai.SecurityScheme{
				Type: "apiKey",
				In:   "header",
				Name: "X-API-KEY",
			},
		},
	}
}

func main() {
	s := g.Server()
	s.Use(ghttp.MiddlewareHandlerResponse)
	// Register business routes...
	s.SetOpenApiPath("/api.json")
	s.SetSwaggerPath("/swagger")
	enhanceOpenAPIDoc(s)
	s.SetPort(8199)
	s.Run()
}
```

## VII. Adding Custom Authentication to `api.json` (`Swagger`)

To restrict public access to your API specification, bind a `ghttp.HookBeforeServe` hook to `s.GetOpenApiPath()` using `s.BindHookHandler` (for example, enforcing HTTP Basic Auth):

```go
package main

import (
	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/net/ghttp"
)

func main() {
	s := g.Server()
	s.SetOpenApiPath("/api.json")
	s.SetSwaggerPath("/swagger")
	// Add Basic Auth protection to api.json
	s.BindHookHandler(s.GetOpenApiPath(), ghttp.HookBeforeServe, openApiBasicAuth)
	s.SetPort(8199)
	s.Run()
}

func openApiBasicAuth(r *ghttp.Request) {
	if !r.BasicAuth("OpenApiAuthUserName", "OpenApiAuthPass", "Restricted") {
		r.ExitAll()
		return
	}
}
```

For more details, see the complete example: [swagger-auth](https://goframe.org/en/examples/httpserver/swagger-auth).
