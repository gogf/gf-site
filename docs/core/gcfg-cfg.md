---
title: "配置管理-配置对象"
url: "https://goframe.org/docs/core/gcfg-cfg"
markdown_url: "https://goframe.org/docs/core/gcfg-cfg.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "核心组件"
category: "核心组件 / 配置管理"
published: "2024-10-21"
updated: "2026-12-18"
description: "详细介绍 GoFrame 框架中配置管理对象的获取和使用方法，包括通过 g.Cfg() 和 gcfg.Instance() 以单例模式获取全局或命名配置对象、通过英文点号层级访问配置项、按扩展名自动检索与缓存热刷新特性，以及多配置文件场景下自定义单例名称的精确文件匹配与不存在时的错误处理行为。"
keywords: ["GoFrame", "GoFrame框架", "配置管理", "gcfg", "全局配置", "单例模式", "g.Cfg", "gcfg.Instance", "MySQL数据库", "配置读取", "自动检索", "多配置文件", "Available", "CodeNotFound", "层级访问"]
---

# 配置管理-配置对象

我们推荐使用单例模式获取配置管理对象。开发者可以通过 `g.Cfg()` 便捷地获取默认的全局配置管理对象，也可以独立使用 `gcfg` 包，通过 `gcfg.Instance()` 方法获取配置管理单例对象（`g.Cfg(name...)` 底层直接调用 `gcfg.Instance(name...)`）。

## 使用 `g.Cfg`

下面通过示例演示如何读取全局配置信息。全局配置与框架各组件协同使用，统一通过 `g.Cfg()` 获取。以下是一个默认的全局配置文件（如 `config.yaml`），包含了模板引擎的目录配置以及 `MySQL` 数据库集群（一主一从，即一台 `master` 与一台 `slave`）的配置。

示例配置：

```yaml
viewpath: "/home/www/templates/"
database:
  default:
  - link: "mysql:root:12345678@tcp(127.0.0.1:3306)/test"
    role: "master"
  - link: "mysql:root:12345678@tcp(127.0.0.1:3306)/test"
    role: "slave"
```

示例代码：

```go
package main

import (
	"fmt"

	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/os/gctx"
)

func main() {
	ctx := gctx.New()
	v1, err := g.Cfg().Get(ctx, "viewpath")
	if err != nil {
		panic(err)
	}
	fmt.Println(v1)

	v2, err := g.Cfg().Get(ctx, "database.default.0.role")
	if err != nil {
		panic(err)
	}
	fmt.Println(v2)
}
```

以上示例读取了 `viewpath` 以及数据库集群中第 `0` 个节点的 `role` 信息。运行后输出：

```text
/home/www/templates/
master
```

可以看到，通过 `g.Cfg()` 方法可以获取全局默认的配置管理器单例对象。配置文件内容可以通过英文 `.` 号进行层级访问（数组索引从 `0` 开始），`pattern` 参数 `database.default.0.role` 表示读取 `database` 配置项下 `default` 数据库集群中第 `0` 项数据库节点的 `role` 数据。

## 使用 `gcfg.Instance`

也可以不引入 `g` 包，独立使用 `gcfg` 包通过 `gcfg.Instance()` 方法获取单例对象：

```go
package main

import (
	"fmt"

	"github.com/gogf/gf/v2/os/gcfg"
	"github.com/gogf/gf/v2/os/gctx"
)

func main() {
	ctx := gctx.New()
	fmt.Println(gcfg.Instance().MustGet(ctx, "viewpath"))
	fmt.Println(gcfg.Instance().MustGet(ctx, "database.default.0.role"))
}
```

## 自动检索特性

默认情况下，`gcfg.Instance()`（以及 `g.Cfg()`）创建单例对象时会使用默认的文件适配器 `AdapterFile`，并在读取时按照以下后缀顺序自动检索配置文件：

`toml` -> `yaml` -> `yml` -> `json` -> `ini` -> `xml` -> `properties`

- **默认单例（`g.Cfg()` / `g.Cfg("config")` / `gcfg.Instance()`）**：默认实例名为 `gcfg.DefaultInstanceName`（即 `"config"`），会自动检索 `config.toml/yaml/yml/json/ini/xml/properties`（也可通过环境变量 `GF_GCFG_FILE` 或命令行参数 `--gf.gcfg.file` 自定义默认文件名），检索成功后加载至内存缓存，并在本地文件被修改时自动刷新缓存。
- **命名单例（多配置文件场景）**：为方便多文件场景下的配置隔离，当传入非默认的单例名称（即 `name != ""` 且 `name != "config"`）时，`gcfg.Instance(name)` 会在创建该单例时**无条件调用 `adapterFile.SetFileName(name)`**。例如，`g.Cfg("redis")` 会自动检索 `redis` 以及 `redis.toml/yaml/yml/json/ini/xml/properties`，检索成功后加载到内存缓存中，后续直接从内存读取。

:::warning 命名单例不会回退到默认配置文件
当使用自定义单例名称（例如 `g.Cfg("redis")` 或 `gcfg.Instance("redis")`）时，如果对应的配置文件（如 `redis.toml/yaml/yml/json/ini/xml/properties`）不存在且未通过 `SetContent` 设置自定义内容，**绝不会回退读取默认配置文件（`config.toml` / `config.*`）**：

- 调用 `Get` 或 `Data` 时，会返回错误码为 `gcode.CodeNotFound` 的 `error`；
- 调用 `MustGet` 或 `MustData` 时，会直接触发 `panic`。

在读取非默认单例配置前，建议先使用 `Available(ctx)` 检查对应配置文件是否可用，或对 `Get` 返回的错误进行显式处理：

```go
ctx := gctx.New()
if g.Cfg("redis").Available(ctx) {
	fmt.Println(g.Cfg("redis").MustGet(ctx, "default.address"))
}
```
:::
