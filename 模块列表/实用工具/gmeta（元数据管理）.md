---
title: "gmeta（元数据管理）"
url: "https://goframe.org/模块列表/实用工具/gmeta（元数据管理）"
markdown_url: "https://goframe.org/模块列表/实用工具/gmeta（元数据管理）.md"
locale: "zh-Hans"
version: "1.16.x"
section: "文档"
category: "文档"
published: "2024-10-31"
updated: "2024-10-31"
description: "基本介绍"
---

# gmeta（元数据管理）

## 基本介绍

主要用于嵌入到用户自定义的结构体中，并且通过标签的形式给 `gmeta` 包的结构体打上自定义的标签内容（元数据），并在运行时可以特定方法动态获取这些自定义的标签内容。

`gmeta` 内部使用了缓存特性，因此获取元数据的执行效率非常高效。

**使用方式：**

```go
import "github.com/gogf/gf/util/gmeta"
```

**接口文档**：

[https://pkg.go.dev/github.com/gogf/gf/util/gmeta](https://pkg.go.dev/github.com/gogf/gf/util/gmeta)

**方法列表：**

```go
func Data(object interface{}) map[string]interface{}
func Get(object interface{}, key string) *gvar.Var
```

## 使用示例

### `Data` 方法

`Data` 方法用于获取指定 `struct` 对象的元数据标签，构成 `map` 返回。

```go
package main

import (
    "fmt"
    "github.com/gogf/gf/frame/g"
    "github.com/gogf/gf/util/gmeta"
)

func main() {
    type User struct {
        gmeta.Meta `orm:"user" db:"mysql"`
        Id         int
        Name       string
    }
    g.Dump(gmeta.Data(User{}))
}
```

执行后，终端输出：

```
{
    "db": "mysql",
    "orm": "user"
}
```

### `Get` 方法

`Get` 方法用于获取指定 `struct` 对象中指定名称的元数据标签信息。

```go
package main

import (
    "fmt"
    "github.com/gogf/gf/util/gmeta"
)

func main() {
    type User struct {
        gmeta.Meta `orm:"user" db:"mysql"`
        Id         int
        Name       string
    }
    user := User{}
    fmt.Println(gmeta.Get(user, "orm").String())
    fmt.Println(gmeta.Get(user, "db").String())
}
```

执行后，终端输出：

```user
mysql
```
