---
title: "3.4.控制器"
url: "https://goframe.org/course/proxima-book/word-controller"
markdown_url: "https://goframe.org/course/proxima-book/word-controller.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "实战教程"
category: "实战教程 / proxima-book / 第三章-单词服务"
published: "2024-12-17"
updated: "2024-12-17"
description: "详细介绍了如何生成和实现单词服务的控制器，包括使用 GoFrame 的代码生成工具和实现具体的业务逻辑。"
keywords: ["GoFrame", "controller generation", "gRPC controller", "word service controller", "protobuf generation", "service implementation"]
---

# 3.4.控制器

执行命令，生成控制器：

```bash
$ gf gen pb
```

编写逻辑，调用单词微服务：

*app/word/internal/controller/words/words.go*
```go
package words  
  
import (  
    "context"  
  
    "proxima/app/word/api/pbentity"
    v1 "proxima/app/word/api/words/v1"  
    "proxima/app/word/internal/logic/words"  
    "github.com/gogf/gf/contrib/rpc/grpcx/v2"
)
  
type Controller struct {  
    v1.UnimplementedWordsServer  
}  
  
func Register(s *grpcx.GrpcServer) {  
    v1.RegisterWordsServer(s.Server, &Controller{})  
}  
  
func (*Controller) Create(ctx context.Context, req *v1.CreateReq) (res *v1.CreateRes, err error) {  
    id, err := words.Create(ctx)  
    if err != nil {  
       return nil, err  
    }  
    return &v1.CreateRes{Id: uint32(id)}, nil  
}  
  
func (*Controller) Get(ctx context.Context, req *v1.GetReq) (res *v1.GetRes, err error) {  
    data, err := words.Get(ctx)  
    if err != nil {  
       return nil, err  
    }  
    return &v1.GetRes{  
       Words: &pbentity.Words{  
          Id:                 uint32(data.Id),  
          Uid:                uint32(data.Uid),  
          Word:               data.Word,  
          Definition:         data.Definition,  
          ExampleSentence:    data.ExampleSentence,  
          ChineseTranslation: data.ChineseTranslation,  
          Pronunciation:      data.Pronunciation,  
          CreatedAt:          timestamppb.New(data.CreatedAt.Time),  
          UpdatedAt:          timestamppb.New(data.CreatedAt.Time),  
       },  
    }, nil  
}
```
