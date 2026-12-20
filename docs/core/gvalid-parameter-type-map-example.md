---
title: "Map校验-基本使用"
url: "https://goframe.org/docs/core/gvalid-parameter-type-map-example"
markdown_url: "https://goframe.org/docs/core/gvalid-parameter-type-map-example.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "核心组件"
category: "核心组件 / 数据校验 / 数据校验-参数类型 / 数据校验-Map校验"
published: "2024-10-21"
updated: "2026-12-18"
description: "详细讲解 `GoFrame` 框架 `gvalid` 组件中对 `Map` 类型数据进行校验的基本使用方法。包括两个实用示例：使用默认错误提示进行校验，以及使用自定义错误提示进行校验。展示如何通过链式方法 `Rules` 和 `Messages` 传入校验规则与提示文案，对 `passport`、`password` 等字段应用 `required`、`length`、`same` 等校验规则，演示错误信息的返回格式和处理方式。"
keywords: ["GoFrame", "GoFrame框架", "数据校验", "gvalid", "参数校验", "Map校验", "自定义错误提示", "默认错误提示", "校验规则", "Rules", "Messages", "Maps", "链式操作", "same规则", "length规则", "代码示例"]
---

# Map校验-基本使用

## 默认错误提示

```go
package main

import (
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
        rules = map[string]string{
            "passport":  "required|length:6,16",
            "password":  "required|length:6,16|same:password2",
            "password2": "required|length:6,16",
        }
    )
    err := g.Validator().Rules(rules).Data(params).Run(ctx)
    if err != nil {
        g.Dump(err.Maps())
    }
}
```

执行后，终端输出：

```javascript
{
    "passport": {
        "required": "The passport field is required",
        "length":   "The passport value `` length must be between 6 and 16",
    },
    "password": {
        "same": "The password value `123456` must be the same as field password2 value `1234567`",
    },
}
```

## 自定义错误提示

```go
package main

import (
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
        rules = map[string]string{
            "passport":  "required|length:6,16",
            "password":  "required|length:6,16|same:password2",
            "password2": "required|length:6,16",
        }
        messages = map[string]interface{}{
            "passport": "账号不能为空|账号长度应当在{min}到{max}之间",
            "password": map[string]string{
                "required": "密码不能为空",
                "same":     "两次密码输入不相等",
            },
        }
    )

    err := g.Validator().Messages(messages).Rules(rules).Data(params).Run(ctx)
    if err != nil {
        g.Dump(err.Maps())
    }
}
```

该示例同时也展示了`messages`自定义错误信息传递的两种数据类型，`string`或者`map[string]string`。其中`map[string]string`类型参数需要指定对应字段、对应规则的错误提示信息，是一个二维的“关联数组”。该示例执行后，终端输出：

```javascript
{
    "passport": {
            "length": "账号长度应当在6到16之间",
            "required": "账号不能为空"
    },
    "password": {
            "same": "两次密码输入不相等"
    }
}
```
