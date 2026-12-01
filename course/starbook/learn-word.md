---
title: "第五章-学习单词"
url: "https://goframe.org/course/starbook/learn-word"
markdown_url: "https://goframe.org/course/starbook/learn-word.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "实战教程"
category: "实战教程 / starbook / 第五章-学习单词"
published: "2024-11-16"
updated: "2024-11-23"
description: "本章节涵盖了GoFrame框架在Starbook中的应用，提供详细的课程指南和学习教程，帮助开发者深入掌握GoFrame框架的使用，提升编程技能和开发效率，适用于各种应用开发场景。"
keywords: ["GoFrame", "GoFrame框架", "课程指南", "Starbook教程", "GoFrame学习", "编程指南", "框架使用", "应用开发", "软件开发"]
---

# 第五章-学习单词

## 目录导航

- [5.1.前置说明](https://goframe.org/course/starbook/learn-word-overview.md)：本章探讨星辰英语本的两个功能，用户可以随机获取单词以便复习，还可以设置单词的掌握程度，从而能够更好地明确复习目标。通过这两个功能，用户对单词学习有更清晰的规划。同时，深入学习RESTful相关技术，增强接口的丰富性与实用性。
- [5.2.随机获取若干单词](https://goframe.org/course/starbook/learn-word-rand.md)：使用GoFrame框架设计随机获取单词接口。提供路径words/rand的API，支持在1到300之间限制获取单词个数。使用OrderRandom实现随机查询，Limit限制查询返回数量。控制器调用逻辑处理查询结果，并进行接口测试以验证功…
- [5.3.设置掌握程度](https://goframe.org/course/starbook/learn-word-set-level.md)：通过GoFrame框架实现设置单词掌握程度功能。使用PATCH方法修改ProficiencyLevel字段，引入参数验证确保等级在1到5之间。设计的API路由风格遵循资源层级关系，推荐使用words/{id}/level形式。通过数据库更…
- [5.4.总结](https://goframe.org/course/starbook/learn-word-summary.md)：本章节开发了获取随机单词和使用PATCH方式加深RESTful理解的功能。这包括随机查询技术，以及通过实践提升对RESTful架构的理解，帮助用户在单词学习过程中应用和掌握相关编程技术。
