---
title: "通用编解码-数据格式转换"
url: "https://goframe.org/docs/components/encoding-gjson-format-converting"
markdown_url: "https://goframe.org/docs/components/encoding-gjson-format-converting.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "组件列表"
category: "组件列表 / 编码解码 / 通用编解码-gjson"
published: "2024-10-21"
updated: "2026-12-18"
description: "详细介绍在 GoFrame 框架中使用 gjson 进行多数据格式相互转换的方法与示例，支持 JSON、XML、YAML/YML、TOML、INI、Properties 以及 Struct 之间的灵活互转。涵盖各类 To* 与 MustTo* 方法说明、完整的六种文本格式转换运行示例，以及数字精度选项对 YAML/TOML 输出的影响说明。"
keywords: ["GoFrame", "GoFrame框架", "gjson", "数据格式转换", "JSON", "XML", "YAML", "TOML", "INI", "Properties", "MustToJsonString", "MustToXmlString", "MustToYamlString", "MustToTomlString", "MustToIniString", "MustToPropertiesString", "编解码"]
---

# 通用编解码-数据格式转换

## 支持的数据格式与转换方法

`gjson` 支持在 `JSON`、`XML`、`INI`、`YAML/YML`、`TOML`、`Properties` 以及 `Struct` 等常见数据格式之间相互转换。完整的转换接口请查看文档：[https://pkg.go.dev/github.com/gogf/gf/v2/encoding/gjson](https://pkg.go.dev/github.com/gogf/gf/v2/encoding/gjson)

| 目标格式 | 返回 `error` 的方法 | 出错时直接 `panic` 的 `Must*` 方法 |
| --- | --- | --- |
| `JSON` | `ToJson`、`ToJsonString`、`ToJsonIndent`、`ToJsonIndentString` | `MustToJson`、`MustToJsonString`、`MustToJsonIndent`、`MustToJsonIndentString` |
| `XML` | `ToXml`、`ToXmlString`、`ToXmlIndent`、`ToXmlIndentString` | `MustToXml`、`MustToXmlString`、`MustToXmlIndent`、`MustToXmlIndentString` |
| `YAML` | `ToYaml`、`ToYamlIndent`、`ToYamlString` | `MustToYaml`、`MustToYamlString` |
| `TOML` | `ToToml`、`ToTomlString` | `MustToToml`、`MustToTomlString` |
| `INI` | `ToIni`、`ToIniString` | `MustToIni`、`MustToIniString` |
| `Properties` | `ToProperties`、`ToPropertiesString` | `MustToProperties`、`MustToPropertiesString` |

:::info
其中 `Must*` 系列方法假定转换一定成功，若转换过程中发生错误则会直接 `panic`；在需要显式处理错误的生产场景中建议使用返回 `error` 的 `To*` 方法。
:::

## 多格式转换示例

以下示例将一段 `JSON` 数据加载为 `*gjson.Json` 对象后，依次转换为 `JSON`、`XML`、`YAML`、`TOML`、`INI` 和 `Properties` 六种格式输出：

```go
package main

import (
	"fmt"

	"github.com/gogf/gf/v2/encoding/gjson"
)

func main() {
	data := `{
	"users" : {
		"count" : 1,
		"array" : ["John", "Ming"]
	}
}`
	if j, err := gjson.DecodeToJson(data); err != nil {
		panic(err)
	} else {
		fmt.Println("JSON:")
		fmt.Println(j.MustToJsonString())
		fmt.Println("======================")

		fmt.Println("XML:")
		fmt.Println(j.MustToXmlString())
		fmt.Println("======================")

		fmt.Println("YAML:")
		fmt.Println(j.MustToYamlString())
		fmt.Println("======================")

		fmt.Println("TOML:")
		fmt.Println(j.MustToTomlString())
		fmt.Println("======================")

		fmt.Println("INI:")
		fmt.Println(j.MustToIniString())
		fmt.Println("======================")

		fmt.Println("PROPERTIES:")
		fmt.Println(j.MustToPropertiesString())
	}

	// May Output:
	// JSON:
	// {"users":{"array":["John","Ming"],"count":1}}
	// ======================
	// XML:
	// <users><array>John</array><array>Ming</array><count>1</count></users>
	// ======================
	// YAML:
	// users:
	//     array:
	//         - John
	//         - Ming
	//     count: 1
	//
	// ======================
	// TOML:
	// [users]
	//   array = ["John", "Ming"]
	//   count = 1.0
	//
	// ======================
	// INI:
	// [users]
	// count=1
	// array=[John Ming]
	//
	// ======================
	// PROPERTIES:
	// users.array = ["John","Ming"]
	// users.count = 1
}
```

:::note 输出细节说明
1. **数字类型与 `StrNumber` 选项**：上述示例使用默认的 `gjson.DecodeToJson(data)`（未启用 `StrNumber`），标准 `JSON` 解码会将数字解析为 `float64`，因此在 `TOML` 输出中显示为 `count = 1.0`；如果传入 `gjson.Options{StrNumber: true}` 或改用 `gjson.LoadContent([]byte(data))`，数字会保留为 `json.Number`，此时 `TOML` 输出为整数 `count = 1`，而 `YAML` 会将其序列化为字符串 `count: "1"`。
2. **键排序规则**：`INI` 编码内部遍历 Go `map`，同一分组下键的输出顺序可能不固定；`Properties` 编码会将展平后的键统一转为小写并按字典序升序输出，结果稳定可复现。
:::
