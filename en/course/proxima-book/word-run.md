---
title: "3.5 Service Startup"
url: "https://goframe.org/en/course/proxima-book/word-run"
markdown_url: "https://goframe.org/en/course/proxima-book/word-run.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Tutorials"
category: "Tutorials / proxima-book / 第三章-单词服务"
published: "2024-12-17"
updated: "2024-12-17"
description: "A comprehensive guide on starting and running the Word microservice, including service registration configuration, gRPC service setup, and health check implementation."
keywords: ["GoFrame", "gRPC service", "word service startup", "microservices deployment", "service registration", "etcd integration"]
---

# 3.5 Service Startup

## Importing Controllers in CMD
---
*app/word/internal/cmd/cmd.go*
```go
package cmd  
  
import (  
    "context"  
  
    "github.com/gogf/gf/contrib/rpc/grpcx/v2"
    "github.com/gogf/gf/v2/os/gcmd"
    "google.golang.org/grpc"
    "proxima/app/word/internal/controller/words"
)  
  
var (  
    Main = gcmd.Command{  
       Name:  "main",  
       Usage: "main",  
       Brief: "word grpc service",  
       Func: func(ctx context.Context, parser *gcmd.Parser) (err error) {  
          c := grpcx.Server.NewConfig()  
          c.Options = append(c.Options, []grpc.ServerOption{  
             grpcx.Server.ChainUnary(  
                grpcx.Server.UnaryValidate,  
             )}...,  
          )  
          s := grpcx.Server.New(c)  
          words.Register(s)  
          s.Run()  
          return nil  
       },  
    }  
)
```

## Main Entry File
---
Import the database driver and `cmd` in the main entry file.

*app/user/main.go*
```go
package main  
  
import (  
    _ "github.com/gogf/gf/contrib/drivers/mysql/v2" 

    "github.com/gogf/gf/v2/os/gctx"  
    
    "proxima/app/word/internal/cmd"
)  
  
func main() {  
    cmd.Main.Run(gctx.GetInitCtx())  
}
```

## Configuration File
---
*app/user/manifest/config/config.yaml*
```yaml
grpc:  
  name:             "word"
  address:          ":32002"
  
database:  
  default:  
    link:  "mysql:root:12345678@tcp(srv.com:3306)/word"  
    debug: true
```

## Starting the Service
---
Ensure all dependencies are properly installed, then run the word microservice.

```bash
$ cd app/word
build: .\main.go
go build -o .\main.exe  .\main.go
.\main.exe 
build running pid: 2416
2024-12-09 15:10:40.546 [DEBU] {18cc6c8aa5700f18bf2deb5e3439664a} set default registry using file registry as no custom registry set, path: C:\Users\half\AppData\Local\Temp\gsvc
2024-12-09 15:10:40.566 [DEBU] {18cc6c8aa5700f18bf2deb5e3439664a} service register: &{Head: Deployment: Namespace: Name:word Version: Endpoints:192.168.10.98:32002 Metadata:map[protocol:grpc]}
2024-12-09 15:10:40.567 [INFO] {18cc6c8aa5700f18bf2deb5e3439664a} pid[2416]: grpc server started listening on [:32002]
```

With this, we've completed the development of the second microservice for Proxima Notebook.

## Testing Results
---
```json
grpc 127.0.0.1:32002.words.v1.Words.Create
{
    "uid": 1,
    "word": "hello",
    "definition": "used as a greeting when you meet somebody."
}
{
    "id": 1
}

grpc 127.0.0.1:32002.words.v1.Words.Get
{
    "id": 1
}
{
    "words": {
        "Id": 1,
        "Uid": 1,
        "Word": "hello",
        "Definition": "used as a greeting when you meet somebody.",
        "ExampleSentence": "Hello, I am oldme!",
        "ChineseTranslation": "你好",
        "Pronunciation": "həˈləʊ",
        "CreatedAt": {
            "seconds": "1733407200",
            "nanos": 0
        },
        "UpdatedAt": {
            "seconds": "1733407200",
            "nanos": 0
        }
    }
}
