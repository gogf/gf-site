---
title: "3.2.登录"
url: "https://goframe.org/course/starbook/session-login"
markdown_url: "https://goframe.org/course/starbook/session-login.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "实战教程"
category: "实战教程 / starbook / 第三章-会话管理"
published: "2024-11-16"
updated: "2026-12-18"
description: "详细讲解星辰英语本登录接口的完整实现：接收并校验用户名与密码，通过 dao 查询用户并比对加密后的密码，使用 golang-jwt/jwt/v5 结合自定义结构体 jwtClaims 与 consts.JwtKey 生成有效期 6 小时的 HS256 签名 Token，在 Controller 中调用 Logic 层方法并通过 curl 完成接口测试。"
keywords: ["GoFrame", "GoFrame框架", "登录接口", "用户认证", "JWT", "golang-jwt", "生成Token", "jwtClaims", "密码加密", "用户请求", "gerror", "错误处理", "JwtKey", "consts常量", "接口测试", "编写逻辑"]
---

# 3.2.登录

登录接口收到用户名和密码后，与数据库中的信息做比对，如果正确则生成 `Token` 返回，否则提示“用户名或密码错误”。

同样遵循三板斧开发原则：编写 `Api` 生成 `Controller`，编写核心逻辑 `Logic`，`Controller` 调起 `Logic`。

## 添加 Api
---
*api/users/v1/users.go*
```go
...

type LoginReq struct {
	g.Meta   `path:"users/login" method:"post" sm:"登录" tags:"用户"`
	Username string `json:"username" v:"required|length:3,12"`
	Password string `json:"password" v:"required|length:6,16"`
}

type LoginRes struct {
	Token string `json:"token" dc:"在需要鉴权的接口中header加入Authorization: token"`
}
```

> 别忘记执行 `gf gen ctrl` 哦！每次变更 `Api` 都需要执行它，后文不再重复提示。

## 编写 Logic
---
登录逻辑的难点在于生成 `Token`。准备好一个随机字符串 `JwtKey` 用作签名：

*internal/consts/consts.go*
```go
package consts

const (
	JwtKey = "db03d23b03ec405793b38f10592a2f34"
)
```

编写核心逻辑：先根据用户名进行 `Where` 查询，获取到数据后，将密码再次加密，如果和数据库中的密文一致则说明是合法用户，生成 `Token` 返回。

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
		return "", gerror.New("用户名或密码错误")
	}

	if user.Id == 0 {
		return "", gerror.New("用户不存在")
	}

	// 将密码加密后与数据库中的密码进行比对
	if user.Password != u.encryptPassword(password) {
		return "", gerror.New("用户名或密码错误")
	}

	// 生成 token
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

从上面的代码可以看到，我们需要声明一个结构体 `jwtClaims` 保存签名信息，这里保存了 `Id` 和 `Username` 并设置了 `Token` 有效期为 6 个小时。最后的声明对象还需要调用 `SignedString` 方法传入 `[]byte(consts.JwtKey)` 生成签名。

## Controller 调用 Logic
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

## 接口测试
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
