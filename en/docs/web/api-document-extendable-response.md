---
title: "API Document - Extending Response"
url: "https://goframe.org/en/docs/web/api-document-extendable-response"
markdown_url: "https://goframe.org/en/docs/web/api-document-extendable-response.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Web Server"
category: "Web Server / API Documentation"
published: "2025-03-17"
updated: "2026-12-18"
description: "A comprehensive guide to extending OpenAPIv3 response documentation in GoFrame using the goai IEnhanceResponseStatus interface, covering custom HTTP status codes, per-status response schemas, inline and external resEg example files, the mandatory value-receiver requirement, and all conditions for overriding CommonResponse."
keywords: ["OpenAPIv3", "Swagger", "Response", "Status Code", "API Documentation", "GoFrame", "GoFrame Framework", "goai", "IEnhanceResponseStatus", "EnhancedStatusCode", "EnhancedStatusType", "CommonResponse", "resEg", "responseExample", "gres", "RESTful"]
---

# API Document - Extending Response

## I. Overview

In `RESTful API` design, different HTTP status codes represent different outcomes—for example, `200` for success, `201` for resource creation, `400` for bad requests, and `401` for unauthorized access. By default, `GoFrame`'s `OpenAPIv3` documentation generator only emits the success response (defaulting to `200`).

In real-world applications, however, an API often needs to document multiple possible response statuses such as validation errors, permission failures, or internal server errors. To address this, `GoFrame` provides the `IEnhanceResponseStatus` interface in the `goai` package, allowing developers to document multiple HTTP status codes, custom response schemas, and rich example payloads for any endpoint.

## II. Interface Definition

The `IEnhanceResponseStatus` interface is defined in `github.com/gogf/gf/v2/net/goai` as follows:

```go
type EnhancedStatusCode = int

type EnhancedStatusType struct {
	Response any
	Examples any
}

type IEnhanceResponseStatus interface {
	EnhanceResponseStatus() map[EnhancedStatusCode]EnhancedStatusType
}
```

:::warning
**Critical Requirement: `EnhanceResponseStatus()` MUST be implemented with a value receiver!**

Internally, `goai` instantiates the response struct as a **value** via reflection and performs an interface assertion (`reflect.New(...).Elem().Interface().(IEnhanceResponseStatus)`). If you implement the method with a pointer receiver, the type assertion **fails silently with no error**, and none of your enhanced status responses will be generated:

```go
// Correct: value receiver
func (r MyRes) EnhanceResponseStatus() map[goai.EnhancedStatusCode]goai.EnhancedStatusType { ... }

// Incorrect: pointer receiver causes the assertion to fail silently!
func (r *MyRes) EnhanceResponseStatus() map[goai.EnhancedStatusCode]goai.EnhancedStatusType { ... }
```
:::

## III. Interface Fields and Behavior

- `EnhancedStatusCode`: Alias for `int` representing an HTTP status code in the valid range `100` to `599` (e.g., `200`, `201`, `400`, `401`, `403`, `404`, `500`). Out-of-range status codes return an error.
- `EnhancedStatusType`: Contains two fields:
  - `Response`: The response struct value (`any`) for that status code. Entries with `Response == nil` are skipped. You can embed `g.Meta` with tags such as `mime`, `dc`, or `resEg` to customize the generated response metadata.
  - `Examples`: Example payloads for that status code, supporting `map[string]any` (keys become example names) or `[]any` (auto-named `example 1`, `example 2`, etc.). Generating examples from centralized error codes keeps docs synchronized with business logic. If the `Response` struct also specifies a `resEg`/`responseExample` file on `g.Meta`, `Examples` merges into and overrides matching example keys.
- `IEnhanceResponseStatus`: Interface with a single method `EnhanceResponseStatus()` returning a map from HTTP status codes to `EnhancedStatusType`. If the map contains the same status code as the default response, the default response takes precedence and is not overwritten.

### Conditions for Overriding `CommonResponse`

When `oai.Config.CommonResponse` is configured (a shared outer wrapper such as `{code, message, data}`), `goai` overrides `CommonResponse` and emits the response struct's own schema directly in **either** of the following cases:

1. **An explicit `mime` tag is set**: The response struct specifies a `mime` tag on `g.Meta` (e.g., `mime:"application/json"`). This applies to both the **default status response** and **enhanced status responses**.
2. **A non-default status response has exported business fields**: For any non-default status code returned by `EnhanceResponseStatus()`, as long as the `Response` struct has **at least one exported business field** (excluding a tagged embedded `g.Meta`), `goai` automatically overrides `CommonResponse` instead of wrapping it.

:::tip
If you want an enhanced status code (such as `400` or `500`) to keep inheriting `CommonResponse`, pass a struct that has no exported business fields and no `mime` tag (such as `struct{}{}`, or a struct embedding only `g.Meta` with `resEg:"..."`).
:::

## IV. Usage

### 1. Implement the Interface with a Value Receiver

Implement `EnhanceResponseStatus()` on your response struct using a **value receiver**, returning the map of HTTP status codes to their response structs and example data.

### 2. Configure the Default Response Status Code

Use the `status` tag on the response struct's embedded `g.Meta` to change the default response status code (defaults to `200`):

```go
type StoreMessageRes struct {
	g.Meta `status:"201"`
	Id     string `json:"id"`
}
```

### 3. Supply Example Data

You can supply inline `map[string]any` or `[]any` examples via `EnhancedStatusType.Examples`, or load examples from external files via `resEg` / `responseExample` on `g.Meta` (see Section VIII).

## V. Complete Example

The following complete example demonstrates using `IEnhanceResponseStatus` to document multiple HTTP status codes, showing both overriding and preserving `CommonResponse`, along with generated examples:

```go
package main

import (
	"context"

	"github.com/gogf/gf/v2/errors/gcode"
	"github.com/gogf/gf/v2/errors/gerror"
	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/net/ghttp"
	"github.com/gogf/gf/v2/net/goai"
)

type StoreMessageReq struct {
	g.Meta  `path:"/messages" method:"post" summary:"Store a message"`
	Content string `json:"content"`
}

type StoreMessageRes struct {
	g.Meta `status:"201"`
	Id     string `json:"id"`
}

// Way 1: Override CommonResponse via the mime tag
type EmptyRes struct {
	g.Meta `mime:"application/json"`
}

// Way 2: Non-default response struct with exported fields also overrides CommonResponse
type CustomErrRes struct {
	ErrorCode int    `json:"errorCode"`
	ErrorMsg  string `json:"errorMsg"`
}

type CommonRes struct {
	Code    int         `json:"code"`
	Message string      `json:"message"`
	Data    interface{} `json:"data"`
}

var StoreMessageErr = map[int]gcode.Code{
	500: gcode.New(1, "Server Dead", nil),
}

// Note: MUST use a value receiver to implement IEnhanceResponseStatus
func (r StoreMessageRes) EnhanceResponseStatus() map[goai.EnhancedStatusCode]goai.EnhancedStatusType {
	examples := []any{
		CommonRes{
			Code:    StoreMessageErr[500].Code(),
			Message: StoreMessageErr[500].Message(),
			Data:    nil,
		},
	}
	return map[goai.EnhancedStatusCode]goai.EnhancedStatusType{
		400: {
			// Has exported fields -> overrides CommonResponse
			Response: CustomErrRes{},
		},
		403: {
			// Sets mime tag -> overrides CommonResponse
			Response: EmptyRes{},
		},
		500: {
			// Empty struct without mime -> keeps CommonResponse wrapper and attaches examples
			Response: struct{}{},
			Examples: examples,
		},
	}
}

type Controller struct{}

func (c *Controller) StoreMessage(ctx context.Context, req *StoreMessageReq) (res *StoreMessageRes, err error) {
	return nil, gerror.NewCode(gcode.CodeNotImplemented)
}

func main() {
	s := g.Server()
	s.Group("/", func(group *ghttp.RouterGroup) {
		group.Bind(new(Controller))
	})
	oai := s.GetOpenApi()
	oai.Config.CommonResponse = CommonRes{}
	oai.Config.CommonResponseDataField = `Data`
	s.SetOpenApiPath("/api.json")
	s.SetSwaggerPath("/swagger")
	s.SetPort(8199)
	s.Run()
}
```

After running the server, visit [http://127.0.0.1:8199/swagger/](http://127.0.0.1:8199/swagger/) to view the documentation UI, or [http://127.0.0.1:8199/api.json](http://127.0.0.1:8199/api.json) to inspect the generated `OpenAPIv3` specification. The `responses` section for `/messages` looks like:

```json
{
    "201": {
        "content": {
            "application/json": {
                "schema": {
                    "properties": {
                        "code": {
                            "format": "int",
                            "type": "integer"
                        },
                        "message": {
                            "format": "string",
                            "type": "string"
                        },
                        "data": {
                            "properties": {
                                "id": {
                                    "format": "string",
                                    "type": "string"
                                }
                            },
                            "type": "object"
                        }
                    },
                    "type": "object"
                }
            }
        },
        "description": ""
    },
    "400": {
        "content": {
            "application/json": {
                "schema": {
                    "$ref": "#/components/schemas/main.CustomErrRes",
                    "description": ""
                }
            }
        },
        "description": ""
    },
    "403": {
        "content": {
            "application/json": {
                "schema": {
                    "$ref": "#/components/schemas/main.EmptyRes",
                    "description": ""
                }
            }
        },
        "description": ""
    },
    "500": {
        "content": {
            "application/json": {
                "schema": {
                    "properties": {
                        "code": {
                            "format": "int",
                            "type": "integer"
                        },
                        "message": {
                            "format": "string",
                            "type": "string"
                        },
                        "data": {
                            "properties": {},
                            "type": "object"
                        }
                    },
                    "type": "object"
                },
                "examples": {
                    "example 1": {
                        "value": {
                            "code": 1,
                            "message": "Server Dead",
                            "data": null
                        }
                    }
                }
            }
        },
        "description": ""
    }
}
```

As shown, the default status code is now `201`, statuses `400` and `403` override `CommonResponse`, and status `500` preserves the `CommonResponse` wrapper with its attached example.

## VI. Common Status Code Usage Scenarios

In practice, different HTTP status codes communicate distinct API outcomes:

- `200 OK`: Request succeeded and returned the requested data.
- `201 Created`: Resource created successfully, typically used for `POST` requests.
- `204 No Content`: Request succeeded with no response body, typically used for `DELETE` requests.
- `400 Bad Request`: Invalid request parameters or malformed payload.
- `401 Unauthorized`: Authentication is required or has failed.
- `403 Forbidden`: Authenticated, but lacking permission to access the resource.
- `404 Not Found`: Requested resource does not exist.
- `500 Internal Server Error`: Unexpected server-side error.

When implementing `IEnhanceResponseStatus`, provide accurate response structs and example payloads for the status codes relevant to your API.

## VII. Usage Recommendations

1. **Always Use Value Receivers**: Never implement `EnhanceResponseStatus()` with a pointer receiver, otherwise the enhanced statuses will be silently ignored.
2. **Reuse Common Structs**: Define shared response structs for common error responses to reduce duplication.
3. **Centralize Error Codes**: Manage error codes in maps or constants so documentation examples stay in sync with runtime errors.
4. **Use Realistic Examples**: Provide realistic example payloads so frontend and client developers can integrate smoothly.
5. **Keep Docs in Sync**: Update response definitions alongside business logic or error code changes.

## VIII. Loading Example Data from Resource Files

For large or complex payloads, embedding example data directly in Go code can hurt readability. `GoFrame`'s `goai` component supports loading example payloads from external files—searching the `gres` resource manager first and falling back to the local filesystem—in any format supported by `gjson` (`json`, `xml`, `yaml`, `ini`, etc.).

### 1. Specify an Example File via `g.Meta`

Use the `resEg` (or full `responseExample`) tag on the response struct's `g.Meta` field:

```go
type MyResponse struct {
	g.Meta `status:"201" resEg:"testdata/examples/201.json"`
	// ...other fields
}
```

`testdata/examples/201.json` can be either a relative or an absolute path.

### 2. Example File Formats

The file can contain either a `JSON` object or a `JSON` array:

- **JSON Object**: Each key becomes an example name, and its value becomes the example payload.

  ```json
  {
    "example1": {
      "code": 0,
      "message": "Success",
      "data": { "id": 1 }
    },
    "example2": {
      "code": 1,
      "message": "Failed",
      "data": null
    }
  }
  ```

- **JSON Array**: Each element becomes an example, automatically named `example 1`, `example 2`, and so on.

  ```json
  [
    {
      "code": 0,
      "message": "Success",
      "data": { "id": 1 }
    },
    {
      "code": 1,
      "message": "Failed",
      "data": null
    }
  ]
  ```

### 3. Packaging with the `gres` Resource Manager

`goai` first checks the `gres` resource manager for the given path before falling back to the local filesystem. To embed example files into your compiled binary, pack the directory into a Go source file with `gf pack` (e.g., `gf pack testdata/examples internal/packed/examples.go`) and blank-import the generated package in `main.go`:

```go
package main

import (
	_ "your-module/internal/packed"

	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/os/gres"
)

func main() {
	// Optional: print loaded resources for debugging
	gres.Dump()

	// Initialize server
	s := g.Server()
	// ...other configurations
	s.Run()
}
```

### 4. Complete Example

Below is a complete, runnable example that loads example files for both the default `201` response and the enhanced `400` / `500` error responses:

```go
package main

import (
	"context"

	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/net/ghttp"
	"github.com/gogf/gf/v2/net/goai"
)

type CommonRes struct {
	Code    int    `json:"code"`
	Message string `json:"message"`
	Data    any    `json:"data"`
}

type CreateUserReq struct {
	g.Meta `path:"/users" method:"post" summary:"Create User"`
	Name   string `json:"name" v:"required" dc:"Username"`
	Email  string `json:"email" v:"required|email" dc:"Email Address"`
}

type CreateUserRes struct {
	g.Meta `status:"201" resEg:"testdata/examples/user/create_success.json"`
	Id     int `json:"id" dc:"User ID"`
}

// Structs containing only g.Meta load external example files while preserving the CommonResponse wrapper
type CreateUserErr400Res struct {
	g.Meta `resEg:"testdata/examples/user/400.json"`
}

type CreateUserErr500Res struct {
	g.Meta `resEg:"testdata/examples/user/500.json"`
}

func (r CreateUserRes) EnhanceResponseStatus() map[goai.EnhancedStatusCode]goai.EnhancedStatusType {
	return map[goai.EnhancedStatusCode]goai.EnhancedStatusType{
		400: {
			Response: CreateUserErr400Res{},
		},
		500: {
			Response: CreateUserErr500Res{},
		},
	}
}

type Controller struct{}

func (c *Controller) CreateUser(ctx context.Context, req *CreateUserReq) (res *CreateUserRes, err error) {
	// Actual business logic
	return &CreateUserRes{Id: 1}, nil
}

func main() {
	s := g.Server()
	s.Use(ghttp.MiddlewareHandlerResponse)
	s.Group("/", func(group *ghttp.RouterGroup) {
		group.Bind(new(Controller))
	})
	oai := s.GetOpenApi()
	oai.Config.CommonResponse = CommonRes{}
	oai.Config.CommonResponseDataField = `Data`
	s.SetOpenApiPath("/api.json")
	s.SetSwaggerPath("/swagger")
	s.SetPort(8199)
	s.Run()
}
```

The three external example files can be structured as follows:

`testdata/examples/user/create_success.json`:

```json
{
  "Success Example": {
    "code": 0,
    "message": "Created Successfully",
    "data": {
      "id": 1
    }
  }
}
```

`testdata/examples/user/400.json`:

```json
{
  "Validation Failed": {
    "code": 51,
    "message": "Invalid email format",
    "data": null
  }
}
```

`testdata/examples/user/500.json`:

```json
{
  "Internal Error": {
    "code": 50,
    "message": "Internal server error",
    "data": null
  }
}
```

Separating example payloads from Go source code keeps handlers clean and makes API examples easier to maintain and reuse.

## IX. Conclusion

`GoFrame`'s `IEnhanceResponseStatus` interface offers a flexible and powerful mechanism for enriching `OpenAPIv3` response documentation. By implementing it, developers can:

1. Document multiple HTTP response statuses in line with `RESTful API` best practices;
2. Precisely control whether each status code inherits or overrides `CommonResponse`;
3. Attach realistic examples either programmatically or from external resource files;
4. Keep API documentation continuously aligned with backend code.
