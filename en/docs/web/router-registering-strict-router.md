---
title: "Standard Router"
url: "https://goframe.org/en/docs/web/router-registering-strict-router"
markdown_url: "https://goframe.org/en/docs/web/router-registering-strict-router.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Web Server"
category: "Web Server / Routing / 路由管理-路由注册 / 路由注册-规范路由"
published: "2024-11-24"
updated: "2024-11-27"
description: "Standardized router registration method of GoFrame framework, suitable for complex projects and team collaboration. Supported from version v2.0, covering features like structured API design, parameter style definition, automatic generation and synchronized maintenance of API documents, etc."
keywords: ["GoFrame", "GoFrame Framework", "Router Registration", "Specified Router", "API Design", "API Documentation", "OpenAPIv3", "SwaggerUI", "HTTP Server", "Team Collaboration"]
---

# Standard Router

## Introduction

Starting from version `v2.0`, the `Server` component of the framework provides an additional standardized router registration method, which is more suitable for scenarios that require team standardization and projects with higher business complexity. The specified router implements the following features:

- Standardization of `API` design according to structured programming
- Specification of `API` API method parameter style definitions
- Simplified router registration and maintenance
- Unified API return data format design
- Ensures synchronized maintenance of code and API documentation
- Automatic reception and validation of `API` parameter objects
- Automatic generation of API documentation based on the standard `OpenAPIv3` protocol
- Automatic generation of `SwaggerUI` pages
:::tip
Please note that **specified router** along with the original **function, object, group** routing methods are all registration methods supported by the framework's `HTTP Server` component. They are designed to solve scenarios of standardized and automated API management and are more suitable for multi-person team collaboration. Other routing methods, especially the function and object registration methods of the framework's `v1` version, are also supported in the new version! Choose reasonably based on personal usage habits.
:::

## Documentation

## Directory Index

- [Standard Router - Example](https://goframe.org/en/docs/web/router-registering-strict-router-example.md): Walkthrough of setting up and running a complete Hello service with GoFrame's Standard Router, covering config.yaml…
- [Standard Router - Usage](https://goframe.org/en/docs/web/router-registering-strict-router-usage.md): Comprehensive usage guide for GoFrame v2 strict routing, covering handler signatures and return types (removal of…
- [Standard Router - FAQ](https://goframe.org/en/docs/web/router-registering-strict-router-faq.md): Frequently asked questions and solutions for GoFrame v2 strict routing, including binding multiple HTTP methods or all…
