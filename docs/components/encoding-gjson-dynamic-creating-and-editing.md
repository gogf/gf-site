---
title: "通用编解码-动态创建修改"
url: "https://goframe.org/docs/components/encoding-gjson-dynamic-creating-and-editing"
markdown_url: "https://goframe.org/docs/components/encoding-gjson-dynamic-creating-and-editing.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "组件列表"
category: "组件列表 / 编码解码 / 通用编解码-gjson"
published: "2024-10-21"
updated: "2026-12-18"
description: "详细介绍在 GoFrame 框架中使用 gjson 动态创建、修改和删除层级数据结构的完整方法。通过 runnable 示例展示 Set/MustSet 动态构建对象与数组、Append/MustAppend 追加切片元素，并重点辨析 Set(pattern, nil)（设为 null）与 Remove/MustRemove（真正删除键或数组元素）的行为差异。"
keywords: ["GoFrame", "GoFrame框架", "gjson", "动态创建", "动态修改", "动态删除", "Set", "MustSet", "Remove", "MustRemove", "Append", "MustAppend", "数据结构", "JSON解析", "编码解码", "Go语言"]
---

# 通用编解码-动态创建修改

`gjson` 除了能够灵活解析、检索未知数据结构内容，还支持在运行时动态创建、修改和删除任意层级的数据结构内容。

## 动态创建

### 示例 1，简单使用

```go
package main

import (
	"fmt"

	"github.com/gogf/gf/v2/encoding/gjson"
)

func main() {
	j := gjson.New(nil)
	_ = j.Set("name", "John")
	_ = j.Set("score", 99.5)
	fmt.Printf(
		"Name: %s, Score: %v\n",
		j.Get("name").String(),
		j.Get("score").Float32(),
	)
	fmt.Println(j.MustToJsonString())

	// Output:
	// Name: John, Score: 99.5
	// {"name":"John","score":99.5}
}
```

### 示例 2，创建数组

```go
package main

import (
	"fmt"

	"github.com/gogf/gf/v2/encoding/gjson"
)

func main() {
	j := gjson.New(nil)
	for i := 0; i < 5; i++ {
		_ = j.Set(fmt.Sprintf(`%d.id`, i), i)
		_ = j.Set(fmt.Sprintf(`%d.name`, i), fmt.Sprintf(`student-%d`, i))
	}
	fmt.Println(j.MustToJsonString())

	// Output:
	// [{"id":0,"name":"student-0"},{"id":1,"name":"student-1"},{"id":2,"name":"student-2"},{"id":3,"name":"student-3"},{"id":4,"name":"student-4"}]
}
```

## 动态修改

数据通过 `gjson` 加载后，可以通过 `Set` / `MustSet` 方法按层级路径新增或修改节点内容，也可以通过 `Append` / `MustAppend` 方法向切片末尾追加元素：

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
			{"name" : "John", "score" : 59}
		]
	}
}`
	if j, err := gjson.DecodeToJson(data); err != nil {
		panic(err)
	} else {
		_ = j.Set("users.list.1.score", 100)
		fmt.Println("John Score:", j.Get("users.list.1.score").Float32())
		fmt.Println(j.MustToJsonString())
	}
	// Output:
	// John Score: 100
	// {"users":{"count":2,"list":[{"name":"Ming","score":60},{"name":"John","score":100}]}}
}
```

## 动态删除

:::warning `Set(pattern, nil)` 不会删除节点
调用 `j.Set(pattern, nil)` **只会将该键或索引项的值设为 `nil`（序列化为 `JSON` 的 `null`）**，并不会移除该键或缩减数组长度。若要真正删除某个键或数组元素，必须使用 `j.Remove(pattern)` 或 `j.MustRemove(pattern)`。
:::

以下示例对比了 `Set(pattern, nil)` 与 `Remove(pattern)` 的实际效果（同时演示删除 `map` 键与数组元素）：

```go
package main

import (
	"fmt"

	"github.com/gogf/gf/v2/encoding/gjson"
)

func main() {
	j, _ := gjson.DecodeToJson(`{"name":"John","age":18,"tags":["go","gf","json"]}`)

	// Set with nil sets the value to null; the key still exists.
	_ = j.Set("age", nil)
	fmt.Println(j.MustToJsonString())

	// Remove deletes the key from the map and removes the element at index 1 from the slice.
	_ = j.Remove("age")
	j.MustRemove("tags.1")
	fmt.Println(j.MustToJsonString())

	// Output:
	// {"age":null,"name":"John","tags":["go","gf","json"]}
	// {"name":"John","tags":["go","json"]}
}
```

借助 `Set` / `MustSet`、`Append` / `MustAppend` 以及 `Remove` / `MustRemove` 的运行时修改能力，可以非常灵活地对任意复杂数据结构进行动态构建、裁剪与编码转换。
