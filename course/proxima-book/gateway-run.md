---
title: "4.3.启动运行"
url: "https://goframe.org/course/proxima-book/gateway-run"
markdown_url: "https://goframe.org/course/proxima-book/gateway-run.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "实战教程"
category: "实战教程 / proxima-book / 第四章-业务网关"
published: "2024-12-17"
updated: "2024-12-17"
description: "详细说明了如何配置和启动业务网关服务，包括服务器配置、OpenAPI 文档、日志设置等关键内容。"
keywords: ["GoFrame", "gateway configuration", "service startup", "HTTP server", "OpenAPI", "Swagger", "logging setup"]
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

进入`etcd`容器，执行命令查看：
```bash
$ etcdctl get "" --prefix --keys-only

/service/default/default/default/latest/{IP}:8000
/service/default/default/word/latest/{IP}:32001
/service/default/default/word/latest/{IP}:32002
```

可以看到，我们的三个服务都注册成功了。
