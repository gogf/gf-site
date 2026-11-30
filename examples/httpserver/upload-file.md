---
title: "文件上传"
url: "https://goframe.org/examples/httpserver/upload-file"
markdown_url: "https://goframe.org/examples/httpserver/upload-file.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "示例项目"
category: "示例项目 / httpserver / upload-file"
published: "2025-01-23"
updated: "2026-02-11"
description: "演示在GoFrame HTTP服务器中处理文件上传用于多部分表单数据处理。本示例展示了单文件和多文件上传支持、多部分表单数据解析和处理、文件大小验证和限制、带有MIME类型检查的文件类型验证、带有唯一命名的安全文件存储、以及与GoFrame请求处理集成。主要功能包括:自动文件解析、可配置的上传限制、文件元数据提取、进度跟踪支持、无效上传的错误处理、生产级模式。非常适合构建文件上传API和表单、实现图像和文档上传功能、处理批量文件上传、确保安全的文件处理、以及创建内容管理系统。通过本示例可以学习文件上传的最佳实践、安全文件处理、以及构建安全可靠的文件上传功能。"
keywords: ["http", "服务器", "文件", "上传", "goframe"]
---

# HTTP 服务器文件上传

Github Source: https://github.com/gogf/examples/tree/main/httpserver/upload-file

## 介绍

本示例展示了如何使用 `GoFrame` 在 HTTP 服务器中实现文件上传功能。它展示了：
- 现代化且用户友好的文件上传界面
- 服务器端文件上传处理
- 文件上传进度跟踪
- 适当的错误处理和验证
- 最大文件大小配置

本示例同时提供了 `REST API` 端点和 `Web` 界面用于文件上传。

## 环境要求

- [Go](https://golang.org/dl/) `1.22` 或更高版本
- [Git](https://git-scm.com/downloads)
- [GoFrame](https://goframe.org)

## 目录结构

- `go.mod`: Go 模块文件，用于依赖管理
- `main.go`: 主程序入口
- `resource/`: 静态资源目录
  - `public/`: 公共资源
    - `upload.html`: 上传页面
  - `upload/`: 上传文件存储目录

## 使用说明

1. 启动服务：
   ```bash
   go run main.go
   ```

2. 上传页面：http://localhost:8000/upload.html
