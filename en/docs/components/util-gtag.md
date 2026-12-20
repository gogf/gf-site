---
title: "Tag Management-gtag"
url: "https://goframe.org/en/docs/components/util-gtag"
markdown_url: "https://goframe.org/en/docs/components/util-gtag.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Components"
category: "Components / Utilities"
published: "2026-12-18"
updated: "2026-12-18"
description: "Comprehensive guide to GoFrame util/gtag struct tag management, covering all 41 standard struct tag constants and short tags, StructTagPriority field mapping precedence, the v2.10 whole-body request tag body:\"*\" and its validation rules, tag variable registration and {key} placeholder expansion (Set/SetOver/Sets/SetsOver/Get/Parse), global enum JSON storage powering gf gen enums, OpenAPIv3, and v:\"enums\" validation, plus concurrency safety rules."
keywords: ["GoFrame", "GoFrame Framework", "gtag", "Struct Tag", "StructTagPriority", "Tag Placeholder", "gtag.Parse", "BodyValueAll", "Global Enums", "SetGlobalEnums", "GetEnumsByType", "OpenAPIv3", "Validation", "gmeta", "gstructs", "Go"]
---

# Tag Management-gtag

## Basic Introduction

The `gtag` package (`github.com/gogf/gf/v2/util/gtag`) serves as the centralized **Struct Tag management registry** in `GoFrame`, providing three core capabilities:

1. **Standard Framework Struct Tag Constants & Mapping Priority**: Centralizes all standard struct tag names and short aliases used across type conversion, data validation, `ORM`, CLI parsing, `HTTP` routing, and `OpenAPIv3` documentation, along with the default `StructTagPriority` order.
2. **Reusable Tag Text & Placeholder Expansion**: Allows registering lengthy or shared tag descriptions during application boot and referencing them via `{key}` placeholders inside struct tags, which are automatically expanded via `gtag.Parse` by lower-level packages such as `gstructs` and `gmeta`.
3. **Global Enum JSON Storage & Lookup**: Maintains a global map from fully-qualified Go type names to enum JSON arrays, powering `gf gen enums`, `OpenAPIv3` (`goai`) enum schema rendering, and `gvalid`'s `v:"enums"` validation rule.

:::warning
All write/registration functions in `gtag` (`Set`, `SetOver`, `Sets`, `SetsOver`, and `SetGlobalEnums`) are **NOT concurrency-safe**. Call them only inside `init()` functions or during application boot—never mutate them concurrently at runtime.
:::

## Usage

```go
import "github.com/gogf/gf/v2/util/gtag"
```

## API Documentation

[https://pkg.go.dev/github.com/gogf/gf/v2/util/gtag](https://pkg.go.dev/github.com/gogf/gf/v2/util/gtag)

## Standard Framework Struct Tag Constants

`util/gtag/gtag.go` defines `41` standard tag constants recognized by core `GoFrame` packages, grouped by feature area below:

### Parameter Binding & Type Conversion

| Constant | Tag Value | Short Constant | Short Value | Description |
| --- | --- | --- | --- | --- |
| `Default` | `"default"` | `DefaultShort` | `"d"` | Default value tag for struct fields receiving `HTTP` request parameters |
| `Param` | `"param"` | `ParamShort` | `"p"` | Parameter name tag for mapping request parameters to struct fields |
| `GConv` | `"gconv"` | `GConvShort` | `"c"` | Target field name tag for `gconv` struct/map conversions |
| `Json` | `"json"` | - | - | Standard library `encoding/json` compatible tag |

#### Default Mapping Priority (`StructTagPriority`)

When `gconv` converts between maps and structs via `Map*` / `Struct*` functions, it resolves field names in the order defined by `gtag.StructTagPriority`:

```go
var StructTagPriority = []string{
	GConv, Param, GConvShort, ParamShort, Json,
}
// Equivalent to: []string{"gconv", "param", "c", "p", "json"}
```

:::tip
`gconv` and `param` are legacy long tag names retained for backward compatibility. Prefer short tags `c` / `p` or the standard `json` tag in new code.
:::

### Data Validation & ORM

| Constant | Tag Value | Short Constant | Short Value | Description |
| --- | --- | --- | --- | --- |
| `Valid` | `"valid"` | `ValidShort` | `"v"` | Validation rule tag for `gvalid` |
| `NoValidation` | `"nv"` | - | - | Marks a struct or field to skip automatic validation |
| `ORM` | `"orm"` | - | - | ORM tag for `gdb` column/relation mapping |

### Command-Line Arguments (`gcmd`)

| Constant | Tag Value | Short Constant | Short Value | Description |
| --- | --- | --- | --- | --- |
| `Arg` | `"arg"` | - | - | Marks a struct field as a positional CLI argument rather than a named option |
| `Brief` | `"brief"` | - | - | Short summary tag for commands or structs |
| `Root` | `"root"` | - | - | Root command identifier for nested CLI command trees |
| `Additional` | `"additional"` | `AdditionalShort` | `"ad"` | Extended/additional help description for CLI commands |

### HTTP Routing & OpenAPIv3 (`goai`)

| Constant | Tag Value | Short Constant | Short Value | Description |
| --- | --- | --- | --- | --- |
| `Path` | `"path"` | - | - | Route path for standardized `HTTP` handlers |
| `Method` | `"method"` | - | - | `HTTP` method (e.g., `get`, `post`, `put`, `delete`) |
| `Domain` | `"domain"` | - | - | Route domain binding for `HTTP` handlers |
| `Mime` | `"mime"` | - | - | `MIME` type for `HTTP` requests or responses |
| `Consumes` | `"consumes"` | - | - | `MIME` type consumed by an `HTTP` request |
| `Summary` | `"summary"` | `SummaryShort` / `SummaryShort2` | `"sm"` / `"sum"` | `OpenAPIv3` operation or field summary |
| `Description` | `"description"` | `DescriptionShort` / `DescriptionShort2` | `"dc"` / `"des"` | `OpenAPIv3` detailed description |
| `Example` | `"example"` | `ExampleShort` | `"eg"` | Single `OpenAPIv3` example value |
| `Examples` | `"examples"` | `ExamplesShort` | `"egs"` | Multiple `OpenAPIv3` example definitions |
| `ExternalDocs` | `"externalDocs"` | `ExternalDocsShort` | `"ed"` | External documentation reference for `OpenAPIv3` |
| `Security` | `"security"` | - | - | `OpenAPIv3` authentication/security scheme definition |
| `In` | `"in"` | - | - | `OpenAPIv3` parameter location (`header`, `path`, `query`, `cookie`) |
| `Body` | `"body"` | - | - | **Added in v2.10**: marks the request struct field receiving the entire request body |
| `BodyValueAll` | `"*"` | - | - | **Added in v2.10**: the only valid value for `Body`, indicating the whole request body |
| `Required` | `"required"` | - | - | `OpenAPIv3` required attribute name for request bodies |
| `Status` | `"status"` | - | - | `OpenAPIv3` HTTP status code on response structs |
| `ResponseExample` | `"responseExample"` | `ResponseExampleShort` | `"resEg"` | Resource path for an `OpenAPIv3` response example |

### Whole-Body Request Tag `body:"*"` (Added in v2.10)

Introduced in `GoFrame v2.10`, `gtag.Body` (`"body"`) and `gtag.BodyValueAll` (`"*"`) let a slice field in a standardized `HTTP` request struct receive an **entire top-level JSON array request body**, while `goai` automatically generates the corresponding array-typed `OpenAPIv3` `requestBody`.

```go
package main

import (
	"context"

	"github.com/gogf/gf/v2/frame/g"
)

type BatchUserItem struct {
	Name string `json:"name" v:"required"`
	Age  int    `json:"age"  v:"min:1"`
}

type BatchCreateReq struct {
	g.Meta `path:"/users/batch" method:"post" summary:"Batch create users"`
	Trace  string          `in:"header" p:"X-Trace-Id"`
	Items  []BatchUserItem `body:"*" v:"required|min-length:1"`
}

type BatchCreateRes struct {
	Count int `json:"count"`
}

type UserController struct{}

func (c *UserController) BatchCreate(ctx context.Context, req *BatchCreateReq) (res *BatchCreateRes, err error) {
	return &BatchCreateRes{Count: len(req.Items)}, nil
}

func main() {
	s := g.Server()
	s.BindObject("/", &UserController{})
	s.SetPort(8000)
	s.Run()
}
```

Clients can send a top-level JSON array such as `[{"name":"Alice","age":20},{"name":"Bob","age":25}]`, while `X-Trace-Id` is still parsed normally from the request header via `in:"header"`.

:::caution
Both `ghttp` handler registration and `goai` OpenAPI generation strictly enforce the following constraints for the `body` tag (violating any rule returns `gcode.CodeInvalidParameter`):
1. **Value must be `*`**: `gtag.BodyValueAll` (`"*"`) is the only currently valid value; all other values are reserved and rejected.
2. **Cannot be combined with `in`**: A field cannot carry both `body:"*"` and `in:"..."`.
3. **At most one field per request struct**: Only one field in a request struct may be tagged with `body:"*"`.
4. **Field type must be a slice**: After dereferencing pointers, the field kind must be `slice` (fixed-size arrays, structs, maps, interfaces, and upload file types `*ghttp.UploadFile` / `ghttp.UploadFiles` are rejected—JSON objects bind to ordinary struct fields, uploaded files bind to ordinary `multipart/form-data` fields, and fixed arrays should use a slice with a length validation rule).
:::

## Tag Text Registration & `{key}` Placeholder Parsing

When `OpenAPI` descriptions, CLI help texts, or shared documentation snippets are long or repeated across many structs, embedding them inline makes struct definitions hard to read. `gtag` provides key-value registration and `{key}` placeholder substitution to keep tags clean and reusable.

### Exported API Summary

| Function Signature | Description |
| --- | --- |
| `Set(name, value string)` | Registers a tag variable; **panics** if `name` already exists to prevent accidental collisions across packages. |
| `SetOver(name, value string)` | Registers a tag variable, overwriting any existing value for `name`. |
| `Sets(m map[string]string)` | Batch registers multiple tag variables via `Set`; panics if any key already exists. |
| `SetsOver(m map[string]string)` | Batch registers multiple tag variables via `SetOver`, overwriting existing keys. |
| `Get(name string) string` | Retrieves the registered value for `name`, returning `""` if not found. |
| `Parse(content string) string` | Replaces all registered `{key}` placeholders in `content`. Uses a fast path when no `{` byte is present, and leaves unregistered placeholders unchanged. |

### Automatic Integration with `gmeta` / `gstructs`

`os/gstructs` (and higher-level packages built on it, including `util/gmeta`, `net/goai`, and `os/gcmd`) automatically calls `gtag.Parse` when reading struct field tags and metadata:

```go
package main

import (
	"fmt"

	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/util/gmeta"
	"github.com/gogf/gf/v2/util/gtag"
)

func init() {
	// Register reusable tag content during boot (panics on duplicate keys)
	gtag.Sets(g.MapStrStr{
		"UserDescription": `This is a demo struct named "User Struct"`,
		"UserRoleDesc":    "User role: admin - administrator, member - regular user",
	})
}

func main() {
	type User struct {
		g.Meta `name:"User Struct" description:"{UserDescription}"`
		Role   string `dc:"{UserRoleDesc}"`
	}

	// gmeta.Get automatically expands {UserDescription} via gtag.Parse
	fmt.Println(gmeta.Get(User{}, "description"))
	// Output:
	// This is a demo struct named "User Struct"

	// Call gtag.Parse directly on any string containing placeholders
	fmt.Println(gtag.Parse("Field doc: {UserRoleDesc}, unknown: {NotRegistered}"))
	// Output:
	// Field doc: User role: admin - administrator, member - regular user, unknown: {NotRegistered}

	// Use SetOver / SetsOver when intentionally overwriting an existing key
	gtag.SetOver("UserRoleDesc", "User role: admin / member / guest")
	fmt.Println(gtag.Get("UserRoleDesc"))
	// Output:
	// User role: admin / member / guest
}
```

## Global Enums Management

`util/gtag/gtag_enums.go` stores and retrieves global enum JSON definitions keyed by fully-qualified Go type names, connecting code generation, API documentation, and runtime validation:

### Exported API Summary

| Function Signature | Description |
| --- | --- |
| `SetGlobalEnums(enumsJSON string) error` | Unmarshals a JSON object mapping full type names to JSON enum arrays (`map[string]json.RawMessage`) into the package-level `enumsMap`. |
| `GetGlobalEnums() (string, error)` | Marshals all stored global enums back into a JSON string. |
| `GetEnumsByType(typeName string) string` | Retrieves the raw enum JSON string for `typeName` (e.g., `"github.com/gogf/gf/v2/encoding/gjson.ContentType"`), returning `""` if absent. |

### How Framework Components Use Global Enums

1. **Code Generation (`gf gen enums`)**: Running `gf gen enums` scans Go enum constants and emits an `init()` file that calls `gtag.SetGlobalEnums(...)` at startup (see [Enum Maintenance - gen enums](https://goframe.org/en/docs/cli/gen-enums)).
2. **`OpenAPIv3` Documentation**: When building schemas, `net/goai` calls `gtag.GetEnumsByType(typeId)` to populate the `enum` field in generated Swagger/OpenAPI specifications (see [API Document - OpenAPIv3](https://goframe.org/en/docs/web/api-document-openapiv3)).
3. **Validation (`v:"enums"`)**: The built-in `enums` rule in `util/gvalid` calls `gtag.GetEnumsByType(typeId)` at runtime to verify that request inputs match one of the declared enum values.

### Usage Example

```go
package main

import (
	"fmt"

	"github.com/gogf/gf/v2/util/gtag"
)

func init() {
	// Usually generated by `gf gen enums`, or registered manually in init()
	err := gtag.SetGlobalEnums(`{
		"demo/api.OrderStatus": ["pending", "paid", "shipped", "cancelled"]
	}`)
	if err != nil {
		panic(err)
	}
}

func main() {
	// Retrieve enum JSON by fully-qualified type name
	fmt.Println("OrderStatus enums:", gtag.GetEnumsByType("demo/api.OrderStatus"))
	// Output:
	// OrderStatus enums: ["pending", "paid", "shipped", "cancelled"]

	// Export all registered global enums as JSON
	allEnums, err := gtag.GetGlobalEnums()
	if err != nil {
		panic(err)
	}
	fmt.Println("All global enums:", allEnums)
}
```

## Important Notes

1. **Boot-Time Registration Only**: Neither the internal tag map `data` nor `enumsMap` uses mutex locking; they are designed for write-once initialization during boot and lock-free reads at runtime. Only call `Set*` and `SetGlobalEnums` in `init()` or startup code.
2. **Prevent Duplicate Key Panics**: When multiple packages register tag placeholders, prefix keys by module (e.g., `UserApiCreateDesc`) to avoid panics from `Set`/`Sets`, or explicitly use `SetOver`/`SetsOver` when overriding is intended.
3. **Test Isolation**: In unit tests that modify global enums via `SetGlobalEnums`, snapshot the original JSON with `GetGlobalEnums()` beforehand and restore it via `defer`.

## Related Documentation

- [Metadata](https://goframe.org/en/docs/components/util-gmeta)
- [Object Information](https://goframe.org/en/docs/components/os-gstructs)
- [Type Conversion](https://goframe.org/en/docs/components/util-gconv)
- [Data Validation](https://goframe.org/en/docs/components/util-gvalid)
- [Enum Maintenance - gen enums](https://goframe.org/en/docs/cli/gen-enums)
- [API Document - OpenAPIv3](https://goframe.org/en/docs/web/api-document-openapiv3)
