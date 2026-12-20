---
title: "Step5 - 完成接口逻辑实现"
url: "https://goframe.org/quick/scaffold-api-implements"
markdown_url: "https://goframe.org/quick/scaffold-api-implements.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "项目脚手架"
category: "项目脚手架 / 接口开发"
published: "2024-11-15"
updated: "2026-12-18"
description: "介绍如何使用 GoFrame 框架的 DAO 与 ORM 组件快速完成 CRUD 接口的业务逻辑实现。通过脚手架预先生成的接口与控制器骨架，开发者只需聚焦核心逻辑，涵盖创建、删除、更新、单条查询与列表查询接口的实现细节，以及基于请求结构体 v 标签的自动参数校验与 Scan 智能映射机制。"
keywords: ["GoFrame", "GoFrame框架", "CRUD逻辑", "接口实现", "Controller", "DAO", "DO模型", "参数校验", "InsertAndGetId", "WherePri", "Scan", "更新接口", "删除接口", "查询接口", "ORM组件"]
---

# Step5 - 完成接口逻辑实现

可以看到，通过项目脚手架工具，很多与项目业务逻辑无关的代码都已经预先生成好，我们只需要关注业务逻辑实现即可。接下来我们看看如何实现 `CRUD` 具体逻辑。

## 创建接口

### 创建逻辑实现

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

在 `Create` 实现方法中：

- 我们通过 `dao.User` 操作 `user` 数据表。
- 每个 `dao` 操作都需要传递 `ctx` 参数，因此通过 `Ctx(ctx)` 方法创建一个 `gdb.Model` 对象，该对象是框架的模型对象，用于操作特定的数据表。
- 通过 `Data` 传递需要写入数据表的数据，这里使用 `do` 转换模型对象传入字段值。`do` 转换模型会自动过滤 `nil` 值字段，并在底层自动转换为对应的数据表字段类型。在绝大多数场景下，我们都使用 `do` 转换模型向数据库操作对象传递写入/更新参数和查询条件。
- 通过 `InsertAndGetId` 方法将 `Data` 中的数据写入数据库，并返回新创建记录的主键 `id`。

### 参数校验实现

等等，大家可能会问，为什么这里没有参数校验逻辑呢？因为校验规则都已经声明在请求参数对象 `CreateReq` 上了。还记得前面介绍的 `v` 标签吗？我们再回顾一下这个请求参数对象：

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

这里的 `required`、`length`、`between` 校验规则在调用路由函数 `Create` 之前就已经由 `GoFrame` 框架的 `Server` 自动执行了。如果请求参数校验失败，框架会立即返回校验错误，不会进入路由处理函数。`GoFrame` 的这一机制极大简化了开发流程，开发者在路由函数中只需专注业务逻辑实现即可。

:::info
当然，如果存在额外的、定制化的业务规则校验（如检查用户名是否已存在），仍需在业务逻辑函数中自行实现。
:::

## 删除接口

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

删除逻辑非常简洁，这里使用 `WherePri` 方法，该方法会自动将给定的 `req.Id` 作为表的主键字段生成 `Where` 条件。

## 更新接口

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

更新接口同样简洁，除了已经介绍过的 `WherePri` 方法外，通过 `Data` 传入 `do.User` 对象即可按非 `nil` 字段完成局部更新。

## 查询接口（单个）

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

单条数据查询接口中使用了 `Scan` 方法，它可以将查询到的单条数据表记录智能映射到结构体对象上。需要注意这里的 `&res.User` 中的 `User` 指针字段初始值为 `nil`：如果查询到了数据，`Scan` 方法会自动为其初始化并赋值；如果未查询到数据，则 `Scan` 不会做任何初始化，其值仍保持为 `nil`。

## 查询接口（列表）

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

列表查询同样使用 `Scan` 方法。与单条查询一致，只有当查询到匹配记录时，它才会初始化 `&res.List` 并填充数据。

## 学习小结

本章节的示例源码：[https://github.com/gogf/quick-demo/tree/main/internal/controller/user](https://github.com/gogf/quick-demo/tree/main/internal/controller/user)

可以看到，使用 `GoFrame` 数据库 `ORM` 组件可以非常快速、高效地完成接口开发工作。整套 `CRUD` 接口实现下来，每个方法仅需短短几行代码😼。

开发效率的提升不仅归功于脚手架工具自动生成的 `dao` 和 `controller` 代码，更得益于 `GoFrame` 强大的数据库 `ORM` 组件——看似简洁优雅的链式调用背后，凝聚了精细的架构设计、严格的单元测试以及持续多年的功能迭代。

接口逻辑开发完成后，下一步我们将进行数据库驱动引入、配置文件调整和路由注册，同样非常简单，一起看看吧。
