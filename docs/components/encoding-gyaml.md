---
title: "YAML编解码-gyaml"
url: "https://goframe.org/docs/components/encoding-gyaml"
markdown_url: "https://goframe.org/docs/components/encoding-gyaml.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "组件列表"
category: "组件列表 / 编码解码"
published: "2024-10-21"
updated: "2026-12-18"
description: "GoFrame 框架 encoding/gyaml 组件的完整使用文档，提供 YAML 格式数据的编码、缩进编码、Map 解码、结构体反序列化与 JSON 转换能力。详细介绍 Encode、EncodeIndent、Decode、DecodeTo 与 ToJson 全部公开接口及结构体 yaml 标签用法，并说明底层引擎迁移至 go.yaml.in/yaml/v3 后遵循 YAML 1.2 规范的行为特征。"
keywords: ["GoFrame", "GoFrame框架", "gyaml", "YAML", "YAML编解码", "YAML 1.2", "go.yaml.in/yaml/v3", "Encode", "EncodeIndent", "Decode", "DecodeTo", "ToJson", "yaml标签", "配置文件解析", "JSON转换", "gjson"]
---

# YAML编解码-gyaml

## 基本介绍

`gyaml` 组件用于实现 `YAML` 格式数据的序列化编码、反序列化解码以及向 `JSON` 格式的转换，支持结构体 `yaml` 标签映射、嵌套 `map` 深度解析与自定义缩进前缀输出。

**使用方式**：

```go
import "github.com/gogf/gf/v2/encoding/gyaml"
```

**接口文档**：

[https://pkg.go.dev/github.com/gogf/gf/v2/encoding/gyaml](https://pkg.go.dev/github.com/gogf/gf/v2/encoding/gyaml)

:::tip 搭配 `gjson` 使用
如果你需要对 `YAML` 内容进行按路径查询、动态修改、类型转换，或与 `JSON`、`XML`、`TOML`、`INI`、`Properties` 等多种格式互转，也可以结合 [通用编解码-gjson](https://goframe.org/docs/components/encoding-gjson) 使用，`gjson` 内部已集成 `gyaml`。
:::

## 接口列表

| 方法签名 | 说明 |
| --- | --- |
| `Encode(value any) (out []byte, err error)` | 将任意 Go 值（结构体、`map`、切片等）编码为 `YAML` 格式字节切片。 |
| `EncodeIndent(value any, indent string) (out []byte, err error)` | 先调用 `Encode` 编码为 `YAML`，若 `indent` 非空，则为每一行内容统一添加 `indent` 前缀后返回（常用于生成嵌套 `YAML` 片段）。 |
| `Decode(content []byte) (map[string]any, error)` | 将 `YAML` 字节内容解析为 `map[string]any`，并通过 `gconv.Map` 对嵌套 `map` 进行深度规范化转换。 |
| `DecodeTo(value []byte, result any) (err error)` | 将 `YAML` 字节内容直接反序列化到 `result`（通常为结构体、切片或 `map` 的指针），完整支持 `yaml` 结构体标签。 |
| `ToJson(content []byte) (out []byte, err error)` | 先调用 `Decode` 将 `YAML` 解析为 `map[string]any`，再序列化为 `JSON` 字节数组返回。 |

## 底层依赖与 `YAML 1.2` 行为说明

:::note 底层引擎已迁移至 `go.yaml.in/yaml/v3`
`gyaml` 的底层依赖已从历史路径 `gopkg.in/yaml.v3` 迁移至官方维护的规范模块路径 **`go.yaml.in/yaml/v3`**（PR `#4982`）。两者属于同一 `v3` 代码分支与 API 契约，对外接口完全兼容，调用方无需修改业务代码。
:::

在使用 `gyaml` 解析配置或编写结构体标签时，建议留意以下规则：

1. **遵循 `YAML 1.2` 规范（与旧版 `YAML 1.1` 的核心差异）**：
   - 仅 `true` / `false`（及其大小写形式如 `True`、`FALSE`）会被解析为布尔值；未加引号的 `yes`、`no`、`on`、`off`、`y`、`n` 会按 **`string` 字符串**解析，而非 `bool`（在早期的 `yaml.v2` / `YAML 1.1` 中曾被视为布尔值）。
   - 八进制整数遵循 `0o` 前缀规范（如 `0o755`）。
2. **结构体 `yaml` 标签支持**：
   - `Encode` 与 `DecodeTo` 完整支持 `yaml:"field_name,omitempty,inline,flow"` 以及 `yaml:"-"`（忽略字段）等标签选项。
   - 若结构体字段未显式声明 `yaml` 标签，默认按**全小写字段名**进行映射。
3. **`Decode` 与 `DecodeTo` 的适用边界**：
   - `Decode` 固定返回 `map[string]any`，适用于顶层为键值映射的 `YAML` 文档；若顶层为数组序列（例如 `- a\n- b`）或需要强类型结构体映射，请使用 `DecodeTo(data, &target)`。

## 使用示例

### 1. 结构体与 `yaml` 标签编解码（`Encode` / `DecodeTo`）

```go
package main

import (
	"fmt"

	"github.com/gogf/gf/v2/encoding/gyaml"
)

type ServerConfig struct {
	Host    string   `yaml:"host"`
	Port    int      `yaml:"port"`
	Enable  bool     `yaml:"enable"`
	Tags    []string `yaml:"tags,omitempty"`
	Secret  string   `yaml:"-"` // 编码与解码时忽略该字段
}

func main() {
	cfg := ServerConfig{
		Host:   "127.0.0.1",
		Port:   8080,
		Enable: true,
		Tags:   []string{"api", "v2"},
		Secret: "do-not-export",
	}

	// 结构体编码为 YAML
	yamlBytes, err := gyaml.Encode(cfg)
	if err != nil {
		panic(err)
	}
	fmt.Print("--- Encoded YAML ---\n" + string(yamlBytes))

	// YAML 反序列化回结构体
	var decoded ServerConfig
	if err = gyaml.DecodeTo(yamlBytes, &decoded); err != nil {
		panic(err)
	}
	fmt.Printf("--- Decoded Struct ---\n%+v\n", decoded)
}
```

执行后，输出结果为：

```text
--- Encoded YAML ---
host: 127.0.0.1
port: 8080
enable: true
tags:
    - api
    - v2
--- Decoded Struct ---
{Host:127.0.0.1 Port:8080 Enable:true Tags:[api v2] Secret:}
```

### 2. Map 解析、缩进前缀编码与 `YAML 1.2` 标量行为（`Decode` / `EncodeIndent`）

```go
package main

import (
	"fmt"

	"github.com/gogf/gf/v2/encoding/gyaml"
)

func main() {
	content := []byte(`
url: https://goframe.org
hasChild: true
confirm: yes
switch: off
servers:
  - 10.0.0.1
  - 10.0.0.2
`)

	// 解析为 map[string]any
	m, err := gyaml.Decode(content)
	if err != nil {
		panic(err)
	}
	fmt.Printf("hasChild: %v (%T)\n", m["hasChild"], m["hasChild"])
	fmt.Printf("confirm:  %v (%T)\n", m["confirm"], m["confirm"])
	fmt.Printf("switch:   %v (%T)\n", m["switch"], m["switch"])

	// 使用 EncodeIndent 为每一行添加统一缩进前缀
	indented, err := gyaml.EncodeIndent([]string{"10.0.0.1", "10.0.0.2"}, "  ")
	if err != nil {
		panic(err)
	}
	fmt.Print("servers:\n" + string(indented))
}
```

执行后，可以看到 `YAML 1.2` 下 `yes`/`off` 均被解析为 `string`，输出结果为：

```text
hasChild: true (bool)
confirm:  yes (string)
switch:   off (string)
servers:
  - 10.0.0.1
  - 10.0.0.2
```

### 3. 将 `YAML` 转换为 `JSON`（`ToJson`）

```go
package main

import (
	"fmt"

	"github.com/gogf/gf/v2/encoding/gyaml"
)

func main() {
	content := []byte(`
app:
  name: demo-service
  port: 8080
  debug: true
`)

	jsonBytes, err := gyaml.ToJson(content)
	if err != nil {
		panic(err)
	}
	fmt.Println(string(jsonBytes))
}
```

执行后，输出结果为：

```text
{"app":{"debug":true,"name":"demo-service","port":8080}}
```

## 相关组件

- [通用编解码-gjson](https://goframe.org/docs/components/encoding-gjson)
- [XML编解码-gxml](https://goframe.org/docs/components/encoding-gxml)
- [TOML编解码-gtoml](https://goframe.org/docs/components/encoding-gtoml)
- [INI编解码-gini](https://goframe.org/docs/components/encoding-gini)
- [Properties编解码-gproperties](https://goframe.org/docs/components/encoding-gproperties)
