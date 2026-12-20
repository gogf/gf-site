---
title: "HTTPClient-基本使用"
url: "https://goframe.org/docs/web/http-client-example"
markdown_url: "https://goframe.org/docs/web/http-client-example.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "WEB 服务开发"
category: "WEB 服务开发 / HTTPClient"
published: "2024-10-21"
updated: "2026-12-18"
description: "详细介绍GoFrame框架中gclient HTTP客户端的基本使用方法，涵盖GET、POST、DELETE请求及文件下载，支持表单参数、map/struct与JSON数据自动识别提交。同时补充说明PostForm与规范路由DoRequestObj方法、*Bytes/*Content/*Var快捷方法，以及自v2.9.0起使用服务名URL时需显式开启服务发现的注意事项。"
keywords: ["HTTP", "GoFrame", "GoFrame框架", "HTTPClient", "gclient", "HTTP客户端", "GET请求", "POST请求", "JSON数据", "DELETE请求", "PostForm", "DoRequestObj", "GetBytes", "GetContent", "GetVar", "服务发现"]
---

# HTTPClient-基本使用

## 基本使用

最基本的 `HTTP` 客户端使用是通过与 `HTTP Method` 同名的几个操作方法来发送请求，**需要注意的是返回的结果对象必须执行 `Close` 以释放连接资源、防止内存泄漏**。我们来看几个 `HTTP` 客户端请求的简单示例。

### 发送 `GET` 请求，打印出返回值

```go
r, err := g.Client().Get(ctx, "https://goframe.org")
if err != nil {
	panic(err)
}
defer r.Close()
fmt.Println(r.ReadAllString())
```

### 发送 `GET` 请求，下载远程文件

```go
r, err := g.Client().Get(ctx, "https://goframe.org/cover.png")
if err != nil {
	panic(err)
}
defer r.Close()
gfile.PutBytes("/Users/john/Temp/cover.png", r.ReadAll())
```

下载文件操作，小文件下载非常简单。需要注意的是，如果远程文件比较大时，服务端会分批返回数据，因此会需要客户端发多个 `GET` 请求，每一次通过 `Header` 来请求分批的文件范围长度，感兴趣的同学可自行研究相关细节。

### 发送 `POST` 请求，打印出返回值

```go
r, err := g.Client().Post(ctx, "http://127.0.0.1:8199/form", "name=john&age=18")
if err != nil {
	panic(err)
}
defer r.Close()
fmt.Println(r.ReadAllString())
```

传递多参数的时候用户可以使用 `&` 符号进行连接，注意参数值往往需要通过 `gurl.Encode` 编码一下。

### 发送 `POST` 请求，参数为 `map` 类型，打印出返回值

```go
r, err := g.Client().Post(
	ctx,
	"http://127.0.0.1:8199/form",
	g.Map{
		"submit":   "1",
		"callback": "http://127.0.0.1/callback?url=http://baidu.com",
	},
)
if err != nil {
	panic(err)
}
defer r.Close()
fmt.Println(r.ReadAllString())
```

传递多参数的时候用户可以使用 `&` 符号进行连接，也可以直接使用 `map`（**其实之前也提到，任意数据类型都支持，包括 `struct`**）。

### 发送 `POST` 请求，参数为 `JSON` 数据，打印出返回值

```go
r, err := g.Client().Post(
	ctx,
	"http://user.svc/v1/user/create",
	`{"passport":"john","password":"123456","password-confirm":"123456"}`,
)
if err != nil {
	panic(err)
}
defer r.Close()
fmt.Println(r.ReadAllString())
```

可以看到，通过 `gclient` 客户端发送 `JSON` 数据请求非常方便，直接通过 `Post` 方法提交即可。当没有显式设置 `Content-Type` 时，客户端会自动识别参数类型并将请求的 `Content-Type` 设置为 `application/json`。

:::warning
**关于微服务名 URL（如 `http://user.svc/...`）的提示**：如果示例中的 `user.svc` 是注册中心里的微服务名而非可解析的 DNS 域名，**自 `GoFrame v2.9.0`（`#4174`）起，`gclient` 默认不再自动读取全局 `gsvc.GetRegistry()` 开启服务发现**。你需要显式调用 `SetDiscovery` 或链式方法 `Discovery` 开启客户端服务发现，例如：

```go
r, err := g.Client().Discovery(gsvc.GetRegistry()).Post(
	ctx,
	"http://user.svc/v1/user/create",
	`{"passport":"john","password":"123456","password-confirm":"123456"}`,
)
```

详细配置请参考：[HTTPClient-服务发现与负载均衡](https://goframe.org/docs/web/http-client-discovery)。
:::

### 发送 `DELETE` 请求，打印出返回值

```go
r, err := g.Client().Delete(ctx, "http://user.svc/v1/user/delete/1", "10000")
if err != nil {
	panic(err)
}
defer r.Close()
fmt.Println(r.ReadAllString())
```

### 使用 `PostForm` 发送 `multipart/form-data` 表单

`gclient` 提供了 `PostForm` 方法用于便捷地以 `multipart/form-data` 格式提交键值对表单数据，方法会自动生成表单 `boundary` 并设置对应的 `Content-Type` 请求头（注意：这与标准库 `net/http.PostForm` 使用 `application/x-www-form-urlencoded` 不同）：

```go
func (c *Client) PostForm(ctx context.Context, url string, data map[string]string) (resp *Response, err error)
```

使用示例：

```go
r, err := g.Client().PostForm(
	ctx,
	"http://127.0.0.1:8199/form",
	map[string]string{
		"name": "john",
		"role": "admin",
	},
)
if err != nil {
	panic(err)
}
defer r.Close()
fmt.Println(r.ReadAllString())
```

### 使用 `DoRequestObj` 基于规范路由结构体发起请求

当服务端采用 `GoFrame` 规范路由定义接口时，客户端可以直接复用请求/响应结构体，通过 `DoRequestObj` 发起 HTTP 请求：

```go
func (c *Client) DoRequestObj(ctx context.Context, req, res any) error
```

该方法会自动完成以下工作：

1. 从 `req` 结构体嵌入的 `g.Meta` 标签中提取 `method` 与 `path`（若缺少任一标签将返回参数错误）；
2. 自动使用 `req` 中的同名字段替换路径参数（例如 `/user/{id}` 会被替换为 `/user/1`）；
3. 发起请求并在 `res` 非空且返回内容非空时，自动将响应结果反序列化扫描到 `res` 指针对象中。

使用示例：

```go
type UserGetReq struct {
	g.Meta `path:"/user/{id}" method:"get"`
	Id     int `json:"id"`
}

type UserGetRes struct {
	Id   int    `json:"id"`
	Name string `json:"name"`
}

var (
	req = UserGetReq{Id: 1}
	res *UserGetRes
)
err := g.Client().Prefix("http://127.0.0.1:8199").DoRequestObj(ctx, req, &res)
if err != nil {
	panic(err)
}
fmt.Printf("%+v\n", res)
```

:::tip
如果需要将服务端 API 封装为强类型客户端 SDK（包含统一响应解包、错误码还原与链路追踪等），请参考：[HTTPClient-客户端SDK](https://goframe.org/docs/web/http-client-sdk)。
:::

## `*Bytes` 及 `*Content` 方法

以 `Bytes` 及 `Content` 后缀结尾的请求方法为直接获取返回内容的**快捷方法**，这些方法将会自动读取服务端返回内容**并自动关闭请求连接**。`*Bytes` 方法用于获取 `[]byte` 类型结果，`*Content` 方法用于获取 `string` 类型结果。**需要注意的是，如果请求执行失败，返回内容将会为空。**

### 发送 `GET` 请求，获取返回值

```go
// 返回 content 为 []byte 类型
content := g.Client().GetBytes(ctx, "https://goframe.org")
```

```go
// 返回 content 为 string 类型
content := g.Client().GetContent(ctx, "https://goframe.org")
```

### 发送 `POST` 请求，获取返回值

```go
// 返回 content 为 []byte 类型
content := g.Client().PostBytes(
	ctx,
	"http://user.svc/v1/user/create",
	`{"passport":"john","password":"123456","password-confirm":"123456"}`,
)
```

```go
// 返回 content 为 string 类型
content := g.Client().PostContent(
	ctx,
	"http://user.svc/v1/user/create",
	`{"passport":"john","password":"123456","password-confirm":"123456"}`,
)
```

## `*Var` 方法

以 `Var` 后缀结尾的请求方法直接请求并获取 `HTTP` 接口结果为 `g.Var` 泛型类型，**便于下一步执行类型转换，特别是将请求结果转换到结构体对象上**。往往用于服务端返回格式为 `JSON/XML` 的情况，通过返回的 `g.Var` 泛型对象可根据需要自动解析。此外，如果请求失败或者请求结果为空，会返回一个空的 `g.Var` 泛型对象，不影响转换方法调用。

使用示例：

```go
type User struct {
	Id   int
	Name string
}
```

```go
// Struct
var user *User
g.Client().GetVar(ctx, url).Scan(&user)
```

```go
// Struct 数组
var users []*User
g.Client().GetVar(ctx, url).Scan(&users)
```
