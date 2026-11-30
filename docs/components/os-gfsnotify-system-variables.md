---
title: "文件监控-系统参数"
url: "https://goframe.org/docs/components/os-gfsnotify-system-variables"
markdown_url: "https://goframe.org/docs/components/os-gfsnotify-system-variables.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "组件列表"
category: "组件列表 / 系统相关 / 文件监控-gfsnotify"
published: "2024-11-13"
updated: "2024-11-13"
description: "在Linux系统下gfsnotify模块通过inotify特性实现文件和目录监控，受限于系统内核参数如fs.inotify.max_user_instances和fs.inotify.max_user_watches，通过命令行可以查看和修改这些参数以适应不同的监控需求。"
keywords: ["GoFrame", "GoFrame框架", "gfsnotify", "文件监控", "inotify", "系统参数", "linux", "监控实例", "用户实例限制", "文件队列大小"]
---

# 文件监控-系统参数

## 系统参数影响

在 `linux` 系统下， `gfsnotify` 模块使用的是系统的 `inotify` 特性来实现的文件/目录监控，因此该功能在使用时会受到系统的两个内核参数限制：

- `fs.inotify.max_user_instances`：表示当前用户可创建的 `inotify` 监控实例数量，即 `gfsnotify.New` 方法创建的 `Watcher` 对象数量，一个 `Watcher` 对象对应系统的一个 `inotify` 实例，系统默认数量为： `128`。

- `fs.inotify.max_user_watches`：表示一个 `inotify` 实例可添加的监控文件队列大小，往同一个 `inotify` 添加的监控文件超过该数量限制则会失败，并且会有系统错误日志，系统默认数量往往为： `8192`(有的系统该数值会比较大一些)。

## 查看与修改

以`fs.inotify.max_user_instances`为例，在`linux`系统下，可以通过以下命令查看`fs.inotify.max_user_instances`的当前值：
```bash
cat /proc/sys/fs/inotify/max_user_instances
```

如果需要修改该值，可以使用以下命令（例如将值修改为 `1024`）：
```bash
sudo sysctl -w fs.inotify.max_user_instances=1024
```

要永久修改该值，可以将以下内容添加到`/etc/sysctl.conf`文件中：
```bash
fs.inotify.max_user_instances=1024
```
然后执行以下命令使更改生效：
```bash
sudo sysctl -p
```
