---
title: "Project Structure"
url: "https://goframe.org/en/docs/micro-service/structure"
markdown_url: "https://goframe.org/en/docs/micro-service/structure.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Microservices"
category: "Microservices"
published: "2024-11-24"
updated: "2026-12-18"
description: "A detailed guide to project structure and engineering conventions for microservice development in GoFrame v2.10.6. Covers single-repo and mono-repo (template-mono) project initialization, standardized directory layouts, protobuf file organization under manifest/protobuf and manifest/protobuf/pbentity, gf gen pbentity and gf gen pb options (with gfcli.gen.pb configuration), controller registration, automatic struct tag injection from proto comments, and the UnaryValidate server interceptor."
keywords: ["GoFrame", "GoFrame Framework", "Microservices", "Project Directory", "Protocol Files", "Interface Files", "Development Tools", "Service Startup", "Interface Implementation", "Data Validation", "protobuf", "gRPC", "gen pbentity", "gen pb", "template-mono", "template-mono-app", "UnaryValidate"]
---

# Project Structure

## Introduction

Microservice projects in `GoFrame` follow the framework's unified project directory layout. For full details, refer to [Project Structure🔥](https://goframe.org/en/docs/design/project-structure).

Below we use the official example repository [https://github.com/gogf/gf-demo-grpc](https://github.com/gogf/gf-demo-grpc) to illustrate microservice directory organization and development workflows.

### Project Initialization and Mono-Repo Mode (`template-mono`)

The `GoFrame CLI` bundles both single-repo and mono-repo templates so you can scaffold projects according to your service architecture:

- **Mono-Repo (`template-mono`)**: Ideal for multi-service microservice architectures. All services share a single root `go.mod` and consistent dependency versions while isolating internal packages via Go's `internal` visibility rules. The built-in template includes `app/api-template` (external gateway / `HTTP API`), `app/svc-template` (backend service template with `manifest/protobuf/` preconfigured for `grpcx` and `gf gen pb`), `app/job-template` (scheduled/background jobs), and shared `utility/` and `hack/` directories.
- **Single-Repo (`template-single`)**: Ideal for standalone microservices managed and released in separate repositories.

```bash
# Initialize a microservice mono-repo project (using the built-in template-mono)
gf init my-mono -m

# Add a new sub-service inside an existing mono-repo (using template-mono-app, sharing root go.mod)
cd my-mono
gf init app/user-svc -a

# Initialize a standalone single-repo project (template-single) or launch interactive mode
gf init my-grpc-svc
gf init -i
```

For full details on the mono-repo layout, per-service configuration, and containerized builds, see [Mono-Repo Scaffold](https://goframe.org/en/quick/scaffold-mono) and [Microservice Mono-Repo Management](https://goframe.org/en/docs/design/project-mono-repo).

## Protocol Files

![](https://goframe.org/markdown/016fd519878bf775e744f9f2d1c46cb8.png)

Protocol files are defined under the `manifest/protobuf` directory. Business protocol files follow the path convention `module/version/xxx.proto`, where versions use `v1` / `v2` directories to maintain backward compatibility.

`Protobuf` entity files generated from database table schemas by `gf gen pbentity` are stored in `manifest/protobuf/pbentity` by default. Placing them inside `manifest/protobuf` ensures that business `.proto` files can cleanly import table entities (e.g., `import "pbentity/user.proto";`) when `gf gen pb` invokes `protoc --proto_path=manifest/protobuf`.

## Interface Files

Go interface and message files (`*.pb.go` and `*_grpc.pb.go`) compiled from `.proto` files are stored uniformly under the `api` directory (such as `api/pbentity/` and `api/user/v1/`).

## Development Tools

### Generate Database Entity Protobufs

Use `gf gen pbentity` (or `make pbentity`) to automatically generate `proto3` message files from database table schemas (outputting to `manifest/protobuf/pbentity` by default). For complete command documentation, refer to [DB Table To Protobuf](https://goframe.org/en/docs/cli/gen-pbentity).

### Compile `proto` Protocol Files

Use `gf gen pb` (or `make pb`) to compile `.proto` files and automatically generate `API` stubs and controller skeletons. The command recursively scans the protobuf directory, runs `protoc`, injects struct tags from proto comments, and creates or incrementally appends controller methods. For complete command documentation, refer to [Protobuf Compilation - gen pb](https://goframe.org/en/docs/cli/gen-pb).

Common `gf gen pb` flags:

| Flag | Short | Default | Description |
| --- | --- | --- | --- |
| `--path` | `-p` | `manifest/protobuf` | Directory containing `.proto` protocol files |
| `--api` | `-a` | `api` | Output directory for generated Go `API` files |
| `--ctrl` | `-c` | `internal/controller` | Output directory for generated Go controller files |

These flags can also be configured under `gfcli.gen.pb` in `hack/config.yaml`, allowing you to run `gf gen pb` directly without CLI arguments:

```yaml
gfcli:
  gen:
    pb:
      path: "manifest/protobuf"
      api:  "api"
      ctrl: "internal/controller"
```

## Service Startup

Service startup logic is maintained under `internal/cmd`, for example: [https://github.com/gogf/gf-demo-grpc/blob/main/internal/cmd/cmd.go](https://github.com/gogf/gf-demo-grpc/blob/main/internal/cmd/cmd.go).

In `cmd.go`, you typically load server configuration via `grpcx.Server.NewConfig()`, append any custom interceptors or server options, create the `gRPC` server instance, register all service controllers, and call `s.Run()`.

## Interface Implementation and Registration

Controllers implement the RPC interfaces defined in your `.proto` files. `gf gen pb` automatically scaffolds controller files (under `internal/controller/<module>/` by default) along with a `Register` function to bind the implementation to `*grpcx.GrpcServer`.

Example controller and `Register` function (`internal/controller/user/user.go`):

```go
package user

import (
	"context"

	"github.com/gogf/gf/contrib/rpc/grpcx/v2"

	v1 "gf-demo-grpc/api/user/v1"
	"gf-demo-grpc/internal/dao"
	"gf-demo-grpc/internal/model/do"
)

type Controller struct {
	v1.UnimplementedUserServer
}

func Register(s *grpcx.GrpcServer) {
	v1.RegisterUserServer(s.Server, &Controller{})
}

func (*Controller) Create(ctx context.Context, req *v1.CreateReq) (res *v1.CreateRes, err error) {
	_, err = dao.User.Ctx(ctx).Data(do.User{
		Passport: req.Passport,
		Password: req.Password,
		Nickname: req.Nickname,
	}).Insert()
	return
}
```

Registering the controller during service startup (`internal/cmd/cmd.go`):

```go
package cmd

import (
	"context"

	"google.golang.org/grpc"

	"github.com/gogf/gf/contrib/rpc/grpcx/v2"
	"github.com/gogf/gf/v2/os/gcmd"

	"gf-demo-grpc/internal/controller/user"
)

var (
	// Main is the main command.
	Main = gcmd.Command{
		Name:  "main",
		Usage: "main",
		Brief: "start grpc server of simple goframe demos",
		Func: func(ctx context.Context, parser *gcmd.Parser) (err error) {
			c := grpcx.Server.NewConfig()
			c.Options = append(c.Options, []grpc.ServerOption{
				grpcx.Server.ChainUnary(
					grpcx.Server.UnaryValidate,
				),
			}...)
			s := grpcx.Server.New(c)
			user.Register(s)
			s.Run()
			return nil
		},
	}
)
```

## Tag Injection and Data Validation

### Automatic Tag Injection

When compiling `.proto` files with `gf gen pb` (or `make pb`), `GoFrame` automatically injects Go struct tags based on leading or trailing comments on message fields:

- Plain comments are automatically injected as `dc` (description) struct tags.
- Comments matching `xxx:yyy` are automatically converted into `xxx:"yyy"` struct tags (such as `v:` for validation rules). Consecutive lines with the same tag key are concatenated automatically.

Example comments in a `.proto` file (`manifest/protobuf/user/v1/user.proto`):

```protobuf
message CreateReq {
    string Passport = 1; // v: required
    string Password = 2; // v: required
    string Nickname = 3; // v: required
}

message CreateRes {}

message GetOneReq {
    uint64 Id = 1; // v: required
}

message DeleteReq {
    // v: min:1#
    // v: Please select the user to be deleted.
    uint64 Id = 1;
}
```

After running `gf gen pb`, the generated Go structs automatically include the injected tags (`api/user/v1/user.pb.go`):

```go
type CreateReq struct {
	state         protoimpl.MessageState
	sizeCache     protoimpl.SizeCache
	unknownFields protoimpl.UnknownFields

	Passport string `protobuf:"bytes,1,opt,name=Passport,proto3" json:"Passport,omitempty" v:"required"` // v: required
	Password string `protobuf:"bytes,2,opt,name=Password,proto3" json:"Password,omitempty" v:"required"` // v: required
	Nickname string `protobuf:"bytes,3,opt,name=Nickname,proto3" json:"Nickname,omitempty" v:"required"` // v: required
}

type DeleteReq struct {
	state         protoimpl.MessageState
	sizeCache     protoimpl.SizeCache
	unknownFields protoimpl.UnknownFields

	// v: min:1#
	// v: Please select the user to be deleted.
	Id uint64 `protobuf:"varint,1,opt,name=Id,proto3" json:"Id,omitempty" v:"min:1#Please select the user to be deleted."`
}
```

Note that in `gRPC`, because request and response payloads are strongly typed `protobuf` structs where omitted fields are indistinguishable from zero values, automatic default-value injection (`d` tag) as available in `HTTP` services is not supported.

### Data Validation Interceptor

The `grpcx.Server.UnaryValidate` interceptor automatically validates incoming requests via `g.Validator()` according to the `v` struct tags and returns a `codes.InvalidArgument` error on validation failure. It is not enabled by default and must be added explicitly to the server via `grpcx.Server.ChainUnary`:

```go
c := grpcx.Server.NewConfig()
c.Options = append(c.Options, grpcx.Server.ChainUnary(
	grpcx.Server.UnaryValidate,
))
s := grpcx.Server.New(c)
user.Register(s)
s.Run()
```
