---
title: "模板引擎-模板变量"
url: "https://goframe.org/docs/core/gview-variable"
markdown_url: "https://goframe.org/docs/core/gview-variable.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "核心组件"
category: "核心组件 / 模板引擎"
published: "2024-10-21"
updated: "2026-02-11"
description: "详细讲解`GoFrame`框架模板引擎中如何使用自定义对象作为模板变量。介绍了在模板中访问对象属性和调用对象方法的语法规则，说明对象指针和对象变量在方法调用上的区别。通过完整代码示例展示了如何定义带方法的结构体、如何在模板中调用这些方法，以及模板变量的传递和解析过程。特别指出方法接收器类型（指针或值）对方法调用的影响，帮助开发者避免常见错误。"
keywords: ["模板引擎", "模板变量", "自定义对象", "对象属性", "对象方法", "GoFrame", "GoFrame框架", "模板解析", "WebServer内置变量", "GoFrame教程"]
---

# 模板引擎-模板变量

## 内置变量

`WebServer`内置变量请参考[数据返回-模板解析](https://goframe.org/docs/web/response-template)章节。

## 变量对象

我们可以在模板中使用自定义的对象，并可在模板中访问对象的属性及调用其方法。

示例：

```go
package main

import (
    "context"
    "github.com/gogf/gf/v2/frame/g"
)

type T struct {
    Name string
}

func (t *T) Hello(name string) string {
    return "Hello " + name
}

func (t *T) Test() string {
    return "This is test"
}

func main() {
    t := &T{"John"}
    v := g.View()
    content := `{{.t.Hello "there"}}, my name's {{.t.Name}}. {{.t.Test}}.`
    if r, err := v.ParseContent(context.TODO(), content, g.Map{"t": t}); err != nil {
        g.Dump(err)
    } else {
        g.Dump(r)
    }
}
```

其中，赋值给模板的变量既可以是`对象指针`也可以是`对象变量`。但是注意定义的对象方法，如果为对象指针那么只能调用方法接收器为对象指针的方法；如果为对象变量，那么只能调用方法接收器为对象的方法。

执行后，输出结果为：

```
Hello there, my name's John. This is test.
```
