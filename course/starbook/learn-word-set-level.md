---
title: "5.3.设置掌握程度"
url: "https://goframe.org/course/starbook/learn-word-set-level"
markdown_url: "https://goframe.org/course/starbook/learn-word-set-level.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "实战教程"
category: "实战教程 / starbook / 第五章-学习单词"
published: "2024-11-16"
updated: "2026-12-18"
description: "通过 GoFrame 框架实现设置单词掌握程度接口：采用符合局部更新语义的 PATCH 方法与 words/{id}/level 路由风格，在 Api 层使用 between:1,5 校验等级范围，在 Logic 层严格校验熟练度值处于 1-5 之间并调用 ORM Update 更新字段，最后通过 Controller 绑定与 curl 请求验证功能。"
keywords: ["GoFrame", "GoFrame框架", "ProficiencyLevel", "PATCH方法", "RESTful", "API设计", "路由风格", "数据验证", "between规则", "gerror", "ORM更新", "接口测试", "数据库更新", "Go语言", "等级设置", "单词学习"]
---

# 5.3.设置掌握程度

设置掌握程度的功能本质上是一种局部编辑，只改变 `ProficiencyLevel` 一个字段，所以这里使用 `PATCH` 方式比 `PUT` 更为合适。

## 添加 Api
---
*api/words/v1/words_learn.go*
```go
...

type SetLevelReq struct {
	g.Meta `path:"words/{id}/level" method:"patch"`
	Id     uint             `json:"id" v:"required"`
	Level  ProficiencyLevel `json:"level" v:"required|between:1,5"`
}

type SetLevelRes struct {
}
```

`words/{id}/level` 和 `words/level/{id}` 这两种路由风格均可，但是前者更符合资源层级关系，推荐使用。

## 编写 Logic
---
*internal/logic/words/words_learn.go*
```go
package words

import (
	"context"

	"github.com/gogf/gf/v2/errors/gerror"

	"star/api/words/v1"
	"star/internal/dao"
	"star/internal/model/entity"
)

...

// SetLevel 设置单词熟练度
func (w *Words) SetLevel(ctx context.Context, uid, id uint, level v1.ProficiencyLevel) error {
	if level < 1 || level > 5 {
		return gerror.New("熟练度值不合法")
	}

	var (
		cls = dao.Words.Columns()
		orm = dao.Words.Ctx(ctx)
	)
	if uid > 0 {
		orm = orm.Where(cls.Uid, uid)
	}

	_, err := orm.Data(cls.ProficiencyLevel, level).Where(cls.Id, id).Update()
	return err
}
```

为了防止数据异常，我们要在入库前检测等级是否在 `1-5` 之间（与枚举 `ProficiencyLevel1` ~ `ProficiencyLevel5` 保持一致）。

## Controller 调用 Logic
---
*internal/controller/words/words_v1_set_level.go*
```go
package words

import (
	"context"

	"star/api/words/v1"
)

func (c *ControllerV1) SetLevel(ctx context.Context, req *v1.SetLevelReq) (res *v1.SetLevelRes, err error) {
	uid, err := c.users.GetUid(ctx)
	if err != nil {
		return nil, err
	}

	err = c.words.SetLevel(ctx, uid, req.Id, req.Level)
	return nil, err
}
```

## 接口测试
---
```bash
$ curl -X PATCH http://127.0.0.1:8000/v1/words/1/level \
     -H "Authorization: eyJhbGci...5U" \
     -H "Content-Type: application/json" \
     -d '{
           "level": 5
         }'

{
    "code": 0,
    "message": "",
    "data": null
}
```
