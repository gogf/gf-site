---
title: "5.3.设置掌握程度"
url: "https://goframe.org/course/starbook/learn-word-set-level"
markdown_url: "https://goframe.org/course/starbook/learn-word-set-level.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "实战教程"
category: "实战教程 / starbook / 第五章-学习单词"
published: "2024-11-16"
updated: "2025-05-14"
description: "通过GoFrame框架实现设置单词掌握程度功能。使用PATCH方法修改ProficiencyLevel字段，引入参数验证确保等级在1到5之间。设计的API路由风格遵循资源层级关系，推荐使用words/{id}/level形式。通过数据库更新完成等级设置，提供接口测试示例以验证功能的正确性。"
keywords: ["GoFrame", "ProficiencyLevel", "PATCH方法", "API设计", "路由风格", "数据验证", "接口测试", "数据库更新", "Go语言", "等级设置"]
---

# 5.3.设置掌握程度

设置掌握程度的功能本质上是一种编辑，只改变`ProficiencyLevel`一个字段，所以这里使用`PATCH`方式比`PUT`更为合适。
## 添加Api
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

`words/{id}/level`和`words/level/{id}`这两种路由风格均可，但是前者更符合资源层级关系，推荐使用。

## 编写Logic
---
*internal/logic/words/words_learn.go*
```go
...

// SetLevel 设置单词熟练度  
func (w *Words) SetLevel(ctx context.Context, uid, id uint, level v1.ProficiencyLevel) error {  
    if level < 0 || level > 5 {  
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
}****
```

为了防止数据异常，我们要在入库前检测等级是否在`1-5`之间。

## Controller调用Logic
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
