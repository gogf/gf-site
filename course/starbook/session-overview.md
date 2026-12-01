---
title: "3.1.前置说明"
url: "https://goframe.org/course/starbook/session-overview"
markdown_url: "https://goframe.org/course/starbook/session-overview.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "实战教程"
category: "实战教程 / starbook / 第三章-会话管理"
published: "2024-11-16"
updated: "2024-11-23"
description: "我们需要实现用户会话管理功能，包括登录和用户信息获取。JWT是一种用于用户身份验证的现代解决方案，通过HTTP头部传递，不依赖Cookie，并且支持跨域。JWT由Header、Payload和Signature组成，在前后端分离项目中广泛使用。"
keywords: ["GoFrame", "用户会话管理", "JWT", "HTTP无状态协议", "Cookie", "Json Web Token", "golang-jwt", "用户登录", "身份认证", "Local Storage"]
---

# 3.1.前置说明

在本章中，我们需要完成用户的会话管理功能：
- 登录；
- 获取用户信息。

## JWT 简介
---
`HTTP` 是一种无状态协议，这意味着每次请求都是独立的，没有上下文关系。这就需要一种机制来保存用户的状态信息，`Cookie` 就是其中一种解决方案。`Cookie` 是存储在用户浏览器中的小块数据，可以在后续请求中发送给服务器，用于保持会话状态。然而，`Cookie` 也有一些限制，例如跨域问题和安全性问题。相比之下，`JWT` 是一种更现代的解决方案，可以通过 `HTTP` 头部传递，无需依赖 `Cookie`，且具有更好的跨域支持和安全性。

`JWT`全名`Json Web Token`，其看起来是一串无序的字符串。由三部分组成：头部（`Header`）、负载（`Payload`）和签名（`Signature`）。

在前后端分离的项目中，用户登录后，服务端生成`JWT`并返回，客户端自行保存它，例如浏览器本地储存`Local Storage`。在后续的请求中，通常在`Header`头的`Authorization`字段中携带它，以完成用户身份认证。

## 安装 golang-jwt
---
生成验证`JWT`需要复杂的加密解密的逻辑，自己编写需费一番手脚。所幸的是，前人已经造好了轮子，直接安装调用即可。

```bash
$ go get -u github.com/golang-jwt/jwt/v5
```
