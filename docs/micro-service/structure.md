---
title: "工程管理"
url: "https://goframe.org/docs/micro-service/structure"
markdown_url: "https://goframe.org/docs/micro-service/structure.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "微服务开发"
category: "微服务开发"
published: "2024-10-21"
updated: "2026-12-18"
description: "详细介绍GoFrame v2.10.6框架微服务开发的工程管理规范，包括单仓与大仓模式（template-mono）的项目初始化、统一的工程目录结构设计、protobuf协议文件与manifest/protobuf/pbentity目录组织规则。系统讲解如何使用gf gen pbentity自动生成数据表对应的protobuf定义，以及如何通过gf gen pb常用参数与gfcli.gen.pb配置编译proto文件并自动生成接口和控制器代码，并提供服务启动、控制器注册、注释标签自动注入和UnaryValidate数据校验拦截器的完整代码示例。"
keywords: ["GoFrame", "GoFrame框架", "微服务", "工程目录", "协议文件", "接口文件", "开发工具", "服务启动", "接口实现", "数据校验", "protobuf", "gRPC", "gen pbentity", "gen pb", "template-mono", "template-mono-app", "UnaryValidate"]
---

# 工程管理

## 基本介绍

基于微服务开发的工程目录采用统一的框架工程目录结构，具体请参考章节：[工程目录设计🔥](https://goframe.org/docs/design/project-structure)。

下文以官方示例项目 [https://github.com/gogf/gf-demo-grpc](https://github.com/gogf/gf-demo-grpc) 为例说明微服务的目录组织与开发工作流。

### 项目初始化与大仓模式（`template-mono`）

`GoFrame CLI` 内置了单仓与大仓两类标准工程模板，开发者可根据微服务规模快速初始化项目：

- **大仓模式（Mono-Repo，`template-mono`）**：适用于多服务协作的微服务架构，全仓共享单一 `go.mod` 与依赖版本，并通过 Go 的 `internal` 可见性机制隔离各子服务内部实现。大仓模板预置了 `app/api-template`（对外网关 / `HTTP API`）、`app/svc-template`（后端微服务模板，已内置 `manifest/protobuf/` 目录，可直接结合 `grpcx` 与 `gf gen pb` 开发 `gRPC` 微服务）、`app/job-template`（定时任务）以及全仓共享的 `utility/` 与 `hack/` 脚本。
- **单仓模式（Single-Repo，`template-single`）**：适用于独立维护、独立发版的单个微服务仓库。

```bash
# 初始化微服务大仓项目（使用内置 template-mono 模板）
gf init my-mono -m

# 在已有大仓中新增一个子服务（使用内置 template-mono-app 模板，自动复用根目录 go.mod）
cd my-mono
gf init app/user-svc -a

# 初始化独立单仓项目（template-single）或交互式选择模板
gf init my-grpc-svc
gf init -i
```

关于大仓脚手架的完整目录结构、子服务独立配置与容器化构建流程，请参考：[大仓模式脚手架](https://goframe.org/quick/scaffold-mono) 与 [微服务大仓管理模式](https://goframe.org/docs/design/project-mono-repo)。

## 协议文件

![](https://goframe.org/markdown/016fd519878bf775e744f9f2d1c46cb8.png)

协议文件统一定义在 `manifest/protobuf` 目录下。业务协议文件的目录路径遵循规则：`模块名/版本号/xxx.proto`，其中版本号采用 `v1` / `v2` 的形式进行管理，便于维护接口的向后兼容性。

其中，涉及数据表结构的 `protobuf` 实体文件，由框架开发工具 `gf gen pbentity` 自动生成后默认存放在 `manifest/protobuf/pbentity` 目录下。将其置于 `manifest/protobuf` 目录之内，可确保执行 `gf gen pb`（底层调用 `protoc --proto_path=manifest/protobuf`）时，业务 `.proto` 文件能够通过 `import "pbentity/user.proto";` 正常引用数据表实体定义。

## 接口文件

通过 `proto` 协议文件编译生成的 `Go` 接口与消息代码文件（`*.pb.go`、`*_grpc.pb.go`）统一存放在 `api` 目录下（例如 `api/pbentity/`、`api/user/v1/`）。

## 开发工具

### 生成数据表结构

我们可以通过 `gf gen pbentity` 命令（或使用 `make pbentity`）自动根据数据库中的数据表结构生成对应的 `protobuf` 协议文件（默认输出至 `manifest/protobuf/pbentity`）。该命令会读取数据库表结构信息，并自动生成符合 `proto3` 规范的消息定义文件。命令详细介绍请参考章节：[数据表PB-gen pbentity](https://goframe.org/docs/cli/gen-pbentity)。

### 编译 `proto` 协议文件

框架提供了 `gf gen pb` 命令（或使用 `make pb`）自动编译 `proto` 协议文件，并生成对应的接口文件以及控制器模板文件。该命令会递归扫描协议目录中的所有 `.proto` 文件，调用 `protoc` 生成 `Go` 语言的 `gRPC` 代码，完成注释标签自动注入，并在控制器目录自动创建或增量追加控制器与方法模板。命令详细介绍请参考章节：[协议编译-gen pb](https://goframe.org/docs/cli/gen-pb)。

`gf gen pb` 常用参数说明：

| 参数 | 短参数 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `--path` | `-p` | `manifest/protobuf` | `protobuf` 协议文件所在目录路径 |
| `--api` | `-a` | `api` | 编译生成的 `API` Go 文件输出目录路径 |
| `--ctrl` | `-c` | `internal/controller` | 自动生成的控制器 Go 文件输出目录路径 |

以上参数同样支持在 `hack/config.yaml` 中通过 `gfcli.gen.pb` 配置节点统一维护，配置后直接执行 `gf gen pb` 即可：

```yaml
gfcli:
  gen:
    pb:
      path: "manifest/protobuf"
      api:  "api"
      ctrl: "internal/controller"
```

## 服务的启动

服务的启动控制通过 `internal/cmd` 目录进行维护，例如：[https://github.com/gogf/gf-demo-grpc/blob/main/internal/cmd/cmd.go](https://github.com/gogf/gf-demo-grpc/blob/main/internal/cmd/cmd.go)。

在 `cmd.go` 文件中，通常通过 `grpcx.Server.NewConfig()` 加载配置、按需追加拦截器与服务端选项、初始化 `gRPC` 服务对象并注册所有业务控制器后启动服务。

## 接口的实现与注册

控制器用于实现 `proto` 文件中定义的接口。控制器文件可以通过 `gf gen pb` 命令自动生成（默认位于 `internal/controller/<模块名>/`），同时会自动生成 `Register` 方法，用于将具体的接口实现注册到 `gRPC` 服务对象中。

控制器与 `Register` 注册方法示例（`internal/controller/user/user.go`）：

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

在服务启动命令中完成控制器注册（`internal/cmd/cmd.go`）：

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

## 标签注入与数据校验

### 标签自动注入

使用 `gf gen pb` 命令（或 `make pb`）编译 `proto` 文件时，支持自动结构体标签注入功能。在 `proto` 字段的上方注释或行尾注释中直接编写内容：

- 普通注释文本会自动作为 `dc` 描述标签注入到生成的结构体字段中；
- 形如 `xxx:yyy` 的注释规则会自动生成对应的 `xxx:"yyy"` 结构体标签（例如 `v:` 用于数据校验规则）；连续多行相同标签键的注释会自动拼接合并。

`proto` 协议文件注释示例（`manifest/protobuf/user/v1/user.proto`）：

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

执行 `gf gen pb` 编译后，生成的 `Go` 结构体会自动包含注入的标签（`api/user/v1/user.pb.go`）：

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

需要注意，在 `gRPC` 协议中，由于输入输出均采用 `protobuf` 强类型结构体形式，无法区分“零值”与“未传值”，因此无法像 `HTTP` 服务那样实现基于 `d` 标签的默认值自动注入特性。

### 数据校验插件

数据校验拦截器 `grpcx.Server.UnaryValidate` 会根据请求结构体标签中配置的 `v` 规则调用 `g.Validator()` 进行自动校验；校验失败时直接中断后续处理并返回 `codes.InvalidArgument` 错误。该拦截器未默认开启，需要在服务端启动时通过 `grpcx.Server.ChainUnary` 手动引入：

```go
c := grpcx.Server.NewConfig()
c.Options = append(c.Options, grpcx.Server.ChainUnary(
	grpcx.Server.UnaryValidate,
))
s := grpcx.Server.New(c)
user.Register(s)
s.Run()
```
