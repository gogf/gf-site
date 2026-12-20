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

- [独立部署](https://goframe.org/docs/deploy/standalone.md)：详细介绍如何将 GoFrame 应用程序独立部署到 *nix（Linux、macOS、*BSD）和 Windows 服务器，涵盖 nohup、tmux、supervisor、systemctl（systemd）、screen 与…
- [代理部署](https://goframe.org/docs/deploy/proxy.md)：详细介绍使用 Nginx 作为反向代理前端接入层部署 GoFrame v2 应用的完整方案。配置对齐脚手架默认的 resource/public 静态资源目录，提供按后缀与按目录动静分离、WebSocket 协议升级透传、X-Forwar…
- [容器部署](https://goframe.org/docs/deploy/container.md)：详细介绍 GoFrame 应用的 Docker 容器化部署最佳实践，涵盖 go build 与 gf build 静态交叉编译、基于官方活跃多架构镜像（alpine:3.20 / debian:bookworm-slim）编写生产级…
