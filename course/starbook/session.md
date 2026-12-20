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
- [3.2.登录](https://goframe.org/course/starbook/session-login.md)：详细讲解星辰英语本登录接口的完整实现：接收并校验用户名与密码，通过 dao 查询用户并比对加密后的密码，使用 golang-jwt/jwt/v5 结合自定义结构体 jwtClaims 与 consts.JwtKey 生成有效期 6 小时的…
- [3.3.获取用户信息](https://goframe.org/course/starbook/session-get-user-info.md)：介绍如何在 GoFrame 中实现需要鉴权的用户信息接口：编写前置 Auth 中间件统一校验 HTTP Header 中的 JWT Token，定义包含 *gtime.Time 字段的 Account Info 接口，在 Logic 层通…
- [3.4.总结](https://goframe.org/course/starbook/session-summary.md)：使用GoFrame完成用户会话管理，实现登录和用户信息获取功能。通过声明用户结构体生成Token，以及Token解析用户信息接口，深入理解GoFrame。引入中间件完成用户权限认证，并应用于分组路由。在使用JWT时，介绍解决退出登录问题的…
