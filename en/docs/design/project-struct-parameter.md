---
title: "Structured Programming"
url: "https://goframe.org/en/docs/design/project-struct-parameter"
markdown_url: "https://goframe.org/en/docs/design/project-struct-parameter.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Framework Design"
category: "Framework Design / 工程开发设计"
published: "2024-11-24"
updated: "2026-12-18"
description: "Explains how structured programming improves code quality in GoFrame by contrasting unstructured controller and service pain points with clean GoFrame v2 struct-based request/response and Input/Output examples, whole-body JSON array binding via body:\"*\" (v2.10+), and CLI automation with gf gen ctrl and gf gen service."
keywords: ["GoFrame", "GoFrame Framework", "Structured Programming", "Parameter Management", "Code Design", "Interface Optimization", "Automated Documentation", "Code Maintenance", "Parameter Validation", "Productivity", "Error Handling", "gen ctrl", "gen service", "body Tag", "OpenAPIv3"]
---

# Structured Programming

## I. Introduction

Structured programming can be simply understood as passing and returning parameters by defining structs.

We recommend using structured definitions to manage input/output when necessary, especially in the code design of the `controller` and `service` layers.

### 1. Pain Points of Unstructured `controller`

![](https://goframe.org/markdown/e76d9687eb2d840494ce98a644e05d95.png)

- It is difficult to determine the data structure of interface input/output. Most scenarios involve hard-coded parameter reception names in the code, prone to errors leading to unforeseen issues.
- Interface parameters often only define an `HttpRequest/HttpContext` object pointer, making it difficult to determine if the interface succeeded or failed.
- The processes of parameter reception, validation, and conversion are tedious.
- Generating and maintaining interface documentation is extremely challenging.

### 2. Pain Points of Unstructured `service`

![](https://goframe.org/markdown/f8434f1243e4d9dace23021f0f2132a4.png)

- When there are many method parameters, the definition is awkward, and usage is cumbersome.
- When the number and type of method parameters are uncertain, any arbitrary change (like adding a parameter) is non-compatible, leading to high modification costs.
- Method parameter annotations are inconvenient, resulting in most business projects lacking method parameter annotations.

## II. Structured Programming

### 1. Structured Improvements for `controller`

**Advantages of Structuring:**

- By structurally managing interface input/output parameters, hard-coding parameter names for reception is no longer needed, reducing maintenance costs and avoiding errors due to hard-coded parameter names.
- Enables automated parameter reception, conversion, and validation, thereby improving productivity.
- Standardizes interface writing.
- Makes interface management as convenient as ordinary function management, allowing error handling by returning `error` and standardizing the unified error mechanism.
- Automates interface documentation generation, ensuring synchronized maintenance of interface structure definitions and documentation.

**Example of Structuring:**

Structure Definition (`api/content/v1/content.go`):

```go
package v1

import (
	"github.com/gogf/gf/v2/frame/g"
)

type ContentUpdateReq struct {
	g.Meta     `path:"/content/update/{id}" method:"post" tags:"Content" summary:"Update content"`
	Id         uint     `json:"id"      v:"min:1#Please select content to update" dc:"Content ID"`
	Type       string   `json:"type"    v:"required#Content type is required"     dc:"Content type"`
	CategoryId uint     `json:"cate"    v:"required#Please select a category"     dc:"Category ID"`
	Title      string   `json:"title"   v:"required#Please enter a title"         dc:"Title"`
	Content    string   `json:"content" v:"required#Please enter content"         dc:"Content body"`
	Brief      string   `json:"brief"   dc:"Summary"`
	Thumb      string   `json:"thumb"   dc:"Thumbnail URL"`
	Tags       []string `json:"tags"    dc:"Tag list stored as JSON"`
	Referer    string   `json:"referer" dc:"Content source, e.g. github/gitee"`
}

type ContentUpdateRes struct{}
```

Method Usage (`internal/controller/content/content_v1_update.go`):

```go
package content

import (
	"context"

	v1 "your-project/api/content/v1"
	"your-project/internal/model"
	"your-project/internal/service"
)

func (c *ControllerV1) Update(ctx context.Context, req *v1.ContentUpdateReq) (res *v1.ContentUpdateRes, err error) {
	err = service.Content().Update(ctx, model.ContentUpdateInput{
		Id: req.Id,
		ContentCreateUpdateBase: model.ContentCreateUpdateBase{
			Type:       req.Type,
			CategoryId: req.CategoryId,
			Title:      req.Title,
			Content:    req.Content,
			Brief:      req.Brief,
			Thumb:      req.Thumb,
			Tags:       req.Tags,
			Referer:    req.Referer,
		},
	})
	return
}
```

:::tip Whole-Body JSON Array Binding (`v2.10+`)
When an `HTTP` endpoint expects a top-level `JSON` array as the entire request body (for example, `[{"title":"a"},{"title":"b"}]`), `GoFrame v2.10+` lets you keep structured request definitions by tagging a slice field with `body:"*"` (`gtag.Body`) to receive the whole request body, while ordinary fields in the same struct continue binding path or query parameters as usual:

```go
type ContentBatchCreateItem struct {
	Title   string `json:"title"   v:"required#Please enter a title" dc:"Title"`
	Content string `json:"content" v:"required#Please enter content" dc:"Content body"`
}

type ContentBatchCreateReq struct {
	g.Meta     `path:"/content/batch/{categoryId}" method:"post" mime:"application/json" tags:"Content" summary:"Batch create content"`
	CategoryId uint                     `json:"categoryId" v:"min:1" dc:"Category ID"`
	Items      []ContentBatchCreateItem `json:"items"      body:"*"  v:"required" dc:"Content item list"`
}
```

Note: At most one field per request struct may carry `body:"*"`, its type must be a slice (or pointer to a slice), and it cannot be combined with an `in` tag on the same field.
:::

### 2. Structured Improvements for `service`

**Advantages of Structuring:**

- When there are many method parameters, structs elegantly manage these parameters.
- When the number and type of method parameters are uncertain, adding parameters is compatible with method invocation.
- Provides more convenient annotations for struct properties, enhancing code maintenance quality.

**Example of Structuring:**

Define the business input struct in `internal/model/network.go`:

```go
package model

// NetworkUnbindRouteInput defines the business input parameters for unbinding a route.
type NetworkUnbindRouteInput struct {
	AppId        int64  // Application key required for network operations
	Vip          string // Custom virtual IP address, e.g. 192.168.1.1
	UniqVpcId    string // Unique VPC ID
	UniqSubnetId string // Unique subnet ID
	InstanceId   string // Unique business instance ID
	VPort        int    // Virtual port to be released
}
```

Implement the business logic using the structured input in `internal/logic/network/network.go`:

```go
package network

import (
	"context"

	"your-project/internal/model"
)

type sNetwork struct{}

func (s *sNetwork) UnbindRoute(ctx context.Context, in model.NetworkUnbindRouteInput) error {
	vpcId, subnetId, err := s.resolveVpcAndSubnet(ctx, in.AppId, in.UniqVpcId, in.UniqSubnetId)
	if err != nil {
		return err
	}
	return s.deleteRoute(ctx, vpcId, subnetId, in.InstanceId, in.Vip, in.VPort)
}
```

## III. CLI Toolchain Automation Support

Beyond runtime parameter binding and validation, `GoFrame v2` backs structured programming with end-to-end `CLI` code generation:

- **Controller & SDK Generation (`gf gen ctrl`)**: Once structured `XxxReq`/`XxxRes` definitions are written under `api/<module>/<version>/`, running `gf gen ctrl` automatically generates the `api` interface contracts (`I<Module><Version>`), `internal/controller` skeletons, and—when `-k` (`--sdkPath`) is configured—a type-safe `HTTP` client `SDK`, keeping server handlers and clients in lockstep. See [Controller Generating](https://goframe.org/en/docs/cli/gen-ctrl).
- **Service Interface Generation (`gf gen service`)**: Once business methods with structured `Input`/`Output` structs are written on `sXxx` types under `internal/logic`, running `gf gen service` parses `internal/logic` and automatically generates the `internal/service` interface definitions and registration helpers, enforcing clean interface-based decoupling across modules. See [Service Generating](https://goframe.org/en/docs/cli/gen-service).

## IV. Precautions

- When using structured management for input/output parameters in `service` / `logic` layer methods, every field in a struct is optional at compile time. Evaluate suitability according to your business scenario and explicitly validate critical required fields at method entry when needed.
