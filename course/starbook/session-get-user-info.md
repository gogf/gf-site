---
title: "3.3.获取用户信息"
url: "https://goframe.org/course/starbook/session-get-user-info"
markdown_url: "https://goframe.org/course/starbook/session-get-user-info.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "实战教程"
category: "实战教程 / starbook / 第三章-会话管理"
published: "2024-11-16"
updated: "2025-04-15"
description: "用户信息接口需要登录后才能访问，并通过中间件统一验证Token的有效性。GoFrame框架提供了灵活的中间件机制，支持请求前后操作。通过Auth中间件验证HTTP请求中的Token，在Logic中解析Token获取用户信息，并通过定义Api和Controller调用控制器进行接口注册，实现用户信息接口的访问控制和权限认证。"
keywords: ["GoFrame", "用户信息接口", "中间件", "权限认证", "Token验证", "HTTP处理", "请求控制", "API设计", "JWT解析", "接口开发"]
---

# 3.3.获取用户信息

用户信息是一个敏感的接口，它必须要保证用户登录之后才能访问。同样的，用户编辑单词库相关的接口也需要权限认证。我们不可能在每个需要认证的接口前都编写同样的代码用以权限认证。所以要编写一个**中间件/拦截器**来统一验证`Token`是否有效。

> 中间件/拦截器是处理 `HTTP` 请求和响应的函数或组件。它们通常用于在请求到达最终处理器之前或响应发送给客户端之前执行一些操作。

## Auth 中间件
---
`GoFrame` 提供了优雅的中间件请求控制方式， 该方式也是主流的 `WebServer` 提供的请求流程控制方式， 基于中间件设计可以为 `WebServer` 提供更灵活强大的插件机制。

*internal/logic/middleware/auth.go*
```go
package middleware

import (
    "net/http"

    "star/internal/consts"

    "github.com/gogf/gf/v2/net/ghttp"
    "github.com/golang-jwt/jwt/v5"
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

`r.Middleware.Next()` 这段代码是中间件的控制核心，放在函数的最后面表示它是一个**前置中间件**，代表请求前调用。放在最前面则是**后置中间件**，在请求后生效。

`r.Header.Get("Authorization")`从`HTTP Header`中获取`Authorization`字段，即获取前端传过来的`Token`。`jwt.Parse` 解析`Token`后再通过`token.Valid`验证是否有效，如果失效则返回 `HTTP StatusForbidden 403` 状态码，即权限不足，反之调用`r.Middleware.Next()`进入下一步。

编写好的中间件留用，等接口开发完成后统一注册到`cmd`中。接下来又是愉快的三板斧法则。

## 添加Api
---
*api/account/v1/account.go*
```go
package v1  
  
import (  
    "github.com/gogf/gf/v2/frame/g"  
)  
  
type InfoReq struct {  
    g.Meta `path:"account/info" method:"get" sm:"获取信息" tags:"用户"`  
}  
  
type InfoRes struct {  
    Username  string      `json:"username" dc:"用户名"`  
    Email     string      `json:"email" dc:"邮箱"`  
    CreatedAt *gtime.Time `json:"created" dc:"创建时间"`  
    UpdatedAt *gtime.Time `json:"update" dc:"更新时间"`  
}
```

`InfoRes`结构体定义了四个响应数据，其中`*gtime.Time`数据类型是`gtime`组件提供的框架时间类型。

## 编写Logic
---
*internal/logic/users/users_account.go*
```go
package users  
  
import (  
    "context"  
    "errors"
    "time"  
    
    "github.com/gogf/gf/v2/frame/g"
    "github.com/golang-jwt/jwt/v5"
    "star/internal/dao"    
    "star/internal/model/entity"    
    "star/utility"
)

...

func (u *Users) Info(ctx context.Context) (user *entity.Users, err error) {  
    tokenString := g.RequestFromCtx(ctx).Request.Header.Get("Authorization")  
    tokenClaims, _ := jwt.ParseWithClaims(tokenString, &jwtClaims{}, func(token *jwt.Token) (interface{}, error) {  
       return  []byte(consts.JwtKey), nil  
    })  
  
    if claims, ok := tokenClaims.Claims.(*jwtClaims); ok && tokenClaims.Valid {  
       err = dao.Users.Ctx(ctx).Where("id", claims.Id).Scan(&user)  
    }  
    return  
}
```

在`Logic`中不能直接获取`HTTP`对象，需要使用`g.RequestFromCtx(ctx).Request`从上下文中获取。获取`Token`后解析出用户`ID`，调用`Scan` 方法将查询结果赋值给`entity.Users`结构体。

`Scan`方法是一个非常强大的方法，它会根据给定的参数类型自动识别并转换，是数据查询操作中的常客。

## Controller调用Logic
---
同样将`logic`注册到控制器中。

*internal/controller/account/account_new.go*
```go
...
  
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

## 注册新的控制器
---
使用`group.Group`新增一个路由分组，并使用`group.Middleware`注册`Auth`中间件，凡是在本组下的控制器在访问前都需要经过认证。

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

## 接口测试
---
注意把`Authorization`换成自己的：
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
