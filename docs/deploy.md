---
title: "项目部署"
url: "https://goframe.org/docs/deploy"
markdown_url: "https://goframe.org/docs/deploy.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "项目部署"
category: "项目部署"
published: "2024-10-31"
updated: "2026-02-11"
description: "介绍GoFrame框架应用的项目部署方式，包括代理部署（使用Nginx等WebServer作为反向代理）、容器部署（Docker化部署方式）、独立部署（直接运行可执行文件）等多种部署方案。从准备服务器环境到应用上线的完整步骤，帮助开发者选择合适的部署方式并顺利完成部署过程。"
keywords: ["项目部署", "GoFrame", "GoFrame框架", "文档", "指南", "如何部署", "部署步骤", "开发框架", "服务器配置", "应用上线"]
---

# 项目部署

## 目录导航

- [独立部署](https://goframe.org/docs/deploy/standalone.md)：介绍如何独立部署使用GoFrame框架开发的应用程序，适用于*nix系列服务器（Linux、MacOS、*BSD）和Windows系统。详细讲解在Ubuntu等Linux系统上使用nohup、tmux、supervisor、systemc…
- [代理部署](https://goframe.org/docs/deploy/proxy.md)：介绍使用Nginx作为反向代理的前端接入层来部署GoFrame框架应用的代理部署方案。通过配置静态文件后缀（gif、jpg、png、js、css等）或目录（public等），有效分离静态和动态请求，提高性能。配置示例展示WebServer…
- [容器部署](https://goframe.org/docs/deploy/container.md)：介绍GoFrame应用的Docker化容器部署方式，包括交叉编译Golang程序（CGO_ENABLED=0 GOOS=linux GOARCH=amd64）、基于alpine镜像构建Docker镜像（约20MB）、镜像运行与分发（Doc…
