---
title: "请求输入-请求校验"
url: "https://goframe.org/docs/web/request-validation"
markdown_url: "https://goframe.org/docs/web/request-validation.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "WEB 服务开发"
category: "WEB 服务开发 / 请求输入"
published: "2024-10-21"
updated: "2026-12-18"
description: "本文详细介绍在 GoFrame 框架中通过结构体 v 标签结合 gvalid 模块实现 HTTP 请求输入自动校验的方法，包括 r.Parse 与规范路由底层默认启用 Bail 快速失败模式的行为说明、使用 p 标签显式指定客户端参数名称、通过 gvalid.Error 接口断言和 gerror.Current 精细化处理校验错误，以及使用 curl 测试验证接口返回与报错信息的完整示例。"
keywords: ["GoFrame", "GoFrame框架", "请求校验", "gvalid", "Struct校验", "v标签", "p标签", "Bail模式", "gvalid.Error", "gerror.Current", "r.Parse", "路由注册", "请求参数", "错误处理", "数据校验"]
---

# 请求输入-请求校验

`Request` 对象支持非常便捷的请求校验能力，通过给结构体属性绑定 `v` 标签即可。由于底层校验功能通过 `gvalid` 模块实现，更详细的校验规则和介绍请参考 [数据校验-Struct校验](https://goframe.org/docs/core/gvalid-parameter-type-struct-example) 章节。

:::warning
以下示例代码中的 `r.Parse` 方式适用于普通回调路由；从 `GoFrame v2` 版本开始，建议通过规范路由实现自动化的参数结构体转换与校验：[路由注册-规范路由](https://goframe.org/docs/web/router-registering-strict-router)。
:::

## 示例1，基本使用

我们将之前的示例做下调整，增加 `v` 校验标签。

```go
package main

import (
	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/net/ghttp"
)

// RegisterReq 注册请求数据结构
type RegisterReq struct {
	Name  string `p:"username"  v:"required|length:4,30#请输入账号|账号长度为{min}到{max}位"`
	Pass  string `p:"password1" v:"required|length:6,30#请输入密码|密码长度不够"`
	Pass2 string `p:"password2" v:"required|length:6,30|same:password1#请确认密码|密码长度不够|两次密码不一致"`
}

// RegisterRes 注册返回数据结构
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

在该示例中，我们定义了两个结构体：`RegisterReq` 用于参数接收，`RegisterRes` 用于数据返回。由于该接口返回的是 `JSON` 数据结构，可以看到，只有返回的结构体中存在 `json` 标签，而接收的结构体中只有 `p` 和 `v` 标签。因为 `RegisterReq` 仅用于参数接收，无需设置返回的 `json` 标签。

:::tip
`p` 标签是可选的，用于显式指定客户端传入的参数名（如本例中通过 `p:"username"` 将请求参数 `username` 映射到 `Name` 字段）。如果未设置 `p` 标签，默认情况下会通过 **忽略特殊字符 + 不区分大小写** 的规则按属性名称匹配转换，默认匹配规则已可满足绝大部分业务场景。
:::

为了演示测试效果，这里在正常的返回结果 `Data` 属性中将 `RegisterReq` 对象返回，由于该对象没有绑定 `json` 标签，因此返回的 `JSON` 字段将会为其属性名称。

执行后，我们通过 `curl` 工具来测试一下：

```bash
$ curl "http://127.0.0.1:8199/register?username=john&password1=123456&password2=123456"
{"code":0,"error":"","data":{"Name":"john","Pass":"123456","Pass2":"123456"}}

$ curl "http://127.0.0.1:8199/register?username=john&password1=123456&password2=12345"
{"code":1,"error":"密码长度不够","data":null}

$ curl "http://127.0.0.1:8199/register"
{"code":1,"error":"请输入账号","data":null}
```

## 示例2，校验错误处理

:::note
`r.Parse`（以及规范路由内置的参数校验）底层默认启用了 `gvalid` 的 `Bail()` 快速失败模式，因此在遇到**第一条**校验不通过的规则后会立即终止校验并返回该错误，而不会一次性返回所有校验失败的错误。如果业务需要收集全部字段的校验错误，可先通过 `r.GetStruct(&req)` 完成参数绑定，再手动调用 `g.Validator().Data(req).Run(r.Context())` 执行全量校验。
:::

当 `r.Parse` 返回错误时，若需要区分「参数校验错误」与「其他解析/业务错误」（例如返回不同错误码，或借助 `FirstItem()`、`FirstRule()`、`FirstError()` 获取出错字段与规则详情），可以将错误断言为 `gvalid.Error` 接口对象进行精细化处理：

```go
package main

import (
	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/net/ghttp"
	"github.com/gogf/gf/v2/util/gvalid"
)

type RegisterReq struct {
	Name  string `p:"username"  v:"required|length:4,30#请输入账号|账号长度为{min}到{max}位"`
	Pass  string `p:"password1" v:"required|length:6,30#请输入密码|密码长度不够"`
	Pass2 string `p:"password2" v:"required|length:6,30|same:password1#请确认密码|密码长度不够|两次密码不一致"`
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
				// 参数校验错误
				if v, ok := err.(gvalid.Error); ok {
					r.Response.WriteJsonExit(RegisterRes{
						Code:  1,
						Error: v.FirstError().Error(),
					})
				}
				// 其他错误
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

可以看到，当错误产生后，我们可以通过 `err.(gvalid.Error)` 断言判断错误是否为校验错误，并调用 `v.FirstError()`、`v.FirstItem()`、`v.FirstRule()` 等方法按需获取校验结果详情。更详细的错误控制方法，请参考 [数据校验-校验结果](https://goframe.org/docs/core/gvalid-result-handling) 章节。

:::tip
由于 `gvalid.Error` 实现了 `Current() error` 接口（等同于 `FirstError()`），如果不需要类型断言，也可以直接配合 `github.com/gogf/gf/v2/errors/gerror` 包使用 `gerror.Current(err)` 获取当前首条报错信息。例如：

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

执行后，我们通过 `curl` 工具来测试一下：

```bash
$ curl "http://127.0.0.1:8199/register"
{"code":1,"error":"请输入账号","data":null}

$ curl "http://127.0.0.1:8199/register?username=john&password1=123456&password2=1234567"
{"code":1,"error":"两次密码不一致","data":null}
```
