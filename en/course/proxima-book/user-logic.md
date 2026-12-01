---
title: "2.2 Business Logic"
url: "https://goframe.org/en/course/proxima-book/user-logic"
markdown_url: "https://goframe.org/en/course/proxima-book/user-logic.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Tutorials"
category: "Tutorials / proxima-book / 第二章-用户服务"
published: "2024-12-17"
updated: "2024-12-17"
description: "Detailed explanation of business logic implementation in the user service, including core functionality code implementation and best practices for user registration and management."
keywords: ["GoFrame", "business logic", "user registration", "account management", "microservices logic", "user service implementation"]
---

# 2.2 Business Logic

Like monolithic services, microservice business logic is stored in the `*/internal/logic` directory. As we're all experienced developers, I'll keep this simple and provide a basic example.

*app/user/internal/logic/account/account.go*
```go
package account  
  
import (  
    "context"  
  
    "github.com/gogf/gf/v2/os/gtime"
    "proxima/app/user/internal/dao"
    "proxima/app/user/internal/model/entity"
)  
  
func Register(ctx context.Context) (id int, err error) {  
    return 1, nil  
}  
  
func Login(ctx context.Context) (token string, err error) {  
    return "I am token", nil
}  
  
// Info get user info
func Info(ctx context.Context, token string) (user *entity.Users, err error) {  
    return &entity.Users{  
       Id:        1,  
       Username:  "oldme",  
       Password:  "123456",  
       Email:     "tyyn1022@gmail.com",  
       CreatedAt: gtime.New("2024-12-05 22:00:00"),  
       UpdatedAt: gtime.New("2024-12-05 22:00:00"),  
    }, nil  
}
