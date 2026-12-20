---
title: "自定义规则-完整数据校验"
url: "https://goframe.org/docs/core/gvalid-custom-rules-handle-input-parameters"
markdown_url: "https://goframe.org/docs/core/gvalid-custom-rules-handle-input-parameters.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "核心组件"
category: "核心组件 / 数据校验 / 数据校验-自定义规则"
published: "2024-10-21"
updated: "2026-12-18"
description: "详细讲解 `GoFrame` 框架 `gvalid` 组件如何使用自定义规则对结构体进行完整数据校验。通过在结构体中嵌入 `g.Meta` 元数据并绑定自定义校验规则名称，调用 `g.Validator().RuleFunc(...).Data(user).Run(ctx)` 即可实现对整个结构体对象的自定义校验。以 `UserCreateReq` 为例，演示如何编写自定义规则函数并结合数据库查询校验用户名唯一性。"
keywords: ["GoFrame", "GoFrame框架", "数据校验", "gvalid", "自定义规则", "完整数据校验", "g.Meta", "元数据", "RuleFunc", "RuleFuncInput", "结构体校验", "UserCreateReq", "唯一性校验", "数据库校验", "Validator", "Run"]
---

# 自定义规则-完整数据校验

## 基本介绍

大家也许已经注意到，当我们给定一个`struct`时，我们的规则只能对其中的键值或者属性进行校验，如果我们想要通过规则完整校验`struct`这个对象时，居然无法注册校验组件的自定义校验规则。当然，我们的校验组件也支持直接校验当前的`struct`对象。我们来看一个例子，在这个例子中，我们需要对创建的用户请求进行完整的自定义校验，并注册一个`UserCreateReq`的校验规则来实现。

## 使用示例

```go
package main

import (
    "context"
    "fmt"
    "github.com/gogf/gf/v2/database/gdb"
    "github.com/gogf/gf/v2/errors/gerror"
    "github.com/gogf/gf/v2/frame/g"
    "github.com/gogf/gf/v2/os/gctx"
    "github.com/gogf/gf/v2/util/gvalid"
    "time"
)

type UserCreateReq struct {
    g.Meta `v:"UserCreateReq"`
    Name   string
    Pass   string
}

func RuleUserCreateReq(ctx context.Context, in gvalid.RuleFuncInput) error {
    var req *UserCreateReq
    if err := in.Data.Scan(&req); err != nil {
        return gerror.Wrap(err, `Scan data to UserCreateReq failed`)
    }
    // SELECT COUNT(*) FROM `user` WHERE `name` = xxx
    count, err := g.Model("user").Ctx(ctx).Cache(gdb.CacheOption{
        Duration: time.Hour,
        Name:     "",
        Force:    false,
    }).Where("name", req.Name).Count()
    if err != nil {
        return err
    }
    if count > 0 {
        return gerror.Newf(`The name "%s" is already taken by others`, req.Name)
    }
    return nil
}

func main() {
    var (
        ctx  = gctx.New()
        user = &UserCreateReq{
            Name: "john",
            Pass: "123456",
        }
    )
    err := g.Validator().RuleFunc("UserCreateReq", RuleUserCreateReq).Data(user).Run(ctx)
    fmt.Println(err)
}
```

可以看到，我们通过给结构体嵌入 `g.Meta` 元数据并绑定 `UserCreateReq` 自定义规则，`g.Meta` 作为结构体的一部分，当我们通过 `Data(user).Run(ctx)` 校验该结构体对象时，便会自动触发 `UserCreateReq` 规则来对整个结构体对象执行校验。

上面的例子执行后，终端输出：

```text
The name "john" is already taken by others
```
