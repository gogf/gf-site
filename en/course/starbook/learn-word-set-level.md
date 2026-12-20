---
title: "5.3 Set Proficiency Level"
url: "https://goframe.org/en/course/starbook/learn-word-set-level"
markdown_url: "https://goframe.org/en/course/starbook/learn-word-set-level.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Tutorials"
category: "Tutorials / starbook / 第五章-学习单词"
published: "2024-11-24"
updated: "2026-12-18"
description: "Implements the word proficiency level update endpoint in GoFrame using the PATCH method and hierarchical words/{id}/level route style. Validates the level with between:1,5 in the Api layer, enforces the 1-5 boundary in Logic before calling ORM Update, binds the Controller, and verifies the endpoint with curl."
keywords: ["GoFrame", "GoFrame Framework", "ProficiencyLevel", "PATCH Method", "RESTful", "API Design", "Route Style", "Parameter Validation", "between Rule", "gerror", "ORM Update", "API Testing", "Database Update", "Go Language", "Level Setting", "Word Learning"]
---

# 5.3 Set Proficiency Level

Updating a word's proficiency level is essentially a partial update that modifies only the `ProficiencyLevel` field, so using the `PATCH` method is more appropriate than `PUT`.

## Add API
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

Both `words/{id}/level` and `words/level/{id}` are valid route styles, but the former better reflects the resource hierarchy and is recommended.

## Write Logic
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

// SetLevel updates the word's proficiency level
func (w *Words) SetLevel(ctx context.Context, uid, id uint, level v1.ProficiencyLevel) error {
	if level < 1 || level > 5 {
		return gerror.New("invalid proficiency level value")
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

To prevent invalid data from entering the database, we verify in the `Logic` layer that `level` is strictly within `1-5` (consistent with `ProficiencyLevel1` through `ProficiencyLevel5`).

## Controller Calls Logic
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

## API Testing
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
