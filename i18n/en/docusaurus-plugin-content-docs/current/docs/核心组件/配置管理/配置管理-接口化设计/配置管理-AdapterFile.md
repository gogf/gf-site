---
slug: '/docs/core/gcfg-interface-adapter-file'
title: 'Configuration - AdapterFile'
sidebar_position: 0
hide_title: true
keywords: [GoFrame, GoFrame Framework, Configuration Management, AdapterFile, g.Cfg Object, File-Based Configuration, gcfg.NewWithAdapter, Configuration Component, Configuration Loading, Golang]
description: 'Comprehensive guide to AdapterFile in the GoFrame gcfg component, the default file-based configuration management implementation. Covers two usage approaches: convenient access via the g.Cfg() singleton object, or creating a custom configuration manager via gcfg.NewWithAdapter, with complete YAML and Go examples for loading and reading server and database configurations.'
---

## `AdapterFile`

`AdapterFile` is the framework's default configuration management implementation, providing file-based configuration loading and reading.

## Using via the `g.Cfg` Singleton Object

In most scenarios, you can conveniently use the file-based configuration management implementation through the framework's encapsulated `g.Cfg` singleton object. For example:

`config.yaml`

```yaml
server:
  address:     ":8888"
  openapiPath: "/api.json"
  swaggerPath: "/swagger"
  dumpRouterMap: false

database:
  default:
    link:  "mysql:root:12345678@tcp(127.0.0.1:3306)/test"
    debug:  true
```

`main.go`

```go
package main

import (
    "fmt"

    "github.com/gogf/gf/v2/frame/g"
    "github.com/gogf/gf/v2/os/gctx"
)

func main() {
    var ctx = gctx.New()
    fmt.Println(g.Cfg().MustGet(ctx, "server.address").String())
    fmt.Println(g.Cfg().MustGet(ctx, "database.default").Map())
}
```

After running, the terminal outputs:

```text
:8888
map[debug:true link:mysql:root:12345678@tcp(127.0.0.1:3306)/test]
```

## Using via `gcfg.NewWithAdapter`

You can also create a configuration management object based on a given `Adapter` using the configuration component's `NewWithAdapter` method—in this case, passing an `AdapterFile` adapter instance.

`config.yaml`

```yaml
server:
  address:     ":8888"
  openapiPath: "/api.json"
  swaggerPath: "/swagger"
  dumpRouterMap: false

database:
  default:
    link:  "mysql:root:12345678@tcp(127.0.0.1:3306)/test"
    debug:  true
```

`main.go`

```go
package main

import (
    "fmt"

    "github.com/gogf/gf/v2/os/gcfg"
    "github.com/gogf/gf/v2/os/gctx"
)

func main() {
    var ctx = gctx.New()
    adapter, err := gcfg.NewAdapterFile("config")
    if err != nil {
        panic(err)
    }
    config := gcfg.NewWithAdapter(adapter)
    fmt.Println(config.MustGet(ctx, "server.address").String())
    fmt.Println(config.MustGet(ctx, "database.default").Map())
}
```

After running, the terminal outputs:

```text
:8888
map[debug:true link:mysql:root:12345678@tcp(127.0.0.1:3306)/test]
```
