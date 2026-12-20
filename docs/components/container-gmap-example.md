---
title: "字典类型-基本使用"
url: "https://goframe.org/docs/components/container-gmap-example"
markdown_url: "https://goframe.org/docs/components/container-gmap-example.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "组件列表"
category: "组件列表 / 数据结构 / 字典类型-gmap"
published: "2024-10-21"
updated: "2026-12-18"
description: "GoFrame框架下gmap模块的基本使用方法，涵盖v2.10+泛型映射KVMap、ListKVMap、TreeKVMap的类型安全操作、自定义NilChecker空值检查器与SetNilChecker用法、v2.10.3+带错误返回的GetOrSetFuncWithError/SetIfNotExistFuncWithError惰性加载示例，以及传统映射的并发安全开关、有序遍历、空值过滤与JSON序列化。"
keywords: ["GoFrame", "GoFrame框架", "gmap", "并发安全", "数据结构", "键值对操作", "有序遍历", "JSON序列化", "字典类型", "开关参数", "泛型Map", "KVMap", "ListKVMap", "TreeKVMap", "NilChecker", "SetNilChecker", "GetOrSetFuncWithError", "SetIfNotExistFuncWithError"]
---

# 字典类型-基本使用

## 泛型映射（推荐使用）

从 `v2.10` 版本开始，`gmap` 提供了泛型映射 `KVMap[K comparable, V any]`、`ListKVMap[K comparable, V any]` 和 `TreeKVMap[K comparable, V any]`，提供编译期类型安全的映射操作。开发者可以使用 `NewKVMap[string, int]()` 等方式创建指定类型的映射，避免类型断言和运行时错误。

### 泛型哈希映射 `KVMap`

需注意：`Get(key K) (value V)` 仅返回单个值（键不存在时返回类型 `V` 的零值）；如需判断键是否存在，请使用 `Search(key K) (value V, found bool)`。

```go
package main

import (
	"fmt"

	"github.com/gogf/gf/v2/container/gmap"
)

func main() {
	// 创建一个键为 string，值为 int 的泛型哈希映射
	m := gmap.NewKVMap[string, int]()

	// 设置键值对
	m.Set("apple", 1)
	m.Set("banana", 2)
	m.Set("orange", 3)

	// Get 直接返回对应的值（键不存在时返回零值）
	fmt.Println("banana:", m.Get("banana")) // 输出: banana: 2

	// Search 同时返回值与是否存在标记
	if value, found := m.Search("apple"); found {
		fmt.Println("apple:", value) // 输出: apple: 1
	}

	// 获取所有键与值（哈希表顺序随机）
	fmt.Println("Keys:", m.Keys())
	fmt.Println("Values:", m.Values())

	// 遍历
	m.Iterator(func(k string, v int) bool {
		fmt.Printf("%s: %d\n", k, v)
		return true
	})
}
```

### 泛型有序映射 `ListKVMap`

`ListKVMap` 使用哈希表与双向链表组合实现，按照插入顺序维护键值对。

```go
package main

import (
	"fmt"

	"github.com/gogf/gf/v2/container/gmap"
)

func main() {
	// 创建有序映射
	m := gmap.NewListKVMap[string, int]()

	// 按顺序插入
	m.Set("third", 3)
	m.Set("first", 1)
	m.Set("second", 2)

	// 遍历会按插入顺序输出
	m.Iterator(func(k string, v int) bool {
		fmt.Printf("%s: %d\n", k, v)
		return true
	})

	// Output:
	// third: 3
	// first: 1
	// second: 2
}
```

### 泛型树形映射 `TreeKVMap`

`TreeKVMap[K comparable, V any]` 是 `gtree.RedBlackKVTree[K, V]` 的类型别名，键值对按照泛型比较函数 `func(v1, v2 K) int` 定义的顺序排序。对于 `string`、`int` 等内置有序类型（`cmp.Ordered`），可以直接传入泛型比较器 `gutil.ComparatorT`（或标准库的 `cmp.Compare[string]`），不可传入传统非泛型签名 `func(a, b any) int` 的 `gutil.ComparatorString`。

```go
package main

import (
	"fmt"

	"github.com/gogf/gf/v2/container/gmap"
	"github.com/gogf/gf/v2/util/gutil"
)

func main() {
	// 创建树形映射，使用泛型比较函数 gutil.ComparatorT
	m := gmap.NewTreeKVMap[string, int](gutil.ComparatorT)

	// 插入数据
	m.Set("banana", 2)
	m.Set("apple", 1)
	m.Set("orange", 3)

	// 遍历会按照键的字母序输出
	m.Iterator(func(k string, v int) bool {
		fmt.Printf("%s: %d\n", k, v)
		return true
	})

	// Output:
	// apple: 1
	// banana: 2
	// orange: 3
}
```

### 自定义 `nil` 值检查器（`NilChecker`）

:::tip
`NilChecker` 是一个可选配置，并非必须提供。在默认情况下，泛型容器内部使用 `empty.IsNil`（基于反射）判定空值，已可自动识别 `typed nil`；自定义 `NilChecker` 主要用于**消除高频热路径上的反射开销**，或**定义业务级“空/无效对象”判定规则**。各容器触发 `NilChecker` 的完整方法差异请参见 [泛型容器-NilChecker与typed nil](https://goframe.org/docs/components/container-generic-nil-checker)。
:::

:::warning
请注意 `KVMap` 中不同方法的触发边界：
- **`Set`、`Sets`、`Replace` 不会调用 `NilChecker`**，传入的值会直接写入底层 `map`。
- **`GetOrSet`、`GetOrSetFunc`、`GetOrSetFuncLock`、`GetVarOrSet*`、`GetOrSetFunc*WithError`、`SetIfNotExistFunc*WithError`** 会调用 `NilChecker`：当待写入值被判定为 `nil` 时，**不会缓存写入**到 `map` 中。
- 除在构造时使用 `NewKVMapWithChecker` / `NewKVMapWithCheckerFrom`（或 `NewListKVMapWithChecker*`）外，还可以通过 `SetNilChecker` 在运行时设置或清除检查器（传入 `nil` 恢复默认反射检查）。`TreeKVMap` 无 `NewTreeKVMapWithChecker` 构造函数，可通过 `SetNilChecker` 配置。
:::

```go
package main

import (
	"fmt"

	"github.com/gogf/gf/v2/container/gmap"
)

type User struct {
	ID   int
	Name string
}

func main() {
	// 1. 构造时指定自定义 NilChecker：将 nil 指针或 ID == 0 视为无效值
	m := gmap.NewKVMapWithChecker[string, *User](func(u *User) bool {
		return u == nil || u.ID == 0
	}, true)

	m.Set("user1", &User{ID: 1, Name: "John"})

	// 键 "user2" 不存在，GetOrSet 尝试写入无效对象：
	// NilChecker 返回 true，因此不会写入 map，但仍返回该值
	invalid := m.GetOrSet("user2", &User{ID: 0, Name: "Invalid"})
	fmt.Printf("first GetOrSet: %+v, contains user2: %v\n", invalid, m.Contains("user2"))

	// 再次对 "user2" 调用 GetOrSetFunc，由于此前未缓存，本次会写入有效对象
	valid := m.GetOrSetFunc("user2", func() *User {
		return &User{ID: 2, Name: "Jane"}
	})
	fmt.Printf("second GetOrSetFunc: %+v, contains user2: %v\n", valid, m.Contains("user2"))

	// 2. 也可在运行时通过 SetNilChecker 动态设置（传入 nil 恢复默认 empty.IsNil）
	m2 := gmap.NewKVMap[string, *User](true)
	m2.SetNilChecker(func(u *User) bool {
		return u == nil || u.Name == ""
	})
	m2.GetOrSet("empty", &User{ID: 3, Name: ""})
	fmt.Println("m2 contains empty:", m2.Contains("empty"))

	// Output:
	// first GetOrSet: &{ID:0 Name:Invalid}, contains user2: false
	// second GetOrSetFunc: &{ID:2 Name:Jane}, contains user2: true
	// m2 contains empty: false
}
```

### 带错误返回的惰性加载（`*WithError`，`v2.10.3+`）

从 `v2.10.3` 版本开始，`KVMap` 和 `ListKVMap` 新增了 4 个支持错误返回的惰性写入方法：

- `GetOrSetFuncWithError(key K, f func() (V, error)) (V, error)`
- `GetOrSetFuncLockWithError(key K, f func() (V, error)) (V, error)`
- `SetIfNotExistFuncWithError(key K, f func() (V, error)) (bool, error)`
- `SetIfNotExistFuncLockWithError(key K, f func() (V, error)) (bool, error)`

当回调函数 `f` 返回非 `nil` 错误时，不会写入缓存并原样返回错误（`GetOrSet*` 返回 `(zeroV, err)`，`SetIfNotExist*` 返回 `(false, err)`）；当 `f` 无错但返回值被判定为 `nil`（含自定义 `NilChecker`）时，同样不会写入缓存。带 `Lock` 的版本会在持有写锁期间执行 `f`，适合并发安全模式下防止缓存击穿。

```go
package main

import (
	"errors"
	"fmt"

	"github.com/gogf/gf/v2/container/gmap"
)

func main() {
	// 1. KVMap 使用 GetOrSetFuncWithError / GetOrSetFuncLockWithError
	cache := gmap.NewKVMap[string, string](true)

	// 回调返回错误：不会写入缓存
	v, err := cache.GetOrSetFuncWithError("k1", func() (string, error) {
		return "", errors.New("db query failed")
	})
	fmt.Printf("k1 err=%v, val=%q, exists=%v\n", err, v, cache.Contains("k1"))

	// 回调成功（持有写锁执行，避免并发重复加载）
	v, err = cache.GetOrSetFuncLockWithError("k1", func() (string, error) {
		return "loaded-value", nil
	})
	fmt.Printf("k1 err=%v, val=%q, exists=%v\n", err, v, cache.Contains("k1"))

	// 2. ListKVMap 使用 SetIfNotExistFuncWithError / SetIfNotExistFuncLockWithError
	ordered := gmap.NewListKVMap[string, int](true)

	ok, err := ordered.SetIfNotExistFuncWithError("item1", func() (int, error) {
		return 0, errors.New("init error")
	})
	fmt.Printf("item1 ok=%v, err=%v, size=%d\n", ok, err, ordered.Size())

	ok, err = ordered.SetIfNotExistFuncLockWithError("item1", func() (int, error) {
		return 100, nil
	})
	fmt.Printf("item1 ok=%v, err=%v, val=%d\n", ok, err, ordered.Get("item1"))

	// 键已存在：返回 (false, nil)，不会再次执行回调
	ok, err = ordered.SetIfNotExistFuncWithError("item1", func() (int, error) {
		return 200, nil
	})
	fmt.Printf("item1 again ok=%v, err=%v, val=%d\n", ok, err, ordered.Get("item1"))

	// Output:
	// k1 err=db query failed, val="", exists=false
	// k1 err=<nil>, val="loaded-value", exists=true
	// item1 ok=false, err=init error, size=0
	// item1 ok=true, err=<nil>, val=100
	// item1 again ok=false, err=<nil>, val=100
}
```

### 泛型映射特点

1. **类型安全**：在编译期就能发现类型错误，避免运行时类型断言失败。
2. **自定义 `nil` 检查（可选）**：通过 `NewKVMapWithChecker*`、`NewListKVMapWithChecker*` 或 `SetNilChecker`，可以为泛型类型自定义 `nil` 判断逻辑，消除反射开销并定义业务级空值过滤。
3. **原生错误传播**：`KVMap` 与 `ListKVMap` 提供 `*WithError` 系列方法，优雅处理数据库/远程加载失败时的缓存逻辑。
4. **性能优势与更好的 IDE 支持**：减少 `any` 装箱与类型断言开销，同时获得准确的代码补全和类型提示。

:::tip
推荐在新项目中使用泛型映射 `KVMap[K, V]`、`ListKVMap[K, V]` 和 `TreeKVMap[K, V]`，它们提供了更好的类型安全性和开发体验。
:::

## 传统映射类型

下面介绍传统的映射类型，这些类型在旧版本中被广泛使用，在 `v2.10+` 中仍然完全支持（底层已基于泛型映射封装）。

### 并发安全

`gmap` 支持并发安全选项开关，在默认情况下是 `非并发安全` 的，开发者可以选择开启 `gmap` 的并发安全特性（传递初始化开关参数 `safe` 参数值为 `true`，必须在初始化时设定，不能运行时动态设定）。如：

```go
m := gmap.New(true)
```

不仅仅是 `gmap` 模块，`GoFrame` 框架的其他并发安全数据结构也支持并发安全特性开关。

### 基本使用

```go
package main

import (
	"fmt"

	"github.com/gogf/gf/v2/container/gmap"
)

func main() {
	// 创建一个默认的 gmap 对象，
	// 默认情况下该 gmap 对象不支持并发安全特性，
	// 初始化时可以给定 true 参数开启并发安全特性。
	m := gmap.New()

	// 设置键值对
	for i := 0; i < 10; i++ {
		m.Set(i, i)
	}
	// 查询大小
	fmt.Println(m.Size())
	// 批量设置键值对(不同的数据类型对象参数不同)
	m.Sets(map[interface{}]interface{}{
		10: 10,
		11: 11,
	})
	fmt.Println(m.Size())

	// 查询是否存在
	fmt.Println(m.Contains(1))

	// 查询键值
	fmt.Println(m.Get(1))

	// 删除数据项
	m.Remove(9)
	fmt.Println(m.Size())

	// 批量删除
	m.Removes([]interface{}{10, 11})
	fmt.Println(m.Size())

	// 当前键名列表(随机排序)
	fmt.Println(m.Keys())
	// 当前键值列表(随机排序)
	fmt.Println(m.Values())

	// 查询键名，当键值不存在时，写入给定的默认值
	fmt.Println(m.GetOrSet(100, 100))

	// 删除键值对，并返回对应的键值
	fmt.Println(m.Remove(100))

	// 遍历 map
	m.Iterator(func(k interface{}, v interface{}) bool {
		fmt.Printf("%v:%v ", k, v)
		return true
	})

	// 自定义写锁操作
	m.LockFunc(func(m map[interface{}]interface{}) {
		m[99] = 99
	})

	// 自定义读锁操作
	m.RLockFunc(func(m map[interface{}]interface{}) {
		fmt.Println(m[99])
	})

	// 清空 map
	m.Clear()

	// 判断 map 是否为空
	fmt.Println(m.IsEmpty())
}
```

执行后，输出结果为：

```
10
12
true
1
11
9
[0 1 2 4 6 7 3 5 8]
[3 5 8 0 1 2 4 6 7]
100
100
3:3 5:5 8:8 7:7 0:0 1:1 2:2 4:4 6:6 99
true
```

### 有序遍历

我们来看一下三种不同类型 `map` 的有序性遍历示例。

```go
package main

import (
	"fmt"

	"github.com/gogf/gf/v2/container/gmap"
	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/util/gutil"
)

func main() {
	array := g.Slice{2, 3, 1, 5, 4, 6, 8, 7, 9}
	hashMap := gmap.New(true)
	listMap := gmap.NewListMap(true)
	treeMap := gmap.NewTreeMap(gutil.ComparatorInt, true)
	for _, v := range array {
		hashMap.Set(v, v)
	}
	for _, v := range array {
		listMap.Set(v, v)
	}
	for _, v := range array {
		treeMap.Set(v, v)
	}
	fmt.Println("HashMap   Keys:", hashMap.Keys())
	fmt.Println("HashMap Values:", hashMap.Values())
	fmt.Println("ListMap   Keys:", listMap.Keys())
	fmt.Println("ListMap Values:", listMap.Values())
	fmt.Println("TreeMap   Keys:", treeMap.Keys())
	fmt.Println("TreeMap Values:", treeMap.Values())
}
```

执行后，输出结果为：

```
HashMap   Keys: [4 6 8 7 9 2 3 1 5]
HashMap Values: [6 8 4 3 1 5 7 9 2]
ListMap   Keys: [2 3 1 5 4 6 8 7 9]
ListMap Values: [2 3 1 5 4 6 8 7 9]
TreeMap   Keys: [1 2 3 4 5 6 7 8 9]
TreeMap Values: [1 2 3 4 5 6 7 8 9]
```

### `FilterEmpty/FilterNil` 空值过滤

```go
package main

import (
	"fmt"

	"github.com/gogf/gf/v2/container/gmap"
	"github.com/gogf/gf/v2/frame/g"
)

func main() {
	m1 := gmap.NewFrom(g.MapAnyAny{
		"k1": "",
		"k2": nil,
		"k3": 0,
		"k4": 1,
	})
	m2 := gmap.NewFrom(g.MapAnyAny{
		"k1": "",
		"k2": nil,
		"k3": 0,
		"k4": 1,
	})
	m1.FilterEmpty()
	m2.FilterNil()
	fmt.Println(m1.Map())
	fmt.Println(m2.Map())

	// Output:
	// map[k4:1]
	// map[k1: k3:0 k4:1]
}
```

### `Flip` 键值对反转

```go
package main

import (
	"fmt"

	"github.com/gogf/gf/v2/container/gmap"
	"github.com/gogf/gf/v2/frame/g"
)

func main() {
	var m gmap.Map
	m.Sets(g.MapAnyAny{
		"k1": "v1",
		"k2": "v2",
	})
	m.Flip()
	fmt.Println(m.Map())

	// May Output:
	// map[v1:k1 v2:k2]
}
```

### `Keys/Values` 键名/数值列表

```go
package main

import (
	"fmt"

	"github.com/gogf/gf/v2/container/gmap"
	"github.com/gogf/gf/v2/frame/g"
)

func main() {
	var m gmap.Map
	m.Sets(g.MapAnyAny{
		"k1": "v1",
		"k2": "v2",
		"k3": "v3",
		"k4": "v4",
	})
	fmt.Println(m.Keys())
	fmt.Println(m.Values())

	// May Output:
	// [k1 k2 k3 k4]
	// [v2 v3 v4 v1]
}
```

### `Pop/Pops` 随机出栈

```go
package main

import (
	"fmt"

	"github.com/gogf/gf/v2/container/gmap"
	"github.com/gogf/gf/v2/frame/g"
)

func main() {
	var m gmap.Map
	m.Sets(g.MapAnyAny{
		"k1": "v1",
		"k2": "v2",
		"k3": "v3",
		"k4": "v4",
	})
	fmt.Println(m.Pop())
	fmt.Println(m.Pops(2))
	fmt.Println(m.Size())

	// May Output:
	// k1 v1
	// map[k2:v2 k4:v4]
	// 1
}
```

### `SetIfNotExist*` 判断性写入

判断性写入是指当指定的键名不存在时则写入并且方法返回 `true`，否则忽略写入并且方法返回 `false`。相关方法如下：

- `SetIfNotExist`
- `SetIfNotExistFunc`
- `SetIfNotExistFuncLock`
- `SetIfNotExistFuncWithError`（仅 `KVMap` / `ListKVMap`，`v2.10.3+`）
- `SetIfNotExistFuncLockWithError`（仅 `KVMap` / `ListKVMap`，`v2.10.3+`）

方法具体描述请查看 [字典类型-方法介绍](https://goframe.org/docs/components/container-gmap-funcs) 或接口文档。

```go
package main

import (
	"fmt"

	"github.com/gogf/gf/v2/container/gmap"
)

func main() {
	var m gmap.Map
	fmt.Println(m.SetIfNotExist("k1", "v1"))
	fmt.Println(m.SetIfNotExist("k1", "v1"))
	fmt.Println(m.Map())

	// Output:
	// true
	// false
	// map[k1:v1]
}
```

### `Merge` 字典表合并

```go
package main

import (
	"fmt"

	"github.com/gogf/gf/v2/container/gmap"
)

func main() {
	var m1, m2 gmap.Map
	m1.Set("key1", "val1")
	m2.Set("key2", "val2")
	m1.Merge(&m2)
	fmt.Println(m1.Map())

	// May Output:
	// map[key1:val1 key2:val2]
}
```

### `JSON` 序列化/反序列化

`gmap` 模块下的所有容器类型均实现了标准库 `json` 数据格式的序列化/反序列化接口。

1. `Marshal`

```go
package main

import (
	"encoding/json"
	"fmt"

	"github.com/gogf/gf/v2/container/gmap"
	"github.com/gogf/gf/v2/frame/g"
)

func main() {
	m := gmap.New()
	m.Sets(g.MapAnyAny{
		"name":  "john",
		"score": 100,
	})
	b, _ := json.Marshal(m)
	fmt.Println(string(b))
}
```

执行后，输出结果：

```
{"name":"john","score":100}
```

2. `Unmarshal`

```go
package main

import (
	"encoding/json"
	"fmt"

	"github.com/gogf/gf/v2/container/gmap"
)

func main() {
	m := gmap.Map{}
	s := []byte(`{"name":"john","score":100}`)
	json.Unmarshal(s, &m)
	fmt.Println(m.Map())
}
```

执行后，输出结果：

```
map[name:john score:100]
```
