---
title: "HTTPClient - Examples"
url: "https://goframe.org/en/docs/web/http-client-example"
markdown_url: "https://goframe.org/en/docs/web/http-client-example.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Web Server"
category: "Web Server / HTTPClient"
published: "2024-11-24"
updated: "2026-12-18"
description: "A practical guide to basic HTTP client operations using gclient in the GoFrame framework, covering GET, POST, DELETE requests, file downloads, form parameters, map/struct payloads, and automatic JSON detection. Also introduces PostForm, standardized-router DoRequestObj, *Bytes/*Content/*Var shortcuts, and the v2.9.0+ requirement to explicitly enable service discovery for service-name URLs."
keywords: ["HTTP", "GoFrame", "GoFrame Framework", "HTTPClient", "gclient", "HTTP Client", "GET Request", "POST Request", "JSON Data", "DELETE Request", "PostForm", "DoRequestObj", "GetBytes", "GetContent", "GetVar", "Service Discovery"]
---

# HTTPClient - Examples

## Basic Usage

The most basic way to use the `HTTP` client is to send requests through methods named after the `HTTP Method`. **It is important to call `Close` on the returned response object to release connection resources and prevent memory leaks**. Below are some common examples of `HTTP` client requests.

### Sending a `GET` Request and Printing the Response

```go
r, err := g.Client().Get(ctx, "https://goframe.org")
if err != nil {
	panic(err)
}
defer r.Close()
fmt.Println(r.ReadAllString())
```

### Sending a `GET` Request to Download a Remote File

```go
r, err := g.Client().Get(ctx, "https://goframe.org/cover.png")
if err != nil {
	panic(err)
}
defer r.Close()
gfile.PutBytes("/Users/john/Temp/cover.png", r.ReadAll())
```

Downloading small files is very straightforward. Note that if the remote file is large, the server may return data in chunks, requiring the client to send multiple `GET` requests specifying byte ranges via request `Header`s.

### Sending a `POST` Request and Printing the Response

```go
r, err := g.Client().Post(ctx, "http://127.0.0.1:8199/form", "name=john&age=18")
if err != nil {
	panic(err)
}
defer r.Close()
fmt.Println(r.ReadAllString())
```

When passing multiple parameters as a query string, join them with `&`. Note that parameter values often need to be URL-encoded using `gurl.Encode`.

### Sending a `POST` Request with `map` Parameters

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

When passing multiple parameters, you can concatenate them with `&` or pass a `map` directly (**as mentioned previously, any data type is supported, including `struct`**).

### Sending a `POST` Request with `JSON` Data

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

As shown above, sending `JSON` data with the `gclient` client is effortless—just pass the payload to `Post`. When `Content-Type` is not explicitly set, the client automatically detects the JSON payload and sets the request `Content-Type` to `application/json`.

:::warning
**Note on Service-Name URLs (such as `http://user.svc/...`)**: If `user.svc` is a microservice name in a service registry rather than a resolvable DNS hostname, **starting in `GoFrame v2.9.0` (`#4174`), `gclient` no longer automatically reads the global `gsvc.GetRegistry()` to enable service discovery**. You must explicitly enable discovery on the client via `SetDiscovery` or the chainable `Discovery` method, for example:

```go
r, err := g.Client().Discovery(gsvc.GetRegistry()).Post(
	ctx,
	"http://user.svc/v1/user/create",
	`{"passport":"john","password":"123456","password-confirm":"123456"}`,
)
```

For full configuration details, see [HTTPClient - Service Discovery & Load Balancing](https://goframe.org/en/docs/web/http-client-discovery).
:::

### Sending a `DELETE` Request and Printing the Response

```go
r, err := g.Client().Delete(ctx, "http://user.svc/v1/user/delete/1", "10000")
if err != nil {
	panic(err)
}
defer r.Close()
fmt.Println(r.ReadAllString())
```

### Sending `multipart/form-data` Forms with `PostForm`

`gclient` provides `PostForm` to conveniently submit key-value form data in `multipart/form-data` format. It automatically generates the multipart `boundary` and sets the corresponding `Content-Type` header (note that this differs from Go's standard library `net/http.PostForm`, which sends `application/x-www-form-urlencoded`):

```go
func (c *Client) PostForm(ctx context.Context, url string, data map[string]string) (resp *Response, err error)
```

Example:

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

### Sending Requests with Standardized Router Structs via `DoRequestObj`

When the server defines APIs using `GoFrame`'s standardized routing, the client can reuse the `Req`/`Res` structs directly via `DoRequestObj`:

```go
func (c *Client) DoRequestObj(ctx context.Context, req, res any) error
```

This method automatically performs the following steps:

1. Extracts `method` and `path` from the embedded `g.Meta` tag on `req` (returning an invalid parameter error if either is missing);
2. Substitutes path placeholders using matching fields on `req` (for example, `/user/{id}` is expanded to `/user/1`);
3. Executes the HTTP request and, if `res` is non-nil and the response body is non-empty, scans the response into the pointer target `res`.

Example:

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
To wrap server APIs into a strongly typed client SDK (including unified response unwrapping, error code restoration, and distributed tracing), see [HTTPClient - Client SDK](https://goframe.org/en/docs/web/http-client-sdk).
:::

## `*Bytes` and `*Content` Methods

Request methods ending with `Bytes` and `Content` are **shortcut methods** for directly retrieving response bodies. They automatically read the content returned by the server **and close the response connection**. `*Bytes` methods return `[]byte`, while `*Content` methods return `string`. **Note that if the request fails, the returned value will be empty.**

### Sending a `GET` Request and Retrieving the Body

```go
// Returned content is of type []byte
content := g.Client().GetBytes(ctx, "https://goframe.org")
```

```go
// Returned content is of type string
content := g.Client().GetContent(ctx, "https://goframe.org")
```

### Sending a `POST` Request and Retrieving the Body

```go
// Returned content is of type []byte
content := g.Client().PostBytes(
	ctx,
	"http://user.svc/v1/user/create",
	`{"passport":"john","password":"123456","password-confirm":"123456"}`,
)
```

```go
// Returned content is of type string
content := g.Client().PostContent(
	ctx,
	"http://user.svc/v1/user/create",
	`{"passport":"john","password":"123456","password-confirm":"123456"}`,
)
```

## `*Var` Method

Request methods ending with `Var` send the request and wrap the `HTTP` response body in a generic `g.Var` object, **making subsequent type conversions—especially scanning into structs—very convenient**. This is typically used when the server returns `JSON/XML` responses. If the request fails or the response is empty, an empty `g.Var` is returned so chained conversion calls remain safe.

Example usage:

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
// Slice of structs
var users []*User
g.Client().GetVar(ctx, url).Scan(&users)
```
