---
title: "4.3.启动运行"
url: "https://goframe.org/course/proxima-book/gateway-run"
markdown_url: "https://goframe.org/course/proxima-book/gateway-run.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "实战教程"
category: "实战教程 / proxima-book / 第四章-业务网关"
published: "2024-12-17"
updated: "2026-12-18"
description: "详细说明基于 GoFrame v2.10.6 框架配置、启动并验证比邻英语本业务网关服务的完整操作过程，涵盖编写 config.yaml 服务端口与 OpenAPI 文档及日志配置、编写 etcd.yaml 注册中心地址配置、在 cmd.go 中绑定 HTTP 路由分组与统一响应中间件、在 main.go 中注册 etcd 服务发现组件、执行 gf run 启动网关服务并通过 etcdctl 查看验证网关与 user、word 三个微服务的注册键值，同时补充 GoFrame v2.10.6 grpcx 服务端内置超时拦截器的配置说明。"
keywords: ["GoFrame", "GoFrame框架", "Proxima-Book", "业务网关", "启动运行", "API网关", "HTTP服务", "OpenAPI", "Swagger", "etcd", "服务注册", "服务发现", "etcdctl", "grpcx", "Timeout", "MethodTimeouts", "UnaryTimeout"]
---

# 4.3.启动运行

我们先将服务运行起来，之后再调用微服务。

## 编写配置文件
---
*app/gateway/manifest/config/config.yaml*
```yaml
server:
  address:     ":8000"
  openapiPath: "/api.json"
  swaggerPath: "/swagger"
  logger:
    path: "./log"
    file: "{Y-m-d}.log"
    level: "all"
    stdout: true
```

*app/gateway/manifest/config/etcd.yaml*
```yaml
etcd:
  address: "srv.com:2379"
```

## CMD文件
---
*app/gateway/internal/cmd/cmd.go*
```go
package cmd

import (
	"context"

	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/net/ghttp"
	"github.com/gogf/gf/v2/os/gcmd"

	"proxima/app/gateway/internal/controller/user"
	"proxima/app/gateway/internal/controller/words"
)

var (
	Main = gcmd.Command{
		Name:  "main",
		Usage: "main",
		Brief: "start http gateway server",
		Func: func(ctx context.Context, parser *gcmd.Parser) (err error) {
			s := g.Server()
			s.Group("/", func(group *ghttp.RouterGroup) {
				group.Middleware(ghttp.MiddlewareHandlerResponse)
				group.Group("/v1", func(group *ghttp.RouterGroup) {
					group.Group("/", func(group *ghttp.RouterGroup) {
						group.Bind(user.NewV1())
						group.Bind(words.NewV1())
					})
				})
			})
			s.Run()
			return nil
		},
	}
)
```

## 启动运行
---
*app/gateway/main.go*
```go
package main

import (
	"github.com/gogf/gf/contrib/registry/etcd/v2"
	"github.com/gogf/gf/contrib/rpc/grpcx/v2"
	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/os/gctx"

	"proxima/app/gateway/internal/cmd"
)

func main() {
	var ctx = gctx.New()
	conf, err := g.Cfg("etcd").Get(ctx, "etcd.address")
	if err != nil {
		panic(err)
	}

	var address = conf.String()
	grpcx.Resolver.Register(etcd.New(address))

	cmd.Main.Run(ctx)
}
```

在 `app/gateway` 目录下执行以下命令启动网关（`Linux` / `macOS` 环境可执行 `gf run main.go`）：

```bash
$ gf run .\main.go
build running pid: 16144
2024-12-10 15:30:30.788 [INFO] pid[16144]: http server started listening on [:8000]
2024-12-10 15:30:30.788 [INFO] {f0f10d9d4ec00f181b7a6f615f39d54b} swagger ui is serving at address: http://127.0.0.1:8000/swagger/
2024-12-10 15:30:30.789 [INFO] {f0f10d9d4ec00f181b7a6f615f39d54b} openapi specification is serving at address: http://127.0.0.1:8000/api.json
2024-12-10 15:30:30.817 [DEBU] {f0f10d9d4ec00f181b7a6f615f39d54b} service register: &{Head: Deployment: Namespace: Name:default Version: Endpoints:192.168.10.98:8000 Metadata:map[insecure:true protocol:http]}
2024-12-10 15:30:30.900 [DEBU] {f0f10d9d4ec00f181b7a6f615f39d54b} etcd put success with key "/service/default/default/default/latest/192.168.10.98:8000", value "{"insecure":true,"protocol":"http"}", lease "7587883327293376805"

  ADDRESS | METHOD |      ROUTE      |                               HANDLER                                |    MIDDLEWARE
----------|--------|-----------------|----------------------------------------------------------------------|--------------------
  :8000   | ALL    | /api.json       | github.com/gogf/gf/v2/net/ghttp.(*Server).openapiSpec                |
----------|--------|-----------------|----------------------------------------------------------------------|--------------------
  :8000   | ALL    | /swagger/*      | github.com/gogf/gf/v2/net/ghttp.(*Server).swaggerUI                  | HOOK_BEFORE_SERVE
----------|--------|-----------------|----------------------------------------------------------------------|--------------------
  :8000   | POST   | /v1/users/login | proxima/app/gateway/internal/controller/user.(*ControllerV1).Login   |
----------|--------|-----------------|----------------------------------------------------------------------|--------------------
  :8000   | POST   | /v1/words       | proxima/app/gateway/internal/controller/words.(*ControllerV1).Create |
----------|--------|-----------------|----------------------------------------------------------------------|--------------------
  :8000   | GET    | /v1/words/{id}  | proxima/app/gateway/internal/controller/words.(*ControllerV1).Detail |
----------|--------|-----------------|----------------------------------------------------------------------|--------------------
```

进入 `etcd` 容器，执行命令查看服务注册结果：
```bash
$ etcdctl get "" --prefix --keys-only

/service/default/default/default/latest/{IP}:8000
/service/default/default/user/latest/{IP}:32001
/service/default/default/word/latest/{IP}:32002
```

可以看到，业务网关（默认服务名 `default`，端口 `8000`）、用户微服务（`user`，端口 `32001`）与单词微服务（`word`，端口 `32002`）三个服务均已注册成功。

:::tip GoFrame v2.10.6 服务端超时控制补充
在下一节 [4.4.封装gRPC客户端](https://goframe.org/course/proxima-book/gateway-client) 中，我们会在业务网关侧添加客户端超时拦截器。除客户端控制外，`GoFrame v2.10.6` 的 `grpcx` 服务端也已原生内置 `UnaryTimeout` 一元拦截器（由 `grpcx.Server.New` 自动加载，无需手动挂载），支持在 `GrpcServerConfig` 中配置全局超时 `Timeout` 与方法级超时 `MethodTimeouts`（对应配置项 `grpc.timeout` 与 `grpc.methodTimeouts`，键为完整方法名如 `"/account.v1.Account/UserLogin"` 或 `"/words.v1.Words/Get"`，设为 `<= 0` 可单独关闭该方法的超时限制）。生产环境中建议结合客户端与服务端双向超时策略，详细用法请参考 [服务端配置](https://goframe.org/docs/micro-service/config)。
:::
