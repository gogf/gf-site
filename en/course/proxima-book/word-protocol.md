---
title: "3.3 Protocol Files"
url: "https://goframe.org/en/course/proxima-book/word-protocol"
markdown_url: "https://goframe.org/en/course/proxima-book/word-protocol.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Tutorials"
category: "Tutorials / proxima-book / 第三章-单词服务"
published: "2024-12-17"
updated: "2024-12-17"
description: "This section covers the Protocol Buffers protocol file definitions for the Word Service, including the design and implementation of interfaces for creating and retrieving words."
keywords: ["GoFrame", "Protocol Buffers", "gRPC", "API definition", "word service protocol", "microservices communication"]
---

# 3.3 Protocol Files

For simplicity, we'll focus on the basic `Create` and `Get` operations as examples, omitting update and delete operations.

*app/word/manifest/protobuf/words/v1/words.proto*
```go
syntax = "proto3";  
  
package words.v1;  
  
option go_package = "proxima/app/word/api/words/v1";  
  
import "pbentity/words.proto";  
  
service Words{  
  rpc Create(CreateReq) returns (CreateRes) {}  
  rpc Get(GetReq) returns (GetRes) {}  
}  
  
message CreateReq {  
  uint32 uid = 1; // v:required  
  string word = 2; // v:required  
  string definition = 3; // v:required  
}  
  
message CreateRes {  
  uint32 id = 1;  
}  
  
message GetReq {  
  uint32 id = 1; // v:required  
}  
  
message GetRes {  
  pbentity.Words words = 1;  
}
