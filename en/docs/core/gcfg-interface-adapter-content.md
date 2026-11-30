---
title: "Configuration - AdapterContent"
url: "https://goframe.org/en/docs/core/gcfg-interface-adapter-content"
markdown_url: "https://goframe.org/en/docs/core/gcfg-interface-adapter-content.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Core Components"
category: "Core Components / Configuration / 配置管理-接口化设计"
published: "2024-11-24"
updated: "2024-11-24"
description: "Use the AdapterContent interface in the GoFrame framework to manage configurations. Users can generate the corresponding Adapter interface object by providing specific configuration content, supporting multiple formats. Example code demonstrates how to use the g.Cfg singleton for file-based configuration management."
keywords: ["GoFrame", "GoFrame Framework", "Configuration Management", "AdapterContent", "Configuration Content", "Configuration Format", "g.Cfg Singleton", "gcfg", "Configuration Example", "Golang Framework"]
---

# Configuration - AdapterContent

## `AdapterContent`

`AdapterContent` is an implementation based on configuration content, allowing users to generate an `Adapter` interface object by providing specific configuration content. The configuration content supports multiple formats, which are consistent with the configuration management component.

## Usage Example

In most scenarios, we can conveniently use file-based configuration management through the g.Cfg singleton object already encapsulated by the framework. For example:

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

After running, the terminal outputs:

```html
:8888
map[debug:true link:mysql:root:12345678@tcp(127.0.0.1:3306)/test]
```
