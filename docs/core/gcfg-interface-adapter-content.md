---
title: "配置管理-AdapterContent"
url: "https://goframe.org/docs/core/gcfg-interface-adapter-content"
markdown_url: "https://goframe.org/docs/core/gcfg-interface-adapter-content.md"
locale: "zh-Hans"
version: "2.7.x"
section: "文档"
category: "文档"
published: "2024-11-13"
updated: "2024-11-13"
description: "使用GoFrame框架中的AdapterContent接口来管理配置。用户可以通过给定具体的配置内容生成相应的Adapter接口对象，支持多种格式。通过示例代码展示了如何使用g.Cfg单例对象进行基于文件的配置管理。"
keywords: ["GoFrame", "GoFrame框架", "配置管理", "AdapterContent", "配置内容", "配置格式", "g.Cfg单例", "gcfg", "配置示例", "Golang框架"]
---

# 配置管理-AdapterContent

## `AdapterContent`

`AdapterContent` 是基于配置内容的实现，用户可以给定具体的配置内容，生成 `Adapter` 接口对象。配置内容支持多种格式，格式列表同配置管理组件。

## 使用示例

大部分场景下，我们可以通过框架已经封装好的g.Cfg单例对象来便捷使用基于文件的配置管理实现。例如：

```go
package main

import (
    "fmt"

    "github.com/gogf/gf/v2/os/gcfg"
    "github.com/gogf/gf/v2/os/gctx"
)

const content = `
server:
  address:     ":8888"
  openapiPath: "/api.json"
  swaggerPath: "/swagger"
  dumpRouterMap: false

database:
  default:
    link:  "mysql:root:12345678@tcp(127.0.0.1:3306)/test"
    debug:  true
`

func main() {
    var ctx = gctx.New()
    adapter, err := gcfg.NewAdapterContent(content)
    if err != nil {
        panic(err)
    }
    config := gcfg.NewWithAdapter(adapter)
    fmt.Println(config.MustGet(ctx, "server.address").String())
    fmt.Println(config.MustGet(ctx, "database.default").Map())
}
```

运行后，终端输出：

```html
:8888
map[debug:true link:mysql:root:12345678@tcp(127.0.0.1:3306)/test]
```
