---
title: "安全类型-基本使用"
url: "https://goframe.org/docs/components/container-gtype-example"
markdown_url: "https://goframe.org/docs/components/container-gtype-example.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "组件列表"
category: "组件列表 / 数据结构 / 安全类型-gtype"
published: "2024-10-21"
updated: "2026-12-18"
description: "介绍GoFrame框架中gtype并发安全基本类型的基本使用方法，涵盖gtype.Int完整导出方法列表、数值类型与引用类型的方法能力差异（Add/Cas）、基础原子读写增减示例以及JSON序列化和反序列化操作，帮助开发者高效构建并发安全的Go程序。"
keywords: ["GoFrame", "GoFrame框架", "gtype", "并发安全", "JSON序列化", "JSON反序列化", "Go语言", "基本使用", "线程安全", "容器类型", "数据操作", "DeepCopy", "MarshalJSON", "UnmarshalJSON", "UnmarshalValue", "Cas", "Add"]
---

# 安全类型-基本使用

`gtype` 并发安全基本类型的使用非常简单，以 `gtype.Int` 类型为例，其全部导出方法如下：

```go
func NewInt(value ...int) *Int
func (v *Int) Add(delta int) (new int)
func (v *Int) Cas(old, new int) (swapped bool)
func (v *Int) Clone() *Int
func (v *Int) DeepCopy() any
func (v Int) MarshalJSON() ([]byte, error)
func (v *Int) Set(value int) (old int)
func (v *Int) String() string
func (v *Int) UnmarshalJSON(b []byte) error
func (v *Int) UnmarshalValue(value any) error
func (v *Int) Val() int
```

:::note
- `Add` 方法仅存在于 **数值类型**（`Byte`、`Int`、`Int32`、`Int64`、`Uint`、`Uint32`、`Uint64`、`Float32`、`Float64`）。
- `Cas` 方法仅存在于 **数值类型** 和 `Bool`；`String`、`Bytes`、`Interface`、`Any` **没有** `Add` 与 `Cas` 方法。
- `Clone`、`DeepCopy`、`Set`、`Val`、`String`、`MarshalJSON`、`UnmarshalJSON`、`UnmarshalValue` 为全部 14 个类型共有的方法。
- 完整的类型对照表、各方法语义与 `atomic.Value` 注意事项，请参阅 [安全类型-方法介绍](https://goframe.org/docs/components/container-gtype-funcs)。
:::

## 基本使用

```go
package main

import (
	"fmt"

	"github.com/gogf/gf/v2/container/gtype"
)

func main() {
	// 创建一个 Int 型的并发安全基本类型对象
	i := gtype.NewInt()

	// 设置值（返回旧值）
	fmt.Println(i.Set(10))

	// 获取值
	fmt.Println(i.Val())

	// 数值 -1，并返回修改之后的数值
	fmt.Println(i.Add(-1))
}
```

执行后，输出结果为：

```text
0
10
9
```

## `JSON` 序列化/反序列化

`gtype` 模块下的所有类型均实现了标准库 `encoding/json` 的序列化/反序列化接口（`MarshalJSON` / `UnmarshalJSON`），同时也实现了 `GoFrame` 的 `UnmarshalValue` 接口。

1. `Marshal`

```go
package main

import (
	"encoding/json"
	"fmt"

	"github.com/gogf/gf/v2/container/gtype"
)

func main() {
	type Student struct {
		Id     *gtype.Int
		Name   *gtype.String
		Scores *gtype.Interface
	}
	s := Student{
		Id:     gtype.NewInt(1),
		Name:   gtype.NewString("john"),
		Scores: gtype.NewInterface([]int{100, 99, 98}),
	}
	b, _ := json.Marshal(s)
	fmt.Println(string(b))
}
```

执行后，输出结果：

```text
{"Id":1,"Name":"john","Scores":[100,99,98]}
```

2. `Unmarshal`

```go
package main

import (
	"encoding/json"
	"fmt"

	"github.com/gogf/gf/v2/container/gtype"
)

func main() {
	b := []byte(`{"Id":1,"Name":"john","Scores":[100,99,98]}`)
	type Student struct {
		Id     *gtype.Int
		Name   *gtype.String
		Scores *gtype.Interface
	}
	s := Student{}
	_ = json.Unmarshal(b, &s)
	fmt.Println(s)
}
```

执行后，输出结果：

```text
{1 john [100,99,98]}
```
