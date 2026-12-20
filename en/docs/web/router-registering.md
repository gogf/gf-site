---
title: "Router - Registration"
url: "https://goframe.org/en/docs/web/router-registering"
markdown_url: "https://goframe.org/en/docs/web/router-registering.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Web Server"
category: "Web Server / Routing / 路由管理-路由注册"
published: "2024-11-24"
updated: "2024-11-27"
description: "How to perform route registration and management in the GoFrame framework. The WebServer provides multiple route registration modes through the ghttp package and offers powerful API functionality. Especially since version 2 of the framework, the feature of standardized routing has been added to enhance the engineering capabilities of projects and adapt to complex business scenarios. It is recommended that developers use standardized routing in complex business environments."
keywords: ["GoFrame", "GoFrame框架", "Route Management", "Route Registration", "WebServer", "ghttp", "Route Patterns", "API Functionality", "Standardized Routing", "goframe"]
---

# Router - Registration

## Introduction

`WebServer` requires the support of methods/objects to provide services. The `ghttp` package supports multiple route registration modes, providing developers with very powerful and flexible API functionality.

Route registration is the most core part of the entire `WebServer` and one of the most carefully designed modules in the `goframe` framework.

API documentation: [https://pkg.go.dev/github.com/gogf/gf/v2/net/ghttp](https://pkg.go.dev/github.com/gogf/gf/v2/net/ghttp)

## Considerations

Starting from version `v2` of the framework, the feature of **standardized routing** has been added, making it more suitable for engineering scenarios in business projects. It is recommended to use standardized routing in complex business projects: [Standard Router](https://goframe.org/en/docs/web/router-registering-strict-router)

## Documentation

## Directory Index

- [Registration - Function](https://goframe.org/en/docs/web/router-registering-callback.md): A detailed guide to function-based route registration via BindHandler in GoFrame. Covers dual support for standard…
- [Registration - Object](https://goframe.org/en/docs/web/router-registering-struct.md): Object registration binds routes through an instantiated controller object that stays resident in memory across…
- [Registration - Group Routing](https://goframe.org/en/docs/web/router-registering-group.md): A complete guide to group routing with RouterGroup in GoFrame, covering Server.Group, Domain.Group, nested subgroups,…
- **[Standard Router](https://goframe.org/en/docs/web/router-registering-strict-router.md)** (4 docs): Standardized router registration method of GoFrame framework, suitable for complex projects and team collaboration.…
- [Registration - Domain Routing](https://goframe.org/en/docs/web/router-registering-domain.md): A comprehensive guide to multi-domain route registration and management via Server.Domain in GoFrame. Covers Domain…
