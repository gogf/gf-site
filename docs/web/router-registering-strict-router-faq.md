---
title: "规范路由-常见问题"
url: "https://goframe.org/docs/web/router-registering-strict-router-faq"
markdown_url: "https://goframe.org/docs/web/router-registering-strict-router-faq.md"
locale: "zh-Hans"
version: "2.8.x"
section: "文档"
category: "文档"
published: "2025-03-17"
updated: "2025-03-17"
description: "在使用GoFrame框架的规范路由下，如何支持同一接口的多种HTTP Method提交方式。在设计RESTful接口时，每个API应有明确的HTTP Method对应，如创建用户、获取用户列表等。如果需要一个接口支持多个HTTP Method，可以通过Meta标签设置。此外，介绍如何使用类型别名让Response结构体的Data字段返回数组形式。"
keywords: ["GoFrame", "GoFrame框架", "规范路由", "HTTP Method", "RESTful接口", "API设计", "用户接口", "CRUD操作", "Meta标签", "Response结构体"]
---

# 规范路由-常见问题

## 在规范路由下，同一接口如何支持多种 `HTTP Method` 提交方式

首先，一个接口应当只做一件事情， `HTTP Method` 是有意义的（例如 `RESTful` 接口风格设计），一个接口支持多种 `HTTP Method` 方式通常是接口设计不合理，建议重新审视接口设计。

通常是不存在一个 `API` 需要绑定多个 `HTTP Method` 的场景的。例如，拿用户接口来讲，一个 `CRUD` 接口在 `RESTful` 实现应当有 `4-5` 个 `API` 定义，实现不同的业务逻辑。那么可能存在以下 `API` 定义的 `RESTful` 接口：

```
接口名称    Method    Path
创建用户    PUT       /user
用户列表    GET       /user
用户详情    GET       /user/{uid}
修改用户    POST      /user/{uid}
删除用户    DELETE    /user/{uid}
```

如果确实存在一个接口支持多个 `HTTP Method` 的场景，那么可以通过在 `Meta` 标签中的 `method` 属性中使用英文 `,` 号分隔各个 `HTTP Method` 即可，例如：

```go
type SaveReq struct {
    g.Meta `path:"/user/{uid}" method:"put,post" summary:"保存用户" tags:"用户管理"`
    Uid    int64  `dc:"用户ID"`
    Name   string `dc:"用户名"`
    // ...
}
```

## 使用默认提供的 `Response` 结构体，如何让 `Data` 字段只返回数组而无需指定名称的键值对

使用类型别名即可。

源码地址： [gf/example/httpserver/response-with-json-array](https://github.com/gogf/gf/tree/master/example/httpserver/response-with-json-array)

结果示例：

![](https://goframe.org/markdown/ad6f068521ad869d5b9c9f4be3f44681.png)
