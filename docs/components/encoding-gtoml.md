---
title: "TOML编解码-gtoml"
url: "https://goframe.org/docs/components/encoding-gtoml"
markdown_url: "https://goframe.org/docs/components/encoding-gtoml.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "组件列表"
category: "组件列表 / 编码解码"
published: "2024-10-21"
updated: "2026-12-18"
description: "GoFrame 框架中 encoding/gtoml 组件的完整使用文档，基于 github.com/BurntSushi/toml 提供 TOML 格式数据的编码、解码、结构体反序列化及 JSON 转换能力。详细介绍 Encode、Decode、DecodeTo 与 ToJson 四个核心接口，包含 toml 标签映射规则、类型对应关系与完整可运行示例。"
keywords: ["GoFrame", "GoFrame框架", "gtoml", "TOML", "TOML编解码", "TOML解析", "TOML编码", "配置文件解析", "Encode", "Decode", "DecodeTo", "ToJson", "BurntSushi/toml", "结构体映射", "JSON转换", "编码解码", "gjson"]
---

# TOML编解码-gtoml

## 基本介绍

`gtoml` 组件用于实现 `TOML` 格式数据的编码、解码以及向 `JSON` 格式的转换，底层封装了 `github.com/BurntSushi/toml`，支持将 `Go` 结构体或 `map` 编码为 `TOML`，以及将 `TOML` 内容解码为动态 `map` 或强类型结构体。

**使用方式**：

```go
import "github.com/gogf/gf/v2/encoding/gtoml"
```

**接口文档**：

[https://pkg.go.dev/github.com/gogf/gf/v2/encoding/gtoml](https://pkg.go.dev/github.com/gogf/gf/v2/encoding/gtoml)

:::tip 搭配 `gjson` 使用
如果你需要对 `TOML` 内容进行按路径查询、动态修改、类型转换，或与 `JSON`、`XML`、`YAML`、`INI`、`Properties` 等多种格式互转，也可以结合 [通用编解码-gjson](https://goframe.org/docs/components/encoding-gjson) 使用，`gjson` 内部已集成 `gtoml`。
:::

## 接口列表

| 方法签名 | 说明 |
| --- | --- |
| `Encode(v any) ([]byte, error)` | 将 `Go` 结构体、`map` 等任意支持的数据编码为 `TOML` 字节数组，失败时返回带错误堆栈的包装错误。 |
| `Decode(v []byte) (any, error)` | 将 `TOML` 字节内容反序列化为通用 `any` 值（标准 `TOML` 文档解码为 `map[string]any`）。 |
| `DecodeTo(v []byte, result any) (err error)` | 将 `TOML` 字节内容反序列化到指定的目标指针 `result`（如结构体指针或 `map` 指针），支持 `toml:"..."` 字段标签。 |
| `ToJson(v []byte) ([]byte, error)` | 先调用 `Decode` 解析 `TOML` 内容，再将结果序列化为 `JSON` 字节数组返回。 |

## 使用说明与注意事项

1. **结构体标签支持**：`Encode` 与 `DecodeTo` 均遵循 `BurntSushi/toml` 的映射规则，可通过 `toml:"field_name"` 标签自定义字段名，或使用 `toml:"-"` 忽略指定字段。
2. **目标指针要求**：调用 `DecodeTo(v, result)` 时，`result` 必须是指向目标变量（结构体或 `map`）的非空指针，否则会返回解码错误。
3. **动态解码类型对应**：调用 `Decode(v)` 解析标准 `TOML` 文档时，返回值底层类型为 `map[string]any`，其字段值保留 `TOML` 原生类型（整数为 `int64`，浮点数为 `float64`，布尔值为 `bool`，字符串为 `string`，数组为 `[]any`，表为 `map[string]any`，日期时间为 `time.Time`）。
4. **语法校验**：当输入包含非法语法或重复定义的表头（例如同一个 `[redis]` 出现两次）时，`Decode`、`DecodeTo` 与 `ToJson` 均会返回包装后的错误。

## 使用示例

### 1. 编码为 `TOML`（`Encode`）

```go
package main

import (
	"fmt"

	"github.com/gogf/gf/v2/encoding/gtoml"
)

type ServerConfig struct {
	Address string   `toml:"address"`
	Port    int      `toml:"port"`
	Debug   bool     `toml:"debug"`
	Hosts   []string `toml:"hosts"`
}

type AppConfig struct {
	Name   string       `toml:"name"`
	Server ServerConfig `toml:"server"`
}

func main() {
	cfg := AppConfig{
		Name: "demo-service",
		Server: ServerConfig{
			Address: "127.0.0.1",
			Port:    8080,
			Debug:   true,
			Hosts:   []string{"a.example.com", "b.example.com"},
		},
	}

	encoded, err := gtoml.Encode(cfg)
	if err != nil {
		panic(err)
	}
	fmt.Print(string(encoded))
}
```

执行后，输出结果为：

```toml
name = "demo-service"

[server]
  address = "127.0.0.1"
  port = 8080
  debug = true
  hosts = ["a.example.com", "b.example.com"]
```

### 2. 解码 `TOML` 为动态对象（`Decode`）

```go
package main

import (
	"fmt"

	"github.com/gogf/gf/v2/encoding/gtoml"
)

func main() {
	content := []byte(`
# 模板引擎目录
viewpath = "/home/www/templates/"

[redis]
disk  = "127.0.0.1:6379,0"
cache = "127.0.0.1:6379,1"
port  = 6379
`)

	res, err := gtoml.Decode(content)
	if err != nil {
		panic(err)
	}

	m := res.(map[string]any)
	redisCfg := m["redis"].(map[string]any)
	fmt.Println("viewpath:", m["viewpath"])
	fmt.Println("redis.disk:", redisCfg["disk"])
	fmt.Println("redis.cache:", redisCfg["cache"])
	fmt.Printf("redis.port: %v (%T)\n", redisCfg["port"], redisCfg["port"])
}
```

执行后，输出结果为：

```text
viewpath: /home/www/templates/
redis.disk: 127.0.0.1:6379,0
redis.cache: 127.0.0.1:6379,1
redis.port: 6379 (int64)
```

### 3. 解码 `TOML` 到结构体或 `map`（`DecodeTo`）

```go
package main

import (
	"fmt"

	"github.com/gogf/gf/v2/encoding/gtoml"
)

type Config struct {
	ViewPath string `toml:"viewpath"`
	Redis    struct {
		Disk  string `toml:"disk"`
		Cache string `toml:"cache"`
	} `toml:"redis"`
}

func main() {
	content := []byte(`
viewpath = "/home/www/templates/"

[redis]
disk  = "127.0.0.1:6379,0"
cache = "127.0.0.1:6379,1"
`)

	var cfg Config
	if err := gtoml.DecodeTo(content, &cfg); err != nil {
		panic(err)
	}
	fmt.Printf("%+v\n", cfg)
}
```

执行后，输出结果为：

```text
{ViewPath:/home/www/templates/ Redis:{Disk:127.0.0.1:6379,0 Cache:127.0.0.1:6379,1}}
```

### 4. 将 `TOML` 转换为 `JSON`（`ToJson`）

```go
package main

import (
	"fmt"

	"github.com/gogf/gf/v2/encoding/gtoml"
)

func main() {
	content := []byte(`
viewpath = "/home/www/templates/"

[redis]
disk  = "127.0.0.1:6379,0"
cache = "127.0.0.1:6379,1"
`)

	jsonBytes, err := gtoml.ToJson(content)
	if err != nil {
		panic(err)
	}
	fmt.Println(string(jsonBytes))
}
```

执行后，输出结果为：

```text
{"redis":{"cache":"127.0.0.1:6379,1","disk":"127.0.0.1:6379,0"},"viewpath":"/home/www/templates/"}
```

## 相关组件

- [通用编解码-gjson](https://goframe.org/docs/components/encoding-gjson)
- [YAML编解码-gyaml](https://goframe.org/docs/components/encoding-gyaml)
- [INI编解码-gini](https://goframe.org/docs/components/encoding-gini)
- [Properties编解码-gproperties](https://goframe.org/docs/components/encoding-gproperties)
