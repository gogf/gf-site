---
title: "2.6.服务注册"
url: "https://goframe.org/course/proxima-book/user-etcd-register"
markdown_url: "https://goframe.org/course/proxima-book/user-etcd-register.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "实战教程"
category: "实战教程 / proxima-book / 第二章-用户服务"
published: "2024-12-17"
updated: "2024-12-17"
description: "介绍了如何将用户微服务注册到 etcd 服务注册中心，包括配置文件设置、注册逻辑实现以及服务发现机制的配置。"
keywords: ["GoFrame", "etcd", "service registration", "service discovery", "microservices registry", "configuration management"]
---

# 2.6.服务注册

接下来，我们将用户微服务注册到`etcd`，供其他服务调用。

添加配置文件，写入`etcd`的访问地址。

*app/user/manifest/config/etcd.yaml*
```yaml
etcd:  
  address: "srv.com:2379"
```

在入口文件添加注册逻辑：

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

实际上，服务注册的关键代码只有一行，其他都是读取文件配置的代码：
```go
grpcx.Resolver.Register(etcd.New(address))
```

重新运行项目，让代码生效。然后进入`etcd`容器，执行命令查看注册是否成功。
```bash
$ etcdctl get "" --prefix --keys-only
```

这条命令用作查看`etcd`中所有存在的`key`，在其中我们会看到注册的服务：
```text
/service/default/default/user/latest/{IP}:32001
```

> 服务注册可以理解成`DNS`域名解析。配置文件中的服务名称`grpc.name`，它可以类比成域名。
