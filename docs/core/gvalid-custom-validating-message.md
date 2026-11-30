---
title: "数据校验-自定义错误"
url: "https://goframe.org/docs/core/gvalid-custom-validating-message"
markdown_url: "https://goframe.org/docs/core/gvalid-custom-validating-message.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "核心组件"
category: "核心组件 / 数据校验"
published: "2024-10-21"
updated: "2026-02-11"
description: "介绍GoFrame框架数据校验组件如何通过i18n国际化特性自定义错误提示信息。详细讲解如何配置不同语言的错误提示文件，包括默认英文提示和中文提示的配置方法，以及如何在代码中通过上下文切换语言环境实现多语言错误提示。提供了完整的目录结构、配置文件示例和代码实现，帮助开发者快速实现国际化的数据校验错误提示功能。"
keywords: ["数据校验", "自定义错误", "GoFrame", "GoFrame框架", "i18n", "国际化", "验证消息", "中文错误提示", "英文错误提示", "错误提示配置"]
---

# 数据校验-自定义错误

数据校验组件支持`i18n`特性，内部使用了`GoFrame`框架统一的`i18n`组件实现。默认使用默认的`i18n`单例对象，即`g.I18n()`对象。

在进一步使用之前，关于`i18n`国际化功能配置及使用请参考章节：[I18N国际化](https://goframe.org/docs/core/gi18n)

## 配置示例

### 默认`i18n`错误提示

默认的英文国际化语言配置文件参考：[https://github.com/gogf/gf/tree/master/util/gvalid/i18n/en](https://github.com/gogf/gf/tree/master/util/gvalid/i18n/en)

### 中文错误提示

我们提供了建议的中文`i18n`国际化语言配置文件：[https://github.com/gogf/gf/tree/master/util/gvalid/i18n/cn](https://github.com/gogf/gf/tree/master/util/gvalid/i18n/cn)

### 默认错误提示

当在`i18n`中找不到对应规则的错误提示时，将会使用`__default__`配置的错误提示信息。往往使用在自定义规则中。

## 开发示例

我们通过中间件统一设置请求的错误提示`i18n`语言。

### 目录结构
:::warning
注意工程目录结构，以便于默认的`g.i18n()`对象能自动读取配置。有相当一部分同学倒在了这里。
:::
```
├── main.go
└── i18n
    ├── en.toml
    └── zh-CN.toml
```

### `i18n`文件

`en.toml`

```
"ReuiredUserName" = "Please input user name"
"ReuiredUserType" = "Please select user type"
```

`zh-CN.toml`

```
"ReuiredUserName" = "请输入用户名称"
"ReuiredUserType" = "请选择用户类型"
```

### 示例代码

```go
package main

import (
    "github.com/gogf/gf/v2/frame/g"
    "github.com/gogf/gf/v2/i18n/gi18n"
    "github.com/gogf/gf/v2/os/gctx"
    "github.com/gogf/gf/v2/util/gconv"
)

func main() {
    type User struct {
        Name string `v:"required#ReuiredUserName"`
        Type int    `v:"required#ReuiredUserType"`
    }
    var (
        ctx  = gctx.New()
        data = g.Map{
            "name": "john",
        }
        user  = User{}
        ctxEn = gi18n.WithLanguage(ctx, "en")
        ctxCh = gi18n.WithLanguage(ctx, "zh-CN")
    )

    if err := gconv.Scan(data, &user); err != nil {
        panic(err)
    }
    // 英文
    if err := g.Validator().Assoc(data).Data(user).Run(ctxEn); err != nil {
        g.Dump(err.String())
    }
    // 中文
    if err := g.Validator().Assoc(data).Data(user).Run(ctxCh); err != nil {
        g.Dump(err.String())
    }
}
```

执行后，终端输出：

```
Please select user type
请选择用户类型
```
