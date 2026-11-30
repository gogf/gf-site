---
title: "第三章-会话管理"
url: "https://goframe.org/course/starbook/session"
markdown_url: "https://goframe.org/course/starbook/session.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "实战教程"
category: "实战教程 / starbook / 第三章-会话管理"
published: "2024-11-16"
updated: "2024-11-23"
description: "GoFrame是一个高效率的Go语言开发框架，适用于快速构建可扩展的应用程序。通过使用GoFrame框架，开发者能够轻松应对复杂的工程项目需求，同时提供丰富的功能模块以支持各种应用场景。"
keywords: ["GoFrame", "GoFrame框架", "文档网站", "网络课程", "编程指南", "软件开发", "应用程序", "框架教程", "技术文档", "工程项目"]
---

# 第三章-会话管理

## 目录导航

- [3.1.前置说明](https://goframe.org/course/starbook/session-overview.md)：我们需要实现用户会话管理功能，包括登录和用户信息获取。JWT是一种用于用户身份验证的现代解决方案，通过HTTP头部传递，不依赖Cookie，并且支持跨域。JWT由Header、Payload和Signature组成，在前后端分离项目中广泛…
- [3.2.登录](https://goframe.org/course/starbook/session-login.md)：登录功能通过接收用户名和密码，验证成功生成Token返回。采用GoFrame框架，遵循三板斧开发原则，包括Api生成Controller，编写核心Logic逻辑。通过JwtKey生成签名，Token有效期为六小时。在Controller中…
- [3.3.获取用户信息](https://goframe.org/course/starbook/session-get-user-info.md)：用户信息接口需要登录后才能访问，并通过中间件统一验证Token的有效性。GoFrame框架提供了灵活的中间件机制，支持请求前后操作。通过Auth中间件验证HTTP请求中的Token，在Logic中解析Token获取用户信息，并通过定义Ap…
- [3.4.总结](https://goframe.org/course/starbook/session-summary.md)：使用GoFrame完成用户会话管理，实现登录和用户信息获取功能。通过声明用户结构体生成Token，以及Token解析用户信息接口，深入理解GoFrame。引入中间件完成用户权限认证，并应用于分组路由。在使用JWT时，介绍解决退出登录问题的…
