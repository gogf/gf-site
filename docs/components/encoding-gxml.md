---
title: "XML编解码-gxml"
url: "https://goframe.org/docs/components/encoding-gxml"
markdown_url: "https://goframe.org/docs/components/encoding-gxml.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "组件列表"
category: "组件列表 / 编码解码"
published: "2024-10-21"
updated: "2026-12-18"
description: "GoFrame 框架中 encoding/gxml 组件的完整使用文档，基于 github.com/clbanning/mxj/v2 提供 XML 数据的解析、编码、缩进格式化、特殊字符转义及 JSON 转换能力。涵盖 Decode、DecodeWithoutRoot、Encode、EncodeWithIndent、ToJson 与 XMLEscapeChars 六个公开接口，以及自动识别 XML 声明头 encoding 并转换为 UTF-8 解析的特性说明与完整示例。"
keywords: ["GoFrame", "GoFrame框架", "gxml", "XML", "XML编解码", "XML解析", "XML编码", "Decode", "DecodeWithoutRoot", "Encode", "EncodeWithIndent", "ToJson", "XMLEscapeChars", "mxj", "GBK", "字符集自动转换", "JSON转换", "gjson"]
---

# XML编解码-gxml

## 基本介绍

`gxml` 组件用于实现 `XML` 格式数据的解析、编码以及向 `JSON` 格式的转换，底层基于 `github.com/clbanning/mxj/v2` 与 `gcharset` 实现。除常规 `map` 与 `XML` 互转外，在解析时还支持自动识别 `XML` 声明头中的 `encoding` 编码（如 `GBK`、`GB2312`、`GB18030`、`Big5` 等）并转换为 `UTF-8` 后再解析。

**使用方式**：

```go
import "github.com/gogf/gf/v2/encoding/gxml"
```

**接口文档**：

[https://pkg.go.dev/github.com/gogf/gf/v2/encoding/gxml](https://pkg.go.dev/github.com/gogf/gf/v2/encoding/gxml)

:::tip 搭配 `gjson` 使用
如果你需要对 `XML` 内容进行按路径查询、动态修改、类型转换，或与 `JSON`、`YAML`、`TOML`、`INI`、`Properties` 等多种格式互转，也可以结合 [通用编解码-gjson](https://goframe.org/docs/components/encoding-gjson) 使用，`gjson` 内部已集成 `gxml`。
:::

## 接口列表

| 方法签名 | 说明 |
| --- | --- |
| `Decode(content []byte) (map[string]any, error)` | 将 `XML` 字节内容解析为保留根节点的 `map[string]any`，自动识别声明头字符集并转换为 `UTF-8`。 |
| `DecodeWithoutRoot(content []byte) (map[string]any, error)` | 将 `XML` 字节内容解析为 `map[string]any` 并去除最外层根节点包装（当根节点值为 `map[string]any` 时直接返回其子节点映射）。 |
| `Encode(m map[string]any, rootTag ...string) ([]byte, error)` | 将 `map[string]any` 编码为紧凑的 `XML` 字节数组，可选参数 `rootTag` 用于指定根节点标签名。 |
| `EncodeWithIndent(m map[string]any, rootTag ...string) ([]byte, error)` | 将 `map[string]any` 编码为带缩进（使用制表符 `\t`）的格式化 `XML` 字节数组，可选参数 `rootTag` 用于指定根节点标签名。 |
| `ToJson(content []byte) ([]byte, error)` | 自动完成字符集转换后，将 `XML` 字节内容直接转换为 `JSON` 字节数组。 |
| `XMLEscapeChars(b ...bool)` | 控制编码时是否强制转义元素值与属性值中的特殊字符（`"`、`'`、`<`、`>`、`&`），默认关闭（`false`）。 |

## 特性与规则说明

1. **自动识别 `XML` 声明头字符集并转为 `UTF-8`**：
   - `Decode`、`DecodeWithoutRoot` 与 `ToJson` 在解析前均会检测 `XML` 声明头中的 `encoding` 属性（匹配 `<?xml ... encoding="..." ?>`，兼容单引号与双引号且忽略大小写）。
   - 解析器会先移除该声明头；若声明的编码不是 `UTF-8` 或 `UTF8`，则自动调用 [字符集转换-gcharset](https://goframe.org/docs/components/encoding-gcharset) 将内容转换为 `UTF-8` 后再交由 `mxj` 解析（支持 `GBK`、`GB18030`、`GB2312`、`Big5` 等 `gcharset` 支持的编码）。若声明了不被支持的编码，解析会直接返回错误。
2. **`rootTag` 与节点排序规则**：
   - 当 `m` 仅包含一个顶层键且未传入 `rootTag` 时，该键名会直接作为根标签名；当 `m` 包含多个顶层键且未传入 `rootTag` 时，底层 `mxj` 会使用默认根标签 `<doc>` 包裹。
   - 若显式传入 `rootTag`（例如 `gxml.Encode(m, "xml")`），则会以指定标签名作为外层根节点。
   - 编码生成的同级元素标签与属性按字典序升序排列，结果稳定。
3. **特殊字符转义（`XMLEscapeChars`）注意事项**：
   - 调用 `gxml.XMLEscapeChars(true)` 后，编码阶段会将以下 5 个特殊字符强制转义：`"` → `&quot;`，`'` → `&apos;`，`<` → `&lt;`，`>` → `&gt;`，`&` → `&amp;`。
   - 该开关底层对应 `mxj` 的**包级全局状态**（不传参数时会在当前状态间取反），因此建议在程序初始化时统一配置，避免在多协程并发场景下频繁切换。
   - 转义过程不会检测 `&` 是否已经被转义，若原字符串中已包含 `&amp;`，开启后会被二次转义为 `&amp;amp;`。

## 使用示例

### 1. 解析 `XML`（`Decode` 与 `DecodeWithoutRoot`）

```go
package main

import (
	"fmt"

	"github.com/gogf/gf/v2/encoding/gxml"
)

func main() {
	content := []byte(`<?xml version="1.0" encoding="UTF-8"?>
<doc>
	<username>johngcn</username>
	<age>18</age>
</doc>`)

	// 保留根节点解析
	m1, err := gxml.Decode(content)
	if err != nil {
		panic(err)
	}
	fmt.Println("Decode:", m1)

	// 去除根节点解析
	m2, err := gxml.DecodeWithoutRoot(content)
	if err != nil {
		panic(err)
	}
	fmt.Println("DecodeWithoutRoot:", m2)
}
```

执行后，输出结果为：

```text
Decode: map[doc:map[age:18 username:johngcn]]
DecodeWithoutRoot: map[age:18 username:johngcn]
```

### 2. 自动识别非 `UTF-8` 编码的 `XML`

当 `XML` 声明头包含 `encoding="GBK"` 等非 `UTF-8` 编码声明时，`Decode`、`DecodeWithoutRoot` 与 `ToJson` 会自动转换为 `UTF-8` 后解析：

```go
package main

import (
	"fmt"

	"github.com/gogf/gf/v2/encoding/gcharset"
	"github.com/gogf/gf/v2/encoding/gxml"
)

func main() {
	// 构造一段 GBK 编码的 XML 内容
	utf8XML := `<?xml version="1.0" encoding="GBK"?><doc><name>GoFrame框架</name></doc>`
	gbkXML, err := gcharset.UTF8To("GBK", utf8XML)
	if err != nil {
		panic(err)
	}

	// 自动根据声明头中的 encoding="GBK" 转换为 UTF-8 并解析
	m, err := gxml.DecodeWithoutRoot([]byte(gbkXML))
	if err != nil {
		panic(err)
	}
	fmt.Println("name:", m["name"])
}
```

执行后，输出结果为：

```text
name: GoFrame框架
```

### 3. 编码 `map` 为 `XML`（`Encode` 与 `EncodeWithIndent`）

```go
package main

import (
	"fmt"

	"github.com/gogf/gf/v2/encoding/gxml"
)

func main() {
	m := map[string]any{
		"root": map[string]any{
			"string": "hello world",
			"int":    123,
			"float":  100.92,
			"bool":   true,
		},
	}

	// 紧凑编码（单顶层键 root 自动作为根节点）
	compact, err := gxml.Encode(m)
	if err != nil {
		panic(err)
	}
	fmt.Println("Encode:")
	fmt.Println(string(compact))

	// 带缩进编码，并额外指定外层根节点标签 xml
	indented, err := gxml.EncodeWithIndent(m, "xml")
	if err != nil {
		panic(err)
	}
	fmt.Println("EncodeWithIndent:")
	fmt.Println(string(indented))
}
```

执行后，输出结果为：

```text
Encode:
<root><bool>true</bool><float>100.92</float><int>123</int><string>hello world</string></root>
EncodeWithIndent:
<xml>
	<root>
		<bool>true</bool>
		<float>100.92</float>
		<int>123</int>
		<string>hello world</string>
	</root>
</xml>
```

### 4. 将 `XML` 转换为 `JSON`（`ToJson`）

```go
package main

import (
	"fmt"

	"github.com/gogf/gf/v2/encoding/gxml"
)

func main() {
	content := []byte(`<?xml version="1.0" encoding="UTF-8"?>
<doc>
	<username>johngcn</username>
	<age>18</age>
</doc>`)

	jsonBytes, err := gxml.ToJson(content)
	if err != nil {
		panic(err)
	}
	fmt.Println(string(jsonBytes))
}
```

执行后，输出结果为：

```text
{"doc":{"age":"18","username":"johngcn"}}
```

### 5. 特殊字符转义（`XMLEscapeChars`）

```go
package main

import (
	"fmt"

	"github.com/gogf/gf/v2/encoding/gxml"
)

func main() {
	m := map[string]any{
		"Person": map[string]any{
			"Name": `<>&'"AAA`,
			"Bio":  "I am a developer & I love Go.",
		},
	}

	// 开启 XML 特殊字符转义
	gxml.XMLEscapeChars(true)
	defer gxml.XMLEscapeChars(false)

	encoded, err := gxml.Encode(m)
	if err != nil {
		panic(err)
	}
	fmt.Println("Encoded:", string(encoded))

	decoded, err := gxml.Decode(encoded)
	if err != nil {
		panic(err)
	}
	fmt.Println("Decoded:", decoded)
}
```

执行后，输出结果为：

```text
Encoded: <Person><Bio>I am a developer &amp; I love Go.</Bio><Name>&lt;&gt;&amp;&apos;&quot;AAA</Name></Person>
Decoded: map[Person:map[Bio:I am a developer & I love Go. Name:<>&'"AAA]]
```

## 相关组件

- [通用编解码-gjson](https://goframe.org/docs/components/encoding-gjson)
- [字符集转换-gcharset](https://goframe.org/docs/components/encoding-gcharset)
- [HTML编解码-ghtml](https://goframe.org/docs/components/encoding-ghtml)
- [YAML编解码-gyaml](https://goframe.org/docs/components/encoding-gyaml)
