---
title: "项目部署"
url: "https://goframe.org/docs/deploy"
markdown_url: "https://goframe.org/docs/deploy.md"
locale: "zh-Hans"
version: "2.8.x"
section: "文档"
category: "文档"
published: "2025-03-17"
updated: "2025-03-17"
description: "使用GoFrame框架进行项目部署的详细指南，包括从准备服务器环境到将应用上线的完整步骤，帮助开发者顺利完成部署过程。"
keywords: ["项目部署", "GoFrame", "GoFrame框架", "文档", "指南", "如何部署", "部署步骤", "开发框架", "服务器配置", "应用上线"]
---

# 项目部署

## 目录导航

- [独立部署](https://goframe.org/docs/deploy/standalone.md)：独立部署使用GoFrame框架开发的应用程序，适用于*nix系列服务器如Linux和MacOS。文中详细讲解了在Ubuntu系统上使用nohup、tmux、supervisor、systemctl和screen等工具进行后台守护进程的设置…
- [代理部署](https://goframe.org/docs/deploy/proxy.md)：使用Nginx作为反向代理的前端接入层来部署GoFrame框架应用。通过配置静态文件后缀或目录，可以有效分离静态和动态请求，以提高性能。配置示例详细展示了如何将请求转发到Golang应用，实现专业性的WebServer部署方案。
- [容器部署](https://goframe.org/docs/deploy/container.md)：使用Docker化方式部署Golang应用，深入探讨了交叉编译技术，如何在alpine镜像上构建并分发Docker镜像。在企业级环境下，推荐结合Kubernetes或Docker Swarm进行容器编排以提高系统扩展性和可靠性。
