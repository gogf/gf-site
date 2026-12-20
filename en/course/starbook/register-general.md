---
title: "2.3 Registration API"
url: "https://goframe.org/en/course/starbook/register-general"
markdown_url: "https://goframe.org/en/course/starbook/register-general.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Tutorials"
category: "Tutorials / starbook / 第二章-用户注册"
published: "2024-11-24"
updated: "2026-12-18"
description: "Step-by-step guide to building the user registration API with the GoFrame framework: defining Api request and response structs, generating controllers with gf gen ctrl, implementing the Logic layer, invoking Logic from the Controller, registering grouped routes in cmd, and running and testing the endpoint with curl and SQL."
keywords: ["GoFrame", "GoFrame Framework", "User Registration API", "Data Model", "API Development", "gf gen ctrl", "Business Logic Layer", "Logic Layer", "Controller Layer", "HTTP Request", "Code Generation", "Controller Registration", "Group Routing", "DAO", "Database Interaction", "Project Execution"]
---

# 2.3 Registration API

After preparing the data model, we can apply our "three-step" workflow to develop the user registration API.

## Add API
---
*api/users/v1/users.go*
```go
package v1

import "github.com/gogf/gf/v2/frame/g"

type RegisterReq struct {
	g.Meta   `path:"users/register" method:"post"`
	Username string `json:"username"`
	Password string `json:"password"`
	Email    string `json:"email"`
}

type RegisterRes struct {
}
```

For easier API maintenance, a version prefix is usually placed in the route path. `GoFrame` recommends managing API versions with multi-level directories; here, the version is `v1`.

`RegisterReq` and `RegisterRes` define the `HTTP` request and response structs respectively. `g.Meta` is embedded in the request struct to declare general endpoint metadata via `Go` struct tags. This code declares a user registration endpoint at `/users/register` using the `POST` method, with three request fields: `Username`, `Password`, and `Email`.

Run the following command to generate the `Controller` corresponding to the `Api`:

```bash
$ gf gen ctrl
generated: D:\project\star\api\users\users.go
generated: internal\controller\users\users.go
generated: internal\controller\users\users_new.go
generated: internal\controller\users\users_v1_register.go
done!
```

Among the four generated files, we mainly focus on `users_v1_register.go`, which receives `HTTP` requests and calls `Logic` to execute the business workflow.

> If you have installed the [GoFrame Helper](https://plugins.jetbrains.com/plugin/23324-goframe-helper) plugin, `gf gen ctrl` runs automatically. You can also configure the official automatic generation mode: [Tutorial Configuration](https://goframe.org/en/docs/cli/gen-ctrl#automatic-mode-recommended).

## Write Logic
---
`Logic` is the business logic layer under `internal/logic`, called by the `Controller` to implement concrete business rules.

Define a `Users` struct and a `New` constructor function to instantiate it:

*internal/logic/users/users.go*
```go
package users

type Users struct {
}

func New() *Users {
	return &Users{}
}
```

Write the registration method:

*internal/logic/users/users_register.go*
```go
package users

import (
	"context"

	"star/internal/dao"
	"star/internal/model/do"
)

func (u *Users) Register(ctx context.Context, username, password, email string) error {
	_, err := dao.Users.Ctx(ctx).Data(do.Users{
		Username: username,
		Password: password,
		Email:    email,
	}).Insert()
	if err != nil {
		return err
	}
	return nil
}
```

`dao.Users` is the generated Data Access Object used to interact with the database. `do.Users` is the generated Domain Object model used for writing data into the database, while `entity.Users` is the corresponding entity model used for reading data out.

## Controller Calls Logic
---
The `Controller` layer receives the `Req` request object and calls one or more `Logic` methods to complete the business operation (simple coordination logic can also live in `Controller`). Results are wrapped in the agreed `Res` struct and returned. Here, `RegisterRes` is empty, so returning `nil` is sufficient.

Encapsulate the `Users` logic instance inside the controller for convenient reuse:

*internal/controller/users/users_new.go*
```go
package users

import (
	"star/api/users"
	userLogic "star/internal/logic/users"
)

type ControllerV1 struct {
	users *userLogic.Users
}

func NewV1() users.IUsersV1 {
	return &ControllerV1{
		users: userLogic.New(),
	}
}
```

*internal/controller/users/users_v1_register.go*
```go
package users

import (
	"context"

	"star/api/users/v1"
)

func (c *ControllerV1) Register(ctx context.Context, req *v1.RegisterReq) (res *v1.RegisterRes, err error) {
	err = c.users.Register(ctx, req.Username, req.Password, req.Email)
	return nil, err
}
```

## Register the Controller
---
All controllers must be registered in `cmd` to take effect. The `cmd` layer bootstraps the application, initializing logic, binding route controllers, starting the `server` listener, and blocking until the server shuts down.

*internal/cmd/cmd.go*
```go
package cmd

import (
	"context"

	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/net/ghttp"
	"github.com/gogf/gf/v2/os/gcmd"

	"star/internal/controller/users"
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
				})
			})
			s.Run()
			return nil
		},
	}
)
```

`group.Group` is the grouped route registration style recommended by `GoFrame`. Adding the `/v1` prefix mirrors the `api` directory structure and simplifies API version management.

## Run the Project
---
```bash
$ gf run main.go
build: .\main.go
go build -o .\main.exe  .\main.go
.\main.exe 
build running pid: 8648
2024-11-08 10:36:48.013 [INFO] pid[8648]: http server started listening on [:8000]
2024-11-08 10:36:48.013 [INFO] {e05c16b565dd0518360ebe639e1c623d} swagger ui is serving at address: http://127.0.0.1:8000/swagger/
2024-11-08 10:36:48.014 [INFO] {e05c16b565dd0518360ebe639e1c623d} openapi specification is serving at address: http://127.0.0.1:8000/api.json

  ADDRESS | METHOD |       ROUTE        |                         HANDLER                         |           MIDDLEWARE
----------|--------|--------------------|---------------------------------------------------------|----------------------------------
  :8000   | ALL    | /api.json          | github.com/gogf/gf/v2/net/ghttp.(*Server).openapiSpec   |
----------|--------|--------------------|---------------------------------------------------------|----------------------------------
  :8000   | ALL    | /swagger/*         | github.com/gogf/gf/v2/net/ghttp.(*Server).swaggerUI     | HOOK_BEFORE_SERVE
----------|--------|--------------------|---------------------------------------------------------|----------------------------------
  :8000   | POST   | /v1/users/register | star/internal/controller/users.(*ControllerV1).Register | ghttp.MiddlewareHandlerResponse
----------|--------|--------------------|---------------------------------------------------------|----------------------------------
```

Three routes are printed on startup. `/swagger` and `/api.json` are the API documentation routes automatically generated by the framework, which we will explain in detail in [2.5 API Documentation](https://goframe.org/en/course/starbook/register-api-doc). The other route, `/v1/users/register`, is the user registration endpoint we just built. Send a `POST` request to test it:

```bash
$ curl -X POST http://127.0.0.1:8000/v1/users/register -H "Content-Type: application/json" -d "{\"username\":\"oldme\", \"password\":\"123456\", \"email\":\"tyyn1022@gmail.com\"}"

{
    "code":0,
    "message":"",
    "data":null
}
```

A `code` of `0` indicates success. Query the database to verify that the record was inserted:

```sql
SELECT * FROM users;
```

| ID  | Username | Password | Email              | Created_At          | Updated_At          |
| --- | -------- | -------- | ------------------ | ------------------- | ------------------- |
| 1   | oldme    | 123456   | tyyn1022@gmail.com | 2024-11-08 10:36:48 | 2024-11-08 10:36:48 |

`Created_At` and `Updated_At` are convention fields automatically maintained by the `ORM`, recording the creation and last modification timestamps respectively.
