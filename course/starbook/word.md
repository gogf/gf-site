---
title: "第四章-单词管理"
url: "https://goframe.org/course/starbook/word"
markdown_url: "https://goframe.org/course/starbook/word.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "实战教程"
category: "实战教程 / starbook / 第四章-单词管理"
published: "2024-11-16"
updated: "2024-11-23"
description: "使用GoFrame构建单词管理的课程内容，通过详细的指南帮助用户更好地理解和应用GoFrame框架。"
keywords: ["GoFrame", "GoFrame框架", "文档", "网站", "课程", "教程", "指南", "开发", "框架"]
---

# 第四章-单词管理

## 目录导航

- [4.1.前置说明](https://goframe.org/course/starbook/word-overview.md)：程序员的核心技能CRUD操作，通过创建、读取、更新和删除操作完成单词管理。RESTful是一种设计原则，实现资源管理的简单灵活的Web服务架构，使用URI访问资源，通过GET、POST、PUT、PATCH、DELETE等HTTP动词进行操…
- [4.2.数据模型](https://goframe.org/course/starbook/word-model.md)：创建新的数据表保存单词信息，并加入联合唯一索引限制用户重复添加。生成数据模型并自定义ProficiencyLevel类型，用于表示单词掌握程度，定义五个等级。此种使用固定枚举值的技巧提升代码可读性维护性，适用于多种状态场景。
- [4.3.新增单词](https://goframe.org/course/starbook/word-create.md)：使用GoFrame框架实现RESTful风格的单词创建API，包括架构设计中的API层和逻辑层的职责划分，强调数据结构不宜透传。详细解说如何在逻辑层中确保数据的一致性并避免重复输入，以及在控制器中调用多层逻辑以保持功能单一。此外，还涵盖了…
- [4.4.编辑单词](https://goframe.org/course/starbook/word-update.md)：利用GoFrame框架中的REST API来更新单词信息，包括单词的定义、例句、中文翻译及发音等。强调了在编辑操作中的唯一性检查和权限验证逻辑，并通过代码示例展示了如何使用数据库进行数据更新及错误处理。
- [4.5.单词分页列表](https://goframe.org/course/starbook/word-list.md)：使用GET方式查询单词的分页列表，包含模糊查询功能。定义结构体保存单词字段，包括id、单词、定义及熟练度。在GoFrame框架中编写Logic，用于处理数据的查询和分页操作。通过Controller调用Logic，实现数据的获取和返回，支…
- [4.6.单词详情](https://goframe.org/course/starbook/word-detail.md)：单词详情接口通过GET请求获取不在列表中的单词详细信息，包含例句、中文翻译、发音等字段。使用模糊路由匹配，并通过接口的逻辑层实现对数据库的查询操作。
- [4.7.删除单词](https://goframe.org/course/starbook/word-delete.md)：通过API实现单词删除功能，使用DELETE方法请求删除指定ID的单词。Logic层根据用户ID和单词ID进行数据库删除操作，控制器层负责接收请求并调用逻辑删除单词。提供了详细的接口测试步骤用于验证功能实现。
- [4.8.总结](https://goframe.org/course/starbook/word-summary.md)：基于RESTful开发单词管理功能，包括创建、读取、更新和删除单词，实现枚举值管理状态，采用分层数据模型进行数据操作，支持联合索引和分页、模糊查询的优化技术。
