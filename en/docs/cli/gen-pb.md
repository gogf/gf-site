---
title: "Protobuf Compilation"
url: "https://goframe.org/en/docs/cli/gen-pb"
markdown_url: "https://goframe.org/en/docs/cli/gen-pb.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Development Tools"
category: "Development Tools / 代码生成-gen"
published: "2024-11-24"
updated: "2026-12-18"
description: "Compile .proto files with GoFrame CLI's gf gen pb command to generate Go protobuf interfaces and gRPC controllers automatically. Beyond running protoc, it injects proto field comments into Go struct tags (such as v validation tags and dc description tags), generates gRPC Controller structs with Register(s *grpcx.GrpcServer) and auto-managed imports, and supports path configuration under gfcli.gen.pb in hack/config.yaml."
keywords: ["GoFrame", "GoFrame Framework", "gf gen pb", "Protocol Compilation", "protobuf", "protoc", "gRPC Service", "grpcx", "Struct Tag", "Validation Tag", "Data Validation", "Controller Generation", "Code Generation", "CLI Tool", "hack/config.yaml", "Microservices"]
---

# Protobuf Compilation

:::tip
This feature is available starting from version `v2.4`. Make sure `protoc`, `protoc-gen-go`, and `protoc-gen-go-grpc` are installed and available in your `PATH` (see [gRPC Go Quick Start](https://grpc.io/docs/languages/go/quickstart/)).
:::
## Introduction

This command compiles `.proto` files and automates three tasks:

1. Invokes `protoc` to compile `.proto` files into `*.pb.go` and `*_grpc.pb.go` files.
2. Scans the generated `*.pb.go` files and injects `.proto` message field comments as `Go` struct tags (such as `v` validation tags and `dc` description tags).
3. Parses `gRPC` service definitions in `*_grpc.pb.go` and incrementally generates `gRPC` controller structs, registration functions, and method stubs with required imports automatically resolved.

## Command Usage

```text
$ gf gen pb -h
USAGE
    gf gen pb [OPTION]

OPTION
    -p, --path   protobuf file folder path (default: "manifest/protobuf")
    -a, --api    output folder path storing generated go files of api (default: "api")
    -c, --ctrl   output folder path storing generated go files of controller (default: "internal/controller")
    -h, --help   more information about this command

EXAMPLE
    gf gen pb
    gf gen pb -p . -a . -c .
```
:::tip
If you are using the framework's recommended project scaffold and have the `make` tool installed, you can also use the `make pb` shortcut command.
:::

Parameter Description:

| Name | Required | Default Value | Description |
| --- | --- | --- | --- |
| `path` | No | `manifest/protobuf` | Directory containing `.proto` protocol definition files |
| `api` | No | `api` | Output directory for generated `Go` API files (`*.pb.go`, `*_grpc.pb.go`) |
| `ctrl` | No | `internal/controller` | Output directory for generated `gRPC` controller files |

### Configuration File Support

Options can be managed via `gfcli.gen.pb` in `hack/config.yaml`:

```yaml title="hack/config.yaml"
gfcli:
  gen:
    pb:
      path: "manifest/protobuf"
      api:  "api"
      ctrl: "internal/controller"
```

## Core Features

### Automatic Comment-to-Struct-Tag Injection

After `protoc` finishes compiling, `gf gen pb` scans every generated `*.pb.go` file under `api`, inspects both **leading comments** and **trailing inline comments** on struct fields, and injects `Go Struct Tags` according to these rules:

- **Key-value comments (`tagName: tagValue`)**: Comments such as `// v: required#Please enter name` or `// d: 18` are injected as `v:"required#Please enter name"` and `d:"18"`, allowing seamless integration with GoFrame's `gvalid` validation component and gRPC validation interceptors. Multiple comment lines targeting the same tag key are concatenated.
- **Plain-text comments**: Comments without a `tagName:` prefix are automatically injected as `dc:"..."` description tags (backticks and double quotes in the comment are converted to single quotes `'`).

For example, given the following `.proto` file:

```protobuf title="manifest/protobuf/user/v1/user.proto"
syntax = "proto3";

package user;

option go_package = "myproject/api/user/v1";

service User {
  rpc Create(CreateReq) returns (CreateRes) {}
}

message CreateReq {
  // v: required#Please enter user name
  // dc: User name
  string Name = 1;
  // User age
  int32 Age = 2; // v: min:18
}

message CreateRes {
  uint64 Id = 1; // User ID
}
```

After running `gf gen pb`, the struct fields in `api/user/v1/user.pb.go` automatically receive the injected tags:

```go
type CreateReq struct {
	// ...
	// v: required#Please enter user name
	// dc: User name
	Name string `protobuf:"bytes,1,opt,name=Name,proto3" json:"Name,omitempty" v:"required#Please enter user name" dc:"User name"`
	// User age
	Age int32 `protobuf:"varint,2,opt,name=Age,proto3" json:"Age,omitempty" dc:"User age" v:"min:18"` // v: min:18
}
```

### Automatic `gRPC` Controller Generation

`gf gen pb` parses `type <Name>Server interface` definitions from `*_grpc.pb.go` files under `api` and generates the corresponding controller file under `ctrl` (e.g., `internal/controller/user/user.go`), including:

- A `Controller` struct embedding `{Version}.Unimplemented{Name}Server`
- A `Register(s *grpcx.GrpcServer)` function for registering the controller with `grpcx`
- Stub implementations for each `RPC` method returning `gcode.CodeNotImplemented`
- Automatic import resolution (adding `context`, `github.com/gogf/gf/contrib/rpc/grpcx/v2`, `gcode`, `gerror`, and the aliased API version package) followed by `gofmt`

For the `user.proto` example above, the generated controller is:

```go title="internal/controller/user/user.go"
package user

import (
	"context"

	"github.com/gogf/gf/contrib/rpc/grpcx/v2"
	"github.com/gogf/gf/v2/errors/gcode"
	"github.com/gogf/gf/v2/errors/gerror"

	v1 "myproject/api/user/v1"
)

type Controller struct {
	v1.UnimplementedUserServer
}

func Register(s *grpcx.GrpcServer) {
	v1.RegisterUserServer(s.Server, &Controller{})
}

func (*Controller) Create(ctx context.Context, req *v1.CreateReq) (res *v1.CreateRes, err error) {
	return nil, gerror.NewCode(gcode.CodeNotImplemented)
}
```

## Precautions

- When generating controller files, the tool scans all `.go` files in the target controller directory and skips any RPC method that already exists, preventing overwrites of existing business logic.
- If executed in a directory containing `.proto` files when the configured `path` directory does not exist, the command automatically compiles the `.proto` files in the current working directory; if the `api` directory does not exist, files are written to the current directory, and if the `ctrl` directory does not exist, controller generation is automatically disabled.
- Controller package names and version aliases are derived from the directory hierarchy (e.g., `api/<module>/<version>/*_grpc.pb.go`, with `-` converted to `_` in package names). Follow the standard directory layout `manifest/protobuf/<module>/<version>/*.proto`.
