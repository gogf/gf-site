---
title: "通用编解码-Struct转换"
url: "https://goframe.org/docs/components/encoding-gjson-struct-converting"
markdown_url: "https://goframe.org/docs/components/encoding-gjson-struct-converting.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "组件列表"
category: "组件列表 / 编码解码 / 通用编解码-gjson"
published: "2024-10-21"
updated: "2026-12-18"
description: "介绍如何在 GoFrame 框架中使用 gjson 的 Scan 方法将 Json 对象或其子节点内容转换为目标结构体或结构体切片。详细说明 Scan 方法签名、自动区分单对象与切片映射的机制、可选字段映射参数 mapping，以及整对象转换、子节点转换与数组转结构体切片的完整示例代码。"
keywords: ["GoFrame", "GoFrame框架", "gjson", "Struct转换", "Scan", "结构体映射", "切片转换", "JSON解析", "数据格式转换", "对象转换", "mapping", "gvar", "编解码", "Go语言", "数据扫描"]
---

# 通用编解码-Struct转换

## 使用 `Scan` 转换为 `Struct`

`(*Json).Scan` 方法用于将整个 `Json` 对象包含的数据内容自动转换并映射到指定的结构体指针或结构体切片指针中。其方法签名为：

```go
func (j *Json) Scan(pointer any, mapping ...map[string]string) error
```

底层委托给 `j.Var().Scan(pointer, mapping...)`，会根据目标参数 `pointer` 的实际类型自动调用 `Struct`（单结构体）或 `Structs`（结构体切片）转换逻辑，并支持通过可选参数 `mapping` 指定自定义字段名映射关系。若只需转换某个层级子节点，也可以通过 `j.Get(pattern).Scan(pointer, mapping...)` 实现。

### 示例 1，将整个 `Json` 对象转换为结构体

```go
package main

import (
	"fmt"

	"github.com/gogf/gf/v2/encoding/gjson"
)

func main() {
	data := `{
	"count" : 1,
	"array" : ["John", "Ming"]
}`
	if j, err := gjson.DecodeToJson(data); err != nil {
		panic(err)
	} else {
		type Users struct {
			Count int
			Array []string
		}
		users := new(Users)
		if err := j.Scan(users); err != nil {
			panic(err)
		}
		fmt.Printf(`%+v`, users)
	}

	// Output:
	// &{Count:1 Array:[John Ming]}
}
```

### 示例 2，将层级子节点转换为结构体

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
		type Users struct {
			Count int
			Array []string
		}
		users := new(Users)
		if err := j.Get("users").Scan(users); err != nil {
			panic(err)
		}
		fmt.Printf(`%+v`, users)
	}

	// Output:
	// &{Count:1 Array:[John Ming]}
}
```

### 示例 3，将数组转换为结构体切片

```go
package main

import (
	"fmt"

	"github.com/gogf/gf/v2/encoding/gjson"
)

func main() {
	data := `[
	{"name": "John", "score": 100},
	{"name": "Ming", "score": 90}
]`
	if j, err := gjson.DecodeToJson(data); err != nil {
		panic(err)
	} else {
		type User struct {
			Name  string
			Score int
		}
		var users []User
		if err := j.Scan(&users); err != nil {
			panic(err)
		}
		fmt.Printf(`%+v`, users)
	}

	// Output:
	// [{Name:John Score:100} {Name:Ming Score:90}]
}
```
