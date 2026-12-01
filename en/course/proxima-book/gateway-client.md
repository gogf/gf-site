---
title: "4.4 Implementing the gRPC Client"
url: "https://goframe.org/en/course/proxima-book/gateway-client"
markdown_url: "https://goframe.org/en/course/proxima-book/gateway-client.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Tutorials"
category: "Tutorials / proxima-book / 第四章-业务网关"
published: "2024-12-17"
updated: "2024-12-17"
description: "A detailed guide on implementing and configuring gRPC clients in the API Gateway for communication with microservices, including client initialization and service discovery functionality."
keywords: ["GoFrame", "gRPC client", "microservices communication", "client configuration", "service discovery", "etcd integration"]
---

# 4.4 Implementing the gRPC Client

## Client Implementation
---
The API Gateway acts as a gRPC client, while each microservice acts as a gRPC server. We'll define the gRPC client in our controller properties for later use.

The client is defined using `grpcx.Client.MustNewGrpcClientConn(service, opts...)`.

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

## Interceptors
---
Currently, our client doesn't have timeout handling, and gRPC's default timeout threshold is very high. If the gRPC server, etcd service, or network encounters issues, the API Gateway could hang indefinitely. Let's add a timeout interceptor to handle these situations.

### Defining the Interceptor
The timeout mechanism is simple, implemented using Go's context.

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

### Using the Interceptor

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
