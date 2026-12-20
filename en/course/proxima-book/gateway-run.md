---
title: "4.3 Service Startup"
url: "https://goframe.org/en/course/proxima-book/gateway-run"
markdown_url: "https://goframe.org/en/course/proxima-book/gateway-run.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Tutorials"
category: "Tutorials / proxima-book / 第四章-业务网关"
published: "2024-12-17"
updated: "2026-12-18"
description: "Detailed instructions on configuring and starting the Proxima Notebook API Gateway service with GoFrame v2.10.6, covering config.yaml and etcd.yaml setup, binding HTTP routes and response middleware in cmd.go, registering etcd discovery in main.go, launching with gf run, verifying registered keys for gateway, user, and word services via etcdctl, and introducing GoFrame v2.10.6 grpcx server-side unary timeout configuration."
keywords: ["GoFrame", "GoFrame Framework", "Proxima-Book", "API gateway", "service startup", "HTTP server", "OpenAPI", "Swagger", "etcd", "service registration", "service discovery", "etcdctl", "grpcx", "Timeout", "MethodTimeouts", "UnaryTimeout", "microservices"]
---

# 4.3 Service Startup

Let's start by running the gateway service before calling the downstream microservices.

## Configuration Files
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

## Command File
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

## Starting the Service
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

Run the following command in the `app/gateway` directory to launch the gateway (on `Linux` / `macOS`, run `gf run main.go`):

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

Enter the `etcd` container and run the following command to inspect the registered service keys:
```bash
$ etcdctl get "" --prefix --keys-only

/service/default/default/default/latest/{IP}:8000
/service/default/default/user/latest/{IP}:32001
/service/default/default/word/latest/{IP}:32002
```

As we can see, all three services—the HTTP API Gateway (default service name `default` on port `8000`), the User microservice (`user` on port `32001`), and the Word microservice (`word` on port `32002`)—have been successfully registered.

:::tip Server-Side Timeout Control in GoFrame v2.10.6
In the next section ([4.4 Wrapping gRPC Clients](https://goframe.org/en/course/proxima-book/gateway-client)), we add a client-side timeout interceptor on the API Gateway. Alongside client-side deadlines, `GoFrame v2.10.6` `grpcx` natively includes the built-in `UnaryTimeout` server interceptor (registered automatically by `grpcx.Server.New`) controlled via `GrpcServerConfig.Timeout` and `GrpcServerConfig.MethodTimeouts` (mapped from `grpc.timeout` and `grpc.methodTimeouts` in config files, using full method names such as `"/account.v1.Account/UserLogin"` or `"/words.v1.Words/Get"`, where `<= 0` disables the limit for that method). In production, pairing client-side and server-side timeouts is recommended; see [Server Configuration](https://goframe.org/en/docs/micro-service/config) for details.
:::
