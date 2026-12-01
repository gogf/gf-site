---
title: "项目脚手架"
url: "https://goframe.org/quick/scaffold"
markdown_url: "https://goframe.org/quick/scaffold.md"
locale: "zh-Hans"
version: "2.7.x"
section: "文档"
category: "文档"
published: "2024-11-13"
updated: "2024-11-13"
description: "利用GoFrame框架搭建项目脚手架，尤其适合希望通过Go语言与GoFrame框架高效结合，实现前端与后端技术的无缝集成的开发者，助力快速启动与灵活高效的项目开发。"
keywords: ["GoFrame", "GoFrame框架", "项目脚手架", "快速构建Web应用", "Go语言", "前端集成", "后端技术", "高效项目开发", "灵活开发", "Web应用"]
---

# 项目脚手架

## 目录导航

- [基本介绍](https://goframe.org/quick/scaffold-index.md)：使用GoFrame框架的脚手架来构建一个简单且完整的业务项目。内容涵盖框架工具的安装与验证、创建工程项目模板、项目模板的运行以及如何升级框架版本等重要步骤。项目模板默认支持HTTP Web Server，并提供接口文档展示与Swagger…
- [项目启动](https://goframe.org/quick/scaffold-boost.md)：当您开始第一个项目时，可能对工程目录感到困惑，但通过本章节，您可以了解项目的启动过程及其涉及的目录。主要程序入口为main.go，通过调用internal/cmd包引导程序启动。默认创建的HTTP Server支持多种路由注册，使项目启动…
- [配置管理](https://goframe.org/quick/scaffold-config.md)：通过GoFrame框架进行配置管理，包括工具配置和业务配置。工程配置被分为存储在项目根目录的工具配置和特定环境的业务配置。通过g.Cfg()单例对象，可以方便地访问配置对象，实现自动初始化。本文还涉及HTTP Server和日志组件的配置…
- [示例项目](https://goframe.org/quick/scaffold-demo.md)：一个简单的基于HTTP的API Service项目，使用GoFrame框架及CLI工具开发。项目涵盖了API接口定义、路由注册、常量管理、控制器与服务接口的实现及数据库访问配置等内容，通过示例项目帮助开发者更好地理解和应用框架特性。
- [What's Next](https://goframe.org/quick/scaffold-next.md)：总结了使用GoFrame框架进行业务项目搭建、项目启动、配置组件使用、数据库组件使用的基础知识，并提供了Web项目和微服务开发的学习路径。建议通过丰富的示例项目，提高对GoFrame框架的掌握，特别是其核心组件的使用。
