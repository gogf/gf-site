---
title: "1.4.项目初始化"
url: "https://goframe.org/course/proxima-book/about-init"
markdown_url: "https://goframe.org/course/proxima-book/about-init.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "实战教程"
category: "实战教程 / proxima-book / 第一章-基础信息"
published: "2024-12-17"
updated: "2024-12-17"
description: "详细说明了如何使用 GoFrame CLI 工具初始化微服务项目，包括创建 Monorepo 仓库、配置依赖版本、设置项目结构等关键步骤。"
keywords: ["GoFrame", "project initialization", "Monorepo", "project structure", "dependency management", "go.mod", "microservices setup"]
---

# 1.4.项目初始化

## 初始化仓库
---
执行命令，初始化一个名为`proxima`的`Monorepo`仓库：

```bash
$ gf init proxima -m
```

修改`go`语言的最低依赖版本为当前环境，确保大于`GoFrame`最低版本要求即可。

*go.mod*
```text
module proxima  
  
go 1.23.4
```

`GoFrame`升级到最新版本：
```bash
$ cd proxima
gf up
```

删除不必要的示例文件：
```bash
$ rm -rf app/*
```

完成后的项目结构：
```text
app
hack
    hack.mk
    hack-cli.mk
utility
go.mod
go.sum
```

在`Monorepo`仓库模式下，根目录只提供对项目依赖管理，不存在`main.go`文件。

`app`目录保存微服务各自的代码文件，例如`app/user/main.go`，`app/word/main.go`。

## 安装微服务组件
---
安装`grpcx`组件，让`GoFrame`支持微服务开发。
```bash
$ go get -u github.com/gogf/gf/contrib/rpc/grpcx/v2
```

## 安装数据库驱动
---
和单体服务一样，也需要安装对应的数据库驱动，这里演示的是`MySQL`。
```bash
$ go get -u github.com/gogf/gf/contrib/drivers/mysql/v2
```

## 安装etcd组件
---
安装`etcd`组件，提供服务注册功能。
```bash
$ go get -u github.com/gogf/gf/contrib/registry/etcd/v2
