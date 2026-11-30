---
title: "2.4.控制器"
url: "https://goframe.org/course/proxima-book/user-controller"
markdown_url: "https://goframe.org/course/proxima-book/user-controller.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "实战教程"
category: "实战教程 / proxima-book / 第二章-用户服务"
published: "2024-12-17"
updated: "2024-12-17"
description: "详细介绍了如何使用 GoFrame 的代码生成工具生成 gRPC 控制器，以及如何实现用户服务的各项功能接口。"
keywords: ["GoFrame", "controller generation", "gRPC controller", "protobuf generation", "microservices controller", "service implementation"]
---

# 2.4.控制器

`HTTP`服务的控制器由`gf gen ctrl`生成，微服务也有控制器，由`gf gen pb`生成。

```bash
$ gf gen pb
```

`gen pb`命令需要各类依赖都正常。如果执行成功，会生成若干`go`文件。我们只需要关注控制器文件即可，其他由框架维护。后续的开发过程，和`HTTP`服务一样——调用`logic`。

*app/user/internal/controller/account/account.go*
```go
package account  
  
import (  
    "context"  
  
    "google.golang.org/protobuf/types/known/timestamppb"
    v1 "proxima/app/user/api/account/v1"
    "proxima/app/user/api/pbentity"
    "proxima/app/user/internal/logic/account"  
    "github.com/gogf/gf/contrib/rpc/grpcx/v2"
)  
  
type Controller struct {  
    v1.UnimplementedAccountServer  
}  
  
func Register(s *grpcx.GrpcServer) {  
    v1.RegisterAccountServer(s.Server, &Controller{})  
}  
  
func (*Controller) UserRegister(ctx context.Context, req *v1.UserRegisterReq) (res *v1.UserRegisterRes, err error) {  
    id, err := account.Register(ctx)  
    if err != nil {  
       return nil, err  
    }  
    return &v1.UserRegisterRes{  
       Id: int32(id),  
    }, nil  
}  
  
func (*Controller) UserLogin(ctx context.Context, req *v1.UserLoginReq) (res *v1.UserLoginRes, err error) {  
    token, err := account.Login(ctx)  
    if err != nil {  
       return nil, err  
    }  
    return &v1.UserLoginRes{  
       Token: token,  
    }, nil  
}  
  
func (*Controller) UserInfo(ctx context.Context, req *v1.UserInfoReq) (res *v1.UserInfoRes, err error) {  
    data, err := account.Info(ctx, req.Token)  
    if err != nil {  
       return nil, err  
    }  
    return &v1.UserInfoRes{  
       User: &pbentity.Users{  
          Id:        uint32(data.Id),  
          Username:  data.Username,  
          Password:  data.Password,  
          Email:     data.Email,  
          CreatedAt: timestamppb.New(data.CreatedAt.Time),  
          UpdatedAt: timestamppb.New(data.UpdatedAt.Time),  
       },  
    }, nil  
}
