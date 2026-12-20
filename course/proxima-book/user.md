---
title: "第二章-用户服务"
url: "https://goframe.org/course/proxima-book/user"
markdown_url: "https://goframe.org/course/proxima-book/user.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "实战教程"
category: "实战教程 / proxima-book / 第二章-用户服务"
published: "2024-12-17"
updated: "2024-12-17"
description: "本章详细介绍了基于 GoFrame 框架的用户服务实现，包括用户注册、登录和信息查询等核心功能的开发流程。"
keywords: ["GoFrame", "user service", "microservices", "authentication", "user management", "registration", "login", "user information"]
---

# 第二章-用户服务

## 目录导航

- [2.1.前置准备](https://goframe.org/course/proxima-book/user-overview.md)：本节介绍了用户服务的前置准备工作，包括使用 GoFrame CLI 初始化服务、配置数据库连接、设置项目结构等基础内容。
- [2.2.业务逻辑](https://goframe.org/course/proxima-book/user-logic.md)：详细介绍比邻英语本用户微服务中业务逻辑层的规范设计与具体实现方法，说明如何在 app/user/internal/logic/account 目录下组织并编写用户注册 Register、用户登录 Login 以及用户信息查询 Info 等…
- [2.3.协议文件](https://goframe.org/course/proxima-book/user-protocol.md)：介绍了用户服务中的 Protocol Buffers 协议文件定义，包括用户注册、登录等接口的协议设计，以及 gRPC 服务定义的最佳实践。
- [2.4.控制器](https://goframe.org/course/proxima-book/user-controller.md)：详细介绍了如何使用 GoFrame 的代码生成工具生成 gRPC 控制器，以及如何实现用户服务的各项功能接口。
- [2.5.启动运行](https://goframe.org/course/proxima-book/user-run.md)：详细说明了如何启动和运行用户微服务，包括服务注册、gRPC 服务配置、与 etcd 的集成以及服务健康检查等关键步骤。
- [2.6.服务注册](https://goframe.org/course/proxima-book/user-etcd-register.md)：介绍了如何将用户微服务注册到 etcd 服务注册中心，包括配置文件设置、注册逻辑实现以及服务发现机制的配置。
