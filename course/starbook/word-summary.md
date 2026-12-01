---
title: "4.8.总结"
url: "https://goframe.org/course/starbook/word-summary"
markdown_url: "https://goframe.org/course/starbook/word-summary.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "实战教程"
category: "实战教程 / starbook / 第四章-单词管理"
published: "2024-11-16"
updated: "2024-11-23"
description: "基于RESTful开发单词管理功能，包括创建、读取、更新和删除单词，实现枚举值管理状态，采用分层数据模型进行数据操作，支持联合索引和分页、模糊查询的优化技术。"
keywords: ["GoFrame", "单词管理", "创建单词", "读取单词", "更新单词", "删除单词", "RESTful API", "数据库操作", "分页查询", "模糊查询"]
---

# 4.8.总结

在本章节中，我们基于`RESTful`开发了单词相关的基础功能：
- **创建单词（Create）**：通过`POST`请求，将单词及其相关信息存储到数据库中;
- **读取单词（Read）**：通过`GET`请求，获取单词及其详细信息，支持分页查询和`word`模糊查询；
- **更新单词（Update）**：通过`PUT`请求，更新已存在单词的信息；
- **删除单词（Delete）**：通过`DELETE`请求，删除指定的单词。

学会了一些进阶技巧：
- 使用枚举值管理状态；
- 分层数据模型的思想，限制透传；
- 联合索引；
- 分页查询；
- 模糊查询。
