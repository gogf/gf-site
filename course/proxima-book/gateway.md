---
title: "第四章-业务网关"
url: "https://goframe.org/course/proxima-book/gateway"
markdown_url: "https://goframe.org/course/proxima-book/gateway.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "实战教程"
category: "实战教程 / proxima-book / 第四章-业务网关"
published: "2024-12-17"
updated: "2024-12-17"
description: "本章详细介绍了基于 GoFrame 框架实现的业务网关，包括请求路由、服务编排、负载均衡等核心功能的实现。"
keywords: ["GoFrame", "API Gateway", "microservices gateway", "service orchestration", "request routing", "load balancing"]
---

# 第四章-业务网关

## 目录导航

- [4.1.前置准备](https://goframe.org/course/proxima-book/gateway-prepare.md)：介绍了业务网关的初始化过程，包括使用 GoFrame CLI 创建网关服务、配置项目结构等基础准备工作。
- [4.2.接口与控制器](https://goframe.org/course/proxima-book/gateway-controller.md)：详细介绍了业务网关的 API 接口设计和控制器实现，包括用户登录、注册等接口的定义和请求处理逻辑。
- [4.3.启动运行](https://goframe.org/course/proxima-book/gateway-run.md)：详细说明基于 GoFrame v2.10.6 框架配置、启动并验证比邻英语本业务网关服务的完整操作过程，涵盖编写 config.yaml 服务端口与 OpenAPI 文档及日志配置、编写 etcd.yaml 注册中心地址配置、在 cmd.…
- [4.4.封装gRPC客户端](https://goframe.org/course/proxima-book/gateway-client.md)：详细介绍了如何在业务网关中封装和配置 gRPC 客户端，实现与微服务的通信，包括客户端初始化、服务发现等功能。
- [4.5.调用微服务](https://goframe.org/course/proxima-book/gateway-call.md)：详细说明了如何在业务网关中调用微服务，包括用户服务和单词服务的调用实现，以及业务逻辑的封装方式。
