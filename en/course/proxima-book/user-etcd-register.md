---
title: "2.6 Service Registration"
url: "https://goframe.org/en/course/proxima-book/user-etcd-register"
markdown_url: "https://goframe.org/en/course/proxima-book/user-etcd-register.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Tutorials"
category: "Tutorials / proxima-book / 第二章-用户服务"
published: "2024-12-17"
updated: "2026-12-18"
description: "A guide on registering the user microservice with the etcd service registry, including configuration file setup, registration logic implementation, and verifying service discovery."
keywords: ["GoFrame", "etcd", "service registration", "service discovery", "microservices registry", "configuration management"]
---

# 2.6 Service Registration

Next, we will register the user microservice with `etcd` so that other services can discover and call it.

Add a configuration file and write the access address of `etcd`.

*app/user/manifest/config/etcd.yaml*
```yaml
etcd:  
  address: "srv.com:2379"
```

Add the registration logic in the entry file:

*app/user/main.go*
```go
package main  
  
import (  
    _ "github.com/gogf/gf/contrib/drivers/mysql/v2"  
    
    "github.com/gogf/gf/contrib/registry/etcd/v2"  
    "github.com/gogf/gf/contrib/rpc/grpcx/v2"  
    "github.com/gogf/gf/v2/frame/g"  
    "github.com/gogf/gf/v2/os/gctx"  
      
    "proxima/app/user/internal/cmd"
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

In fact, the core code for service registration is just a single line; the rest is simply reading the configuration file:
```go
grpcx.Resolver.Register(etcd.New(address))
```

Restart the project for the changes to take effect. Then enter the `etcd` container and run the following command to verify whether the registration succeeded:
```bash
$ etcdctl get "" --prefix --keys-only
```

This command lists all existing `key`s in `etcd`, where you should see the registered service:
```text
/service/default/default/user/latest/{IP}:32001
```

> Service registration can be understood as `DNS` domain name resolution. The service name `grpc.name` in the configuration file is analogous to a domain name.
