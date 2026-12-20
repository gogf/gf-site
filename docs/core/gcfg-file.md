---
title: "配置管理-文件配置"
url: "https://goframe.org/docs/core/gcfg-file"
markdown_url: "https://goframe.org/docs/core/gcfg-file.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "核心组件"
category: "核心组件 / 配置管理"
published: "2024-10-21"
updated: "2026-12-18"
description: "详细介绍 `GoFrame` 框架 `gcfg` 组件默认的文件系统适配器 `AdapterFile`，支持 `TOML`、`YAML`（`YML`）、`JSON`、`INI`、`XML`、`PROPERTIES` 等多种格式。系统讲解默认配置文件与环境变量/命令行参数覆盖规范、`gres` 资源管理器与本地目录的完整检索优先级、常用公开方法（`SetViolenceCheck`、`Set`、`Clear`、`Dump`、`GetPaths`、`GetFilePath`），以及缓存与文件监听自动恢复机制。"
keywords: ["GoFrame", "GoFrame框架", "gcfg", "配置管理", "文件配置", "AdapterFile", "自动检测更新", "目录配置", "检索优先级", "gres", "SetViolenceCheck", "GetPaths", "GetFilePath", "GF_GCFG_FILE", "GF_GCFG_PATH", "多格式支持", "层级访问", "缓存机制", "热更新"]
---

# 配置管理-文件配置

`gcfg` 组件采用接口化设计，默认提供的是基于文件系统的 `AdapterFile` 接口实现。支持的数据文件格式包括：`TOML/YAML(YML)/JSON/INI/XML/PROPERTIES`，项目中开发者可以灵活地选择自己熟悉的配置文件格式来进行配置管理。

## 配置文件

### 默认配置文件

配置对象我们推荐使用单例方式获取，单例对象将会按照文件后缀 `toml/yaml/yml/json/ini/xml/properties` 自动检索配置文件。默认情况下会自动检索配置文件 `config.toml/yaml/yml/json/ini/xml/properties` 并缓存，配置文件在外部被修改时将会自动刷新缓存。

如果想要自定义文件格式或文件名，可以通过 `SetFileName` 方法修改默认读取的配置文件名称（如 `default.yaml`、`default.json`、`default.xml` 等）。例如，我们可以通过以下方式读取 `default.yaml` 配置文件中的数据库 `database` 配置项：

```go
// 设置默认配置文件，默认读取的配置文件设置为 default.yaml
g.Cfg().GetAdapter().(*gcfg.AdapterFile).SetFileName("default.yaml")

// 后续读取时将会读取到 default.yaml 配置文件内容
g.Cfg().Get(ctx, "database")
```

### 默认文件修改

:::tip
这里指定的文件可以是一个具体的文件名称，也可以是一个完整的文件绝对路径。
:::

我们可以通过多种方式修改默认配置文件名称：

1. 通过配置管理方法 `SetFileName` 修改；
2. 修改命令行启动参数 `--gf.gcfg.file`；
3. 修改指定的环境变量 `GF_GCFG_FILE`。

假如我们的可执行程序文件为 `main`，那么可以通过以下方式修改配置管理器的默认配置文件名称（`Linux` / `macOS` 下）：

1. **通过单例模式**

```go
g.Cfg().GetAdapter().(*gcfg.AdapterFile).SetFileName("default.yaml")
```

2. **通过命令行启动参数**

```shell
./main --gf.gcfg.file=config.prod.toml
```

3. **通过环境变量（常用在容器中）**
   - 启动时修改环境变量（注意变量赋值与 `./main` 之间**不能加分号 `;`**，否则不会导出给子进程）：

     ```shell
     GF_GCFG_FILE=config.prod.toml ./main
     ```

     或者先使用 `export` 导出再启动：

     ```shell
     export GF_GCFG_FILE=config.prod.toml
     ./main
     ```

   - 使用 `genv` 模块在代码中修改环境变量：

     ```go
     genv.Set("GF_GCFG_FILE", "config.prod.toml")
     ```

     :::warning 执行时机要求
     `GF_GCFG_FILE` 仅在首次创建 `AdapterFile`（即首次初始化 `g.Cfg()`）时读取。因此，通过 `genv.Set` 设置该环境变量时，**必须在 `g.Cfg()` 首次初始化之前执行**（例如在程序入口最顶部导入的独立 `init()` 包中）；如果 `g.Cfg()` 已经初始化，请直接调用 `SetFileName` 方法修改。
     :::

## 配置目录

### 目录配置方法

`gcfg` 配置管理器支持非常灵活的多目录自动搜索功能：通过 `SetPath` 可以将搜索目录修改为**唯一**的目录地址（同时清空已有缓存）；我们推荐通过 `AddPath` 方法添加多个搜索目录，配置管理器底层将会按照添加目录的顺序作为优先级进行自动检索，直到检索到一个匹配的文件路径为止。如果在所有搜索目录下都查找不到配置文件，则会返回失败。

### 默认检索顺序与目录优先级

当 `AdapterFile` 根据文件名检索配置文件时（若已通过 `SetContent` 设置内存内容，则内存内容优先级最高，直接返回而不再读文件），底层按照以下优先级依次查找：

1. **资源管理器 `gres`（最高文件检索优先级）**：
   当程序通过 `gres` 打包并加载了静态资源（`!gres.IsEmpty()`）时，会最优先在 `gres` 资源管理器中检索配置文件，依次尝试 `""`、`"/"`、`"config/"`、`"config"`、`"/config"`、`"/config/"`、`"manifest/config/"`、`"manifest/config"`、`"/manifest/config"`、`"/manifest/config/"` 等路径前缀（以及各 `searchPaths` 拼接这些前缀后的资源路径）。
2. **本地文件系统默认搜索目录**：
   在未通过 `gf.gcfg.path` / `GF_GCFG_PATH` 指定唯一搜索目录的情况下，`NewAdapterFile` 初始化时按以下顺序自动添加搜索目录，且每个目录均依次检索根目录、其下的 `config` 目录及 `manifest/config` 目录：
   1. **当前工作目录 `gfile.Pwd()` 及其下的 `config`、`manifest/config` 目录**：例如当前工作目录为 `/home/www` 时，依次检索：
      - `/home/www`
      - `/home/www/config`
      - `/home/www/manifest/config`
   2. **当前 `main` 源代码包所在目录 `gfile.MainPkgPath()` 及其下的 `config`、`manifest/config` 目录**（仅在源码开发环境且目录存在时生效）：例如 `main` 包所在目录为 `/home/john/workspace/gf-app` 时，依次检索：
      - `/home/john/workspace/gf-app`
      - `/home/john/workspace/gf-app/config`
      - `/home/john/workspace/gf-app/manifest/config`
   3. **当前可执行文件所在目录 `gfile.SelfDir()` 及其下的 `config`、`manifest/config` 目录**：例如二进制文件所在目录为 `/tmp` 时，依次检索：
      - `/tmp`
      - `/tmp/config`
      - `/tmp/manifest/config`
3. **直接文件路径兜底**：
   若上述资源管理器和搜索目录均未找到匹配文件，且传入的文件名本身是一个存在的本地文件路径，则会通过 `gfile.RealPath` 直接定位该文件。

### 默认目录修改

:::warning
注意这里修改的参数必须是一个目录路径，不能是文件路径。
:::

我们可以通过以下方式修改配置管理器的配置文件搜索目录，配置管理对象将会只在该指定目录执行配置文件检索：

1. 通过配置管理器的 `SetPath` 方法手动修改；
2. 修改命令行启动参数 `--gf.gcfg.path`；
3. 修改指定的环境变量 `GF_GCFG_PATH`。

假如我们的可执行程序文件为 `main`，那么可以通过以下方式修改配置管理器的配置文件目录（`Linux` / `macOS` 下）：

1. **通过单例模式**

```go
g.Cfg().GetAdapter().(*gcfg.AdapterFile).SetPath("/opt/config")
```

2. **通过命令行启动参数**

```shell
./main --gf.gcfg.path=/opt/config/
```

3. **通过环境变量（常用在容器中）**
   - 启动时修改环境变量（注意变量赋值与 `./main` 之间**不能加分号 `;`**）：

     ```shell
     GF_GCFG_PATH=/opt/config/ ./main
     ```

     或者先使用 `export` 导出再启动：

     ```shell
     export GF_GCFG_PATH=/opt/config/
     ./main
     ```

   - 使用 `genv` 模块在代码中修改环境变量：

     ```go
     genv.Set("GF_GCFG_PATH", "/opt/config")
     ```

     :::warning 执行时机要求
     与 `GF_GCFG_FILE` 相同，通过 `genv.Set` 设置 `GF_GCFG_PATH` 时**必须在 `g.Cfg()` 首次初始化之前执行**；若 `g.Cfg()` 已完成初始化，请直接调用 `SetPath` 或 `AddPath` 方法。
     :::

## 内容配置

`AdapterFile` 也支持直接配置内存内容，而不是读取磁盘配置文件，常用于程序内部动态覆盖或测试配置内容。通过以下方法实现全局内容配置：

```go
func (a *AdapterFile) SetContent(content string, fileNameOrPath ...string)
func (a *AdapterFile) GetContent(fileNameOrPath ...string) string
func (a *AdapterFile) RemoveContent(fileNameOrPath ...string)
func (a *AdapterFile) ClearContent()
```

需要注意的是该配置是全局生效的，并且优先级高于读取磁盘文件或 `gres` 资源文件。因此，假如我们通过 `SetContent("v = 1", "config.toml")` 配置了 `config.toml` 的内容，即使磁盘上也同时存在 `config.toml` 配置文件，也只会使用 `SetContent` 的配置内容，而磁盘文件内容将会被忽略。调用 `SetContent`、`RemoveContent`、`ClearContent` 时也会同步触发已注册的 `WatcherAdapter` 监听回调。

## 常用公开方法

除了上述文件名、目录与内容管理方法外，`AdapterFile` 还提供了一组常用的配置控制与诊断方法（通常通过 `adapter := g.Cfg().GetAdapter().(*gcfg.AdapterFile)` 调用）：

| 方法签名 | 功能说明 |
| --- | --- |
| `SetViolenceCheck(check bool)` | 设置是否开启层级冲突检测（当配置键名本身包含层级分隔符 `.` 时需开启）。默认为 `false`；开启会带来一定性能开销，调用后会自动执行 `Clear()` 清空缓存。建议尽量避免在键名中使用 `.` |
| `Set(pattern string, value any) error` | 按层级 `pattern`（默认以 `.` 分隔）在运行时更新内存中的配置项，并触发 `WatcherAdapter` 回调（`OperationSet`）。注意：该修改仅作用于内存缓存，底层配置文件一旦发生变更重载会被覆盖 |
| `Clear()` | 清空内存中已解析的所有配置文件缓存，使下次读取强制从文件重新加载，并触发 `WatcherAdapter` 回调（`OperationClear`） |
| `Dump()` | 以更易读的格式向标准输出打印当前配置文件的完整解析内容，便于调试排查 |
| `GetPaths() []string` | 返回当前 `AdapterFile` 已配置的所有搜索目录路径列表 |
| `GetFilePath(fileNameOrPath ...string) (filePath string, err error)` | 根据指定文件名（省略时使用默认文件名）按检索优先级查找并返回配置文件的绝对路径或 `gres` 资源路径；若文件名未带受支持后缀，会自动依次匹配 `toml/yaml/yml/json/ini/xml/properties`；找不到时返回 `gcode.CodeNotFound` 错误并列出全部已检索路径 |

使用示例：

```go
package main

import (
	"fmt"

	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/os/gcfg"
	"github.com/gogf/gf/v2/os/gctx"
)

func main() {
	ctx := gctx.New()
	adapter := g.Cfg().GetAdapter().(*gcfg.AdapterFile)

	// 查看当前搜索目录列表与实际命中的配置文件路径
	fmt.Println("search paths:", adapter.GetPaths())
	if filePath, err := adapter.GetFilePath(); err == nil {
		fmt.Println("resolved config file:", filePath)
	}

	// 若配置键名自身包含 "." 字符（如 "app.feature.v1"），可开启冲突检测
	adapter.SetViolenceCheck(true)

	// 运行时动态修改内存配置项（不会写回磁盘文件）
	_ = adapter.Set("server.address", ":8080")
	fmt.Println("address:", g.Cfg().MustGet(ctx, "server.address").String())

	// 调试打印当前解析后的配置内容
	adapter.Dump()

	// 清空缓存，强制下次读取重新加载文件
	adapter.Clear()
}
```

## 层级访问

在默认提供的文件系统接口实现下，`gcfg` 组件支持按层级获取配置数据，层级访问默认通过英文 `.` 号指定，其中 `pattern` 参数和 [通用编解码-gjson](https://goframe.org/docs/components/encoding-gjson) 的 `pattern` 参数一致。例如以下配置（`config.yaml`）：

```yaml
server:
  address:    ":8199"
  serverRoot: "resource/public"

database:
  default:
    link:   "mysql:root:12345678@tcp(127.0.0.1:3306)/focus"
    debug:  true
```

针对以上配置文件内容的层级读取：

```go
// :8199
g.Cfg().Get(ctx, "server.address")

// true
g.Cfg().Get(ctx, "database.default.debug")
```

## 注意事项

在 `Golang` 中，`map/slice` 类型属于引用类型，当你对这类变量的键值对或切片元素进行原地修改时，会同时修改其底层数据。从性能上考虑，`gcfg` 某些获取方法返回的数据类型为 `map/slice` 时不会自动进行深拷贝，因此直接修改返回值会同步影响 `gcfg` 缓存中的底层数据。

例如：

配置文件（`config.json`）：

```json
{"map":{"key":"value"}, "slice":[59,90]}
```

示例代码：

```go
var ctx = gctx.New()

m := g.Cfg().MustGet(ctx, "map").Map()
fmt.Println(m)

// 修改键值对
m["key"] = "john"

// 底层缓存中的键值对也被同步修改
fmt.Println(g.Cfg().MustGet(ctx, "map").Map())

s := g.Cfg().MustGet(ctx, "slice").Slice()
fmt.Println(s)

// 修改指定索引位置的值
s[0] = 100

// 底层缓存中的切片也被同步修改
fmt.Println(g.Cfg().MustGet(ctx, "slice").Slice())

// output:
// map[key:value]
// map[key:john]
// [59 90]
// [100 90]
```

## 检测更新

配置管理器使用了**缓存机制**，当配置文件第一次被读取后会被解析并缓存到内存中，下一次读取时将会直接从缓存中获取，以提高性能。同时，配置管理器通过 `gfsnotify` 提供了对本地配置文件的**自动检测更新机制**（从 `gres` 资源管理器读取的嵌入式文件不挂载磁盘监听），当配置文件在外部被修改后，配置管理器能够即时刷新缓存并通知已注册的 `WatcherAdapter` 监听器与 `Loader[T]` 加载器。

:::info `v2.10.4` 起支持文件监听自动恢复（PR `#4923`）
自 `GoFrame v2.10.4` 起，`AdapterFile` 对文件监听的容错与自愈能力做了进一步增强：
- **解析失败后自动保持监听**：即使某次修改配置文件导致语法解析失败（例如临时写入了不合法的 `YAML`/`JSON` 内容），`AdapterFile` 依然会保持/注册对该文件的监听；当后续修正配置文件内容后，缓存刷新与 `WatcherAdapter` / `Loader[T]` 监听回调会自动恢复生效，无需重启应用。
- **文件原子替换或删除重建后自动恢复监听**：针对编辑器原子保存（写临时文件再 `rename` 覆盖）、容器挂载卷切换或先删除再重建等导致原文件 `inode` 监听失效的场景，`AdapterFile` 会自动尝试重新挂载监听（文件短暂不存在时会在后台以 1ms 间隔最多重试 100 次），恢复成功后自动失效旧缓存并触发 `OperationCreate` 变更通知。
:::

## 相关文档

- [配置管理-常用方法](https://goframe.org/docs/core/gcfg-funcs)
- [配置管理-配置监听回调](https://goframe.org/docs/core/gcfg-watcher)
- [配置管理-Loader加载器](https://goframe.org/docs/core/gcfg-loader)
- [配置管理-AdapterFile](https://goframe.org/docs/core/gcfg-interface-adapter-file)
- [配置管理-配置中心适配器](https://goframe.org/docs/core/gcfg-interface-adapter-contrib)
