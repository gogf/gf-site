---
title: "3.3 Get User Information"
url: "https://goframe.org/en/course/starbook/session-get-user-info"
markdown_url: "https://goframe.org/en/course/starbook/session-get-user-info.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Tutorials"
category: "Tutorials / starbook / 第三章-会话管理"
published: "2024-11-24"
updated: "2026-12-18"
description: "Explains how to implement an authenticated user info endpoint in GoFrame: building a pre-request Auth middleware to validate JWT tokens from HTTP headers, defining an Account Info API with *gtime.Time fields, parsing claims in Logic using g.RequestFromCtx and consts.JwtKey, and binding the middleware to a protected route group."
keywords: ["GoFrame", "GoFrame Framework", "User Information API", "Middleware", "Auth Middleware", "Authentication", "Token Verification", "ghttp", "gtime", "RequestFromCtx", "HTTP Handling", "Request Control", "API Design", "JWT Parsing", "Route Group", "API Development"]
---

# 3.3 Get User Information

User information is a sensitive endpoint that must only be accessible after login. Similarly, endpoints for editing a user's vocabulary library also require authentication. Rather than duplicating authentication code before every protected handler, we build a **middleware/interceptor** to uniformly validate the `Token`.

> Middleware/interceptors are functions or components that intercept `HTTP` requests and responses, typically executing cross-cutting logic before the request reaches the final handler or before the response is sent back to the client.

## Auth Middleware
---
`GoFrame` provides an elegant middleware mechanism for request flow control, matching mainstream web server design and enabling a flexible, composable plugin architecture.

*internal/logic/middleware/auth.go*
```go
package middleware

import (
	"net/http"

	"github.com/gogf/gf/v2/net/ghttp"
	"github.com/golang-jwt/jwt/v5"

	"star/internal/consts"
)

func Auth(r *ghttp.Request) {
	var tokenString = r.Header.Get("Authorization")
	token, err := jwt.Parse(tokenString, func(token *jwt.Token) (interface{}, error) {
		return []byte(consts.JwtKey), nil
	})
	if err != nil || !token.Valid {
		r.Response.WriteStatus(http.StatusForbidden)
		r.Exit()
	}
	r.Middleware.Next()
}
```

`r.Middleware.Next()` is the core control point of middleware. Calling it at the end makes this a **pre-middleware** (executed before the handler), whereas calling it at the beginning makes it a **post-middleware** (executed after the handler).

`r.Header.Get("Authorization")` extracts the `Authorization` header (the `Token` sent by the client). After parsing the `Token` with `jwt.Parse`, we verify `token.Valid`. If invalid, we respond with `HTTP 403 Forbidden` and call `r.Exit()`; otherwise, we invoke `r.Middleware.Next()` to continue processing.

We will register this middleware in `cmd` once the endpoint is ready. Next, let's follow the three-step workflow again.

## Add API
---
*api/account/v1/account.go*
```go
package v1

import (
	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/os/gtime"
)

type InfoReq struct {
	g.Meta `path:"account/info" method:"get" sm:"Get Information" tags:"User"`
}

type InfoRes struct {
	Username  string      `json:"username" dc:"Username"`
	Email     string      `json:"email" dc:"Email"`
	CreatedAt *gtime.Time `json:"created" dc:"Creation Time"`
	UpdatedAt *gtime.Time `json:"update" dc:"Update Time"`
}
```

The `InfoRes` struct defines four response fields, where `*gtime.Time` is the framework time type provided by the `gtime` package.

## Write Logic
---
*internal/logic/users/users_account.go*
```go
package users

import (
	"context"
	"time"

	"github.com/gogf/gf/v2/errors/gerror"
	"github.com/gogf/gf/v2/frame/g"
	"github.com/golang-jwt/jwt/v5"

	"star/internal/consts"
	"star/internal/dao"
	"star/internal/model/entity"
)

...

func (u *Users) Info(ctx context.Context) (user *entity.Users, err error) {
	tokenString := g.RequestFromCtx(ctx).Request.Header.Get("Authorization")
	tokenClaims, err := jwt.ParseWithClaims(tokenString, &jwtClaims{}, func(token *jwt.Token) (interface{}, error) {
		return []byte(consts.JwtKey), nil
	})
	if err != nil {
		return nil, err
	}

	if claims, ok := tokenClaims.Claims.(*jwtClaims); ok && tokenClaims.Valid {
		err = dao.Users.Ctx(ctx).Where("id", claims.Id).Scan(&user)
	}
	return
}
```

Inside `Logic`, we do not receive the `HTTP` request directly; instead, we retrieve it from the context via `g.RequestFromCtx(ctx).Request`. After extracting the user `ID` from the `Token`, we call `Scan` to map the query result into `entity.Users`.

`Scan` is a powerful ORM method that automatically inspects the destination type and converts the query result accordingly.

## Controller Calls Logic
---
Register the `users` logic instance inside the `account` controller:

*internal/controller/account/account_new.go*
```go
package account

import (
	"star/api/account"
	"star/internal/logic/users"
)

type ControllerV1 struct {
	users *users.Users
}

func NewV1() account.IAccountV1 {
	return &ControllerV1{
		users: users.New(),
	}
}
```

*internal/controller/account/account_v1_info.go*
```go
package account

import (
	"context"

	"star/api/account/v1"
)

func (c *ControllerV1) Info(ctx context.Context, req *v1.InfoReq) (res *v1.InfoRes, err error) {
	user, err := c.users.Info(ctx)
	if err != nil {
		return nil, err
	}
	return &v1.InfoRes{
		Username:  user.Username,
		Email:     user.Email,
		CreatedAt: user.CreatedAt,
		UpdatedAt: user.UpdatedAt,
	}, nil
}
```

## Register the New Controller
---
Create a nested route group using `group.Group` and attach the `Auth` middleware with `group.Middleware`. Every controller bound inside this group requires authentication before access:

*internal/cmd/cmd.go*
```go
package cmd

import (
	"context"

	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/net/ghttp"
	"github.com/gogf/gf/v2/os/gcmd"

	"star/internal/controller/account"
	"star/internal/controller/users"
	"star/internal/logic/middleware"
)

var (
	Main = gcmd.Command{
		Name:  "main",
		Usage: "main",
		Brief: "start http server",
		Func: func(ctx context.Context, parser *gcmd.Parser) (err error) {
			s := g.Server()
			s.Group("/", func(group *ghttp.RouterGroup) {
				group.Middleware(ghttp.MiddlewareHandlerResponse)
				group.Group("/v1", func(group *ghttp.RouterGroup) {
					group.Bind(
						users.NewV1(),
					)
					group.Group("/", func(group *ghttp.RouterGroup) {
						group.Middleware(middleware.Auth)
						group.Bind(
							account.NewV1(),
						)
					})
				})
			})
			s.Run()
			return nil
		},
	}
)
```

## API Testing
---
Replace the `Authorization` token below with the one returned by your login request:

```bash
$ curl -H "Authorization: eyJhbGci...W6Ed_d3P77Mc" http://127.0.0.1:8000/v1/account/info

{
    "code":0,
    "message":"",
    "data":{
        "username":"oldme",
        "email":"tyyn1022@gmail.com",
        "created":"2024-11-08 17:02:16",
        "update":"2024-11-08 17:02:16"
    }
}
```
