---
title: "3.2 Login"
url: "https://goframe.org/en/course/starbook/session-login"
markdown_url: "https://goframe.org/en/course/starbook/session-login.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Tutorials"
category: "Tutorials / starbook / 第三章-会话管理"
published: "2024-11-24"
updated: "2026-12-18"
description: "Complete guide to implementing the StarBook login endpoint with GoFrame: validating username and password, querying the user via dao and comparing hashed passwords, signing a 6-hour HS256 JWT token using golang-jwt/jwt/v5 with jwtClaims and consts.JwtKey, invoking Logic from the Controller, and verifying the response with curl."
keywords: ["GoFrame", "GoFrame Framework", "Login API", "User Authentication", "JWT", "golang-jwt", "Generate Token", "jwtClaims", "Password Encryption", "User Request", "gerror", "Error Handling", "JwtKey", "Constants", "API Testing", "Logic Layer"]
---

# 3.2 Login

After receiving a username and password, the login endpoint compares them against the stored database record. If valid, it generates and returns a `Token`; otherwise, it returns an error message indicating an invalid username or password.

We follow the same three-step workflow: define `Api` to generate `Controller`, implement the core `Logic`, and invoke `Logic` from `Controller`.

## Add API
---
*api/users/v1/users.go*
```go
...

type LoginReq struct {
	g.Meta   `path:"users/login" method:"post" sm:"Login" tags:"User"`
	Username string `json:"username" v:"required|length:3,12"`
	Password string `json:"password" v:"required|length:6,16"`
}

type LoginRes struct {
	Token string `json:"token" dc:"Add Authorization: token to the header for authenticated endpoints"`
}
```

> Don't forget to run `gf gen ctrl`! You need to run it whenever you modify `Api` definitions; we will not repeat this reminder in subsequent sections.

## Write Logic
---
The key part of the login logic is generating the `Token`. First define a secret key constant `JwtKey` for signing:

*internal/consts/consts.go*
```go
package consts

const (
	JwtKey = "db03d23b03ec405793b38f10592a2f34"
)
```

Next, write the core logic: query the user by username with `Where`, hash the submitted password, compare it with the stored hash, and generate and return a signed `Token` if they match.

*internal/logic/users/users_account.go*
```go
package users

import (
	"context"
	"time"

	"github.com/gogf/gf/v2/errors/gerror"
	"github.com/golang-jwt/jwt/v5"

	"star/internal/consts"
	"star/internal/dao"
	"star/internal/model/entity"
)

type jwtClaims struct {
	Id       uint
	Username string
	jwt.RegisteredClaims
}

func (u *Users) Login(ctx context.Context, username, password string) (tokenString string, err error) {
	var user entity.Users
	err = dao.Users.Ctx(ctx).Where("username", username).Scan(&user)
	if err != nil {
		return "", gerror.New("invalid username or password")
	}

	if user.Id == 0 {
		return "", gerror.New("user does not exist")
	}

	// Hash the submitted password and compare with the stored hash
	if user.Password != u.encryptPassword(password) {
		return "", gerror.New("invalid username or password")
	}

	// Generate token
	uc := &jwtClaims{
		Id:       user.Id,
		Username: user.Username,
		RegisteredClaims: jwt.RegisteredClaims{
			ExpiresAt: jwt.NewNumericDate(time.Now().Add(6 * time.Hour)),
		},
	}
	token := jwt.NewWithClaims(jwt.SigningMethodHS256, uc)
	return token.SignedString([]byte(consts.JwtKey))
}
```

As shown above, we declare a struct `jwtClaims` to carry the token payload, storing `Id` and `Username` with a 6-hour expiration time. Finally, `SignedString` is called with `[]byte(consts.JwtKey)` to produce the signed token string.

## Controller Calls Logic
---
*internal/controller/users/users_v1_login.go*
```go
package users

import (
	"context"

	"star/api/users/v1"
)

func (c *ControllerV1) Login(ctx context.Context, req *v1.LoginReq) (res *v1.LoginRes, err error) {
	token, err := c.users.Login(ctx, req.Username, req.Password)
	if err != nil {
		return nil, err
	}
	return &v1.LoginRes{Token: token}, nil
}
```

## API Testing
---
```bash
$ curl -X POST http://127.0.0.1:8000/v1/users/login -H "Content-Type: application/json" -d "{\"username\":\"oldme\", \"password\":\"123456\"}"

{
    "code":0,
    "message":"",
    "data":{
        "token":"eyJhbGciOi...ZY_ATzOU"
    }
}
```
