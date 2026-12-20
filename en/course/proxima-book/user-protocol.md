---
title: "2.3 Protocol Files"
url: "https://goframe.org/en/course/proxima-book/user-protocol"
markdown_url: "https://goframe.org/en/course/proxima-book/user-protocol.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Tutorials"
category: "Tutorials / proxima-book / 第二章-用户服务"
published: "2024-12-17"
updated: "2026-12-18"
description: "Introduces Protocol Buffers protocol file definitions in the user service, including protocol design for user registration, login, and query interfaces, along with gRPC service definition best practices."
keywords: ["GoFrame", "Protocol Buffers", "gRPC", "API definition", "microservices communication", "proto files", "user service protocol"]
---

# 2.3 Protocol Files

Protocol files refer to `*.proto` files. `proto` is the communication standard for `gRPC`, analogous to how `json` relates to `HTTP`. However, never mistake `proto` for `json`—there are clear differences between them: `proto` defines both "interface" information as well as request and response parameters, whereas `json` simply stores data.

`proto` files are stored uniformly under `manifest/protobuf`, and just like regular `HTTP` services, directory hierarchies are used to manage interface versions.

## User Registration
---
Create a directory named `account` to manage user account-related business logic.

*app/user/manifest/protobuf/account/v1/account.proto*
```go
syntax = "proto3";  
  
package account.v1;  
  
option go_package = "proxima/app/user/api/account/v1";  

service Account{  
  rpc UserRegister(UserRegisterReq) returns (UserRegisterRes) {}  
}  
  
message UserRegisterReq {  
  string username = 1; // v:required|min-length:2  
  string password = 2; // v:required|min-length:6  
  string email = 3; // v:required|email  
}  
  
message UserRegisterRes {  
  int32 id = 1;  
}
```

Here is a brief overview of the `proto` syntax:
- **syntax**: specifies the syntax version of the file;
- **package**: defines the service namespace, which can be thought of as a package name;
- **option**: sets compilation options; `go_package` specifies the package path for the generated `Go` code. *In `GoFrame`, the fixed format is `project_name + app + microservice_name + api + module_name + v1`*;
- **service**: defines remote invocation methods—typically `RPC`—specifying their request and response parameters;
- **message**: defines data structures, where `string` is the data type, `username` is the field name, and the incremental number after the equals sign is the field number. *The trailing comments provide framework-level parameter validation, used in the same way as regular `HTTP` interfaces.*

Our file defines the following:
- Uses the `proto3` syntax version;
- Defines the package name as `account.v1`;
- Sets the `Go` code generation package path option `go_package` to `proxima/app/user/api/account/v1`;
- Defines an `Account` service with one `RPC` method, `UserRegister`, which takes a `UserRegisterReq` message and returns a `UserRegisterRes` message;
- Defines a message type `UserRegisterReq` with three fields:
    - `username` (string type, field number 1)
    - `password` (string type, field number 2)
    - `email` (string type, field number 3)
- Defines a message type `UserRegisterRes` with one field:
    - `id` (integer type, field number 1)

## User Login/Query
---
Following the same pattern, let's define the user login and query interfaces. The complete file looks like this:

*app/user/manifest/protobuf/account/v1/account.proto*
```go
syntax = "proto3";  
  
package account.v1;  
  
option go_package = "proxima/app/user/api/account/v1";  
  
import "pbentity/users.proto";  
  
service Account{  
  rpc UserRegister(UserRegisterReq) returns (UserRegisterRes) {}  
  rpc UserLogin(UserLoginReq) returns (UserLoginRes) {}  
  rpc UserInfo(UserInfoReq) returns (UserInfoRes) {}  
}  
  
message UserRegisterReq {  
  string username = 1; // v:required|min-length:2  
  string password = 2; // v:required|min-length:6  
  string email = 3; // v:required|email  
}  
  
message UserRegisterRes {  
  int32 id = 1;  
}  
  
message UserLoginReq {  
  string username = 1; // v:required|min-length:2  
  string password = 2; // v:required|min-length:6  
}  
  
message UserLoginRes {  
  string token = 1;  
}  
  
message UserInfoReq {  
  string token = 1; // v:required  
}
  
message UserInfoRes {  
  pbentity.Users user = 1;  
}
```

Two new syntax elements are introduced here:
- `import "pbentity/users.proto";` imports another `proto` file—the one generated earlier by `gf gen pbentity`;
- `pbentity.Users user` references the imported data model, behaving almost identically to a `Go` struct.
