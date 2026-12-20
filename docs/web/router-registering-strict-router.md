---
title: "路由注册-规范路由"
url: "https://goframe.org/docs/web/router-registering-strict-router"
markdown_url: "https://goframe.org/docs/web/router-registering-strict-router.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "WEB 服务开发"
category: "WEB 服务开发 / 路由管理 / 路由管理-路由注册 / 路由注册-规范路由"
published: "2024-10-21"
updated: "2024-11-11"
description: "GoFrame框架的规范路由注册方式，适合复杂项目和团队协作。新版本从v2.0开始支持，涵盖API结构化设计、参数风格定义、接口文档自动生成及同步维护等特性。"
keywords: ["GoFrame", "GoFrame框架", "路由注册", "规范路由", "API设计", "接口文档", "OpenAPIv3", "SwaggerUI", "HTTP Server", "团队协作"]
---

# 路由注册-规范路由

## 基本介绍

从 `v2.0` 版本开始，框架的 `Server` 组件额外提供了规范化的路由注册方式，更加适合团队规范化的使用场景、业务复杂度更高的项目。规范路由实现了以下特性：

- 规范化 `API` 按照结构化编程设计
- 规范化 `API` 接口方法参数风格定义
- 更加简化的路由注册与维护
- 统一接口返回数据格式设计
- 保障代码与接口文档同步维护
- 自动的 `API` 参数对象化接收与校验
- 自动生成基于标准 `OpenAPIv3` 协议的接口文档
- 自动生成 `SwaggerUI` 页面
:::tip
注意一下哦： **规范路由** 与原有的 **函数、对象、分组** 路由方式都是框架的 `HTTP Server` 组件并存支持的路由注册方式，是为了解决一些规范化和自动化管理接口的场景，更适用于团队多人协作使用。其他的路由方式，特别是框架 `v1` 版本的函数、对象注册方式也是在新版本支持的哈！看个人使用习惯进行合理选择哟。
:::

## 相关文档

## 目录导航

- [规范路由-基本示例](https://goframe.org/docs/web/router-registering-strict-router-example.md)：通过一个完整可运行的 Hello 服务示例演示 GoFrame 框架规范路由的核心使用流程，全面涵盖 config.yaml 配置文件设置、请求与响应结构体定义、Group.Bind 统一路由注册、OpenAPIv3 接口文档与…
- [规范路由-如何使用](https://goframe.org/docs/web/router-registering-strict-router-usage.md)：详细讲解 GoFrame v2 规范路由的完整用法，涵盖路由方法签名与返回类型说明（v2.8.0 起取消 Req/Res 后缀强制限制并支持泛型与非结构体指针返回）、Group.Bind 与 BindHandler 统一注册、规范参数结构…
- [规范路由-常见问题](https://goframe.org/docs/web/router-registering-strict-router-faq.md)：汇总 GoFrame v2 规范路由开发中的高频常见问题与解决方案，包括同一接口绑定多种 HTTP Method 或使用 method:"all" 绑定全部请求方法、通过 v2.10.4 新增的 body:"*" 标签在请求结构体 Req…
