---
title: "3.6.服务注册"
url: "https://goframe.org/course/proxima-book/word-etcd-register"
markdown_url: "https://goframe.org/course/proxima-book/word-etcd-register.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "实战教程"
category: "实战教程 / proxima-book / 第三章-单词服务"
published: "2024-12-17"
updated: "2024-12-17"
description: "介绍了如何将单词微服务注册到 etcd 服务注册中心，包括配置文件设置和注册逻辑的实现。"
keywords: ["GoFrame", "etcd", "service registration", "word service discovery", "microservices registry", "configuration"]
---

# 3.6.服务注册

添加配置文件：

*app/word/manifest/config/etcd.yaml*
```yaml
etcd:  
  address: "srv.com:2379"
```

在入口文件添加注册逻辑：

*app/word/main.go*
```go
package main  
  
import (  
    _ "github.com/gogf/gf/contrib/drivers/mysql/v2"  
  
    "github.com/gogf/gf/contrib/registry/etcd/v2"
    "github.com/gogf/gf/contrib/rpc/grpcx/v2"
    "github.com/gogf/gf/v2/frame/g"
    "github.com/gogf/gf/v2/os/gctx"  
    
    "proxima/app/word/internal/cmd"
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

重新运行项目，再次进入`etcd`容器，执行命令查看：
```bash
$ etcdctl get "" --prefix --keys-only
/service/default/default/user/latest/{IP}:32001
/service/default/default/word/latest/{IP}:32002
```

可以看见，我们的两个微服务都已经成功注册。接下来，运行网关，即可调用它们。
