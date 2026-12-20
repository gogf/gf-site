---
title: "模板引擎-模板变量"
url: "https://goframe.org/docs/core/gview-variable"
markdown_url: "https://goframe.org/docs/core/gview-variable.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "核心组件"
category: "核心组件 / 模板引擎"
published: "2024-10-21"
updated: "2026-12-18"
description: "详细讲解 GoFrame 框架模板引擎 gview 中的内置模板变量与自定义变量对象用法。介绍 gview 自动注入的框架版本号变量 {{.version}} 和国际化语言变量 {{.I18nLanguage}}，并链接 WebServer 视图内置变量说明；同时通过完整示例演示如何在模板中访问结构体导出属性与调用对象方法，准确阐明 Go 语言方法集规则下指针类型 *T 与值类型 T 在指针接收器和值接收器方法调用上的区别。"
keywords: ["GoFrame", "GoFrame框架", "模板引擎", "gview", "模板变量", "内置变量", "version", "I18nLanguage", "变量对象", "自定义对象", "对象属性", "对象方法", "指针接收器", "值接收器", "模板解析", "WebServer内置变量"]
---

# 模板引擎-模板变量

## 内置变量

### `gview` 内置模板变量

`gview` 模板引擎在执行解析时会自动注入以下内置模板变量：

| 变量名 | 示例 | 说明 |
| --- | --- | --- |
| `version` | `{{.version}}` | 当前使用的 `GoFrame` 框架版本号（值为 `gf.VERSION`，例如 `v2.10.6`）。 |
| `I18nLanguage` | `{{.I18nLanguage}}` | 当前国际化语言标识。当未在模板参数中显式指定 `I18nLanguage` 且上下文 `ctx` 中通过 `gi18n.WithLanguage` 设置了语言时，`gview` 会自动将其注入到模板变量中；若显式传入该变量，则会覆盖本次渲染使用的 `i18n` 语言。 |

示例：

```go
package main

import (
    "context"
    "fmt"

    "github.com/gogf/gf/v2/frame/g"
    "github.com/gogf/gf/v2/i18n/gi18n"
)

func main() {
    ctx := gi18n.WithLanguage(context.Background(), "zh-CN")
    content := `GoFrame: {{.version}}, Lang: {{.I18nLanguage}}`
    res, err := g.View().ParseContent(ctx, content)
    if err != nil {
        panic(err)
    }
    fmt.Println(res)
    // Output:
    // GoFrame: v2.10.6, Lang: zh-CN
}
```

### `WebServer` 内置模板变量

在 `WebServer` 中通过 `r.Response.WriteTpl*` / `r.Response.ParseTpl*` 渲染模板时，框架还会自动注入 `Form`、`Query`、`Request`、`Cookie`、`Session`、`Config` 等请求与配置内置变量，详见 [数据返回-模板解析](https://goframe.org/docs/web/response-template) 章节。

## 变量对象

我们可以在模板中传入自定义的结构体对象，并在模板中访问对象的导出字段（首字母大写）及调用其导出方法。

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

// 指针接收器方法
func (t *T) Hello(name string) string {
    return "Hello " + name
}

// 值接收器方法
func (t T) Test() string {
    return "This is test"
}

func main() {
    t := &T{Name: "John"}
    v := g.View()
    content := `{{.t.Hello "there"}}, my name's {{.t.Name}}. {{.t.Test}}.`
    if r, err := v.ParseContent(context.TODO(), content, g.Map{"t": t}); err != nil {
        g.Dump(err)
    } else {
        g.Dump(r)
    }
}
```

执行后，输出结果为：

```text
"Hello there, my name's John. This is test."
```

:::note 关于方法接收器（值类型与指针类型）的调用规则
根据 `Go` 语言的方法集（Method Sets）规范，赋值给模板变量的对象既可以是**对象指针** `*T`，也可以是**对象值** `T`，两者在模板中可调用的方法范围不同：
1. **传入对象指针 `*T` 时**：`*T` 的方法集同时包含**指针接收器方法 `(t *T)`** 和**值接收器方法 `(t T)`**，因此两类方法均可在模板中正常调用（如上例所示）。
2. **传入对象值 `T` 时**：由于模板变量保存在 `map[string]any` 中不可取址，`T` 的方法集仅包含**值接收器方法 `(t T)`**，无法调用指针接收器方法 `(t *T)`。

因此，如果结构体定义了指针接收器方法，请向模板传入对象指针 `&T{...}`。
:::
