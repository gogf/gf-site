---
title: "3.2 Business Logic"
url: "https://goframe.org/en/course/proxima-book/word-logic"
markdown_url: "https://goframe.org/en/course/proxima-book/word-logic.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Tutorials"
category: "Tutorials / proxima-book / 第三章-单词服务"
published: "2024-12-17"
updated: "2024-12-17"
description: "This section covers the implementation of core business logic for the Word Service, including basic functionalities such as word creation and retrieval."
keywords: ["GoFrame", "business logic", "word management", "CRUD operations", "microservices logic", "vocabulary service"]
---

# 3.2 Business Logic

Similar to our previous implementation, we'll create a simple example here.

*app/word/internal/logic/words/words.go*
```go
package words  
  
import (  
    "context"  
  
    "github.com/gogf/gf/v2/os/gtime"
    "proxima/app/word/internal/model/entity"
)  
  
func Create(ctx context.Context) (id uint, err error) {  
    return 1, nil  
}  
  
func Get(ctx context.Context) (word *entity.Words, err error) {  
    return &entity.Words{  
       Id:                 1,  
       Uid:                1,  
       Word:               "hello",  
       Definition:         "used as a greeting when you meet somebody.",  
       ExampleSentence:    "Hello, I am oldme!",  
       ChineseTranslation: "你好",  
       Pronunciation:      "həˈləʊ",  
       CreatedAt:          gtime.New("2024-12-05 22:00:00"),  
       UpdatedAt:          gtime.New("2024-12-05 22:00:00"),  
    }, nil  
}
