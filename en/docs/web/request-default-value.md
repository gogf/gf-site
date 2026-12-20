---
title: "Request - Default Value"
url: "https://goframe.org/en/docs/web/request-default-value"
markdown_url: "https://goframe.org/en/docs/web/request-default-value.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Web Server"
category: "Web Server / Request Input"
published: "2024-11-24"
updated: "2026-12-18"
description: "Learn how to bind default values to request input struct fields using the d or default struct tag in GoFrame. Includes strict routing examples and a behavior matrix explaining that defaults apply only when a parameter key is absent or nil (such as JSON null), and do not take effect when clients submit empty strings, 0, false, or empty query values."
keywords: ["GoFrame", "GoFrame framework", "request input", "default value binding", "struct tag", "default tag", "d tag", "parameter struct", "strict routing", "Parse", "JSON null", "empty string", "pagination", "server-side", "ghttp", "data validation"]
---

# Request - Default Value

Starting from version `v1.15`, `ghttp.Request` supports binding default values to input struct fields via `struct tag`. The default value tag name is `d` (or `default`), and it works across strict routing as well as `Parse`, `ParseQuery`, `ParseForm`, `GetStruct`, `GetQueryStruct`, and `GetFormStruct`.

Let's look at an example to understand how default values are defined and when they take effect.

## Parameter Object Definition

```go
type GetListReq struct {
	g.Meta `path:"/" method:"get"`
	Type   string `v:"required#Please select content model" dc:"Content model"`
	Page   int    `v:"min:0#Invalid pagination number"      dc:"Pagination number" d:"1"`
	Size   int    `v:"max:50#Maximum pagination count is 50" dc:"Pagination count, maximum 50" d:"10"`
	Sort   int    `v:"in:0,1,2#Invalid sort type" dc:"Sort type (0: Latest, default. 1: Active, 2: Popular)"`
}

type GetListRes struct {
	Items []Item `dc:"Content list"`
}

type Item struct {
	Id    int64  `dc:"Content ID"`
	Title string `dc:"Content title"`
}
```

This request struct queries a content list, using the `d` tag to specify default values for `Page` and `Size`. When the client omits these two parameters, they default to `1` and `10` (starting from page `1` with `10` items per page).

## Parameter Object Usage

```go
package main

import (
	"context"

	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/net/ghttp"
)

type GetListReq struct {
	g.Meta `path:"/" method:"get"`
	Type   string `v:"required#Please select content model" dc:"Content model"`
	Page   int    `v:"min:0#Invalid pagination number"      dc:"Pagination number" d:"1"`
	Size   int    `v:"max:50#Maximum pagination count is 50" dc:"Pagination count, maximum 50" d:"10"`
	Sort   int    `v:"in:0,1,2#Invalid sort type" dc:"Sort type (0: Latest, default. 1: Active, 2: Popular)"`
}

type GetListRes struct {
	Items []Item `dc:"Content list"`
}

type Item struct {
	Id    int64  `dc:"Content ID"`
	Title string `dc:"Content title"`
}

type Controller struct{}

func (Controller) GetList(ctx context.Context, req *GetListReq) (res *GetListRes, err error) {
	g.Log().Info(ctx, req)
	return
}

func main() {
	s := g.Server()
	s.Group("/content", func(group *ghttp.RouterGroup) {
		group.Middleware(ghttp.MiddlewareHandlerResponse)
		group.Bind(&Controller{})
	})
	s.SetPort(8199)
	s.Run()
}
```

Start the server and visit the following URLs to observe the server log output:

1. Neither `page` nor `size` is submitted:

`http://127.0.0.1:8199/content?type=ask`

```text
2023-03-21 21:58:23.058 [INFO] {2883f9c2dc734e170a35c73ea3560b4b} {"Type":"ask","Page":1,"Size":10,"Sort":0}
```

2. An empty `page` parameter (`page=`) is submitted, while `size` is omitted:

`http://127.0.0.1:8199/content?type=ask&page=`

```text
2023-03-21 21:58:32.555 [INFO] {b86e22f9de734e170b35c73edf07859d} {"Type":"ask","Page":0,"Size":10,"Sort":0}
```

3. A specific value `page=2` is submitted:

`http://127.0.0.1:8199/content?type=ask&page=2`

```text
2023-03-21 22:01:02.907 [INFO] {a016c8fa01744e170f35c73e99082f53} {"Type":"ask","Page":2,"Size":10,"Sort":0}
```

As shown above:
- When the client **omits** `page` (`?type=ask`), the server applies the default value `Page: 1`.
- When the client explicitly passes an empty `page` (`?type=ask&page=`), the key `page` already exists with value `""` (not `nil`), so `d:"1"` **does not take effect**; converting `""` to `int` yields `Page: 0` (while the omitted `size` still receives its default `10`).
- When the client submits `page=2`, the submitted value `2` is used directly.

## Rules and Considerations

In `GoFrame` (consistent since the `v2.9.0` fix), the `d` / `default` struct tag applies **only when the parameter key does not exist in the request data, or when its value is `nil` (such as JSON `null`)**.

The table below summarizes how default binding behaves across common client submission cases:

| Client Submission Case | Example | Default Applied? | Details |
| --- | --- | --- | --- |
| Parameter omitted (`Query`/`Form`/`JSON`) | `?type=ask` or `{}` | **Yes** | Key is absent, so the `d`/`default` tag value is populated. |
| Explicit `null` in `JSON` | `{"page": null}` | **Yes** | Value is `nil`, so the framework fills in the default value. |
| Empty value in `Query`/`Form` | `?type=ask&page=` | **No** | Key is present with value `""`, converting to the field's zero value (e.g., `0`, `""`). |
| Explicit empty string, `0`, or `false` in `JSON` | `{"name":"","number":0,"pagination":false}` | **No** | Client-submitted zero/empty values are preserved instead of being overwritten by defaults. |

:::tip
If your business logic should reject `page=0` (or `0` converted from `page=`), set the validation tag to `v:"min:1"`. That way, omitting `page` still binds `d:"1"`, while passing an explicit invalid value fails validation cleanly.
:::
