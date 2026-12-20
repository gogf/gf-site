---
title: "4.5.单词分页列表"
url: "https://goframe.org/course/starbook/word-list"
markdown_url: "https://goframe.org/course/starbook/word-list.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "实战教程"
category: "实战教程 / starbook / 第四章-单词管理"
published: "2024-11-16"
updated: "2026-12-18"
description: "使用 GET 方式在 GoFrame 中实现支持模糊查询的单词分页列表接口：在 Api 层定义使用同包 ProficiencyLevel 枚举的 List 结构体，并为 ListReq 配置 d:\"1\" 与 d:\"10\" 默认值标签；在 Logic 层结合 WhereLike、OrderDesc、Page 与 ScanAndCount 完成分页与总数统计，并通过 Controller 与 curl 验证接口效果。"
keywords: ["GoFrame", "GoFrame框架", "单词查询", "API分页", "模糊查询", "WhereLike", "ScanAndCount", "默认值标签", "ProficiencyLevel", "数据结构", "单词列表", "ListInput", "Controller", "接口测试", "API请求", "数据处理"]
---

# 4.5.单词分页列表

查询单词分页列表使用 `GET` 方式，并且提供以下入参：

| 字段名    | 类型       | json          | default  | valid           | 描述         |
| ------ | -------- | ------------- | -------- | --------------- | ---------- |
| `Word` | `string` | `json:"word"` | -        | `length:1,100`  | 模糊查询单词     |
| `Page` | `int`    | `json:"page"` | `d:"1"`  | `min:1`         | 页码，默认 `1`  |
| `Size` | `int`    | `json:"size"` | `d:"10"` | `between:1,100` | 每页数量，默认 `10` |

## 添加 Api
---
在 `api/words/v1/words.go` 中定义一个结构体 `List` 保存单个单词的摘要字段（复用同包 `v1` 中定义的 `ProficiencyLevel` 枚举类型）。在 `ListReq` 中通过 `d:"1"`、`d:"10"` 标签（`default` 的缩写）声明分页默认值；在 `ListRes` 中返回 `List` 切片表示当前页单词列表，返回 `Total` 表示总记录数，方便前端完成分页展示。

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
	g.Meta `path:"words" method:"get" sm:"列表" tags:"单词"`
	Word   string `json:"word" v:"length:1,100" dc:"模糊查询单词"`
	Page   int    `json:"page" d:"1" v:"min:1" dc:"页码，默认1"`
	Size   int    `json:"size" d:"10" v:"between:1,100" dc:"每页数量，默认10"`
}

type ListRes struct {
	List  []List `json:"list"`
	Total uint   `json:"total"`
}
```

## 编写 Logic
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
	// 对于查询初始值的兜底处理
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
	// 组成查询链
	if in.Uid > 0 {
		orm = orm.Where(cls.Uid, in.Uid)
	}

	// 模糊查询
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

上述代码用到了 `orm.WhereLike(cls.Word, "%"+in.Word+"%")`，它是模糊查询的意思，最终会生成类似 `` `word` LIKE '%...%' `` 的条件子句。

`ScanAndCount` 用于在一次调用中同时查询当前页数据记录并直接扫描填充到目标结构体切片（`&list`），以及统计总记录数（`&total`），非常适合分页查询场景，能够大幅简化分页查询逻辑（与返回原始 `gdb.Result` 的 `AllAndCount` 相比，`ScanAndCount` 省去了手动调用 `Structs` 转换的步骤）。

## Controller 调用 Logic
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

## 接口测试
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
