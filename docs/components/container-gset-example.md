---
title: "集合类型-基本使用"
url: "https://goframe.org/docs/components/container-gset-example"
markdown_url: "https://goframe.org/docs/components/container-gset-example.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "组件列表"
category: "组件列表 / 数据结构 / 集合类型-gset"
published: "2024-10-21"
updated: "2026-12-18"
description: "介绍在GoFrame框架中使用集合类型gset的基本操作方法，包括v2.10+泛型集合TSet[T comparable]的创建、集合运算、自定义NilChecker与SetNilChecker及Add与AddIfNotExist*的行为差异，并涵盖传统集合的包含判断、随机出栈、子集判断、遍历修改及JSON序列化与反序列化示例。"
keywords: ["GoFrame", "GoFrame框架", "集合", "gset", "交集", "差集", "并集", "补集", "并发安全", "序列化", "泛型集合", "TSet", "NilChecker", "SetNilChecker", "AddIfNotExist", "StrSet", "IntSet"]
---

# 集合类型-基本使用

## 泛型集合（推荐使用）

从 `v2.10` 版本开始，`gset` 提供了泛型集合 `TSet[T comparable]`，提供编译期类型安全的集合操作。

### 基本使用

```go
package main

import (
	"fmt"

	"github.com/gogf/gf/v2/container/gset"
)

func main() {
	// 创建一个 string 类型的泛型集合
	s := gset.NewTSet[string]()

	// 添加元素
	s.Add("apple")
	s.Add("banana")
	s.Add("orange")
	s.Add("apple") // 重复元素不会被重复添加

	// 获取集合大小
	fmt.Println("Size:", s.Size()) // 输出: Size: 3

	// 检查元素是否存在
	fmt.Println("Contains apple:", s.Contains("apple")) // 输出: Contains apple: true

	// 获取所有元素（顺序随机）
	fmt.Println("Elements:", s.Slice())

	// 遍历集合
	s.Iterator(func(v string) bool {
		fmt.Println("Element:", v)
		return true
	})
}
```

### 集合运算

泛型集合支持交集（`Intersect`）、并集（`Union`）、差集（`Diff`）、补集（`Complement`）等运算。

```go
package main

import (
	"fmt"

	"github.com/gogf/gf/v2/container/gset"
)

func main() {
	s1 := gset.NewTSetFrom[int]([]int{1, 2, 3, 4, 5})
	s2 := gset.NewTSetFrom[int]([]int{4, 5, 6, 7, 8})

	// 交集（元素顺序随机，示例仅展示内容）
	fmt.Println("Intersect:", s1.Intersect(s2).Slice()) // May Output: [4 5]

	// 并集
	fmt.Println("Union:", s1.Union(s2).Slice()) // May Output: [1 2 3 4 5 6 7 8]

	// 差集
	fmt.Println("Diff:", s1.Diff(s2).Slice()) // May Output: [1 2 3]

	// 补集
	full := gset.NewTSetFrom[int]([]int{1, 2, 3, 4, 5, 6, 7, 8, 9, 10})
	fmt.Println("Complement:", s1.Complement(full).Slice()) // May Output: [6 7 8 9 10]
}
```

### 自定义 `nil` 值检查器（`NilChecker`）

:::warning
请注意 `TSet` 中 **`Add` 与 `AddIfNotExist*` 的行为差异**：
- **`Add(items ...T)` 不会调用 `NilChecker`**，传入的所有元素（包括 `nil` 或无效业务对象）都会直接写入底层 `map`；同样，`NewTSetWithCheckerFrom(items, checker, safe...)` 内部通过 `Add(items...)` 初始化数据，因此初始切片 `items` 也不会被 `checker` 过滤。
- **唯有 `AddIfNotExist`、`AddIfNotExistFunc`、`AddIfNotExistFuncLock`** 会先调用 `isNil(item)`（即优先使用 `NilChecker`，未设置时回退到 `empty.IsNil`）：当元素被判定为 `nil` 时，立即返回 `false` 且不写入集合（也不会调用回调 `f`）。
- 除构造时传入 `NewTSetWithChecker` / `NewTSetWithCheckerFrom` 外，也可通过 `SetNilChecker` 在运行时动态设置或清除检查器（传入 `nil` 恢复默认检查）。完整行为对照请参见 [泛型容器-NilChecker与typed nil](https://goframe.org/docs/components/container-generic-nil-checker)。
:::

```go
package main

import (
	"fmt"

	"github.com/gogf/gf/v2/container/gset"
)

type User struct {
	ID   int
	Name string
}

func main() {
	// 1. 创建带自定义 NilChecker 的集合：将 nil 指针或 ID == 0 视为无效元素
	s := gset.NewTSetWithChecker[*User](func(u *User) bool {
		return u == nil || u.ID == 0
	}, true)

	// 使用 AddIfNotExist 写入：会触发 NilChecker 检查
	fmt.Println("add John:", s.AddIfNotExist(&User{ID: 1, Name: "John"}))
	fmt.Println("add Jane:", s.AddIfNotExist(&User{ID: 2, Name: "Jane"}))
	fmt.Println("add Invalid:", s.AddIfNotExist(&User{ID: 0, Name: "Invalid"})) // 被 NilChecker 拦截，返回 false
	fmt.Println("add nil:", s.AddIfNotExist(nil))                               // 被 NilChecker 拦截，返回 false
	fmt.Println("Size:", s.Size())

	// 2. 使用 NewTSetWithCheckerFrom 初始化，并可通过 SetNilChecker 运行时替换检查器
	s2 := gset.NewTSetWithCheckerFrom[string](
		[]string{"go", "goframe"},
		func(v string) bool { return v == "" },
		true,
	)
	fmt.Println("s2 add empty:", s2.AddIfNotExist(""))
	// 动态修改检查器：过滤空白及 "ignored"
	s2.SetNilChecker(func(v string) bool {
		return v == "" || v == "ignored"
	})
	fmt.Println("s2 add ignored:", s2.AddIfNotExist("ignored"))
	fmt.Println("s2 size:", s2.Size())

	// Output:
	// add John: true
	// add Jane: true
	// add Invalid: false
	// add nil: false
	// Size: 2
	// s2 add empty: false
	// s2 add ignored: false
	// s2 size: 2
}
```

### 泛型集合特点

1. **类型安全**：在编译期就能发现类型错误，避免运行时类型断言失败。
2. **自定义 `nil` 检查（可选）**：通过 `NewTSetWithChecker`、`NewTSetWithCheckerFrom` 或 `SetNilChecker`，可以为泛型类型自定义 `nil` 判断逻辑，消除反射开销并过滤无效对象（作用于 `AddIfNotExist*`）。
3. **性能优势**：减少了类型断言和 `any` 装箱开销。
4. **更好的 IDE 支持**：IDE 能够提供更准确的代码补全和类型提示。

:::tip
推荐在新项目中使用泛型集合 `TSet[T comparable]`，它提供了更好的类型安全性和开发体验。
:::

## 传统集合类型

下面介绍传统的集合类型（`Set`、`IntSet`、`StrSet`），这些类型在旧版本中被广泛使用，在 `v2.10+` 中仍然完全支持（底层已封装 `TSet`）。

### 基本使用

```go
package main

import (
	"fmt"

	"github.com/gogf/gf/v2/container/gset"
)

func main() {
	// 创建一个并发安全的集合对象
	s := gset.New(true)

	// 添加数据项
	s.Add(1)

	// 批量添加数据项
	s.Add([]interface{}{1, 2, 3}...)

	// 集合数据项大小
	fmt.Println(s.Size())

	// 集合中是否存在指定数据项
	fmt.Println(s.Contains(2))

	// 返回数据项 slice
	fmt.Println(s.Slice())

	// 删除数据项
	s.Remove(3)

	// 遍历数据项
	s.Iterator(func(v interface{}) bool {
		fmt.Println("Iterator:", v)
		return true
	})

	// 将集合转换为字符串
	fmt.Println(s.String())

	// 并发安全写锁操作
	s.LockFunc(func(m map[interface{}]struct{}) {
		m[4] = struct{}{}
	})

	// 并发安全读锁操作
	s.RLockFunc(func(m map[interface{}]struct{}) {
		fmt.Println(m)
	})

	// 清空集合
	s.Clear()
	fmt.Println(s.Size())
}
```

执行后，输出结果为（集合底层为哈希表，遍历及输出顺序随机）：

```
3
true
[1 2 3]
Iterator: 1
Iterator: 2
[1,2]
map[1:{} 2:{} 4:{}]
0
```

### 交差并补集

我们可以使用以下方法实现交差并补集，并返回一个新的结果集合：

```go
func (set *Set) Intersect(others ...*Set) (newSet *Set)
func (set *Set) Diff(others ...*Set) (newSet *Set)
func (set *Set) Union(others ...*Set) (newSet *Set)
func (set *Set) Complement(full *Set) (newSet *Set)
```

1. `Intersect`：交集，属于 `set` 且属于 `others` 的元素组成的集合。
2. `Diff`：差集，属于 `set` 且不属于 `others` 的元素组成的集合。
3. `Union`：并集，属于 `set` 或属于 `others` 的元素组成的集合。
4. `Complement`：补集（前提：`set` 应当为 `full` 的子集），属于全集 `full` 但不属于集合 `set` 的元素组成的集合。如果给定的 `full` 集合不是 `set` 的全集时，返回 `full` 与 `set` 的差集。

通过集合方法签名可以看出，交差并集方法支持多个集合参数进行计算。以下为简化示例，只使用一个参数集合。

```go
package main

import (
	"fmt"

	"github.com/gogf/gf/v2/container/gset"
	"github.com/gogf/gf/v2/frame/g"
)

func main() {
	s1 := gset.NewFrom(g.Slice{1, 2, 3})
	s2 := gset.NewFrom(g.Slice{4, 5, 6})
	s3 := gset.NewFrom(g.Slice{1, 2, 3, 4, 5, 6, 7})

	// 交集
	fmt.Println(s3.Intersect(s1).Slice())
	// 差集
	fmt.Println(s3.Diff(s1).Slice())
	// 并集
	fmt.Println(s1.Union(s2).Slice())
	// 补集
	fmt.Println(s1.Complement(s3).Slice())
}
```

执行后，输出结果为（顺序随机）：

```
[1 2 3]
[4 5 6 7]
[1 2 3 4 5 6]
[7 4 5 6]
```

### `Contains/ContainsI` 包含判断

```go
package main

import (
	"fmt"

	"github.com/gogf/gf/v2/container/gset"
)

func main() {
	var set gset.StrSet
	set.Add("a")
	fmt.Println(set.Contains("a"))
	fmt.Println(set.Contains("A"))
	fmt.Println(set.ContainsI("A"))

	// Output:
	// true
	// false
	// true
}
```

### `Pop/Pops` 集合项出栈

```go
package main

import (
	"fmt"

	"github.com/gogf/gf/v2/container/gset"
)

func main() {
	var set gset.Set
	set.Add(1, 2, 3, 4)
	fmt.Println(set.Pop())
	fmt.Println(set.Pops(2))
	fmt.Println(set.Size())

	// May Output:
	// 1
	// [2 3]
	// 1
}
```

### `Join` 集合项串连

```go
package main

import (
	"fmt"

	"github.com/gogf/gf/v2/container/gset"
)

func main() {
	var set gset.Set
	set.Add("a", "b", "c", "d")
	fmt.Println(set.Join(","))

	// May Output:
	// a,b,c,d
}
```

### `IsSubsetOf` 子集判断

```go
package main

import (
	"fmt"

	"github.com/gogf/gf/v2/container/gset"
	"github.com/gogf/gf/v2/frame/g"
)

func main() {
	var s1, s2 gset.Set
	s1.Add(g.Slice{1, 2, 3}...)
	s2.Add(g.Slice{2, 3}...)
	fmt.Println(s1.IsSubsetOf(&s2))
	fmt.Println(s2.IsSubsetOf(&s1))

	// Output:
	// false
	// true
}
```

### `AddIfNotExist*` 判断性写入

判断性写入是指当指定的数据项不存在（且不为 `nil` / 未被 `NilChecker` 判定为 `nil`）时则写入并且方法返回 `true`，否则忽略写入并且方法返回 `false`。相关方法如下：

- `AddIfNotExist`
- `AddIfNotExistFunc`
- `AddIfNotExistFuncLock`

方法具体描述请查看 [集合类型-方法介绍](https://goframe.org/docs/components/container-gset-funcs) 或接口文档。

```go
package main

import (
	"fmt"

	"github.com/gogf/gf/v2/container/gset"
)

func main() {
	var set gset.Set
	fmt.Println(set.AddIfNotExist(1))
	fmt.Println(set.AddIfNotExist(1))
	fmt.Println(set.Slice())

	// Output:
	// true
	// false
	// [1]
}
```

### `Walk` 遍历修改

```go
package main

import (
	"fmt"

	"github.com/gogf/gf/v2/container/gset"
	"github.com/gogf/gf/v2/frame/g"
)

func main() {
	var (
		set    gset.StrSet
		names  = g.SliceStr{"user", "user_detail"}
		prefix = "gf_"
	)
	set.Add(names...)
	// Add prefix for given table names.
	set.Walk(func(item string) string {
		return prefix + item
	})
	fmt.Println(set.Slice())

	// May Output:
	// [gf_user gf_user_detail]
}
```

### `JSON` 序列化/反序列化

`gset` 模块下的所有容器类型均实现了标准库 `json` 数据格式的序列化/反序列化接口。

1. `Marshal`

```go
package main

import (
	"encoding/json"
	"fmt"

	"github.com/gogf/gf/v2/container/gset"
)

func main() {
	type Student struct {
		Id     int
		Name   string
		Scores *gset.IntSet
	}
	s := Student{
		Id:     1,
		Name:   "john",
		Scores: gset.NewIntSetFrom([]int{100, 99, 98}),
	}
	b, _ := json.Marshal(s)
	fmt.Println(string(b))
}
```

执行后，终端输出（元素顺序随机）：

```
{"Id":1,"Name":"john","Scores":[100,99,98]}
```

2. `Unmarshal`

```go
package main

import (
	"encoding/json"
	"fmt"

	"github.com/gogf/gf/v2/container/gset"
)

func main() {
	b := []byte(`{"Id":1,"Name":"john","Scores":[100,99,98]}`)
	type Student struct {
		Id     int
		Name   string
		Scores *gset.IntSet
	}
	s := Student{}
	json.Unmarshal(b, &s)
	fmt.Println(s)
}
```

执行后，输出结果（元素顺序随机）：

```
{1 john [100,99,98]}
```
