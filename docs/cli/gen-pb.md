---
title: "协议编译-gen pb"
url: "https://goframe.org/docs/cli/gen-pb"
markdown_url: "https://goframe.org/docs/cli/gen-pb.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "开发工具"
category: "开发工具 / 代码生成-gen"
published: "2024-10-21"
updated: "2026-12-18"
description: "GoFrame框架的协议编译命令工具gf gen pb，基于protoc编译proto协议文件并自动生成Go接口代码与gRPC控制器文件。除标准protobuf编译外，还支持将proto字段注释自动注入为Go结构体标签（如v校验标签与dc描述标签），并自动生成包含Controller结构体、grpcx.GrpcServer注册函数及完整import导入的控制器代码，支持通过hack/config.yaml中的gfcli.gen.pb节点统一管理路径配置。"
keywords: ["GoFrame", "GoFrame框架", "gf gen pb", "协议编译", "protobuf", "protoc", "gRPC服务", "grpcx", "结构体标签", "Struct Tag", "校验标签", "数据校验", "控制器生成", "CLI工具", "hack/config.yaml", "微服务开发"]
---

# 协议编译-gen pb

:::tip
该功能特性从 `v2.4` 版本开始提供。使用前请确保本地已安装 `protoc` 以及 `protoc-gen-go`、`protoc-gen-go-grpc` 插件（参考 [gRPC Go Quick Start](https://grpc.io/docs/languages/go/quickstart/)）。
:::
## 基本介绍

该命令用于编译 `.proto` 协议文件，自动完成以下三项工作：

1. 调用 `protoc` 编译 `.proto` 文件，生成对应的 `*.pb.go` 与 `*_grpc.pb.go` 文件。
2. 自动扫描生成的 `*.pb.go`，将 `.proto` 消息字段的注释注入为 `Go` 结构体标签（如 `v` 数据校验标签、`dc` 描述标签等）。
3. 自动扫描生成的 `*_grpc.pb.go` 中的 `gRPC` 服务定义，增量生成对应的 `gRPC` 控制器结构体、注册方法与接口实现桩代码，并自动补全所需导入包。

## 命令使用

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
如果使用框架推荐的项目工程脚手架，并且系统安装了 `make` 工具，也可以使用 `make pb` 快捷指令。
:::

参数说明：

| 名称 | 必须 | 默认值 | 含义 |
| --- | --- | --- | --- |
| `path` | 否 | `manifest/protobuf` | 指向 `.proto` 协议定义文件所在目录 |
| `api` | 否 | `api` | 指向编译生成的 `Go` 接口文件（`*.pb.go`、`*_grpc.pb.go`）存放目录 |
| `ctrl` | 否 | `internal/controller` | 指向自动生成的 `gRPC` 控制器文件存放目录 |

### 配置文件支持

支持在 `hack/config.yaml` 中通过 `gfcli.gen.pb` 节点统一配置参数：

```yaml title="hack/config.yaml"
gfcli:
  gen:
    pb:
      path: "manifest/protobuf"
      api:  "api"
      ctrl: "internal/controller"
```

## 核心特性

### 注释自动转换为 `Go` 结构体标签

在 `protoc` 编译完成后，`gf gen pb` 会自动扫描 `api` 目录下所有生成的 `*.pb.go` 文件，解析结构体字段的**上方注释**和**行尾注释**，并按以下规则注入为 `Go Struct Tag`：

- **键值对格式注释（`tagName: tagValue`）**：例如 `// v: required#请输入名称`、`// d: 18`，会被注入为 `v:"required#请输入名称"`、`d:"18"`，可直接配合 `GoFrame` 数据校验组件与 `gRPC` 校验拦截器使用。同一字段上相同标签名的多行注释会自动拼接。
- **普通文本注释**：不带 `tagName:` 前缀的普通注释会自动注入为 `dc:"..."` 描述标签（注释中的反引号和双引号会自动转换为单引号 `'`）。

例如，编写如下 `.proto` 文件：

```protobuf title="manifest/protobuf/user/v1/user.proto"
syntax = "proto3";

package user;

option go_package = "myproject/api/user/v1";

service User {
  rpc Create(CreateReq) returns (CreateRes) {}
}

message CreateReq {
  // v: required#请输入用户名称
  // dc: 用户名称
  string Name = 1;
  // 用户年龄
  int32 Age = 2; // v: min:18
}

message CreateRes {
  uint64 Id = 1; // 用户ID
}
```

执行 `gf gen pb` 后，生成的 `api/user/v1/user.pb.go` 中对应结构体字段会自动注入标签：

```go
type CreateReq struct {
	// ...
	// v: required#请输入用户名称
	// dc: 用户名称
	Name string `protobuf:"bytes,1,opt,name=Name,proto3" json:"Name,omitempty" v:"required#请输入用户名称" dc:"用户名称"`
	// 用户年龄
	Age int32 `protobuf:"varint,2,opt,name=Age,proto3" json:"Age,omitempty" dc:"用户年龄" v:"min:18"` // v: min:18
}
```

### 自动生成 `gRPC` 控制器

`gf gen pb` 会解析 `api` 目录下 `*_grpc.pb.go` 中的 `type <Name>Server interface` 服务接口，自动在 `ctrl` 目录下按模块包名生成对应的控制器文件（例如 `internal/controller/user/user.go`），内容包含：

- 嵌入 `{Version}.Unimplemented{Name}Server` 的 `Controller` 结构体
- 供 `grpcx` 服务注册使用的 `Register(s *grpcx.GrpcServer)` 函数
- 各 `RPC` 方法的默认实现桩代码（返回 `gcode.CodeNotImplemented`）
- 自动补全缺失的导入包（包括 `context`、`github.com/gogf/gf/contrib/rpc/grpcx/v2`、`gcode`、`gerror` 以及带别名的接口版本包）并自动执行 `gofmt` 格式化

以上述 `user.proto` 为例，自动生成的控制器代码如下：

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

## 注意事项

- 在生成控制器文件时，会自动扫描目标控制器目录下的所有 `.go` 文件，识别是否已经存在对应的接口实现方法；若已存在则跳过，不会重复生成或覆盖已有业务代码。
- 如果在包含 `.proto` 文件的目录中执行该命令，且指定的 `path` 目录不存在时，工具会自动编译当前工作目录下的 `.proto` 文件；此时若 `api` 目录不存在则输出到当前目录，若 `ctrl` 目录不存在则自动关闭控制器文件生成功能。
- 生成控制器时会根据目录层级（如 `api/<模块>/<版本>/*_grpc.pb.go`）推断控制器包名与版本别名（包名中的 `-` 会自动转换为 `_`），建议遵循标准目录结构 `manifest/protobuf/<模块>/<版本>/*.proto`。
