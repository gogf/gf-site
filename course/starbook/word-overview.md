---
title: "4.1.前置说明"
url: "https://goframe.org/course/starbook/word-overview"
markdown_url: "https://goframe.org/course/starbook/word-overview.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "实战教程"
category: "实战教程 / starbook / 第四章-单词管理"
published: "2024-11-16"
updated: "2024-12-17"
description: "程序员的核心技能CRUD操作，通过创建、读取、更新和删除操作完成单词管理。RESTful是一种设计原则，实现资源管理的简单灵活的Web服务架构，使用URI访问资源，通过GET、POST、PUT、PATCH、DELETE等HTTP动词进行操作确保系统之间的通信"
keywords: ["GoFrame", "CRUD操作", "单词管理", "RESTful架构", "Web服务", "HTTP方法", "增删查改", "资源管理", "URI", "客户端接口"]
---

# 4.1.前置说明

在本章中，您将学习到程序员的核心技能——大名鼎鼎的增删查改操作，即`Create`（创建）、`Read`（读取）、`Update`（更新）、`Delete`（删除），简称为`CRUD`。这些操作构成了大多数应用程序的基础功能，通过它们我们将完成以下业务：
- 新增单词；
- 编辑单词；
- 单词分页列表；
- 单词详情；
- 删除单词。
## `RESTful`简介
---
`RESTful`是一种基于`REST(Representational State Transfer)`架构风格的Web服务设计原则。它主要用于创建和访问Web资源，并具有以下特点：
- **资源**：`RESTful`服务中的每一个对象都被视为资源，可以通过`URI`（统一资源标识符）进行访问。例如，`/words`可以表示单词资源；
- **HTTP动词**：`RESTful`服务主要使用`HTTP Method` 来执行操作：
    - `GET`：读取资源
    - `POST`：创建资源
    - `PUT`：更新资源
    - `PATCH`：更新部分资源
    - `DELETE`：删除资源
- **表现层状态转移**：客户端通过请求特定的`URI`来操作资源，服务器通过响应返回资源的表现形式（通常为JSON或XML）。
- **统一接口**：通过标准化的接口设计，使得不同的系统能够互相通信。

通过这些原则，`RESTful`架构使得`Web`服务更加简洁、灵活和可扩展。以单词的`CRUD`为例。

| 操作          | Method | URI           | 描述             |
| ----------- | ------ | ------------- | -------------- |
| 创建 (`Create`) | `POST`   | `/words`      | 创建一个新的单词       |
| 读取 (`Read`)   | `GET`    | `/words`      | 获取所有单词列表       |
| 读取 (`Read`)   | `GET`    | `/words/{id}` | 根据`ID`获取单个单词     |
| 更新 (`Update`) | `PUT`    | `/words/{id}` | 更新指定`ID`的单词      |
| 更新 (`Update`) | `PATCH`  | `/words/{id}` | 更新指定`ID`的单词的部分字段 |
| 删除 (`Delete`) | `DELETE` | `/words/{id}` | 删除指定`ID`的单词      |
