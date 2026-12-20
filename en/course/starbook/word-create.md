---
title: "4.3 Add Word"
url: "https://goframe.org/en/course/starbook/word-create"
markdown_url: "https://goframe.org/en/course/starbook/word-create.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Tutorials"
category: "Tutorials / starbook / 第四章-单词管理"
published: "2024-11-24"
updated: "2026-12-18"
description: "Implement a RESTful word creation POST API using GoFrame: define the ProficiencyLevel custom enum and CreateReq in the API layer, enforce per-user uniqueness in the Logic layer, compose users and words logic cleanly in the Controller, register routes under the Auth middleware, and test the endpoint."
keywords: ["GoFrame", "RESTful", "API", "Word Creation", "ProficiencyLevel", "Logic Layer", "CreateInput", "Database Consistency", "Words Table", "Controller Registration"]
---

# 4.3 Add Word

Following the `RESTful` style, adding a resource should use the `POST` method. Let's bring out our standard three-step workflow and get coding.

## Add API
---
*api/words/v1/words.go*
```go
type ProficiencyLevel uint

const (
	ProficiencyLevel1 ProficiencyLevel = iota + 1
	ProficiencyLevel2
	ProficiencyLevel3
	ProficiencyLevel4
	ProficiencyLevel5
)

type CreateReq struct {
	g.Meta             `path:"words" method:"post" sm:"Create" tags:"Word"`
	Word               string           `json:"word" v:"required|length:1,100" dc:"Word"`
	Definition         string           `json:"definition" v:"required|length:1,300" dc:"Word definition"`
	ExampleSentence    string           `json:"example_sentence" v:"required|length:1,300" dc:"Example sentence"`
	ChineseTranslation string           `json:"chinese_translation" v:"required|length:1,300" dc:"Chinese translation"`
	Pronunciation      string           `json:"pronunciation" v:"required|length:1,100" dc:"Pronunciation"`
	ProficiencyLevel   ProficiencyLevel `json:"proficiency_level" v:"required|between:1,5" dc:"Proficiency level, 1 is lowest, 5 is highest"`
}

type CreateRes struct {
}
```

Here we define a custom type `ProficiencyLevel` to represent a user's mastery level of a word, along with five enumeration values: `ProficiencyLevel1` through `ProficiencyLevel5`, ordered from lowest to highest.

Combining a custom type with fixed enumeration values is an advanced programming technique that can be widely applied to all kinds of states, such as order statuses or project stages. Beginners often reach for plain `int` everywhere, ending up with magic numbers like `1, 2, 3...` scattered throughout the codebase, which hurts readability and maintainability.

## Write Logic
---
Similarly, define the `Words` struct and add a `New` function for instantiation.

*internal/logic/words/words.go*
```go
package words

type Words struct {
}

func New() *Words {
	return &Words{}
}
```

*internal/logic/words/words.go*
```go
...

type CreateInput struct {
	Uid                uint
	Word               string
	Definition         string
	ExampleSentence    string
	ChineseTranslation string
	Pronunciation      string
	ProficiencyLevel   v1.ProficiencyLevel
}

func (w *Words) Create(ctx context.Context, in CreateInput) error {
	var cls = dao.Words.Columns()

	count, err := dao.Words.Ctx(ctx).
		Where(cls.Uid, in.Uid).
		Where(cls.Word, in.Word).Count()
	if err != nil {
		return err
	}
	if count > 0 {
		return gerror.New("Word already exists")
	}

	_, err = dao.Words.Ctx(ctx).Data(do.Words{
		Uid:                in.Uid,
		Word:               in.Word,
		Definition:         in.Definition,
		ExampleSentence:    in.ExampleSentence,
		ChineseTranslation: in.ChineseTranslation,
		Pronunciation:      in.Pronunciation,
		ProficiencyLevel:   in.ProficiencyLevel,
	}).Insert()
	if err != nil {
		return err
	}
	return nil
}
```

In the `Logic` layer, we also need to ensure that the same user cannot add duplicate words, staying consistent with the database constraint.

### account logic
Since the words table includes a `uid` column, we need to wrap a `GetUid` method in the `logic/users` package to provide the `uid`.

*internal/logic/users/users_account.go*
```go
func (u *Users) GetUid(ctx context.Context) (uint, error) {
	user, err := u.Info(ctx)
	if err != nil {
		return 0, err
	}
	return user.Id, nil
}
```

## Controller Calls Logic
---
In the word creation controller, we need to call both the `account` and `words` logic layers, so we inject them into the controller.

*internal/controller/words/words_new.go*
```go
...

package words

import (
	"star/api/words"
	usersLogic "star/internal/logic/users"
	wordsLogic "star/internal/logic/words"
)

type ControllerV1 struct {
	users *usersLogic.Users
	words *wordsLogic.Words
}

func NewV1() words.IWordsV1 {
	return &ControllerV1{
		users: usersLogic.New(),
		words: wordsLogic.New(),
	}
}
```

*internal/controller/words/words_v1_create.go*
```go
package words

import (
	"context"

	"star/api/words/v1"
	"star/internal/logic/words"
)

func (c *ControllerV1) Create(ctx context.Context, req *v1.CreateReq) (res *v1.CreateRes, err error) {
	uid, err := c.users.GetUid(ctx)
	if err != nil {
		return nil, err
	}
	err = c.words.Create(ctx, words.CreateInput{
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

In the `Controller`, we call two `Logic` layer methods—`users.GetUid` and `words.Create`—to accomplish the feature. Note that you should not call `users.GetUid` directly inside `words.Create`, as that would increase coupling in the `words` package.

The best practice is to **keep each `Logic` function focused on a single responsibility, and call multiple `Logic` methods from the `Controller` to complete the feature.**

## Register Controller
---
*internal/cmd/cmd.go*
```go
package cmd

...

var (
	Main = gcmd.Command{
		Name:  "main",
		Usage: "main",
		Brief: "start http server",
		Func: func(ctx context.Context, parser *gcmd.Parser) (err error) {
			s := g.Server()
			s.Group("/", func(group *ghttp.RouterGroup) {
				group.Middleware(ghttp.MiddlewareHandlerResponse)
				group.Group("/v1", func(group *ghttp.RouterGroup) {
					group.Bind(
						users.NewV1(),
					)
					group.Group("/", func(group *ghttp.RouterGroup) {
						group.Middleware(middleware.Auth)
						group.Bind(
							account.NewV1(),
							words.NewV1(),
						)
					})
				})
			})
			s.Run()
			return nil
		},
	}
)
```

Register the controller in the same route group as `account.NewV1()` so requests pass through the `Auth` middleware.

## API Testing
---
```bash
$ curl -X POST http://127.0.0.1:8000/v1/words \
     -H "Authorization: eyJhbGci...5U" \
     -H "Content-Type: application/json" \
     -d '{
           "word": "example",
           "definition": "A representative form or pattern.",
           "example_sentence": "This is an example sentence.",
           "chinese_translation": "例子",
           "pronunciation": "ɪɡˈzɑːmp(ə)l",
           "proficiency_level": 3
         }'

{
    "code": 0,
    "message": "",
    "data": null
}
```

Run the query to verify that the data was inserted properly:
```sql
$ SELECT * FROM words;
```

| id  | uid | word    | definition                        | example_sentence             | chinese_translation | pronunciation | proficiency_level | created_at          | updated_at          |
| --- | --- | ------- | --------------------------------- | ---------------------------- | ------------------- | ------------- | ----------------- | ------------------- | ------------------- |
| 1   | 1   | example | A representative form or pattern. | This is an example sentence. | 例子                | ɪɡˈzɑːmp(ə)l  | 3                 | 2024/11/12 15:38:50 | 2024/11/12 15:38:50 |
