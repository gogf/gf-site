---
title: "Step5 - Implement API Logic"
url: "https://goframe.org/en/quick/scaffold-api-implements"
markdown_url: "https://goframe.org/en/quick/scaffold-api-implements.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Project Scaffold"
category: "Project Scaffold / 接口开发"
published: "2024-11-24"
updated: "2026-12-18"
description: "Implement CRUD business logic cleanly with GoFrame DAO and ORM components. Building on the scaffold-generated API and controller skeletons, this step walks through Create, Delete, Update, GetOne, and GetList handlers, showing how struct v tags automate request validation and how do models and Scan streamline database operations."
keywords: ["GoFrame", "GoFrame framework", "CRUD logic", "API implementation", "Controller", "DAO", "DO model", "parameter validation", "InsertAndGetId", "WherePri", "Scan", "update API", "delete API", "query API", "ORM component"]
---

# Step5 - Implement API Logic

As you can see, the project scaffold has already generated all the boilerplate unrelated to business logic, letting us focus purely on implementing the `CRUD` operations.

## `Create`

### Implementation of Creation Logic

```go title="internal/controller/user/user_v1_create.go"
package user

import (
	"context"

	"demo/api/user/v1"
	"demo/internal/dao"
	"demo/internal/model/do"
)

func (c *ControllerV1) Create(ctx context.Context, req *v1.CreateReq) (res *v1.CreateRes, err error) {
	insertId, err := dao.User.Ctx(ctx).Data(do.User{
		Name:   req.Name,
		Status: v1.StatusOK,
		Age:    req.Age,
	}).InsertAndGetId()
	if err != nil {
		return nil, err
	}
	res = &v1.CreateRes{
		Id: insertId,
	}
	return
}
```

In the `Create` handler:

- We interact with the `user` table via `dao.User`.
- Every `dao` operation requires a `context.Context`, so `Ctx(ctx)` creates a `gdb.Model` bound to the current request context for operating on the target table.
- We pass the data to insert via `Data` using the `do.User` transformation model. A `do` struct automatically filters out `nil` fields and converts values to the corresponding column types under the hood. In most cases, `do` models are the recommended way to pass write/update payloads and query conditions.
- `InsertAndGetId` inserts the record into the database and returns the newly generated primary key `id`.

### Parameter Validation Implementation

Wait—why is there no manual validation code here? Because the validation rules are already declared on the `CreateReq` request struct via the `v` tag introduced earlier. Let's review `CreateReq`:

```go title="api/user/v1/user.go"
type CreateReq struct {
	g.Meta `path:"/user" method:"post" tags:"User" summary:"Create user"`
	Name   string `v:"required|length:3,10" dc:"user name"`
	Age    uint   `v:"required|between:18,200" dc:"user age"`
}
type CreateRes struct {
	Id int64 `json:"id" dc:"user id"`
}
```

The `required`, `length`, and `between` validation rules are automatically executed by `GoFrame`'s `HTTP Server` before invoking the `Create` handler. If validation fails, an error response is returned immediately without entering the controller method. This mechanism greatly simplifies development so you can stay focused on core business logic.

:::info
If you need additional custom business validations (such as checking whether a username already exists), implement them inside your handler or service logic as needed.
:::

## `Delete`

```go title="internal/controller/user/user_v1_delete.go"
package user

import (
	"context"

	"demo/api/user/v1"
	"demo/internal/dao"
)

func (c *ControllerV1) Delete(ctx context.Context, req *v1.DeleteReq) (res *v1.DeleteRes, err error) {
	_, err = dao.User.Ctx(ctx).WherePri(req.Id).Delete()
	return
}
```

Deletion is very concise: `WherePri` automatically uses `req.Id` as the primary key `WHERE` condition.

## `Update`

```go title="internal/controller/user/user_v1_update.go"
package user

import (
	"context"

	"demo/api/user/v1"
	"demo/internal/dao"
	"demo/internal/model/do"
)

func (c *ControllerV1) Update(ctx context.Context, req *v1.UpdateReq) (res *v1.UpdateRes, err error) {
	_, err = dao.User.Ctx(ctx).Data(do.User{
		Name:   req.Name,
		Status: req.Status,
		Age:    req.Age,
	}).WherePri(req.Id).Update()
	return
}
```

The update handler is equally clean: alongside `WherePri`, passing `do.User` to `Data` updates only the non-`nil` fields provided in the request.

## `GetOne`

```go title="internal/controller/user/user_v1_get_one.go"
package user

import (
	"context"

	"demo/api/user/v1"
	"demo/internal/dao"
)

func (c *ControllerV1) GetOne(ctx context.Context, req *v1.GetOneReq) (res *v1.GetOneRes, err error) {
	res = &v1.GetOneRes{}
	err = dao.User.Ctx(ctx).WherePri(req.Id).Scan(&res.User)
	return
}
```

Here we use `Scan` to map a single database record onto `&res.User`. Note that `res.User` starts as an uninitialized `nil` pointer: if a matching row is found, `Scan` allocates and populates it; if no row matches, `Scan` leaves it as `nil`.

## `GetList`

```go title="internal/controller/user/user_v1_get_list.go"
package user

import (
	"context"

	"demo/api/user/v1"
	"demo/internal/dao"
	"demo/internal/model/do"
)

func (c *ControllerV1) GetList(ctx context.Context, req *v1.GetListReq) (res *v1.GetListRes, err error) {
	res = &v1.GetListRes{}
	err = dao.User.Ctx(ctx).Where(do.User{
		Age:    req.Age,
		Status: req.Status,
	}).Scan(&res.List)
	return
}
```

List queries also use `Scan`. Just like single-record queries, `&res.List` is only initialized and populated when matching rows are returned.

## Learning Summary

Sample source code for this chapter: [https://github.com/gogf/quick-demo/tree/main/internal/controller/user](https://github.com/gogf/quick-demo/tree/main/internal/controller/user)

With `GoFrame`'s `ORM` component, implementing the entire `CRUD` suite takes only a few lines of business logic per endpoint 😼.

This productivity comes not only from the CLI-generated `dao` and `controller` scaffolding, but also from the mature design and extensive testing behind `GoFrame`'s database `ORM`.

Now that the API logic is complete, let's move on to database driver registration, configuration, and route binding in the next step.
