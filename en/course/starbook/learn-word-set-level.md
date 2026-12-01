---
title: "5.3 Set Proficiency Level"
url: "https://goframe.org/en/course/starbook/learn-word-set-level"
markdown_url: "https://goframe.org/en/course/starbook/learn-word-set-level.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Tutorials"
category: "Tutorials / starbook / 第五章-学习单词"
published: "2024-11-24"
updated: "2025-01-02"
description: "Implement the function to set the word proficiency level using the GoFrame framework. Use the PATCH method to modify the ProficiencyLevel field and introduce parameter validation to ensure the level is between 1 and 5. The designed API route style follows the resource hierarchy relationship, and it is recommended to use the form words/{id}/level. Complete the level setting through database updates, providing an interface test example to verify the correctness of the function."
keywords: ["GoFrame", "ProficiencyLevel", "PATCH Method", "API Design", "Route Style", "Data Validation", "Interface Testing", "Database Update", "Go Language", "Level Setting"]
---

# 5.3 Set Proficiency Level

The function of setting the proficiency level is essentially an edit that only changes one field, `ProficiencyLevel`, so using the `PATCH` method is more suitable than `PUT`.
## Add Api
---
*api/words/v1/learn_words.go*
```go
...

type SetLevelReq struct {  
    g.Meta `path:"words/{id}/level" method:"patch"`  
    Id     uint                   `json:"id" v:"required"`  
    Level  model.ProficiencyLevel `json:"level" v:"required|between:1,5"`  
}  
  
type SetLevelRes struct {  
}
```

Both `words/{id}/level` and `words/level/{id}` route styles are acceptable, but the former is more in line with the resource hierarchy, and it is recommended to use it.

## Write Logic
---
*internal/logic/words/learn_words.go*
```go
...

// SetLevel sets the word proficiency level  
func (w *Words) SetLevel(ctx context.Context, uid, id uint, level model.ProficiencyLevel) error {  
    if level < 0 || level > 5 {  
       return gerror.New("Invalid proficiency level value")  
    }  
  
    db := dao.Words.Ctx(ctx)  
    if uid > 0 {  
       db = db.Where("uid", uid)  
    }  
  
    _, err := db.Data("proficiency_level", level).Where("id", id).Update()  
    return err  
}
```

To prevent data anomalies, we need to check if the level is between `1-5` before entering the database.

## Controller calls Logic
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

## Interface Testing
---
```bash
$ curl -X PATCH http://127.0.0.1:8000/v1/words/1/level \
     -H "Authorization: eyJhbGci...5U" \
     -H "Content-Type: application/json" \
     -d '{
           "proficiency_level": 5
         }'

{
    "code": 0,
    "message": "",
    "data": null
}
```
