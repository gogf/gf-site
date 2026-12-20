---
title: "INI编解码-gini"
url: "https://goframe.org/docs/components/encoding-gini"
markdown_url: "https://goframe.org/docs/components/encoding-gini.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "组件列表"
category: "组件列表 / 编码解码"
published: "2024-10-21"
updated: "2026-12-18"
description: "GoFrame 框架中 encoding/gini 组件的完整使用文档，提供 INI 格式数据的解析、编码与 JSON 转换能力。详细介绍 Decode（要求包含 [section] 节头、支持 ; 与 # 注释、键值含等号及末行无换行符与超长行解析）、Encode 与 ToJson 三个核心接口，并说明解析规则与完整可运行示例。"
keywords: ["GoFrame", "GoFrame框架", "gini", "INI", "INI编解码", "INI解析", "INI编码", "配置文件解析", "Decode", "Encode", "ToJson", "section", "节头", "注释", "JSON转换", "编码解码", "gjson"]
---

# INI编解码-gini

## 基本介绍

`gini` 组件用于实现 `INI` 格式配置数据的解析、编码以及向 `JSON` 格式的转换，支持 `[section]` 分段结构、`;` 与 `#` 注释以及含 `=` 字符的值解析。

**使用方式**：

```go
import "github.com/gogf/gf/v2/encoding/gini"
```

**接口文档**：

[https://pkg.go.dev/github.com/gogf/gf/v2/encoding/gini](https://pkg.go.dev/github.com/gogf/gf/v2/encoding/gini)

:::tip 搭配 `gjson` 使用
如果你需要对 `INI` 内容进行按路径查询、动态修改、类型转换，或与 `JSON`、`XML`、`YAML`、`TOML`、`Properties` 等多种格式互转，也可以结合 [通用编解码-gjson](https://goframe.org/docs/components/encoding-gjson) 使用，`gjson` 内部已集成 `gini`。
:::

## 接口列表

| 方法签名 | 说明 |
| --- | --- |
| `Decode(data []byte) (res map[string]any, err error)` | 将 `INI` 字节内容解析为以节名为键、键值 `map[string]any` 为值的嵌套 `map`；若内容中不含任何 `[section]` 节头则返回错误。 |
| `Encode(data map[string]any) (res []byte, err error)` | 将 `map[string]any` 编码为 `INI` 格式字节内容，支持带 `[section]` 分段的嵌套 `map` 或扁平键值对 `map`。 |
| `ToJson(data []byte) (res []byte, err error)` | 先调用 `Decode` 将 `INI` 内容解析为嵌套 `map[string]any`，再序列化为 `JSON` 字节数组返回。 |

## 解析与编码规则说明

在使用 `gini` 时，建议了解以下行为细节：

1. **必须包含 `[section]` 节头**：
   - `Decode` 与 `ToJson` 要求输入内容中至少包含一个有效的 `[section]` 节头（节名非空），否则会返回错误码为 `gcode.CodeInvalidParameter` 的错误（`failed to parse INI file, section not found`）。
   - 位于首个有效 `[section]` 之前的键值对行会被忽略，不会写入返回结果。
2. **注释、空白与键值切分**：
   - 去除首尾空白后的空行，以及以 `;` 或 `#` 开头的整行注释都会被自动跳过。
   - 键值对按行内第一个 `=` 切分（`strings.Cut`），键名与键值两端空白均会被裁剪，因此值内容中可以安全包含 `=`（例如 `command=/bin/echo "gf=GoFrame"`）；所有解析出的值均为 `string` 类型。
3. **末行无换行符、超长单行与畸形括号处理**：
   - `Decode` 基于 `bufio.Scanner` 逐行读取并解除了默认的 `64KB` 单行长度限制，从 `v2.10.6` 起可正常解析末尾没有换行符的最后一行以及超长单行配置。
   - 当某行中 `]` 出现在 `[` 之前（例如 `ab]c[d`）时，解析器会安全忽略该行而不会触发切片越界异常。
4. **`Encode` 编码格式说明**：
   - 当 `data` 的顶层元素值为 `map[string]any` 时，`Encode` 会生成 `[section]` 节头及其下的 `key=value` 行。
   - 若遇到非 `map[string]any` 的顶层元素，则会直接将 `data` 的顶层条目按 `key=value` 扁平输出并结束（注意：不包含 `[section]` 节头的扁平输出无法再被 `gini.Decode` 解析）。
   - 由于 `Go` 语言的 `map` 遍历顺序不固定，`Encode` 输出的节与键的顺序是不确定的。

## 使用示例

### 1. 解析 `INI` 内容（`Decode`）

```go
package main

import (
	"fmt"

	"github.com/gogf/gf/v2/encoding/gini"
)

func main() {
	content := []byte(`
; 分号注释
orphan = ignored

[addr]
# 井号注释
ip = 127.0.0.1
port = 9001
command = /bin/echo "gf=GoFrame"

[db]
type = mysql
user = root`)

	m, err := gini.Decode(content)
	if err != nil {
		panic(err)
	}

	addr := m["addr"].(map[string]any)
	db := m["db"].(map[string]any)

	fmt.Println("addr.ip:", addr["ip"])
	fmt.Println("addr.port:", addr["port"])
	fmt.Println("addr.command:", addr["command"])
	fmt.Println("db.type:", db["type"])
	fmt.Println("db.user:", db["user"])

	// 不包含 [section] 节头时返回错误
	_, err = gini.Decode([]byte("a = b"))
	fmt.Println("no section err:", err)
}
```

执行后，输出结果为：

```text
addr.ip: 127.0.0.1
addr.port: 9001
addr.command: /bin/echo "gf=GoFrame"
db.type: mysql
db.user: root
no section err: failed to parse INI file, section not found
```

### 2. 将 `map` 编码为 `INI`（`Encode`）

```go
package main

import (
	"fmt"

	"github.com/gogf/gf/v2/encoding/gini"
)

func main() {
	data := map[string]any{
		"server": map[string]any{
			"address": ":8080",
			"debug":   true,
		},
		"redis": map[string]any{
			"address": "127.0.0.1:6379",
			"db":      1,
		},
	}

	encoded, err := gini.Encode(data)
	if err != nil {
		panic(err)
	}
	fmt.Print(string(encoded))
}
```

执行后，输出类似如下内容（`section` 与键的排列顺序可能因 `map` 遍历顺序而异）：

```ini
[server]
address=:8080
debug=true
[redis]
address=127.0.0.1:6379
db=1
```

### 3. 将 `INI` 转换为 `JSON`（`ToJson`）

```go
package main

import (
	"fmt"

	"github.com/gogf/gf/v2/encoding/gini"
)

func main() {
	content := []byte(`
[addr]
ip = 127.0.0.1
port = 9001

[db]
type = mysql
user = root
`)

	jsonBytes, err := gini.ToJson(content)
	if err != nil {
		panic(err)
	}
	fmt.Println(string(jsonBytes))
}
```

执行后，输出结果为：

```text
{"addr":{"ip":"127.0.0.1","port":"9001"},"db":{"type":"mysql","user":"root"}}
```

## 相关组件

- [通用编解码-gjson](https://goframe.org/docs/components/encoding-gjson)
- [Properties编解码-gproperties](https://goframe.org/docs/components/encoding-gproperties)
- [YAML编解码-gyaml](https://goframe.org/docs/components/encoding-gyaml)
- [TOML编解码-gtoml](https://goframe.org/docs/components/encoding-gtoml)
