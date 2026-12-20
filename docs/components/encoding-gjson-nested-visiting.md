---
title: "通用编解码-层级访问"
url: "https://goframe.org/docs/components/encoding-gjson-nested-visiting"
markdown_url: "https://goframe.org/docs/components/encoding-gjson-nested-visiting.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "组件列表"
category: "组件列表 / 编码解码 / 通用编解码-gjson"
published: "2024-10-21"
updated: "2026-12-18"
description: "详细介绍在 GoFrame 框架中使用 gjson 进行数据层级访问的完整用法，包括基于默认分隔符与自定义分隔符检索未知数据结构、通过 SetViolenceCheck 处理键名自带分隔符的冲突场景，以及切片下标访问的非负整数边界约束与 map/slice 引用类型修改对底层数据的影响。"
keywords: ["GoFrame", "GoFrame框架", "gjson", "数据层级访问", "Get", "SetSplitChar", "SetViolenceCheck", "层级分隔符", "冲突检测", "切片下标", "负数索引", "引用类型", "JSON解码", "Go语言", "编码解码"]
---

# 通用编解码-层级访问

## 层级访问

`gjson` 支持对数据内容进行层级检索访问，层级分隔符号默认为 `.`，返回类型为 `*gvar.Var`（可链式调用 `.Int()`、`.Float32()`、`.String()` 等方法完成类型转换）。该特性使得开发者灵活访问未知数据结构内容变得非常简便。

### 示例 1，基本使用

```go
package main

import (
	"fmt"

	"github.com/gogf/gf/v2/encoding/gjson"
)

func main() {
	data := `{
	"users" : {
		"count" : 2,
		"list"  : [
			{"name" : "Ming", "score" : 60},
			{"name" : "John", "score" : 99.5}
		]
	}
}`
	if j, err := gjson.DecodeToJson(data); err != nil {
		panic(err)
	} else {
		fmt.Println("John Score:", j.Get("users.list.1.score").Float32())
	}
	// Output:
	// John Score: 99.5
}
```

可以看到，`gjson.Json` 对象可以通过非常灵活的层级检索功能（例如 `j.Get("users.list.1.score").Float32()`）定位并转换对应的变量信息。

### 示例 2，自定义层级分隔符号

```go
package main

import (
	"fmt"

	"github.com/gogf/gf/v2/encoding/gjson"
)

func main() {
	data := `{
	"users" : {
		"count" : 2,
		"list"  : [
			{"name" : "Ming", "score" : 60},
			{"name" : "John", "score" : 99.5}
		]
	}
}`
	if j, err := gjson.DecodeToJson(data); err != nil {
		panic(err)
	} else {
		j.SetSplitChar('#')
		fmt.Println("John Score:", j.Get("users#list#1#score").Float32())
	}
	// Output:
	// John Score: 99.5
}
```

可以看到，我们可以通过 `SetSplitChar` 方法自定义层级分隔符号。

### 示例 3，处理键名本身带有层级符号 `.` 的情况

```go
package main

import (
	"fmt"

	"github.com/gogf/gf/v2/encoding/gjson"
	"github.com/gogf/gf/v2/os/gctx"
	"github.com/gogf/gf/v2/os/glog"
)

func main() {
	data := `{
	"users" : {
		"count" : 100
	},
	"users.count" : 101
}`
	if j, err := gjson.DecodeToJson(data); err != nil {
		glog.Error(gctx.New(), err)
	} else {
		j.SetViolenceCheck(true)
		fmt.Println("Users Count:", j.Get("users.count"))
	}
	// Output:
	// Users Count: 101
}
```

运行之后打印出的结果为 `101`。当键名本身包含 `.` 时，可以通过 `SetViolenceCheck(true)` 开启冲突检测，随后检索优先级将按照「完整键名 -> 层级路径」顺序匹配，避免歧义。由于冲突检测需要额外回溯查找，检索效率会相对降低，因此默认为关闭状态（`false`）。

## 注意事项

### 1. 切片下标访问边界约束

在层级路径中访问或修改数组/切片元素时，下标索引**仅支持非负整数**（`>= 0`）：

- **读取（`Get`）**：传入负数索引（如 `list.-1`）或超出切片长度的越界索引时，不会触发 `panic`，直接返回 `nil`（若传入了默认值参数 `def`，则返回默认值）。
- **写入/删除（`Set` / `Remove`）**：路径中包含负数索引（例如 `list.-1` 或深层路径 `a.b.-1.c`）时，方法会直接拒绝并返回错误码为 `gcode.CodeInvalidParameter` 的错误，且**不会产生部分写入**（原有数据保持完整不变，也不会残留中间空节点）。

```go
package main

import (
	"fmt"

	"github.com/gogf/gf/v2/encoding/gjson"
)

func main() {
	j, _ := gjson.DecodeToJson(`{"list":[1,2,3]}`)

	// Negative index in Get returns nil (or default value if provided).
	fmt.Println(j.Get("list.-1") == nil)
	fmt.Println(j.Get("list.-1", "default"))

	// Negative index in Set returns a CodeInvalidParameter error without partial writes.
	if err := j.Set("a.b.-1.c", 99); err != nil {
		fmt.Println(err)
	}
	fmt.Println(j.MustToJsonString())

	// Output:
	// true
	// default
	// invalid array index "-1" in pattern "a.b.-1.c"
	// {"list":[1,2,3]}
}
```

### 2. 返回的 `map` / `slice` 为底层引用

在 `Go` 语言中，`map` 和 `slice` 属于引用类型，对其键值对或索引项的修改会同步反映到底层数据。出于性能考虑，`gjson` 在返回 `map` 或 `slice` 类型数据时不会做深拷贝，因此直接修改返回值会同时修改 `gjson` 内部的底层数据。

例如：

```go
package main

import (
	"fmt"

	"github.com/gogf/gf/v2/encoding/gjson"
)

func main() {
	jsonContent := []byte(`{"map":{"key":"value"}, "slice":[59,90]}`)
	j, _ := gjson.LoadJson(jsonContent)
	m := j.Get("map")
	mMap := m.Map()
	fmt.Println(mMap)

	// Change the key-value pair.
	mMap["key"] = "john"

	// It changes the underlying key-value pair.
	fmt.Println(j.Get("map").Map())

	s := j.Get("slice")
	sArray := s.Array()
	fmt.Println(sArray)

	// Change the value of specified index.
	sArray[0] = 100

	// It changes the underlying slice.
	fmt.Println(j.Get("slice").Array())

	// Output:
	// map[key:value]
	// map[key:john]
	// [59 90]
	// [100 90]
}
```
