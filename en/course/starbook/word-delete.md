---
title: "4.7 Delete Word"
url: "https://goframe.org/en/course/starbook/word-delete"
markdown_url: "https://goframe.org/en/course/starbook/word-delete.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Tutorials"
category: "Tutorials / starbook / 第四章-单词管理"
published: "2024-11-24"
updated: "2025-01-02"
description: "Implement word deletion functionality through API using DELETE method to request the deletion of a word with a specified ID. The Logic layer performs database deletion operations based on user ID and word ID, while the Controller layer handles the request and calls the logic to delete the word. Detailed interface testing steps are provided to verify the functionality implementation."
keywords: ["GoFrame Framework", "DELETE Method", "API Delete Word", "Logic Layer Implementation", "Interface Development", "Controller Invocation", "Request-Response", "Context Management", "Path Parameter", "Database Operation"]
---

# 4.7 Delete Word

Delete word using `DELETE` method.
## Add Api
---
*api/words/v1/words.go*
```go
...
type DeleteReq struct {  
    g.Meta `path:"words/{id}" method:"delete" sm:"Delete" tags:"Word"`  
    Id     uint `json:"id" v:"required"`  
}  
  
type DeleteRes struct {  
}
```

## Write Logic
---
*internal/logic/words/words.go*
```go
...
func (w *Words) Delete(ctx context.Context, uid, id uint) (err error) {  
    db := dao.Words.Ctx(ctx).Where("id", id)  
    if uid > 0 {  
       db = db.Where("uid", uid)  
    }  
    _, err = db.Delete()  
    return  
}
```

## Controller Invokes Logic
---
*internal/controller/words/words_v1_delete.go*
```go
package words  
  
import (  
    "context"  
  
    "star/api/words/v1"
)  
  
func (c *ControllerV1) Delete(ctx context.Context, req *v1.DeleteReq) (res *v1.DeleteRes, err error) {  
    uid, err := c.users.GetUid(ctx)  
    if err != nil {  
       return nil, err  
    }  
  
    err = c.words.Delete(ctx, uid, req.Id)  
    return  
}
```

## Interface Testing
---
```bash
$ curl -X DELETE http://127.0.0.1:8000/v1/words/1 \
     -H "Authorization: eyJhbGci...5U" \
     -H "Content-Type: application/json" \

{
    "code": 0,
    "message": "",
    "data": null
}
```
