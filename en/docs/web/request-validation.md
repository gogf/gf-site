---
title: "Request - Validation"
url: "https://goframe.org/en/docs/web/request-validation"
markdown_url: "https://goframe.org/en/docs/web/request-validation.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Web Server"
category: "Web Server / Request Input"
published: "2024-11-24"
updated: "2026-12-18"
description: "This document explains how to implement automatic HTTP request parameter validation in GoFrame using the v struct tag and the gvalid module, covering the default Bail fast-fail behavior inside r.Parse, explicit parameter mapping with the p tag, structured error handling via gvalid.Error type assertion and gerror.Current, and complete curl test examples."
keywords: ["GoFrame", "GoFrame framework", "Request Validation", "gvalid", "Struct Validation", "v tag", "p tag", "Bail mode", "gvalid.Error", "gerror.Current", "r.Parse", "Route Registration", "Request Parameters", "Error Handling", "Data Validation"]
---

# Request - Validation

The `Request` object provides convenient request validation capabilities by binding the `v` tag to struct properties. Since the underlying validation is powered by the `gvalid` module, please refer to [Struct Validation - Example](https://goframe.org/en/docs/core/gvalid-parameter-type-struct-example) for detailed validation rules and options.

:::warning
Using `r.Parse` in the examples below applies to plain callback handlers. Starting from `GoFrame v2`, it is recommended to use standard routes for automatic struct binding and validation: [Standard Router](https://goframe.org/en/docs/web/router-registering-strict-router).
:::

## Example 1: Basic Usage

Let's adjust the previous example by adding `v` validation tags.

```go
package main

import (
	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/net/ghttp"
)

// RegisterReq defines the registration request parameters.
type RegisterReq struct {
	Name  string `p:"username"  v:"required|length:4,30#Please enter an account|Account length should be between {min} and {max} characters"`
	Pass  string `p:"password1" v:"required|length:6,30#Please enter the password|Password length is insufficient"`
	Pass2 string `p:"password2" v:"required|length:6,30|same:password1#Please confirm the password|Password length is insufficient|Passwords do not match"`
}

// RegisterRes defines the registration response structure.
type RegisterRes struct {
	Code  int         `json:"code"`
	Error string      `json:"error"`
	Data  interface{} `json:"data"`
}

func main() {
	s := g.Server()
	s.Group("/", func(group *ghttp.RouterGroup) {
		group.ALL("/register", func(r *ghttp.Request) {
			var req *RegisterReq
			if err := r.Parse(&req); err != nil {
				r.Response.WriteJsonExit(RegisterRes{
					Code:  1,
					Error: err.Error(),
				})
			}
			// ...
			r.Response.WriteJsonExit(RegisterRes{
				Data: req,
			})
		})
	})
	s.SetPort(8199)
	s.Run()
}
```

In this example, we define two structs: `RegisterReq` for receiving parameters and `RegisterRes` for returning data. Since the API returns a `JSON` response, only the response struct uses `json` tags, while the request struct uses `p` and `v` tags. Because `RegisterReq` is only used for receiving parameters, it does not need response `json` tags.

:::tip
The `p` tag is optional and explicitly specifies the incoming parameter name (for example, `p:"username"` maps the `username` parameter to the `Name` field). Without a `p` tag, matching falls back to the default **ignore special characters + case-insensitive** rule against field names, which satisfies most business scenarios.
:::

For demonstration purposes, `RegisterReq` is returned directly in the `Data` field on success. Because it has no `json` tags, the returned `JSON` keys match its struct field names.

After starting the server, test it with `curl`:

```bash
$ curl "http://127.0.0.1:8199/register?username=john&password1=123456&password2=123456"
{"code":0,"error":"","data":{"Name":"john","Pass":"123456","Pass2":"123456"}}

$ curl "http://127.0.0.1:8199/register?username=john&password1=123456&password2=12345"
{"code":1,"error":"Password length is insufficient","data":null}

$ curl "http://127.0.0.1:8199/register"
{"code":1,"error":"Please enter an account","data":null}
```

## Example 2: Validation Error Handling

:::note
Under the hood, `r.Parse` (as well as automatic validation in standard routing) enables `gvalid`'s `Bail()` fast-fail mode by default, so validation stops immediately upon encountering the **first** failed rule and returns only that error rather than all validation errors at once. If your business logic needs to collect all validation errors across every field, bind the struct first with `r.GetStruct(&req)` and then manually invoke `g.Validator().Data(req).Run(r.Context())` without `Bail()`.
:::

When `r.Parse` returns an error, if you need to distinguish validation errors from other parsing or runtime errors (for instance, returning a different error code or inspecting the failing field/rule via `FirstItem()`, `FirstRule()`, or `FirstError()`), you can type-assert the error to the `gvalid.Error` interface:

```go
package main

import (
	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/net/ghttp"
	"github.com/gogf/gf/v2/util/gvalid"
)

type RegisterReq struct {
	Name  string `p:"username"  v:"required|length:4,30#Please enter an account|Account length should be between {min} and {max} characters"`
	Pass  string `p:"password1" v:"required|length:6,30#Please enter the password|Password length is insufficient"`
	Pass2 string `p:"password2" v:"required|length:6,30|same:password1#Please confirm the password|Password length is insufficient|Passwords do not match"`
}

type RegisterRes struct {
	Code  int         `json:"code"`
	Error string      `json:"error"`
	Data  interface{} `json:"data"`
}

func main() {
	s := g.Server()
	s.Group("/", func(group *ghttp.RouterGroup) {
		group.ALL("/register", func(r *ghttp.Request) {
			var req *RegisterReq
			if err := r.Parse(&req); err != nil {
				// Validation error.
				if v, ok := err.(gvalid.Error); ok {
					r.Response.WriteJsonExit(RegisterRes{
						Code:  1,
						Error: v.FirstError().Error(),
					})
				}
				// Other error.
				r.Response.WriteJsonExit(RegisterRes{
					Code:  1,
					Error: err.Error(),
				})
			}
			// ...
			r.Response.WriteJsonExit(RegisterRes{
				Data: req,
			})
		})
	})
	s.SetPort(8199)
	s.Run()
}
```

As shown above, when an error occurs, you can assert `err.(gvalid.Error)` to check whether it is a validation error and use methods such as `v.FirstError()`, `v.FirstItem()`, and `v.FirstRule()` to inspect validation details. For more details on error handling, please refer to [Data Validation - Result](https://goframe.org/en/docs/core/gvalid-result-handling).

:::tip
Because `gvalid.Error` implements `Current() error` (an alias for `FirstError()`), if you do not need a type assertion you can also use `gerror.Current(err)` from `github.com/gogf/gf/v2/errors/gerror` to retrieve the first error message directly. For example:

```go
var req *RegisterReq
if err := r.Parse(&req); err != nil {
	r.Response.WriteJsonExit(RegisterRes{
		Code:  1,
		Error: gerror.Current(err).Error(),
	})
}
```
:::

After running the server, test with `curl`:

```bash
$ curl "http://127.0.0.1:8199/register"
{"code":1,"error":"Please enter an account","data":null}

$ curl "http://127.0.0.1:8199/register?username=john&password1=123456&password2=1234567"
{"code":1,"error":"Passwords do not match","data":null}
```
