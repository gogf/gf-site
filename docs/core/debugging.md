---
title: "调试模式"
url: "https://goframe.org/docs/core/debugging"
markdown_url: "https://goframe.org/docs/core/debugging.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "核心组件"
category: "核心组件"
published: "2024-10-21"
updated: "2026-02-11"
description: "介绍 GoFrame 框架调试模式，在该模式下框架组件将输出调试信息到终端。可通过命令行参数、环境变量或 g.SetDebug 方法开启。"
keywords: ["GoFrame", "GoFrame框架", "调试模式", "日志输出", "环境变量", "命令行参数", "终端标准输出", "v1.10.0", "v1.14.0", "性能优化"]
---

# 调试模式

## 基本介绍

`GoFrame` 框架的各个组件在一些关键的功能节点会打印出一些调试信息，原本仅供框架内部开发者在开发阶段使用。由于功能强大，从 `GoFrame` 框架 `v1.10.0` 版本开始，全面开放给所有的框架使用者。

框架调试模式下打印的调试信息将会以 `[INTE]` 级别的日志前缀输出到终端标准输出，并且会打印出所在源文件的名称以及代码行号，例如：

```html
2021-04-14 15:24:52.954 [INTE] gdb_driver_mysql.go:49 Open: root:12345678@tcp(127.0.0.1:3306)/test
2021-04-14 15:24:52.954 [INTE] gdb.go:492 open new connection success, master:false, config:&gdb.ConfigNode{Host:"", Port:"", User:"", Pass:"", Name:"", Type:"mysql", Role:"", Debug:false, Prefix:"", DryRun:false, Weight:0, Charset:"", LinkInfo:"root:12345678@tcp(127.0.0.1:3306)/test", MaxIdleConnCount:0, MaxOpenConnCount:0, MaxConnLifeTime:0, QueryTimeout:0, ExecTimeout:0, TranTimeout:0, PrepareTimeout:0, CreatedAt:"", UpdatedAt:"", DeletedAt:"", TimeMaintainDisabled:false}, node:&gdb.ConfigNode{Host:"", Port:"", User:"", Pass:"", Name:"", Type:"mysql", Role:"", Debug:false, Prefix:"", DryRun:false, Weight:0, Charset:"utf8", LinkInfo:"root:12345678@tcp(127.0.0.1:3306)/test", MaxIdleConnCount:0, MaxOpenConnCount:0, MaxConnLifeTime:0, QueryTimeout:0, ExecTimeout:0, TranTimeout:0, PrepareTimeout:0, CreatedAt:"", UpdatedAt:"", DeletedAt:"", TimeMaintainDisabled:false}
```

## 特性开启

这些调试信息默认情况下是关闭的，不会影响框架性能，框架的开发者和使用者可以通过以下方式打开：

1. 命令行启动参数 - `gf.debug=true`。
2. 指定的环境变量 - `GF_DEBUG=true`。
3. 在 GoFrame `v1.14.0` 版本以后，在程序启动 `boot` 包中使用 `g.SetDebug` 方法手动打开或关闭。该方法是非并发安全的，意味着您不能在运行时异步多协程去调用该方法动态设置调试模式。
:::tip
您可以发现 `GoFrame` 框架的许多功能模块特性也是按照 **命令行启动参数+环境变量** 的形式按照一定规则进行配置🐸。
:::
:::info
需要注意的是，框架的各个模块关键调试信息仅会输出到 **终端标准输出**，不支持输出到日志文件中。
:::
## 使用示例

### 通过环境变量启用调试模式

我们以 Goland IDE 为例，在运行模板中添加 `GF_DEBUG` 环境变量即可。

![](https://goframe.org/markdown/ea1f4c4aa8ca8da50174f8240c34912a.png)

![](https://goframe.org/markdown/a4c6819caeacadf867d8ca621372cb8f.png)

### 通过命令行参数启用调试模式

启动程序的时候带上 `--gf.debug=true` 即可，例如：

```bash
$ ./app --gf.debug=true
```

```bash
$ ./app --gf.debug true
```

或者

```bash
$ ./app --gf.debug=1
```

```bash
$ ./app --gf.debug 1
```

![](https://goframe.org/markdown/38ed97756a955abfab1df56acaea5b07.png)
