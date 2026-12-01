---
title: "4.4.封装gRPC客户端"
url: "https://goframe.org/course/proxima-book/gateway-client"
markdown_url: "https://goframe.org/course/proxima-book/gateway-client.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "实战教程"
category: "实战教程 / proxima-book / 第四章-业务网关"
published: "2024-12-17"
updated: "2024-12-17"
description: "详细介绍了如何在业务网关中封装和配置 gRPC 客户端，实现与微服务的通信，包括客户端初始化、服务发现等功能。"
keywords: ["GoFrame", "gRPC client", "microservices communication", "client configuration", "service discovery", "etcd integration"]
---

# 4.4.封装gRPC客户端

## 客户端
---
业务网关相当于`gRPC`客户端，各个微服务相当于`gRPC`服务端。我们将在控制器属性里，定义`gRPC client`，供后续使用。

定义`client`由`grpcx.Client.MustNewGrpcClientConn(service, opts...)`完成。

*app/gateway/internal/controller/user/user_new.go*
```go
package user  
  
import (  
    "github.com/gogf/gf/contrib/rpc/grpcx/v2"  
    "proxima/app/gateway/api/user"
    v1 "proxima/app/user/api/account/v1"  
)  
  
type ControllerV1 struct {  
    AccountClient v1.AccountClient  
}  
  
func NewV1() user.IUserV1 {  
    var conn = grpcx.Client.MustNewGrpcClientConn("user")  
  
    return &ControllerV1{  
       AccountClient: v1.NewAccountClient(conn),  
    }  
}
```

*app/gateway/internal/controller/words/words_new.go*
```go
package words  
  
import (  
    "github.com/gogf/gf/contrib/rpc/grpcx/v2"  
    "proxima/app/gateway/api/words"
    v1 "proxima/app/word/api/words/v1"  
)  
  
type ControllerV1 struct {  
    WordsClient v1.WordsClient  
}  
  
func NewV1() words.IWordsV1 {  
    var conn = grpcx.Client.MustNewGrpcClientConn("word")  
  
    return &ControllerV1{  
       WordsClient: v1.NewWordsClient(conn),  
    }  
}
```

## 拦截器
---
当前客户端没有超时处理，`gRPC`的默认超时时间阈值又非常大。如果`gRPC`服务端、`etcd`服务，或者网络出现异常，业务网关会无限卡死。我们来添加超时拦截器，以应对这种情况。

### 定义拦截器
超时机制很简单，通过`Go`的上下文提供。

*app/gateway/utility/grpc.go*
```go
package utility  
  
import (  
    "context"  
    "time"  
    "google.golang.org/grpc"
)  
  
func GrpcClientTimeout(ctx context.Context, method string, req, reply interface{},  
    cc *grpc.ClientConn, invoker grpc.UnaryInvoker, opts ...grpc.CallOption,  
) error {  
    ctx, cancel := context.WithTimeout(ctx, 3*time.Second)  
    defer cancel()  
  
    err := invoker(ctx, method, req, reply, cc, opts...)  
    return err  
}
```

### 调用拦截器

*app/gateway/internal/controller/user/user_new.go*
```go
package user  
  
import (  
    "github.com/gogf/gf/contrib/rpc/grpcx/v2"  
    "proxima/app/gateway/api/user"
    "proxima/app/gateway/utility"
    v1 "proxima/app/user/api/account/v1"  
)  
  
type ControllerV1 struct {  
    AccountClient v1.AccountClient  
}  
  
func NewV1() user.IUserV1 {  
    var conn = grpcx.Client.MustNewGrpcClientConn("user", grpcx.Client.ChainUnary( 
        utility.GrpcClientTimeout,  
    ))  
  
    return &ControllerV1{  
       AccountClient: v1.NewAccountClient(conn),  
    }  
}
```

*app/gateway/internal/controller/words/words_new.go*
```go
package words  
  
import (  
    "github.com/gogf/gf/contrib/rpc/grpcx/v2"  
    "proxima/app/gateway/api/words"
    "proxima/app/gateway/utility"
    v1 "proxima/app/word/api/words/v1"  
)  
  
type ControllerV1 struct {  
    WordsClient v1.WordsClient  
}  
  
func NewV1() words.IWordsV1 {  
    var conn = grpcx.Client.MustNewGrpcClientConn("word", grpcx.Client.ChainUnary( 
        utility.GrpcClientTimeout,  
    ))
  
    return &ControllerV1{  
       WordsClient: v1.NewWordsClient(conn),  
    }  
}
