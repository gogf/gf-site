---
title: "mod 包管理扩展功能"
url: "https://goframe.org/开发工具/mod 包管理扩展功能"
markdown_url: "https://goframe.org/开发工具/mod 包管理扩展功能.md"
locale: "zh-Hans"
version: "1.16.x"
section: "文档"
category: "文档"
published: "2024-10-31"
updated: "2024-10-31"
description: "使用方式："
---

# mod 包管理扩展功能

使用方式：

```bash
$ gf mod -h
USAGE
    gf mod ARGUMENT

ARGUMENT
    path  copy all packages with its latest version in Go modules, which does not exist
          in GOPATH, to GOPATH. This enables your project using GOPATH building, but you
          should have GOPATH environment variable configured.

EXAMPLES
    gf mod path

```

该命令用于将当前 `go modules` 包拷贝到 `GOPATH` 中，以便使用原始的 `GOPATH` 方式开发，往往为了方便调试本地开发的依赖包。
