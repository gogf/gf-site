---
title: "2.2.业务逻辑"
url: "https://goframe.org/course/proxima-book/user-logic"
markdown_url: "https://goframe.org/course/proxima-book/user-logic.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "实战教程"
category: "实战教程 / proxima-book / 第二章-用户服务"
published: "2024-12-17"
updated: "2024-12-17"
description: "详细说明了用户服务中的业务逻辑实现，包括用户注册等核心功能的代码实现和最佳实践。"
keywords: ["GoFrame", "business logic", "user registration", "account management", "microservices logic", "user service implementation"]
---

# 2.2.业务逻辑

微服务的业务逻辑存放在`*/internal/logic`下，和单体业务一样。大家都是久经沙场的老将了，作者也不献丑，就简单做个样子。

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
