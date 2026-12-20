---
title: "Map校验-校验顺序性"
url: "https://goframe.org/docs/core/gvalid-parameter-type-map-sequence"
markdown_url: "https://goframe.org/docs/core/gvalid-parameter-type-map-sequence.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "核心组件"
category: "核心组件 / 数据校验 / 数据校验-参数类型 / 数据校验-Map校验"
published: "2024-10-21"
updated: "2026-12-18"
description: "详细讲解 `GoFrame` 框架 `gvalid` 组件中实现 `Map` 校验顺序性的方法。由于 `Golang` 中 `map` 类型具有无序性导致校验结果随机，通过将 `rules` 参数类型修改为 `[]string` 切片类型，并按照 `字段@规则#错误提示` 的格式编写，即可确保返回的错误信息顺序与设定规则一致，同时支持通过链式方法 `.Messages(...)` 传入自定义错误提示，并结合 `FirstItem` 和 `FirstError` 获取确定顺序的首个错误。"
keywords: ["GoFrame", "GoFrame框架", "数据校验", "gvalid", "Map校验", "校验顺序性", "参数校验", "golang", "map类型", "切片规则", "规则排序", "FirstItem", "FirstError", "Messages", "校验错误信息", "链式调用"]
---

# Map校验-校验顺序性

## 基本介绍

如果将之前的示例代码多执行几次之后会发现，返回的结果是没有排序的，而且字段及规则输出的先后顺序完全是随机的。即使我们使用 `FirstItem`、`FirstError()` 等其他方法获取校验结果也是一样，返回的校验结果不固定。那是因为校验的规则我们传递的是 `map` 类型，而 `golang` 的 `map` 类型并不具有有序性，因此校验的结果和规则一样是随机的，同一个校验结果的同一个校验方法多次获取结果值返回的可能也不一样了。

## 顺序校验

我们来改进一下以上的示例：校验结果中如果不满足 `required` 那么返回对应的错误信息，否则才是后续的校验错误信息；也就是说，返回的错误信息应当和我设定规则时的顺序一致。如下：

```go
package main

import (
    "fmt"
    "github.com/gogf/gf/v2/frame/g"
    "github.com/gogf/gf/v2/os/gctx"
)

func main() {
    var (
        ctx    = gctx.New()
        params = map[string]interface{}{
            "passport":  "",
            "password":  "123456",
            "password2": "1234567",
        }
        rules = []string{
            "passport@required|length:6,16#账号不能为空|账号长度应当在{min}到{max}之间",
            "password@required|length:6,16|same:password2#密码不能为空|密码长度应当在{min}到{max}之间|两次密码输入不相等",
            "password2@required|length:6,16#",
        }
    )
    err := g.Validator().Rules(rules).Data(params).Run(ctx)
    if err != nil {
        fmt.Println(err.Map())
        fmt.Println(err.FirstItem())
        fmt.Println(err.FirstError())
    }
}
```

执行后，终端输出：

```
map[length:账号长度应当在6到16之间 required:账号不能为空]
passport map[length:账号长度应当在6到16之间 required:账号不能为空]
账号不能为空
```

可以看到，我们想要校验结果满足顺序性，只需要将 `rules` 参数的类型修改为 `[]string`，按照一定的规则设定即可；并且自定义错误提示既可以内联定义到 `rules` 参数中（`#错误提示`），也可以通过链式方法 `.Messages(...)` 单独传入。`rules` 中的校验规则编写请参考章节：[Struct校验-基本使用](https://goframe.org/docs/core/gvalid-parameter-type-struct-example)。
