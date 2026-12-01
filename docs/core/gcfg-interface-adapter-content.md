---
title: "配置管理-AdapterContent"
url: "https://goframe.org/docs/core/gcfg-interface-adapter-content"
markdown_url: "https://goframe.org/docs/core/gcfg-interface-adapter-content.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "核心组件"
category: "核心组件 / 配置管理 / 配置管理-接口化设计"
published: "2024-10-21"
updated: "2026-02-11"
description: "详细介绍`GoFrame`框架`gcfg`组件中`AdapterContent`接口的使用，基于配置内容实现，用户可直接提供具体的配置内容生成`Adapter`接口对象。支持多种配置格式（YAML、JSON、TOML等）。通过代码示例展示如何使用`gcfg.NewAdapterContent`方法创建基于内容的配置管理对象，无需依赖外部配置文件，适用于嵌入式配置场景。"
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
