---
title: "文件监控-gfsnotify"
url: "https://goframe.org/docs/components/os-gfsnotify"
markdown_url: "https://goframe.org/docs/components/os-gfsnotify.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "组件列表"
category: "组件列表 / 系统相关 / 文件监控-gfsnotify"
published: "2024-11-13"
updated: "2024-11-13"
description: "使用GoFrame框架中gfsnotify模块来实现文件和目录的监控。gfsnotify能够检测文件的增加、删除、修改、重命名等变动操作，并提供方便的接口函数如Add和Remove进行监控和取消监控操作。适用于*nix系统的inotify机制，在使用时会受到系统内核参数的限制。通过实例代码展示如何设置、移除监控及进行文件操作监控。"
keywords: ["GoFrame", "GoFrame框架", "gfsnotify", "文件监控", "Go框架", "文件操作", "监控模块", "Go开发", "系统监控", "目录监控"]
---

# 文件监控-gfsnotify

## 基本介绍

`gfsnotify` 能监控指定文件/目录的改变，如文件的增加、删除、修改、重命名等操作。

**使用方式**：

```go
import "github.com/gogf/gf/v2/os/gfsnotify"
```

**接口文档**：

[https://pkg.go.dev/github.com/gogf/gf/v2/os/gfsnotify](https://pkg.go.dev/github.com/gogf/gf/v2/os/gfsnotify)

推荐使用 `gfsnotify` 模块提供的 `Add` 和 `Remove` 模块方法，用于添加监控和取消监控。推荐原因见随后章节说明。

此外也可能通过 `New` 方法创建一个监控管理对象之后再进行监控管理。其中，添加监控的时候需要给定触发监控时的回调函数，参数类型为 `*gfsnotify.Event` 对象指针。

## 相关文档

## 目录导航

- [文件监控-添加监控](https://goframe.org/docs/components/os-gfsnotify-add.md)：详细介绍如何在 GoFrame 框架中使用 os/gfsnotify 组件为文件与目录添加实时变动监控，全面涵盖基本监控回调注册、文件创建写入删除重命名与权限变更五类事件位掩码常量及便捷判断方法、通过监控选项灵活开启或关闭目录递归监听、基…
- [文件监控-移除监控](https://goframe.org/docs/components/os-gfsnotify-remove.md)：详细介绍如何在 GoFrame 框架中使用 os/gfsnotify 组件按路径整体移除文件与目录监控、按唯一标识移除单个回调函数以及在回调内部自动注销自身。重点对比包级回调移除函数返回错误与监控器实例方法无返回值的签名差异，说明最后一个…
- [文件监控-系统参数](https://goframe.org/docs/components/os-gfsnotify-system-variables.md)：在Linux系统下gfsnotify模块通过inotify特性实现文件和目录监控，受限于系统内核参数如fs.inotify.max_user_instances和fs.inotify.max_user_watches，通过命令行可以查看和…
