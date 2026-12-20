---
title: "配置管理-常用方法"
url: "https://goframe.org/docs/core/gcfg-funcs"
markdown_url: "https://goframe.org/docs/core/gcfg-funcs.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "核心组件"
category: "核心组件 / 配置管理"
published: "2024-10-21"
updated: "2026-12-18"
description: "全面介绍 GoFrame 框架 gcfg 配置管理组件的包级构造函数与常用读取方法，涵盖 New、NewWithAdapter、Instance、Available、Get/MustGet、v2.10.1 新增遵循 12-Factor 标准覆盖优先级的 GetEffective/MustGetEffective、以配置文件优先的 GetWithEnv/GetWithCmd 优先级差异警示、Data/MustData 以及 GetAdapter/SetAdapter 的精确签名与完整示例。"
keywords: ["GoFrame", "GoFrame框架", "配置管理", "gcfg", "GetEffective", "MustGetEffective", "GetWithEnv", "MustGetWithEnv", "GetWithCmd", "MustGetWithCmd", "Available", "New", "NewWithAdapter", "Instance", "Data", "GetAdapter", "SetAdapter", "12-Factor", "配置优先级"]
---

# 配置管理-常用方法

:::tip
以下常用方法基于 `GoFrame v2.10.6` 源码整理，更多细节及完整方法列表请参考包文档：[https://pkg.go.dev/github.com/gogf/gf/v2/os/gcfg](https://pkg.go.dev/github.com/gogf/gf/v2/os/gcfg)。
:::

## 对象创建与单例获取

`gcfg` 包提供以下三个包级函数用于创建或获取 `*gcfg.Config` 配置管理对象：

```go
// 使用默认文件适配器（AdapterFile）创建独立的 Config 对象
func New() (*Config, error)

// 使用自定义适配器创建独立的 Config 对象
func NewWithAdapter(adapter Adapter) *Config

// 获取命名单例 Config 对象（默认实例名为 DefaultInstanceName，即 "config"）
// g.Cfg(name...) 底层直接调用该方法
func Instance(name ...string) *Config
```

示例：

```go
package main

import (
	"fmt"

	"github.com/gogf/gf/v2/os/gcfg"
	"github.com/gogf/gf/v2/os/gctx"
)

func main() {
	ctx := gctx.New()

	// 1. 获取全局默认单例（等价于 g.Cfg()）
	defaultCfg := gcfg.Instance()
	fmt.Println("default available:", defaultCfg.Available(ctx))

	// 2. 创建使用默认文件适配器的独立对象
	fileCfg, err := gcfg.New()
	if err != nil {
		panic(err)
	}
	fmt.Println("fileCfg created:", fileCfg != nil)

	// 3. 使用自定义适配器创建独立对象
	adapter, err := gcfg.NewAdapterContent(`{"app":{"name":"demo"}}`)
	if err != nil {
		panic(err)
	}
	contentCfg := gcfg.NewWithAdapter(adapter)
	fmt.Println("app.name:", contentCfg.MustGet(ctx, "app.name"))
}
```

## `Available`

- 说明：`Available` 方法用于检查当前配置服务/配置资源是否可用，不会返回 `error`，适合在读取配置前做可用性探测。对于默认的文件适配器 `AdapterFile`，当存在自定义配置内容或能够检索到对应配置文件（可选参数 `resource` 用于指定具体文件名或配置资源标识）时返回 `true`，否则返回 `false`。
- 格式：

```go
func (c *Config) Available(ctx context.Context, resource ...string) (ok bool)
```

- 示例：

```go
package main

import (
	"fmt"

	"github.com/gogf/gf/v2/os/gcfg"
	"github.com/gogf/gf/v2/os/gctx"
)

func main() {
	ctx := gctx.New()

	adapter, err := gcfg.NewAdapterContent(`{"server":{"address":":8000"}}`)
	if err != nil {
		panic(err)
	}
	c := gcfg.NewWithAdapter(adapter)
	if c.Available(ctx) {
		fmt.Println("address:", c.MustGet(ctx, "server.address"))
	}
}
```

## `GetEffective` 与 `MustGetEffective`（`v2.10.1+`）

- 说明：自 `v2.10.1` 版本（`#4673`）起，`gcfg` 新增了 `GetEffective` 与 `MustGetEffective` 方法，遵循 **12-Factor App** 标准配置覆盖优先级，支持在不修改配置文件的情况下通过命令行参数或环境变量在运行时动态覆盖配置值。
- 优先级顺序（从高到低）：
  1. **命令行参数**：格式为小写点分隔，例如 `--gf.package.variable=value`（`pattern` 统一转为小写且 `_` 转为 `.`）。底层通过 `command.ContainsOpt` 判断命令行选项是否显式存在，因此**即使传入空字符串（如 `--server.address=`）也会覆盖低优先级来源**。
  2. **环境变量**：格式为大写下划线分隔，例如 `GF_PACKAGE_VARIABLE`（`pattern` 统一转为大写且 `.` 转为 `_`）。底层通过 `genv.Get(...) != nil` 判断环境变量是否已设置，即使设置为空字符串也会生效覆盖。
  3. **配置文件（`Adapter`）**：使用规范化后的键名（小写、`_` 转为 `.`）调用 `Get` 读取配置文件；若配置文件不存在（返回 `gcode.CodeNotFound`）则自动忽略并继续回退到默认值，其他错误则会返回。
  4. **默认值 `def`**：以上三者均未命中时返回 `def[0]`，若未传入 `def` 则返回 `nil`。
- `MustGetEffective` 与 `GetEffective` 逻辑一致，仅返回 `*gvar.Var`，当内部出现非 `CodeNotFound` 错误时直接触发 `panic`。
- 格式：

```go
func (c *Config) GetEffective(ctx context.Context, pattern string, def ...any) (*gvar.Var, error)
func (c *Config) MustGetEffective(ctx context.Context, pattern string, def ...any) *gvar.Var
```

### 与 `GetWithEnv` / `GetWithCmd` 的优先级对比

| 方法 | 读取优先级（高 -> 低） | 命令行存在性判断方式 | 适用场景 |
| --- | --- | --- | --- |
| `GetEffective` / `MustGetEffective` | **命令行参数 > 环境变量 > 配置文件 > 默认值** | `command.ContainsOpt`（支持空字符串覆盖） | 12-Factor / 容器化 / `K8s` 部署中需要环境变量或命令行**覆盖**配置文件值（推荐） |
| `GetWithEnv` / `MustGetWithEnv` | **配置文件 > 环境变量 > 默认值** | 不涉及命令行 | 以配置文件为主，仅当配置文件缺失该项时回退到环境变量 |
| `GetWithCmd` / `MustGetWithCmd` | **配置文件 > 命令行参数 > 默认值** | `command.GetOpt != ""`（要求非空字符串） | 以配置文件为主，仅当配置文件缺失该项时回退到命令行参数 |

- 示例：

```go
package main

import (
	"fmt"
	"os"

	"github.com/gogf/gf/v2/os/gcfg"
	"github.com/gogf/gf/v2/os/gcmd"
	"github.com/gogf/gf/v2/os/gctx"
	"github.com/gogf/gf/v2/os/genv"
)

func main() {
	var (
		ctx = gctx.New()
		key = `server.address`
	)

	// 准备配置文件内容
	adapter, err := gcfg.NewAdapterContent(`{"server":{"address":"127.0.0.1:8000"}}`)
	if err != nil {
		panic(err)
	}
	c := gcfg.NewWithAdapter(adapter)

	// 1. 仅配置文件存在 -> 读取配置文件值
	fmt.Println("from config:", c.MustGetEffective(ctx, key, ":9000"))

	// 2. 设置环境变量 -> 环境变量覆盖配置文件（同时支持传入大写下划线键名）
	_ = genv.Set(`SERVER_ADDRESS`, `0.0.0.0:8080`)
	defer func() { _ = genv.Remove(`SERVER_ADDRESS`) }()
	fmt.Println("from env:", c.MustGetEffective(ctx, `SERVER_ADDRESS`, ":9000"))

	// 3. 设置命令行参数 -> 命令行参数覆盖环境变量和配置文件
	gcmd.Init(append(os.Args, `--server.address=0.0.0.0:9090`)...)
	v, err := c.GetEffective(ctx, key, ":9000")
	if err != nil {
		panic(err)
	}
	fmt.Println("from cmd:", v)

	// 4. 三者均未配置 -> 返回默认值
	fmt.Println("from default:", c.MustGetEffective(ctx, `server.timeout`, 30))
}
```

执行后，输出为：

```text
from config: 127.0.0.1:8000
from env: 0.0.0.0:8080
from cmd: 0.0.0.0:9090
from default: 30
```

## `GetWithEnv`

- 说明：
  - `GetWithEnv` 会**先从当前配置对象（`Adapter`）中读取配置数据**；仅当配置文件中未找到对应项（`value == nil`，或文件不存在返回 `gcode.CodeNotFound`）时，才会回退读取环境变量；若环境变量中也不存在，则返回默认值 `def`。
  - 键名规范化规则：
    - 查询配置文件时（`v2.10.3+`）：将 `pattern` 转换为小写，并将 `_` 转换为 `.`（例如 `SERVER_ADDRESS` -> `server.address`）。
    - 查询环境变量时：将 `pattern` 转换为大写，并将 `.` 转换为 `_`（例如 `env.test` -> `ENV_TEST`）。

:::warning 优先级差异提醒
自 `v2.10.0`（`#4647`）恢复默认优先级行为后，`GetWithEnv` 与 `MustGetWithEnv` 均以**配置文件（`Adapter`）为最高优先级**，环境变量仅作为配置文件未命中时的兜底回退。如果配置文件中已存在该配置项，设置同名环境变量**不会**覆盖配置文件中的值。

若需要遵循标准覆盖优先级（让环境变量覆盖配置文件），请务必使用 **`GetEffective` / `MustGetEffective`**。
:::

- 格式：

```go
func (c *Config) GetWithEnv(ctx context.Context, pattern string, def ...any) (*gvar.Var, error)
```

- 示例：

```go
func ExampleConfig_GetWithEnv() {
	var (
		key = `env.test`
		ctx = gctx.New()
	)
	v, err := g.Cfg().GetWithEnv(ctx, key)
	if err != nil {
		panic(err)
	}
	fmt.Printf("env:%s\n", v)
	if err = genv.Set(`ENV_TEST`, "gf"); err != nil {
		panic(err)
	}
	v, err = g.Cfg().GetWithEnv(ctx, key)
	if err != nil {
		panic(err)
	}
	fmt.Printf("env:%s", v)

	// Output:
	// env:
	// env:gf
}
```

## `MustGetWithEnv`

- 说明：`MustGetWithEnv` 与 `GetWithEnv` 行为及优先级完全一致，仅返回 `*gvar.Var`，当内部发生非 `CodeNotFound` 错误时直接触发 `panic`。
- 格式：

```go
func (c *Config) MustGetWithEnv(ctx context.Context, pattern string, def ...any) *gvar.Var
```

- 示例：

```go
func ExampleConfig_MustGetWithEnv() {
	var (
		key = `env.test`
		ctx = gctx.New()
	)
	v := g.Cfg().MustGetWithEnv(ctx, key)

	fmt.Printf("env:%s\n", v)
	if err := genv.Set(`ENV_TEST`, "gf"); err != nil {
		panic(err)
	}
	v = g.Cfg().MustGetWithEnv(ctx, key)

	fmt.Printf("env:%s", v)

	// Output:
	// env:
	// env:gf
}
```

## `GetWithCmd`

- 说明：
  - `GetWithCmd` 与 `GetWithEnv` 类似，会**先从当前配置对象（`Adapter`）中读取配置数据**；仅当配置文件中未找到对应项（`value == nil`，或文件不存在返回 `gcode.CodeNotFound`）时，才回退从命令行选项中读取；若仍未找到则返回默认值 `def`。
  - 键名规范化规则：查询配置文件与命令行选项时均将 `pattern` 转为小写并将 `_` 转为 `.`（例如 `CMD_TEST` -> `cmd.test`，对应命令行 `--cmd.test=value`）。

:::warning 优先级与空值判断差异提醒
1. **优先级**：自 `v2.10.0`（`#4647`）恢复默认行为后，`GetWithCmd` / `MustGetWithCmd` 同样以**配置文件为最高优先级**，命令行参数仅作为回退来源，**不会**覆盖配置文件中的已有值。若需命令行参数覆盖配置文件，请使用 **`GetEffective` / `MustGetEffective`**。
2. **空值判断**：`GetWithCmd` 内部通过 `command.GetOpt(cmdKey) != ""` 判断命令行选项是否为**非空字符串**；而 `GetEffective` 使用 `command.ContainsOpt(cmdKey)` 判断选项是否显式传入（即使值为空字符串也会命中）。
:::

- 格式：

```go
func (c *Config) GetWithCmd(ctx context.Context, pattern string, def ...any) (*gvar.Var, error)
```

- 示例：

```go
func ExampleConfig_GetWithCmd() {
	var (
		key = `cmd.test`
		ctx = gctx.New()
	)
	v, err := g.Cfg().GetWithCmd(ctx, key)
	if err != nil {
		panic(err)
	}
	fmt.Printf("cmd:%s\n", v)
	// Re-Initialize custom command arguments.
	os.Args = append(os.Args, fmt.Sprintf(`--%s=yes`, key))
	gcmd.Init(os.Args...)
	// Retrieve the configuration and command option again.
	v, err = g.Cfg().GetWithCmd(ctx, key)
	if err != nil {
		panic(err)
	}
	fmt.Printf("cmd:%s", v)

	// Output:
	// cmd:
	// cmd:yes
}
```

## `MustGetWithCmd`

- 说明：`MustGetWithCmd` 与 `GetWithCmd` 行为及优先级完全一致，仅返回 `*gvar.Var`，当内部发生非 `CodeNotFound` 错误时直接触发 `panic`。
- 格式：

```go
func (c *Config) MustGetWithCmd(ctx context.Context, pattern string, def ...any) *gvar.Var
```

- 示例：

```go
func ExampleConfig_MustGetWithCmd() {
	var (
		key = `cmd.test`
		ctx = gctx.New()
	)
	v := g.Cfg().MustGetWithCmd(ctx, key)

	fmt.Printf("cmd:%s\n", v)
	// Re-Initialize custom command arguments.
	os.Args = append(os.Args, fmt.Sprintf(`--%s=yes`, key))
	gcmd.Init(os.Args...)
	// Retrieve the configuration and command option again.
	v = g.Cfg().MustGetWithCmd(ctx, key)

	fmt.Printf("cmd:%s", v)

	// Output:
	// cmd:
	// cmd:yes
}
```

## `Data`

- 说明：`Data` 方法从配置对象中获取全部配置数据，组装为 `map[string]any` 类型返回。
- 格式：

```go
func (c *Config) Data(ctx context.Context) (data map[string]any, err error)
```

- 示例：

```go
func ExampleConfig_Data() {
	ctx := gctx.New()
	content := `
v1    = 1
v2    = "true"
v3    = "off"
v4    = "1.23"
array = [1,2,3]
[redis]
      disk  = "127.0.0.1:6379,0"
      cache = "127.0.0.1:6379,1"
`
	c, err := gcfg.New()
	if err != nil {
		panic(err)
	}
	c.GetAdapter().(*gcfg.AdapterFile).SetContent(content)
	defer c.GetAdapter().(*gcfg.AdapterFile).ClearContent()

	data, err := c.Data(ctx)
	if err != nil {
		panic(err)
	}
	fmt.Println(data)

	// Output:
	// map[array:[1 2 3] redis:map[cache:127.0.0.1:6379,1 disk:127.0.0.1:6379,0] v1:1 v2:true v3:off v4:1.23]
}
```

## `MustData`

- 说明：`MustData` 方法从配置对象中获取全部配置数据并组装为 `map[string]any` 类型返回；当内部产生错误时直接触发 `panic`。
- 格式：

```go
func (c *Config) MustData(ctx context.Context) map[string]any
```

- 示例：

```go
func ExampleConfig_MustData() {
	ctx := gctx.New()
	content := `
v1    = 1
v2    = "true"
v3    = "off"
v4    = "1.23"
array = [1,2,3]
[redis]
      disk  = "127.0.0.1:6379,0"
      cache = "127.0.0.1:6379,1"
`
	c, err := gcfg.New()
	if err != nil {
		panic(err)
	}
	c.GetAdapter().(*gcfg.AdapterFile).SetContent(content)
	defer c.GetAdapter().(*gcfg.AdapterFile).ClearContent()

	data := c.MustData(ctx)
	fmt.Println(data)

	// Output:
	// map[array:[1 2 3] redis:map[cache:127.0.0.1:6379,1 disk:127.0.0.1:6379,0] v1:1 v2:true v3:off v4:1.23]
}
```

## `Get`

- 说明：`Get` 方法根据层级表达式 `pattern` 从配置对象中读取配置数据并返回 `*gvar.Var` 泛型对象；若 `pattern` 为空字符串 `""` 或 `"."` 则返回全部配置数据。当配置项不存在（值为 `nil`）且传入了默认值 `def` 时返回 `def[0]`。
- 格式：

```go
func (c *Config) Get(ctx context.Context, pattern string, def ...any) (*gvar.Var, error)
```

- 示例：

```go
func ExampleConfig_Get() {
	ctx := gctx.New()
	content := `
v1    = 1
v2    = "true"
v3    = "off"
v4    = "1.23"
array = [1,2,3]
[redis]
      disk  = "127.0.0.1:6379,0"
      cache = "127.0.0.1:6379,1"
`
	c, err := gcfg.New()
	if err != nil {
		panic(err)
	}
	c.GetAdapter().(*gcfg.AdapterFile).SetContent(content)
	defer c.GetAdapter().(*gcfg.AdapterFile).ClearContent()

	data, err := c.Get(ctx, "redis")
	if err != nil {
		panic(err)
	}
	fmt.Println(data)

	// Output:
	// {"cache":"127.0.0.1:6379,1","disk":"127.0.0.1:6379,0"}
}
```

## `MustGet`

- 说明：`MustGet` 与 `Get` 类似，只返回 `*gvar.Var`；当配置文件不存在或发生其他 `error` 时会直接触发 `panic`，使用时需注意确认配置源可用（可先调用 `Available`）或做好异常恢复。
- 格式：

```go
func (c *Config) MustGet(ctx context.Context, pattern string, def ...any) *gvar.Var
```

- 示例：

```go
func ExampleConfig_MustGet() {
	ctx := gctx.New()
	content := `
v1    = 1
v2    = "true"
v3    = "off"
v4    = "1.23"
array = [1,2,3]
[redis]
      disk  = "127.0.0.1:6379,0"
      cache = "127.0.0.1:6379,1"
`
	c, err := gcfg.New()
	if err != nil {
		panic(err)
	}
	c.GetAdapter().(*gcfg.AdapterFile).SetContent(content)
	defer c.GetAdapter().(*gcfg.AdapterFile).ClearContent()

	data := c.MustGet(ctx, "redis")
	fmt.Println(data)

	// Output:
	// {"cache":"127.0.0.1:6379,1","disk":"127.0.0.1:6379,0"}
}
```

## `GetAdapter`

- 说明：`GetAdapter` 用于获取当前 `Config` 对象正在使用的底层 `gcfg.Adapter` 适配器实例（默认创建的对象使用 `*gcfg.AdapterFile`，默认文件名为 `gcfg.DefaultConfigFileName`，即 `"config"`）。关于适配器接口化设计，请参考 [配置管理-接口化设计](https://goframe.org/docs/core/gcfg-interface)。
- 格式：

```go
func (c *Config) GetAdapter() Adapter
```

- 示例：

```go
func ExampleConfig_GetAdapter() {
	c, err := gcfg.New()
	if err != nil {
		panic(err)
	}

	adapter := c.GetAdapter()
	fmt.Printf("%T\n", adapter)
	if fileAdapter, ok := adapter.(*gcfg.AdapterFile); ok {
		fmt.Println(fileAdapter.GetFileName())
	}

	// Output:
	// *gcfg.AdapterFile
	// config
}
```

## `SetAdapter`

- 说明：`SetAdapter` 用于替换当前 `Config` 对象的底层适配器实现，例如切换为内存内容适配器 `AdapterContent` 或 `Apollo`/`Nacos`/`Consul`/`Polaris`/`Kubernetes ConfigMap` 等配置中心适配器（详见 [配置管理-配置中心适配器](https://goframe.org/docs/core/gcfg-interface-adapter-contrib)）。
- 格式：

```go
func (c *Config) SetAdapter(adapter Adapter)
```

- 示例：

```go
func ExampleConfig_SetAdapter() {
	ctx := gctx.New()
	c, err := gcfg.New()
	if err != nil {
		panic(err)
	}

	adapter, err := gcfg.NewAdapterContent(`{"app":{"env":"prod"}}`)
	if err != nil {
		panic(err)
	}
	c.SetAdapter(adapter)
	fmt.Printf("%T\n", c.GetAdapter())
	fmt.Println(c.MustGet(ctx, "app.env"))

	// Output:
	// *gcfg.AdapterContent
	// prod
}
```
