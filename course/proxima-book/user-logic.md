---
title: "2.2.业务逻辑"
url: "https://goframe.org/course/proxima-book/user-logic"
markdown_url: "https://goframe.org/course/proxima-book/user-logic.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "实战教程"
category: "实战教程 / proxima-book / 第二章-用户服务"
published: "2024-12-17"
updated: "2026-12-18"
description: "详细介绍比邻英语本用户微服务中业务逻辑层的规范设计与具体实现方法，说明如何在 app/user/internal/logic/account 目录下组织并编写用户注册 Register、用户登录 Login 以及用户信息查询 Info 等核心业务函数，结合 GoFrame v2.10.6 的 gtime 时间管理组件与代码生成的 entity.Users 数据实体模型构造无冗余导入且可干净编译的示例代码，同时补充实际生产项目中接入 dao 数据访问层完成数据库读写操作的实践建议。"
keywords: ["GoFrame", "GoFrame框架", "Proxima-Book", "用户服务", "业务逻辑", "internal/logic", "account", "Register", "Login", "Info", "entity.Users", "gtime", "微服务开发", "分层架构", "gRPC微服务", "代码实现"]
---

# 2.2.业务逻辑

## 编写业务逻辑
---
微服务的业务逻辑存放在 `*/internal/logic` 下，和单体业务一样。大家都是久经沙场的老将了，作者也不献丑，就简单做个样子。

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

// Info 获取用户信息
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

:::note 说明
为了聚焦微服务开发主线，上述 `Register`、`Login` 与 `Info` 函数直接返回静态模拟数据，因此未导入 `proxima/app/user/internal/dao`（避免 `Go` 编译器报 `imported and not used` 编译错误）。在实际生产项目中，可导入该 `dao` 包并通过 `dao.Users.Ctx(ctx)` 完成数据库的读写操作。
:::
