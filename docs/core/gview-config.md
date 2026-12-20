---
title: "模板引擎-模板配置"
url: "https://goframe.org/docs/core/gview-config"
markdown_url: "https://goframe.org/docs/core/gview-config.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "核心组件"
category: "核心组件 / 模板引擎"
published: "2024-10-21"
updated: "2026-12-18"
description: "详细介绍 `GoFrame` 框架 `gview` 视图模板引擎的配置对象 `Config` 结构体定义、`DefaultConfig` 默认配置构造函数以及配置文件管理方式。全面涵盖单实例与多 `View` 单例对象配置、通过 `SetConfig` 与 `SetConfigWithMap` 以代码方式灵活修改配置项（含单模板目录 `path` 键自动兼容转换规则），汇总 `SetDefaultFile`、`GetDefaultFile`、`ClearAssigns`、`SetI18n` 等全部视图配置方法及并发安全与分隔符排查注意事项。"
keywords: ["GoFrame", "GoFrame框架", "模板引擎", "配置管理", "视图组件", "模板配置", "gview", "Config", "DefaultConfig", "SetConfig", "SetConfigWithMap", "SetDefaultFile", "ClearAssigns", "SetI18n", "XSS编码", "单例对象"]
---

# 模板引擎-模板配置

视图组件是 `GoFrame` 框架核心的组件之一，支持通过配置对象、配置文件以及代码方法进行灵活的配置管理。

## 配置对象

`gview.Config` 结构体及默认配置构造函数 `DefaultConfig` 定义如下（源码位于 `os/gview/gview_config.go`）：

```go
// Config is the configuration object for template engine.
type Config struct {
	Paths       []string       `json:"paths"`       // Searching array for path, NOT concurrent-safe for performance purpose.
	Data        map[string]any `json:"data"`        // Global template variables including configuration.
	DefaultFile string         `json:"defaultFile"` // Default template file for parsing.
	Delimiters  []string       `json:"delimiters"`  // Custom template delimiters.
	AutoEncode  bool           `json:"autoEncode"`  // Automatically encodes and provides safe html output, which is good for avoiding XSS.
	I18nManager *gi18n.Manager `json:"-"`           // I18n manager for the view.
}

// DefaultConfig creates and returns a configuration object with default configurations.
func DefaultConfig() Config
```

配置字段说明：

| 字段名 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `Paths` | `[]string` | 当前工作目录等 | 模板文件搜索目录列表（建议绝对路径）；非并发安全，应在初始化时配置 |
| `Data` | `map[string]any` | `nil` | 全局模板变量，所有通过该视图对象解析的模板均可直接访问 |
| `DefaultFile` | `string` | `"index.html"` | `ParseDefault` 默认解析的模板文件名称 |
| `Delimiters` | `[]string` | `["{{", "}}"]`（`gview.New` 初始化） | 模板解析左右分隔符（长度为 2 的字符串切片）；`DefaultConfig()` 初始化为长度为 2 的空切片 |
| `AutoEncode` | `bool` | `false` | 是否开启自动 `HTML` 编码（启用后底层使用 `html/template` 以防范 `XSS`） |
| `I18nManager` | `*gi18n.Manager` | `gi18n.Instance()` | 视图对象绑定的国际化（I18n）管理对象，不参与 JSON/配置文件反序列化（`json:"-"`） |

接口文档：[https://pkg.go.dev/github.com/gogf/gf/v2/os/gview#Config](https://pkg.go.dev/github.com/gogf/gf/v2/os/gview#Config)

## 配置文件

视图组件原生集成配置管理模块。当使用 `g.View(单例名称)` 获取 `View` 单例对象时，将会自动通过默认的配置管理对象获取对应的 `View` 配置。默认情况下会读取 `viewer.单例名称` 配置项，当该配置项不存在时，将会读取 `viewer` 配置项。

完整配置文件配置项及说明如下（以 `TOML` 为例），其中配置项名称不区分大小写：

```toml
[viewer]
    Paths       = ["/var/www/template"] # 模板文件搜索目录路径，建议使用绝对路径。默认为当前程序工作路径
    DefaultFile = "index.html"          # 默认解析的模板引擎文件。默认为"index.html"
    Delimiters  = ["${", "}"]           # 模板引擎变量分隔符号。默认为 ["{{", "}}"]
    AutoEncode  = false                 # 是否默认对变量内容进行XSS编码。默认为false
    [viewer.Data]                       # 自定义的全局Key-Value键值对，将在模板解析中可被直接使用到
        Key1 = "Value1"
        Key2 = "Value2"
```

### 示例 1：默认配置项

```toml
[viewer]
    paths       = ["template", "/var/www/template"]
    defaultFile = "index.html"
    delimiters  = ["${", "}"]
    [viewer.data]
        name    = "gf"
        version = "2.10.6"
```

随后使用 `g.View()` 获取默认单例对象时会自动读取并应用该配置。

### 示例 2：多个配置项

多个 `View` 对象的配置示例：

```toml
[viewer]
    paths       = ["template", "/var/www/template"]
    defaultFile = "index.html"
    delimiters  = ["${", "}"]
    [viewer.data]
        name    = "gf"
        version = "2.10.6"
    [viewer.view1]
        defaultFile = "layout.html"
        delimiters  = ["${", "}"]
    [viewer.view2]
        defaultFile = "main.html"
        delimiters  = ["#{", "}"]
```

我们可以通过单例对象名称获取对应配置的 `View` 单例对象：

```go
// 对应 viewer.view1 配置项
v1 := g.View("view1")
// 对应 viewer.view2 配置项
v2 := g.View("view2")
// 对应默认配置项 viewer
v3 := g.View("none")
// 对应默认配置项 viewer
v4 := g.View()
```

## 配置方法

接口文档：[https://pkg.go.dev/github.com/gogf/gf/v2/os/gview](https://pkg.go.dev/github.com/gogf/gf/v2/os/gview)

`View` 对象提供的常用配置方法汇总如下：

| 方法签名 | 说明 |
| --- | --- |
| `SetConfig(config Config) error` | 通过 `gview.Config` 结构体批量设置配置并清理模板缓存 |
| `SetConfigWithMap(m map[string]any) error` | 通过 `map` 键值对设置配置（支持不区分大小写键名与单目录 `path` 兼容） |
| `SetPath(path string) error` | 设置模板搜索目录（会清空原有搜索目录，替换为指定目录） |
| `AddPath(path string) error` | 追加一个模板搜索目录（支持文件系统路径及 `gres` 资源管理器路径） |
| `SetDefaultFile(file string)` | 设置默认解析模板文件名称 |
| `GetDefaultFile() string` | 获取当前默认解析模板文件名称 |
| `SetDelimiters(left, right string)` | 设置模板左右分隔符 |
| `SetAutoEncode(enable bool)` | 开启或关闭自动 `HTML` 转义（防 `XSS`） |
| `Assign(key string, value any)` | 绑定单个全局模板变量（非并发安全） |
| `Assigns(data Params)` | 批量绑定全局模板变量（非并发安全） |
| `ClearAssigns()` | 清空当前视图对象已绑定的所有全局模板变量 |
| `BindFunc(name string, function any)` | 绑定单个自定义全局模板函数（非并发安全） |
| `BindFuncMap(funcMap FuncMap)` | 批量绑定自定义全局模板函数（非并发安全） |
| `SetI18n(manager *gi18n.Manager)` | 为当前视图对象绑定自定义的国际化管理对象 |

:::warning 并发安全提示
所有配置设置方法（如 `SetConfig`、`SetConfigWithMap`、`Assign`、`Assigns`、`ClearAssigns`、`BindFunc`、`BindFuncMap`、`SetI18n` 等）都应当在 `View` 对象执行视图解析之前（程序启动初始化阶段）完成调用，避免运行时多协程并发修改引发并发安全问题。
:::

### `SetConfigWithMap` 方法

我们可以使用 `SetConfigWithMap` 方法通过 `Key-Value` 键值对来设置或修改 `View` 的特定配置，其余配置保留默认值。其中 `Key` 的名称对应 `Config` 结构体中的属性名称，不区分大小写，单词间也支持使用 `-`、`_`、`空格` 符号连接，具体可参考 [类型转换-Struct转换](https://goframe.org/docs/core/gconv-struct) 章节转换规则。

:::tip 单目录配置键 `path` 的自动兼容
为了方便常见的单模板目录配置，`SetConfigWithMap` 对单数键名 `"path"`（同样不区分大小写）做了自动兼容处理：当 `map` 中未提供 `"paths"` 且提供了 `"path"` 时：
- 若 `"path"` 的值为 `string`，会自动转换为 `Paths: []string{path}`；
- 若 `"path"` 的值为 `[]string`，会直接映射为 `Paths`。
:::

使用示例：

```go
package main

import (
	"context"
	"fmt"

	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/os/gview"
)

func main() {
	view := gview.New()
	err := view.SetConfigWithMap(g.Map{
		"Path":        ".", // 单目录兼容写法，等价于 "Paths": []string{"."}
		"DefaultFile": "index.html",
		"Delimiters":  []string{"${", "}"},
		"Data": g.Map{
			"name":    "gf",
			"version": "2.10.6",
		},
	})
	if err != nil {
		panic(err)
	}
	result, err := view.ParseContent(context.TODO(), "hello ${.name}, version: ${.version}")
	if err != nil {
		panic(err)
	}
	fmt.Println(result)
}
```

执行后，输出结果为：

```
hello gf, version: 2.10.6
```

其中 `DefaultFile` 表示默认解析的模板文件，键名也可以使用 `defaultFile`、`default-File`、`default_file`、`default file`，其他配置属性以此类推。

## 注意事项

如果遇到模板解析未生效、页面上将模板标签原封不动输出的情况，请优先检查配置文件或代码中是否修改了模板分隔符 `delimiters`。常见原因是配置中将 `delimiters` 设置为了 `["${", "}"]`，但模板文件内仍然使用了默认的 `["{{", "}}"]`。
