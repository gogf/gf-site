---
title: "Properties编解码-gproperties"
url: "https://goframe.org/docs/components/encoding-gproperties"
markdown_url: "https://goframe.org/docs/components/encoding-gproperties.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "组件列表"
category: "组件列表 / 编码解码"
published: "2026-12-18"
updated: "2026-12-18"
description: "GoFrame 框架中 encoding/gproperties 组件的完整使用文档，提供 .properties 格式数据的解码、编码与 JSON 转换能力。涵盖 Decode（基于 magiconair/properties 按 UTF-8 解析并按点号拆分为嵌套 map，同时将末级键名转为小写）、Encode（将嵌套 map 展平为按字典序排序的小写点分键值对）与 ToJson 三个核心接口，并详解键名大小写转换规则、错误处理及使用示例。"
keywords: ["GoFrame", "GoFrame框架", "gproperties", "Properties编解码", ".properties", "配置文件解析", "Decode", "Encode", "ToJson", "magiconair/properties", "UTF-8", "嵌套Map", "点分键值对", "JSON转换", "编码解码", "gjson"]
---

# Properties编解码-gproperties

## 基本介绍

`gproperties` 组件用于实现 `Java` 风格 `.properties` 格式数据的解析、编码以及向 `JSON` 格式的转换，底层基于 `github.com/magiconair/properties` 库以 `UTF-8` 编码读写内容，支持点分键名与嵌套 `map` 结构之间的双向转换。

**使用方式**：

```go
import "github.com/gogf/gf/v2/encoding/gproperties"
```

**接口文档**：

[https://pkg.go.dev/github.com/gogf/gf/v2/encoding/gproperties](https://pkg.go.dev/github.com/gogf/gf/v2/encoding/gproperties)

:::tip 搭配 `gjson` 使用
如果你需要对 `.properties` 内容进行按路径查询、动态修改、类型转换，或与 `JSON`、`XML`、`YAML`、`TOML`、`INI` 等多种格式互转，也可以结合 [通用编解码-gjson](https://goframe.org/docs/components/encoding-gjson) 使用，`gjson` 内部已集成 `gproperties`。
:::

## 接口列表

| 方法签名 | 说明 |
| --- | --- |
| `Decode(data []byte) (res map[string]any, err error)` | 按 `UTF-8` 解析 `.properties` 字节内容，按键名中的 `.` 递归拆分为嵌套的 `map[string]any`，并将末级键名转换为小写。 |
| `Encode(data map[string]any) (res []byte, err error)` | 将嵌套的 `map[string]any`（内部亦兼容 `map[any]any`）按 `.` 展平为全小写的点分键值对，按键名字典序升序排序后以 `UTF-8` 编码输出 `.properties` 字节内容。 |
| `ToJson(data []byte) (res []byte, err error)` | 先调用 `Decode` 将 `.properties` 解析为嵌套 `map[string]any`，再序列化为 `JSON` 字节数组返回。 |

## 解析与编码规则说明

在使用 `gproperties` 时，建议了解以下行为细节：

1. **`UTF-8` 解析与标准语法支持**：
   - `Decode` 使用 `properties.Load(data, properties.UTF8)` 解析数据，支持 `#` / `!` 注释、`=` 或 `:` 分隔符、`\uXXXX` Unicode 转义以及 `${key}` 变量引用展开。
   - 若输入包含非法 Unicode 转义、未闭合的 `${...` 表达式或循环引用（例如 `a=${b}` 且 `b=${a}`），`Decode` 与 `ToJson` 会返回包装后的错误。
2. **点号层级拆分与值类型**：
   - `Decode` 按 `.` 拆分键名并逐层构建嵌套 `map[string]any`；所有解析出的叶子值均为 `string` 类型。
   - 若某路径既是标量键又是后续键的父级前缀，后续更深层级的键会将该中间节点替换为新的子 `map[string]any`。
3. **键名大小写处理差异**：
   - **`Decode`**：仅将按 `.` 拆分后的**末级键名**转为小写（`strings.ToLower(path[len(path)-1])`），中间层级键名保持原样。
   - **`Encode`**：展平后会将**整个点分完整键名**统一转为小写（`strings.ToLower(fullKey)`），所有值通过 `gconv.String` 转为字符串，并按键名字典序升序输出，保证结果稳定可复现。

## 使用示例

### 1. 解析 `.properties` 为嵌套 `map`（`Decode`）

```go
package main

import (
	"fmt"

	"github.com/gogf/gf/v2/encoding/gproperties"
)

func main() {
	content := []byte(`
# 服务基础配置
app.Name = demo-service
app.Port = 8080

# 数据库配置
database.default.type = mysql
database.default.host = 127.0.0.1
database.default.userName = root
`)

	m, err := gproperties.Decode(content)
	if err != nil {
		panic(err)
	}

	appCfg := m["app"].(map[string]any)
	dbCfg := m["database"].(map[string]any)["default"].(map[string]any)

	// 末级键名 Name / Port / userName 均被转为小写
	fmt.Println("app.name:", appCfg["name"])
	fmt.Println("app.port:", appCfg["port"])
	fmt.Println("database.default.type:", dbCfg["type"])
	fmt.Println("database.default.username:", dbCfg["username"])
}
```

执行后，输出结果为：

```text
app.name: demo-service
app.port: 8080
database.default.type: mysql
database.default.username: root
```

### 2. 将嵌套 `map` 编码为 `.properties`（`Encode`）

```go
package main

import (
	"fmt"

	"github.com/gogf/gf/v2/encoding/gproperties"
)

func main() {
	data := map[string]any{
		"Server": map[string]any{
			"Address": ":8080",
			"Timeout": 30,
		},
		"Redis": map[string]any{
			"Default": map[string]any{
				"Address": "127.0.0.1:6379",
				"DB":      1,
			},
		},
		"Debug": true,
	}

	encoded, err := gproperties.Encode(data)
	if err != nil {
		panic(err)
	}
	fmt.Print(string(encoded))
}
```

执行后，所有键名均被展平为小写点分格式并按字典序升序排列，输出结果为：

```text
debug = true
redis.default.address = 127.0.0.1:6379
redis.default.db = 1
server.address = :8080
server.timeout = 30
```

### 3. 将 `.properties` 转换为 `JSON`（`ToJson`）

```go
package main

import (
	"fmt"

	"github.com/gogf/gf/v2/encoding/gproperties"
)

func main() {
	content := []byte(`
sql.userName = admin
sql.password = 123456
user = admin
no = 123
`)

	jsonBytes, err := gproperties.ToJson(content)
	if err != nil {
		panic(err)
	}
	fmt.Println(string(jsonBytes))
}
```

执行后，输出结果为：

```text
{"no":"123","sql":{"password":"123456","username":"admin"},"user":"admin"}
```

## 相关组件

- [通用编解码-gjson](https://goframe.org/docs/components/encoding-gjson)
- [INI编解码-gini](https://goframe.org/docs/components/encoding-gini)
- [YAML编解码-gyaml](https://goframe.org/docs/components/encoding-gyaml)
- [TOML编解码-gtoml](https://goframe.org/docs/components/encoding-gtoml)
