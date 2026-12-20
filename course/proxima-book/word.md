---
title: "第三章-单词服务"
url: "https://goframe.org/course/proxima-book/word"
markdown_url: "https://goframe.org/course/proxima-book/word.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "实战教程"
category: "实战教程 / proxima-book / 第三章-单词服务"
published: "2024-12-17"
updated: "2024-12-17"
description: "本章详细介绍了基于 GoFrame 框架的单词服务实现，包括单词的增删改查等核心功能，以及与其他微服务的集成。"
keywords: ["GoFrame", "word service", "vocabulary management", "microservices", "CRUD operations", "English learning"]
---

# 第三章-单词服务

## 目录导航

- [3.1.前置准备](https://goframe.org/course/proxima-book/word-prepare.md)：详细介绍比邻英语本单词微服务开发前的全部前置准备工作，包括使用 GoFrame CLI 命令 gf init app/word -a 在大仓模式下初始化独立子服务、清理示例骨架文件以保留整洁目录结构、在 word 独立数据库中执行建表语句…
- [3.2.业务逻辑](https://goframe.org/course/proxima-book/word-logic.md)：介绍了单词服务的核心业务逻辑实现，包括单词的创建、查询等基本功能的代码实现。
- [3.3.协议文件](https://goframe.org/course/proxima-book/word-protocol.md)：介绍了单词服务的 Protocol Buffers 协议文件定义，包括创建和获取单词等接口的协议设计和实现。
- [3.4.控制器](https://goframe.org/course/proxima-book/word-controller.md)：详细介绍了如何生成和实现单词服务的控制器，包括使用 GoFrame 的代码生成工具和实现具体的业务逻辑。
- [3.5.启动运行](https://goframe.org/course/proxima-book/word-run.md)：详细说明基于 GoFrame v2.10.6 框架启动、运行与验证比邻英语本单词微服务的完整实战步骤，涵盖在 app/word/internal/cmd/cmd.go 中创建 gRPC 服务并挂载控制器与参数校验拦截器、在…
- [3.6.服务注册](https://goframe.org/course/proxima-book/word-etcd-register.md)：介绍了如何将单词微服务注册到 etcd 服务注册中心，包括配置文件设置和注册逻辑的实现。
