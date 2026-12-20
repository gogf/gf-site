---
title: "4.5 Word Pagination"
url: "https://goframe.org/en/course/starbook/word-list"
markdown_url: "https://goframe.org/en/course/starbook/word-list.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Tutorials"
category: "Tutorials / starbook / 第四章-单词管理"
published: "2024-11-24"
updated: "2026-12-18"
description: "Implements a paginated word listing GET endpoint with fuzzy search in GoFrame: defines the List struct reusing the package-local ProficiencyLevel enum and adds d:\"1\" and d:\"10\" default tags to ListReq; builds the query chain in Logic with WhereLike, OrderDesc, Page, and ScanAndCount; and wires up the Controller and curl verification."
keywords: ["GoFrame", "GoFrame Framework", "Word Query", "API Pagination", "Fuzzy Search", "WhereLike", "ScanAndCount", "Default Value Tag", "ProficiencyLevel", "Data Structure", "Word List", "ListInput", "Controller", "API Testing", "API Request", "Data Processing"]
---

# 4.5 Word Pagination

The paginated word listing endpoint uses the `GET` method and accepts the following query parameters:

| Field  | Type     | json          | default  | valid           | Description                 |
| ------ | -------- | ------------- | -------- | --------------- | --------------------------- |
| `Word` | `string` | `json:"word"` | -        | `length:1,100`  | Fuzzy search keyword        |
| `Page` | `int`    | `json:"page"` | `d:"1"`  | `min:1`         | Page number, defaults to `1` |
| `Size` | `int`    | `json:"size"` | `d:"10"` | `between:1,100` | Items per page, defaults to `10` |

## Add API
---
In `api/words/v1/words.go`, define a `List` struct to hold the summary fields of a word (reusing the `ProficiencyLevel` enum type defined in the same `v1` package). Add `d:"1"` and `d:"10"` tags (shorthand for `default`) to `ListReq` to supply pagination defaults. In `ListRes`, return a `List` slice for the current page's words and `Total` for the total record count so the frontend can render pagination controls.

*api/words/v1/words.go*
```go
...

type List struct {
	Id               uint             `json:"id"`
	Word             string           `json:"word"`
	Definition       string           `json:"definition"`
	ProficiencyLevel ProficiencyLevel `json:"proficiencyLevel"`
}

type ListReq struct {
	g.Meta `path:"words" method:"get" sm:"List" tags:"Word"`
	Word   string `json:"word" v:"length:1,100" dc:"Fuzzy search word"`
	Page   int    `json:"page" d:"1" v:"min:1" dc:"Page number, default 1"`
	Size   int    `json:"size" d:"10" v:"between:1,100" dc:"Items per page, default 10"`
}

type ListRes struct {
	List  []List `json:"list"`
	Total uint   `json:"total"`
}
```

## Write Logic
---
*internal/logic/words/words.go*
```go
...

type ListInput struct {
	Uid  uint
	Word string
	Page int
	Size int
}

func (w *Words) List(ctx context.Context, in ListInput) (list []entity.Words, total int, err error) {
	// Defensive defaults for pagination parameters
	if in.Page == 0 {
		in.Page = 1
	}
	if in.Size == 0 {
		in.Size = 10
	}

	var (
		cls = dao.Words.Columns()
		orm = dao.Words.Ctx(ctx)
	)
	// Build the query chain
	if in.Uid > 0 {
		orm = orm.Where(cls.Uid, in.Uid)
	}

	// Fuzzy search
	if len(in.Word) != 0 {
		orm = orm.WhereLike(cls.Word, "%"+in.Word+"%")
	}
	orm = orm.OrderDesc(cls.CreatedAt).OrderDesc(cls.Id).Page(in.Page, in.Size)
	if err = orm.ScanAndCount(&list, &total, true); err != nil {
		return
	}
	return
}
```

The code above uses `orm.WhereLike(cls.Word, "%"+in.Word+"%")` to perform fuzzy matching, generating a `LIKE` filter clause such as `` `word` LIKE '%...%' ``.

`ScanAndCount` queries the current page of records—scanning them directly into the destination struct slice (`&list`)—and counts the total number of matching rows (`&total`) in one step, greatly simplifying pagination queries. Compared with `AllAndCount` (which returns a raw `gdb.Result`), `ScanAndCount` saves the extra manual `Structs` conversion step.

## Controller Calls Logic
---
*internal/controller/words/words_v1_list.go*
```go
package words

import (
	"context"

	"star/api/words/v1"
	"star/internal/logic/words"
)

func (c *ControllerV1) List(ctx context.Context, req *v1.ListReq) (res *v1.ListRes, err error) {
	uid, err := c.users.GetUid(ctx)
	if err != nil {
		return nil, err
	}
	wordList, total, err := c.words.List(ctx, words.ListInput{
		Uid:  uid,
		Word: req.Word,
		Page: req.Page,
		Size: req.Size,
	})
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

	return &v1.ListRes{
		List:  list,
		Total: uint(total),
	}, nil
}
```

## API Testing
---
```bash
$ curl -X GET http://127.0.0.1:8000/v1/words \
     -H "Authorization: eyJhbGci...5U" \
     -H "Content-Type: application/json"

{
    "code": 0,
    "message": "",
    "data": {
        "list": [
            {
                "id": 1,
                "word": "example_update",
                "definition": "A representative form or pattern.",
                "proficiencyLevel": 3
            }
        ],
        "total": 1
    }
}
```
