---
title: "请求输入-复杂参数"
url: "https://goframe.org/docs/web/request-complicated-parameters"
markdown_url: "https://goframe.org/docs/web/request-complicated-parameters.md"
locale: "zh-Hans"
version: "2.7.x"
section: "文档"
category: "文档"
published: "2024-11-13"
updated: "2024-11-13"
description: "在使用GoFrame框架构建的应用中，通过Query或Form参数实现复杂参数传递。文中详细阐述了同名参数、数组参数及Map参数的提交格式及其在服务端的解析方式，并给出相应的代码示例。建议在遇到复杂参数传递场景时，尽量使用JSON数据编码进行管理和维护。"
keywords: ["GoFrame", "GoFrame框架", "复杂参数", "请求输入", "Query参数", "Form参数", "JSON数据", "HTTP Server", "数组参数", "Map参数"]
---

# 请求输入-复杂参数

:::tip
本章节的复杂参数针对于传统的 `Query` 或者 `Form` 参数传递，由于这两种参数传递方式对复杂参数传递的管理维护不是很优雅，因为我们推荐大家遇到复杂参数传递的场景尽量使用 `JSON` 数据编码来管理维护。
:::
## 复杂参数

`ghttp.Request` 对象支持智能的参数类型解析（不区分请求提交方式及请求提交类型），以下为提交参数示例以及服务端对应解析的变量类型：

| Parameter | Variable |
| --- | --- |
| `k=m&k=n` | `map[k:n]` |
| `k1=m&k2=n` | `map[k1:m k2:n]` |
| `k[]=m&k[]=n` | `map[k:[m n]]` |
| `k[a][]=m&k[a][]=n` | `map[k:map[a:[m n]]]` |
| `k[a]=m&k[b]=n` | `map[k:map[a:m b:n]]` |
| `k[a][a]=m&k[a][b]=n` | `map[k:map[a:map[a:m b:n]]]` |
| `k=m&k[a]=n` | `error` |

## 同名参数

同名参数提交格式形如： `k=v1&k=v2` ，后续的变量值将会覆盖前面的变量值。

```go
package main

import (
    "github.com/gogf/gf/v2/frame/g"
    "github.com/gogf/gf/v2/net/ghttp"
)

func main() {
    s := g.Server()
    s.BindHandler("/", func(r *ghttp.Request) {
        r.Response.Write(r.Get("name"))
    })
    s.SetPort(8199)
    s.Run()
}
```

执行后，我们访问 [http://127.0.0.1:8199/?name=john&name=smith](http://127.0.0.1:8199/?name=john&name=smith) 后，将会得到返回值 `smith` 。

注意：框架的 `HTTP Server` 在这块的处理逻辑参考 `PHP`，会和 `Go` 标准库的处理逻辑有所差异。在 `Go` 标准库 `net/http` 处理中，提交的同名参数将会被转换为字符串数组。

## 数组参数

数组参数提交格式形如： `k[]=v1&k[]=v2`，即以空的中括号 `[]` 来表示数组参数。

```go
package main

import (
    "github.com/gogf/gf/v2/frame/g"
    "github.com/gogf/gf/v2/net/ghttp"
)

func main() {
    s := g.Server()
    s.BindHandler("/", func(r *ghttp.Request) {
        r.Response.Write(r.Get("array"))
    })
    s.SetPort(8199)
    s.Run()
}
```

执行后，我们访问 [http://127.0.0.1:8199/?array\[\]=john&array\[\]=smith](http://127.0.0.1:8199/?array[]=john&array[]=smith) 后，将会得到返回值 `["john","smith"]` 。
:::warning
注意：如果传递的参数带有中括号以及 **索引号**，那么该参数按照前面介绍的复杂参数转换规则将会被转换为 `map`。例如， `array[0]=john&array[1]=smith`，将会被转换为 `map{"0":"john","1":"smith"}`。
:::
## `Map` 参数

`Map` 参数提交格式形如： `k[a]=m&k[b]=n`，并且支持多级 `Map`，例如： `k[a][a]=m&k[a][b]=n`。

```go
package main

import (
    "github.com/gogf/gf/v2/frame/g"
    "github.com/gogf/gf/v2/net/ghttp"
)

func main() {
    s := g.Server()
    s.BindHandler("/", func(r *ghttp.Request) {
        r.Response.Write(r.Get("map"))
    })
    s.SetPort(8199)
    s.Run()
}
```

执行后，我们访问 [http://127.0.0.1:8199/?map\[id\]=1&map\[name\]=john](http://127.0.0.1:8199/?map[id]=1&map[name]=john) 后，将会得到返回值 `{"id":"1","name":"john"}` 。

我们再试试多级 `Map`，手动访问以下地址

[http://127.0.0.1:8199/?map\[user1\]\[id\]=1&map\[user1\]\[name\]=john&map\[user2\]\[id\]=2&map\[user2\]\[name\]=smith](http://127.0.0.1:8199/?map[user1][id]=1&map[user1][name]=john&map[user2][id]=2&map[user2][name]=smith)

将会得到返回值 `{"user1":{"id":"1","name":"john"},"user2":{"id":"2","name":"smith"}}` 。
