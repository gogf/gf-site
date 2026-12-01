---
title: "模板函数-自定义函数"
url: "https://goframe.org/docs/core/gview-funcs-custom"
markdown_url: "https://goframe.org/docs/core/gview-funcs-custom.md"
locale: "zh-Hans"
version: "2.8.x"
section: "文档"
category: "文档"
published: "2025-03-17"
updated: "2025-03-17"
description: "在GoFrame框架中自定义模板函数，开发者可以将这些函数全局绑定到指定的视图对象中。此外，还可以将自定义对象赋值给模板并通过该对象调用其封装的方法。示例代码展示了如何定义和绑定模板函数，以及使用普通方式和管道方式传递参数进行模板解析。"
keywords: ["GoFrame", "GoFrame框架", "模板函数", "自定义函数", "视图对象", "全局绑定", "对象赋值", "方法调用", "管道传参", "模板解析"]
---

# 模板函数-自定义函数

## 基本介绍

开发者可以自定义模板函数，全局绑定模板函数到指定的视图对象中。
:::tip
也可以将自定义的对象赋值给模板，随后通过对象来调用其封装的方法。
:::
## 使用示例

```go
package main

import (
    "context"
    "fmt"
    "github.com/gogf/gf/v2/frame/g"
)

// 用于测试的带参数的内置函数
func funcHello(name string) string {
    return fmt.Sprintf(`Hello %s`, name)
}

func main() {
    // 绑定全局的模板函数
    g.View().BindFunc("hello", funcHello)

    // 普通方式传参
    parsed1, err := g.View().ParseContent(context.TODO(), `{{hello "GoFrame"}}`, nil)
    if err != nil {
        panic(err)
    }
    fmt.Println(string(parsed1))

    // 通过管道传参
    parsed2, err := g.View().ParseContent(context.TODO(), `{{"GoFrame" | hello}}`, nil)
    if err != nil {
        panic(err)
    }
    fmt.Println(string(parsed2))
}
```

执行后，输出结果为：

```
Hello GoFrame
Hello GoFrame
```
