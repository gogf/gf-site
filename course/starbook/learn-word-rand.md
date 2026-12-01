---
title: "5.2.随机获取若干单词"
url: "https://goframe.org/course/starbook/learn-word-rand"
markdown_url: "https://goframe.org/course/starbook/learn-word-rand.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "实战教程"
category: "实战教程 / starbook / 第五章-学习单词"
published: "2024-11-16"
updated: "2025-01-02"
description: "使用GoFrame框架设计随机获取单词接口。提供路径words/rand的API，支持在1到300之间限制获取单词个数。使用OrderRandom实现随机查询，Limit限制查询返回数量。控制器调用逻辑处理查询结果，并进行接口测试以验证功能。"
keywords: ["GoFrame", "API", "随机单词", "单词查询", "GoFrame框架", "分页列表", "接口设计", "编程逻辑", "接口测试", "单词列表"]
---

# 5.2.随机获取若干单词

随机获取若干单词与获取单词分页列表大同小异：
- 没有分页查询，转而使用随机查询；
- 没有模糊查询；
- 返回的数据基本一致。
## 添加Api
---
*api/words/v1/words_learn.go*
```go
package v1  
  
import (  
    "github.com/gogf/gf/v2/frame/g"  
)  
  
type RandListReq struct {  
    g.Meta `path:"words/rand" method:"get" sm:"随机获取单词列表" tags:"单词"`  
    Limit  uint `json:"limit" v:"between:1,300" dc:"限制个数，默认50"`  
}  
  
type RandListRes struct {  
    List []List `json:"list"`  
}
```

`RandListReq`提供`Limit`字段，表示想要获取的个数，范围在`1-300`。`RandListRes`使用与单词分页列表一样的数据结构，但是少了`Total`字段。

> `words/rand`是一种精确匹配，它的优先级要高于单词详情接口：`words/{id}`。

## 编写Logic
---
*internal/logic/words/words_learn.go*
```go
package words  
  
import (  
    "context"  
  
    "github.com/gogf/gf/v2/errors/gerror"
    "star/internal/dao"
    "star/internal/model"
    "star/internal/model/entity"
)  
  
func (w *Words) Rand(ctx context.Context, uid, limit uint) ([]entity.Words, error) {  
    if limit <= 0 {  
        limit = 50  
    }  
    var (  
        err  error  
        cls  = dao.Words.Columns()  
        orm  = dao.Words.Ctx(ctx)  
        list = make([]entity.Words, limit)  
    )  
    if uid > 0 {  
        orm = orm.Where(cls.Uid, uid)  
    }  
    err = orm.Limit(int(limit)).OrderRandom().Scan(&list)  
    return list, err  
}
```

`OrderRandom`是`GoFrame ORM`提供的随机查询方法，`Limit`方法用于限制查询个数

## Controller调用Logic
---
*internal/controller/words/words_v1_rand_list.go*
```go
package words  
  
import (  
    "context"  
  
    "star/api/words/v1"
)  
  
func (c *ControllerV1) RandList(ctx context.Context, req *v1.RandListReq) (res *v1.RandListRes, err error) {  
    uid, err := c.users.GetUid(ctx)  
    if err != nil {  
        return nil, err  
    }  
  
    wordList, err := c.words.Rand(ctx, uid, req.Limit)  
    if err != nil {  
        return nil, err  
    }  
  
    var list []v1.List  
    for _, v := range wordList {  
        list = append(list, v1.List{  
            Id:               v.Id,  
            Word:             v.Word,  
            Definition:       v.Definition,  
            ProficiencyLevel: v1.ProficiencyLevel(v.ProficiencyLevel),  
        })  
    }  
  
    return &v1.RandListRes{  
        List: list,  
    }, nil  
}
```

## 接口测试
---
准备一些测试数据并测试，这里为了节省篇幅就不再详细介绍了。
```bash
$ curl -X GET http://127.0.0.1:8000/v1/words/rand \
     -H "Authorization: eyJhbGci...5U" \
     -H "Content-Type: application/json" \

{
    "code": 0,
    "message": "",
    "data": {
        "list": [
            ...
        ]
    }
}
```
