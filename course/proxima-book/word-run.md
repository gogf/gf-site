---
title: "3.5.启动运行"
url: "https://goframe.org/course/proxima-book/word-run"
markdown_url: "https://goframe.org/course/proxima-book/word-run.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "实战教程"
category: "实战教程 / proxima-book / 第三章-单词服务"
published: "2024-12-17"
updated: "2026-12-18"
description: "详细说明基于 GoFrame v2.10.6 框架启动、运行与验证比邻英语本单词微服务的完整实战步骤，涵盖在 app/word/internal/cmd/cmd.go 中创建 gRPC 服务并挂载控制器与参数校验拦截器、在 app/word/main.go 主入口文件中导入 MySQL 数据库驱动与启动命令、正确编写 app/word/manifest/config/config.yaml 配置服务名称与监听端口、了解 GoFrame v2.10.6 服务端超时控制特性，以及执行 gf run 启动服务并验证创建和查询单词接口的返回结果。"
keywords: ["GoFrame", "GoFrame框架", "Proxima-Book", "单词服务", "启动运行", "gRPC服务端", "grpcx", "UnaryValidate", "UnaryTimeout", "GrpcServerConfig", "app/word", "main.go", "config.yaml", "gf run", "微服务部署", "MySQL驱动", "接口测试"]
---

# 3.5.启动运行

## cmd引入控制器
---
*app/word/internal/cmd/cmd.go*
```go
package cmd

import (
	"context"

	"github.com/gogf/gf/contrib/rpc/grpcx/v2"
	"github.com/gogf/gf/v2/os/gcmd"
	"google.golang.org/grpc"

	"proxima/app/word/internal/controller/words"
)

var (
	Main = gcmd.Command{
		Name:  "main",
		Usage: "main",
		Brief: "word grpc service",
		Func: func(ctx context.Context, parser *gcmd.Parser) (err error) {
			c := grpcx.Server.NewConfig()
			c.Options = append(c.Options, []grpc.ServerOption{
				grpcx.Server.ChainUnary(
					grpcx.Server.UnaryValidate,
				)}...,
			)
			s := grpcx.Server.New(c)
			words.Register(s)
			s.Run()
			return nil
		},
	}
)
```

## 主入口文件
---
在入口文件内引入数据库驱动和 `cmd`。

*app/word/main.go*
```go
package main

import (
	_ "github.com/gogf/gf/contrib/drivers/mysql/v2"

	"github.com/gogf/gf/v2/os/gctx"

	"proxima/app/word/internal/cmd"
)

func main() {
	cmd.Main.Run(gctx.GetInitCtx())
}
```

## 配置文件
---
*app/word/manifest/config/config.yaml*
```yaml
grpc:
  name:             "word"
  address:          ":32002"

database:
  default:
    link:  "mysql:root:12345678@tcp(srv.com:3306)/word"
    debug: true
```

:::tip 服务端配置提示
`grpc` 节点下的 `name` 与 `address` 分别用于定义微服务注册名称和监听端口。在 `GoFrame v2.10.6` 中，`grpc` 服务端配置还原生支持通过 `timeout`（全局 `Unary` 超时）和 `methodTimeouts`（方法级 `Unary` 超时）进行请求超时保护，由内置 `UnaryTimeout` 拦截器自动生效。更多完整配置项请参考 [服务端配置](https://goframe.org/docs/micro-service/config)。
:::

## 启动运行
---
先确保仓库根目录依赖完整（必要时在项目根目录执行 `go mod tidy`），然后进入 `app/word` 目录运行单词微服务（`Linux` / `macOS` 环境可执行 `gf run main.go`）：

```bash
$ cd app/word
$ gf run .\main.go
build: .\main.go
go build -o .\main.exe  .\main.go
.\main.exe
build running pid: 2416
2024-12-09 15:10:40.546 [DEBU] {18cc6c8aa5700f18bf2deb5e3439664a} set default registry using file registry as no custom registry set, path: C:\Users\half\AppData\Local\Temp\gsvc
2024-12-09 15:10:40.566 [DEBU] {18cc6c8aa5700f18bf2deb5e3439664a} service register: &{Head: Deployment: Namespace: Name:word Version: Endpoints:192.168.10.98:32002 Metadata:map[protocol:grpc]}
2024-12-09 15:10:40.567 [INFO] {18cc6c8aa5700f18bf2deb5e3439664a} pid[2416]: grpc server started listening on [:32002]
```

至此，**比邻英语本**的第二个微服务开发完成。

## 测试结果
---
```json
grpc 127.0.0.1:32002.words.v1.Words.Create
{
    "uid": 1,
    "word": "hello",
    "definition": "used as a greeting when you meet somebody."
}
{
    "id": 1
}

grpc 127.0.0.1:32002.words.v1.Words.Get
{
    "id": 1
}
{
    "words": {
        "Id": 1,
        "Uid": 1,
        "Word": "hello",
        "Definition": "used as a greeting when you meet somebody.",
        "ExampleSentence": "Hello, I am oldme!",
        "ChineseTranslation": "你好",
        "Pronunciation": "həˈləʊ",
        "CreatedAt": {
            "seconds": "1733407200",
            "nanos": 0
        },
        "UpdatedAt": {
            "seconds": "1733407200",
            "nanos": 0
        }
    }
}
```
