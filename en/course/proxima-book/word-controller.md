---
title: "3.4 Controllers"
url: "https://goframe.org/en/course/proxima-book/word-controller"
markdown_url: "https://goframe.org/en/course/proxima-book/word-controller.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Tutorials"
category: "Tutorials / proxima-book / 第三章-单词服务"
published: "2024-12-17"
updated: "2024-12-17"
description: "A comprehensive guide on generating and implementing controllers for the Word Service, including using GoFrame's code generation tools and implementing specific business logic."
keywords: ["GoFrame", "controller generation", "gRPC controller", "word service controller", "protobuf generation", "service implementation"]
---

# 3.4 Controllers

Execute the following command to generate the controllers:

```bash
$ gf gen pb
```

Now, let's implement the logic for the word microservice:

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
