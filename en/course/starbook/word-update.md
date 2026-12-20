---
title: "4.4 Edit Word"
url: "https://goframe.org/en/course/starbook/word-update"
markdown_url: "https://goframe.org/en/course/starbook/word-update.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Tutorials"
category: "Tutorials / starbook / 第四章-单词管理"
published: "2024-11-24"
updated: "2026-12-18"
description: "Implement a RESTful PUT API to update word information in GoFrame, including definition, example sentence, Chinese translation, pronunciation, and proficiency level, with uniqueness checks using WhereNot and Uid authorization filtering."
keywords: ["GoFrame", "Word Update", "REST API", "PUT Request", "Word Definition", "Uniqueness Check", "Update Logic", "Authorization Check", "Database Operation", "Error Handling"]
---

# 4.4 Edit Word

Editing a word uses the `PUT` method, which represents updating a resource.

## Add API
---
*api/words/v1/words.go*
```go
type UpdateReq struct {
	g.Meta             `path:"words/{id}" method:"put" sm:"Update" tags:"Word"`
	Id                 uint             `json:"id" v:"required"`
	Word               string           `json:"word" v:"required|length:1,100" dc:"Word"`
	Definition         string           `json:"definition" v:"required|length:1,300" dc:"Word definition"`
	ExampleSentence    string           `json:"example_sentence" v:"required|length:1,300" dc:"Example sentence"`
	ChineseTranslation string           `json:"chinese_translation" v:"required|length:1,300" dc:"Chinese translation"`
	Pronunciation      string           `json:"pronunciation" v:"required|length:1,100" dc:"Pronunciation"`
	ProficiencyLevel   ProficiencyLevel `json:"proficiency_level" v:"required|between:1,5" dc:"Proficiency level, 1 is lowest, 5 is highest"`
}

type UpdateRes struct {
}
```

## Write Logic
---
*internal/logic/words/words.go*
```go
package words

...

type UpdateInput struct {
	Uid                uint
	Word               string
	Definition         string
	ExampleSentence    string
	ChineseTranslation string
	Pronunciation      string
	ProficiencyLevel   v1.ProficiencyLevel
}

func (w *Words) Update(ctx context.Context, id uint, in UpdateInput) error {
	var cls = dao.Words.Columns()

	count, err := dao.Words.Ctx(ctx).
		Where(cls.Uid, in.Uid).
		Where(cls.Word, in.Word).
		WhereNot(cls.Id, id).
		Count()
	if err != nil {
		return err
	}
	if count > 0 {
		return gerror.New("Word already exists")
	}

	_, err = dao.Words.Ctx(ctx).Data(do.Words{
		Word:               in.Word,
		Definition:         in.Definition,
		ExampleSentence:    in.ExampleSentence,
		ChineseTranslation: in.ChineseTranslation,
		Pronunciation:      in.Pronunciation,
		ProficiencyLevel:   in.ProficiencyLevel,
	}).Where(cls.Id, id).Where(cls.Uid, in.Uid).Update()
	if err != nil {
		return err
	}
	return nil
}

...
```

You must include the `Uid` filter condition in the `ORM` chain to prevent unauthorized access; the same applies to subsequent query and delete operations. In addition, `WhereNot` is used to exclude the current record itself from the duplicate word check.

## Controller Calls Logic
---
*internal/controller/words/words_v1_update.go*
```go
package words

import (
	"context"

	"star/api/words/v1"
	"star/internal/logic/words"
)

func (c *ControllerV1) Update(ctx context.Context, req *v1.UpdateReq) (res *v1.UpdateRes, err error) {
	uid, err := c.users.GetUid(ctx)
	if err != nil {
		return nil, err
	}
	err = c.words.Update(ctx, req.Id, words.UpdateInput{
		Uid:                uid,
		Word:               req.Word,
		Definition:         req.Definition,
		ExampleSentence:    req.ExampleSentence,
		ChineseTranslation: req.ChineseTranslation,
		Pronunciation:      req.Pronunciation,
		ProficiencyLevel:   req.ProficiencyLevel,
	})
	return nil, err
}
```

## API Testing
---
```bash
$ curl -X PUT http://127.0.0.1:8000/v1/words/1 \
     -H "Authorization: eyJhbGci...5U" \
     -H "Content-Type: application/json" \
     -d '{
           "word": "example_update",
           "definition": "A representative form or pattern.",
           "example_sentence": "This is an example sentence.",
           "chinese_translation": "例子2",
           "pronunciation": "ɪɡˈzɑːmp(ə)l",
           "proficiency_level": 3
         }'

{
    "code": 0,
    "message": "",
    "data": null
}
```

Run the query to verify that the data was updated properly:
```sql
$ SELECT * FROM words;
```

| id  | uid | word           | definition                        | example_sentence             | chinese_translation | pronunciation | proficiency_level | created_at          | updated_at          |
| --- | --- | -------------- | --------------------------------- | ---------------------------- | ------------------- | ------------- | ----------------- | ------------------- | ------------------- |
| 1   | 1   | example_update | A representative form or pattern. | This is an example sentence. | 例子2               | ɪɡˈzɑːmp(ə)l  | 3                 | 2024/11/12 15:38:50 | 2024/11/12 15:48:50 |
