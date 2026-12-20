---
title: "2.2 Business Logic"
url: "https://goframe.org/en/course/proxima-book/user-logic"
markdown_url: "https://goframe.org/en/course/proxima-book/user-logic.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Tutorials"
category: "Tutorials / proxima-book / 第二章-用户服务"
published: "2024-12-17"
updated: "2026-12-18"
description: "Detailed guide to implementing the business logic layer for the Proxima Notebook user microservice in GoFrame v2.10.6, covering Register, Login, and Info functions under app/user/internal/logic/account using the gtime package and generated entity.Users model with clean compilation, plus guidance on integrating the dao layer in production."
keywords: ["GoFrame", "GoFrame Framework", "Proxima-Book", "user service", "business logic", "internal/logic", "account", "Register", "Login", "Info", "entity.Users", "gtime", "microservices development", "layered architecture", "gRPC microservice", "implementation"]
---

# 2.2 Business Logic

## Implementing Business Logic
---
Just like monolithic services, microservice business logic is placed under `*/internal/logic`. Since you are already experienced developers, we will keep this implementation minimal and focus on the microservice flow.

*app/user/internal/logic/account/account.go*
```go
package account

import (
	"context"

	"github.com/gogf/gf/v2/os/gtime"

	"proxima/app/user/internal/model/entity"
)

func Register(ctx context.Context) (id int, err error) {
	return 1, nil
}

func Login(ctx context.Context) (token string, err error) {
	return "I am token", nil
}

// Info gets user info.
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
```

:::note Note
To keep the tutorial focused on microservice architecture, `Register`, `Login`, and `Info` return static mock values and intentionally omit importing `proxima/app/user/internal/dao` (avoiding Go's `imported and not used` compilation error). In a production service, import the `dao` package and use `dao.Users.Ctx(ctx)` to read from and write to the database.
:::
