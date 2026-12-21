---
title: "字典类型-方法介绍"
url: "https://goframe.org/docs/components/container-gmap-funcs"
markdown_url: "https://goframe.org/docs/components/container-gmap-funcs.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "组件列表"
category: "组件列表 / 数据结构 / 字典类型-gmap"
published: "2024-10-21"
updated: "2026-12-21"
description: "全面介绍GoFrame框架container/gmap模块的常用方法，涵盖v2.10+泛型字典KVMap、ListKVMap、TreeKVMap构造函数与NilChecker/SetNilChecker自定义空值检查器、v2.10.3+带错误返回的GetOrSetFuncWithError与SetIfNotExistFuncWithError系列方法，以及传统AnyAnyMap、ListMap的读写、遍历、比较、深拷贝和JSON序列化方法。"
keywords: ["GoFrame", "GoFrame框架", "gmap", "AnyAnyMap", "KVMap", "ListKVMap", "TreeKVMap", "NilChecker", "SetNilChecker", "GetOrSetFuncWithError", "SetIfNotExistFuncWithError", "Diff", "IsSubOf", "DeepCopy", "IteratorAsc", "IteratorDesc", "map方法", "并发安全"]
---

# 字典类型-方法介绍

:::tip
以下常用方法列表基于 `GoFrame v2.10.7` 源码整理，更多细节及最新更新请参考代码文档：[https://pkg.go.dev/github.com/gogf/gf/v2/container/gmap](https://pkg.go.dev/github.com/gogf/gf/v2/container/gmap)。新项目推荐优先使用 `v2.10+` 提供的类型安全泛型字典 `KVMap[K, V]`、`ListKVMap[K, V]` 与 `TreeKVMap[K, V]`。
:::

## 泛型字典类型与构造函数（`v2.10+`）

从 `v2.10` 版本开始，`gmap` 提供三种泛型字典容器，键类型满足 `K comparable`，值类型为任意类型 `V any`：

| 泛型类型 | 底层结构 | 常规构造函数 | 带 `NilChecker` 构造函数 |
| :--- | :--- | :--- | :--- |
| `KVMap[K comparable, V any]` | 哈希表（对应 `HashMap` / `AnyAnyMap`） | `NewKVMap[K, V](safe ...bool) *KVMap[K, V]`<br />`NewKVMapFrom[K, V](data map[K]V, safe ...bool) *KVMap[K, V]` | `NewKVMapWithChecker[K, V](checker NilChecker[V], safe ...bool) *KVMap[K, V]`<br />`NewKVMapWithCheckerFrom[K, V](data map[K]V, checker NilChecker[V], safe ...bool) *KVMap[K, V]` |
| `ListKVMap[K comparable, V any]` | 哈希表 + 双向链表（按插入顺序，对应 `ListMap`） | `NewListKVMap[K, V](safe ...bool) *ListKVMap[K, V]`<br />`NewListKVMapFrom[K, V](data map[K]V, safe ...bool) *ListKVMap[K, V]` | `NewListKVMapWithChecker[K, V](checker NilChecker[V], safe ...bool) *ListKVMap[K, V]`<br />`NewListKVMapWithCheckerFrom[K, V](data map[K]V, nilChecker NilChecker[V], safe ...bool) *ListKVMap[K, V]` |
| `TreeKVMap[K comparable, V any]` | 红黑树（`= gtree.RedBlackKVTree[K, V]`，对应 `TreeMap`） | `NewTreeKVMap[K, V](comparator func(v1, v2 K) int, safe ...bool) *TreeKVMap[K, V]`<br />`NewTreeKVMapFrom[K, V](comparator func(v1, v2 K) int, data map[K]V, safe ...bool) *TreeKVMap[K, V]` | **无** `NewTreeKVMapWithChecker*`（需调用 `SetNilChecker` 或使用 `gtree.NewRedBlackKVTreeWithChecker*`） |

:::note
关于三种泛型容器的常见方法差异：
- `KVMap` 与 `AnyAnyMap` 额外提供 `MapCopy`、`FilterNil`、`LockFunc`、`RLockFunc`、`IsSubOf`、`Diff`，且 `Flip()` 无返回值。
- `ListKVMap` 与 `ListMap` 额外提供 `IteratorAsc`、`IteratorDesc`；需注意 **`ListKVMap.Flip() error` 返回 `error`**（当键值类型转换失败时返回错误），而 `KVMap.Flip()`、`AnyAnyMap.Flip()` 与 `ListMap.Flip()` 均无返回值。
- `TreeKVMap`（`gtree.RedBlackKVTree` 别名）额外提供 `IteratorAsc`、`IteratorDesc`、`IteratorFrom`、`Left`、`Right`、`Floor`、`Ceiling` 等树形有序操作，且 `Flip(comparator ...func(v1, v2 K) int)` 支持传入新的键比较器，但不包含 `*WithError`、`LockFunc`/`RLockFunc`、`Diff`、`IsSubOf`、`DeepCopy` 方法。
- `NewKVMapFrom` 会直接将 `data` 作为底层 `map`（无深拷贝），而 `NewListKVMapFrom` 会复制 `data` 中的键值对到链表与内部索引表中。
:::

## `NilChecker` 与 `SetNilChecker`

- 说明：`NilChecker[V]` 用于自定义判断泛型值 `V` 是否应被视为 `nil`。未设置时默认回退到 `empty.IsNil(v)`（基于反射，自动识别 `typed nil`）。可通过 `NewKVMapWithChecker*`、`NewListKVMapWithChecker*` 在构造时传入，也可通过实例方法 `SetNilChecker` 在运行时设置或清除（传入 `nil` 恢复默认行为）。
- 注意：不同容器触发 `NilChecker` 的方法范围不同（例如 `KVMap.Set` / `ListKVMap.Set` 均不触发，`KVMap.GetOrSet*` / `GetOrSetFunc*WithError` / `SetIfNotExistFunc*WithError` 会触发），完整对照表请查阅 [泛型容器-NilChecker与typed nil](https://goframe.org/docs/components/container-generic-nil-checker)。
- 格式：

```go
type NilChecker[V any] func(V) bool

func NewKVMapWithChecker[K comparable, V any](checker NilChecker[V], safe ...bool) *KVMap[K, V]
func NewKVMapWithCheckerFrom[K comparable, V any](data map[K]V, checker NilChecker[V], safe ...bool) *KVMap[K, V]
func NewListKVMapWithChecker[K comparable, V any](checker NilChecker[V], safe ...bool) *ListKVMap[K, V]
func NewListKVMapWithCheckerFrom[K comparable, V any](data map[K]V, nilChecker NilChecker[V], safe ...bool) *ListKVMap[K, V]

func (m *KVMap[K, V]) SetNilChecker(nilChecker NilChecker[V])
func (m *ListKVMap[K, V]) SetNilChecker(nilChecker NilChecker[V])
func (tree *TreeKVMap[K, V]) SetNilChecker(nilChecker gtree.NilChecker[V])
```

- 示例：

```go
func ExampleKVMap_SetNilChecker() {
	type User struct {
		ID int
	}
	m := gmap.NewKVMapWithChecker[string, *User](func(u *User) bool {
		return u == nil || u.ID <= 0
	}, true)

	// 无效对象（ID <= 0）不会被 GetOrSet 缓存写入
	u1 := m.GetOrSet("u1", &User{ID: 0})
	fmt.Println(u1.ID, m.Contains("u1"))

	// 运行时替换为仅检查 nil 指针的零反射检查器
	m.SetNilChecker(func(u *User) bool {
		return u == nil
	})
	u2 := m.GetOrSet("u1", &User{ID: 0})
	fmt.Println(u2.ID, m.Contains("u1"))

	// Output:
	// 0 false
	// 0 true
}
```

## `GetOrSetFuncWithError`

- 说明：`v2.10.3+` 新增（适用于 `KVMap` 与 `ListKVMap`）。若 `key` 存在则直接返回对应值与 `nil`（不调用 `f`）；若 `key` 不存在，则调用 `f()`：
  - 若 `f()` 返回非 `nil` 错误，则不写入 `map`，返回 `(zeroV, err)`。
  - 若 `f()` 无错且返回值未被判定为 `nil`（含 `NilChecker`），则写入 `map` 并返回 `(value, nil)`；若被判定为 `nil`，则不写入 `map`，返回 `(value, nil)`。
- 注意：`f` 在无锁状态下执行；如需在写锁保护下执行以防止并发重复计算，请使用 `GetOrSetFuncLockWithError`。
- 格式：

```go
func (m *KVMap[K, V]) GetOrSetFuncWithError(key K, f func() (V, error)) (V, error)
func (m *ListKVMap[K, V]) GetOrSetFuncWithError(key K, f func() (V, error)) (V, error)
```

- 示例：

```go
func ExampleKVMap_GetOrSetFuncWithError() {
	m := gmap.NewKVMap[string, string](true)

	v, err := m.GetOrSetFuncWithError("k1", func() (string, error) {
		return "", errors.New("load failed")
	})
	fmt.Println(v, err, m.Contains("k1"))

	v, err = m.GetOrSetFuncWithError("k1", func() (string, error) {
		return "val1", nil
	})
	fmt.Println(v, err, m.Contains("k1"))

	// Output:
	//  load failed false
	// val1 <nil> true
}
```

## `GetOrSetFuncLockWithError`

- 说明：`v2.10.3+` 新增（适用于 `KVMap` 与 `ListKVMap`）。功能与 `GetOrSetFuncWithError` 一致，区别在于回调 `f` 在写锁（`mutex.Lock`）保护下执行。在并发安全模式（`safe=true`）下，多个 `goroutine` 同时请求同一个不存在的 `key` 时，可保证 `f` 仅在获取写锁后检查并执行，避免缓存击穿。
- 格式：

```go
func (m *KVMap[K, V]) GetOrSetFuncLockWithError(key K, f func() (V, error)) (V, error)
func (m *ListKVMap[K, V]) GetOrSetFuncLockWithError(key K, f func() (V, error)) (V, error)
```

- 示例：

```go
func ExampleListKVMap_GetOrSetFuncLockWithError() {
	m := gmap.NewListKVMap[string, int](true)

	v, err := m.GetOrSetFuncLockWithError("count", func() (int, error) {
		return 42, nil
	})
	fmt.Println(v, err)

	// 键已存在，直接返回已有值，不执行回调
	v, err = m.GetOrSetFuncLockWithError("count", func() (int, error) {
		return 0, errors.New("should not be called")
	})
	fmt.Println(v, err)

	// Output:
	// 42 <nil>
	// 42 <nil>
}
```

## `SetIfNotExistFuncWithError`

- 说明：`v2.10.3+` 新增（适用于 `KVMap` 与 `ListKVMap`）。若 `key` 已存在，直接返回 `(false, nil)` 且不执行 `f`；若 `key` 不存在，则调用 `f()`：
  - 若 `f()` 返回非 `nil` 错误，不写入并返回 `(false, err)`。
  - 若 `f()` 无错且返回值被判定为 `nil`（含 `NilChecker`），不写入并返回 `(true, nil)`。
  - 若 `f()` 无错且返回值有效，尝试写入并在写入成功时返回 `(true, nil)`。
- 注意：`f` 在无锁状态下执行；如需在写锁内执行，请使用 `SetIfNotExistFuncLockWithError`。
- 格式：

```go
func (m *KVMap[K, V]) SetIfNotExistFuncWithError(key K, f func() (V, error)) (bool, error)
func (m *ListKVMap[K, V]) SetIfNotExistFuncWithError(key K, f func() (V, error)) (bool, error)
```

- 示例：

```go
func ExampleKVMap_SetIfNotExistFuncWithError() {
	m := gmap.NewKVMap[string, string](true)

	ok, err := m.SetIfNotExistFuncWithError("k1", func() (string, error) {
		return "", errors.New("init failed")
	})
	fmt.Println(ok, err)

	ok, err = m.SetIfNotExistFuncWithError("k1", func() (string, error) {
		return "v1", nil
	})
	fmt.Println(ok, err, m.Get("k1"))

	// Output:
	// false init failed
	// true <nil> v1
}
```

## `SetIfNotExistFuncLockWithError`

- 说明：`v2.10.3+` 新增（适用于 `KVMap` 与 `ListKVMap`）。与 `SetIfNotExistFuncWithError` 类似，但在持有写锁（`mutex.Lock`）期间检查键并执行 `f`。若 `f` 返回错误则不写入并返回 `(false, err)`；若 `f` 无错且值被判定为 `nil`（含 `NilChecker`）则不写入并返回 `(true, nil)`；若值有效则写入并返回 `(true, nil)`。
- 格式：

```go
func (m *KVMap[K, V]) SetIfNotExistFuncLockWithError(key K, f func() (V, error)) (bool, error)
func (m *ListKVMap[K, V]) SetIfNotExistFuncLockWithError(key K, f func() (V, error)) (bool, error)
```

- 示例：

```go
func ExampleListKVMap_SetIfNotExistFuncLockWithError() {
	m := gmap.NewListKVMap[string, string](true)

	ok, err := m.SetIfNotExistFuncLockWithError("k1", func() (string, error) {
		return "v1", nil
	})
	fmt.Println(ok, err)

	ok, err = m.SetIfNotExistFuncLockWithError("k1", func() (string, error) {
		return "v2", nil
	})
	fmt.Println(ok, err, m.Get("k1"))

	// Output:
	// true <nil>
	// false <nil> v1
}
```

---

:::tip
以下以 `AnyAnyMap`（别名 `Map` / `HashMap`）展示通用字典方法。除特殊标注外，`KVMap[K, V]`、`ListKVMap[K, V]` 及各类型化哈希映射均具备同名方法（参数与返回类型对应各自的 `K`/`V`）。
:::

## `New`

- 说明：`New` 创建并返回一个空的 `AnyAnyMap`。参数 `safe` 用于指定是否使用并发安全的 `map`，默认情况下为 `false`。
- 格式：

```go
New(safe ...bool) *Map
```

- 示例：

```go
func ExampleNew() {
	m := gmap.New()

	// Add data.
	m.Set("key1", "val1")

	// Print size.
	fmt.Println(m.Size())

	addMap := make(map[interface{}]interface{})
	addMap["key2"] = "val2"
	addMap["key3"] = "val3"
	addMap[1] = 1

	fmt.Println(m.Values())

	// Batch add data.
	m.Sets(addMap)

	// Gets the value of the corresponding key.
	fmt.Println(m.Get("key3"))

	// Get the value by key, or set it with given key-value if not exist.
	fmt.Println(m.GetOrSet("key4", "val4"))

	// Set key-value if the key does not exist, then return true; or else return false.
	fmt.Println(m.SetIfNotExist("key3", "val3"))

	// Remove key
	m.Remove("key2")
	fmt.Println(m.Keys())

	// Batch remove keys.
	m.Removes([]interface{}{"key1", 1})
	fmt.Println(m.Keys())

	// Contains checks whether a key exists.
	fmt.Println(m.Contains("key3"))

	// Flip exchanges key-value of the map, it will change key-value to value-key.
	m.Flip()
	fmt.Println(m.Map())

	// Clear deletes all data of the map.
	m.Clear()

	fmt.Println(m.Size())

	// May Output:
	// 1
	// [val1]
	// val3
	// val4
	// false
	// [key4 key1 key3 1]
	// [key4 key3]
	// true
	// map[val3:key3 val4:key4]
	// 0
}
```

## `NewFrom`

- 说明：`NewFrom` 使用给定 `map` 的数据创建并返回 `AnyAnyMap`。
- 注意：入参 `map` 将被设置为底层数据映射（无深度拷贝），在外部更改 `map` 时，可能会同时出现一些安全问题。可选参数 `safe` 指定是否在并发安全中使用此结构，默认情况下为 `false`。
- 格式：

```go
NewFrom(data map[interface{}]interface{}, safe ...bool) *Map
```

- 示例：

```go
func ExampleNewFrom() {
	m := gmap.New()

	m.Set("key1", "val1")
	fmt.Println(m)

	n := gmap.NewFrom(m.MapCopy(), true)
	fmt.Println(n)

	// Output:
	// {"key1":"val1"}
	// {"key1":"val1"}
}
```

## `Iterator`

- 说明：`Iterator` 使用自定义回调函数 `f` 以只读方式迭代 `hashmap`。如果 `f` 返回 `true`，则继续迭代，返回 `false` 则停止。
- 格式：

```go
Iterator(f func(k interface{}, v interface{}) bool)
```

- 示例：

```go
func ExampleAnyAnyMap_Iterator() {
	m := gmap.New()
	for i := 0; i < 10; i++ {
		m.Set(i, i*2)
	}

	var totalKey, totalValue int
	m.Iterator(func(k interface{}, v interface{}) bool {
		totalKey += k.(int)
		totalValue += v.(int)

		return totalKey < 10
	})

	fmt.Println("totalKey:", totalKey)
	fmt.Println("totalValue:", totalValue)

	// May Output:
	// totalKey: 11
	// totalValue: 22
}
```

## `IteratorAsc` / `IteratorDesc`

- 说明：适用于有序字典 `ListMap` / `ListKVMap`（以及树形字典 `TreeMap` / `TreeKVMap`）。`IteratorAsc` 按插入顺序（或树键升序）正序只读遍历，`IteratorDesc` 按逆序只读遍历；回调函数 `f` 返回 `true` 继续遍历，返回 `false` 立即中止。
- 格式：

```go
func (m *ListKVMap[K, V]) IteratorAsc(f func(key K, value V) bool)
func (m *ListKVMap[K, V]) IteratorDesc(f func(key K, value V) bool)

func (m *ListMap) IteratorAsc(f func(key any, value any) bool)
func (m *ListMap) IteratorDesc(f func(key any, value any) bool)
```

- 示例：

```go
func ExampleListKVMap_IteratorAscDesc() {
	m := gmap.NewListKVMap[string, int]()
	m.Set("first", 1)
	m.Set("second", 2)
	m.Set("third", 3)

	m.IteratorAsc(func(k string, v int) bool {
		fmt.Printf("asc %s:%d\n", k, v)
		return true
	})
	m.IteratorDesc(func(k string, v int) bool {
		fmt.Printf("desc %s:%d\n", k, v)
		return true
	})

	// Output:
	// asc first:1
	// asc second:2
	// asc third:3
	// desc third:3
	// desc second:2
	// desc first:1
}
```

## `Clone`

- 说明：`Clone` 返回一个新的 `AnyAnyMap`（或对应的 `KVMap` / `ListKVMap`），其中包含当前 `map` 数据的浅拷贝副本。对于有序字典 `ListMap` / `ListKVMap`，自 `v2.10.7` 起 `Clone` 会严格保留原有的键值对插入顺序。注意：`Clone` 生成的新实例不继承自定义 `NilChecker`。
- 格式：

```go
Clone(safe ...bool) *AnyAnyMap
```

- 示例：

```go
func ExampleAnyAnyMap_Clone() {
	m := gmap.New()

	m.Set("key1", "val1")
	fmt.Println(m)

	n := m.Clone()
	fmt.Println(n)

	// Output:
	// {"key1":"val1"}
	// {"key1":"val1"}
}
```

## `DeepCopy`

- 说明：`DeepCopy` 实现 `GoFrame` 的深拷贝接口（适用于 `AnyAnyMap`、`KVMap`、`ListMap`、`ListKVMap` 及各类型化哈希映射），对 `map` 中的值执行递归深拷贝后返回新容器实例（返回类型为 `any`，需按目标类型断言）。对于有序字典 `ListMap` / `ListKVMap`，自 `v2.10.7` 起 `DeepCopy` 同样严格保留原有的键值对插入顺序。注意：深拷贝后的新实例不继承自定义 `NilChecker`。
- 格式：

```go
func (m *KVMap[K, V]) DeepCopy() any
func (m *ListKVMap[K, V]) DeepCopy() any
func (m *AnyAnyMap) DeepCopy() any
func (m *ListMap) DeepCopy() any
```

- 示例：

```go
func ExampleKVMap_DeepCopy() {
	m := gmap.NewKVMap[string, []int](true)
	m.Set("nums", []int{1, 2, 3})

	copied := m.DeepCopy().(*gmap.KVMap[string, []int])
	copied.Get("nums")[0] = 99

	fmt.Println("original:", m.Get("nums"))
	fmt.Println("copied:", copied.Get("nums"))

	// Output:
	// original: [1 2 3]
	// copied: [99 2 3]
}
```

## `Map`

- 说明：`Map` 返回底层数据 `map`。
- 注意：如果在并发安全中，它将返回底层数据的副本，否则返回指向底层数据的指针（对于 `ListMap` / `ListKVMap`，`Map()` 始终返回副本）。
- 格式：

```go
Map() map[interface{}]interface{}
```

- 示例：

```go
func ExampleAnyAnyMap_Map() {
	// non concurrent-safety, a pointer to the underlying data
	m1 := gmap.New()
	m1.Set("key1", "val1")
	fmt.Println("m1:", m1)

	n1 := m1.Map()
	fmt.Println("before n1:", n1)
	m1.Set("key1", "val2")
	fmt.Println("after n1:", n1)

	// concurrent-safety, copy of underlying data
	m2 := gmap.New(true)
	m2.Set("key1", "val1")
	fmt.Println("m2:", m2)

	n2 := m2.Map()
	fmt.Println("before n2:", n2)
	m2.Set("key1", "val2")
	fmt.Println("after n2:", n2)

	// Output:
	// m1: {"key1":"val1"}
	// before n1: map[key1:val1]
	// after n1: map[key1:val2]
	// m2: {"key1":"val1"}
	// before n2: map[key1:val1]
	// after n2: map[key1:val1]
}
```

## `MapCopy`

- 说明：`MapCopy` 返回 `map` 数据的浅拷贝副本（适用于哈希映射 `KVMap` / `AnyAnyMap` 等）。
- 格式：

```go
MapCopy() map[interface{}]interface{}
```

- 示例：

```go
func ExampleAnyAnyMap_MapCopy() {
	m := gmap.New()

	m.Set("key1", "val1")
	m.Set("key2", "val2")
	fmt.Println(m)

	n := m.MapCopy()
	fmt.Println(n)

	// Output:
	// {"key1":"val1","key2":"val2"}
	// map[key1:val1 key2:val2]
}
```

## `MapStrAny`

- 说明：`MapStrAny` 以 `map[string]interface{}` 的形式返回 `map` 数据的副本。
- 格式：

```go
MapStrAny() map[string]interface{}
```

- 示例：

```go
func ExampleAnyAnyMap_MapStrAny() {
	m := gmap.New()
	m.Set(1001, "val1")
	m.Set(1002, "val2")

	n := m.MapStrAny()
	fmt.Println(n)

	// Output:
	// map[1001:val1 1002:val2]
}
```

## `FilterEmpty`

- 说明：`FilterEmpty` 删除值为空的所有键值对。如：`0`、`nil`、`false`、`""`、`len(slice/map/chan) == 0` 这样的值被认为是空的。
- 格式：

```go
FilterEmpty()
```

- 示例：

```go
func ExampleAnyAnyMap_FilterEmpty() {
	m := gmap.NewFrom(g.MapAnyAny{
		"k1": "",
		"k2": nil,
		"k3": 0,
		"k4": 1,
	})
	m.FilterEmpty()
	fmt.Println(m.Map())

	// Output:
	// map[k4:1]
}
```

## `FilterNil`

- 说明：`FilterNil` 删除其值为 `nil` 的所有键值对（适用于哈希映射 `KVMap` / `AnyAnyMap` 等；注意内部固定调用 `empty.IsNil`，不使用自定义 `NilChecker`）。
- 格式：

```go
FilterNil()
```

- 示例：

```go
func ExampleAnyAnyMap_FilterNil() {
	m := gmap.NewFrom(g.MapAnyAny{
		"k1": "",
		"k2": nil,
		"k3": 0,
		"k4": 1,
	})
	m.FilterNil()
	fmt.Println(m.Map())

	// Output:
	// map[k1: k3:0 k4:1]
}
```

## `Set`

- 说明：`Set` 为 `map` 设置 `key/value`。
- 格式：

```go
Set(key interface{}, value interface{})
```

- 示例：

```go
func ExampleAnyAnyMap_Set() {
	m := gmap.New()

	m.Set("key1", "val1")
	fmt.Println(m)

	// Output:
	// {"key1":"val1"}
}
```

## `Sets`

- 说明：`Sets` 为 `map` 批量设置 `key/value`。
- 格式：

```go
Sets(data map[interface{}]interface{})
```

- 示例：

```go
func ExampleAnyAnyMap_Sets() {
	m := gmap.New()

	addMap := make(map[interface{}]interface{})
	addMap["key1"] = "val1"
	addMap["key2"] = "val2"
	addMap["key3"] = "val3"

	m.Sets(addMap)
	fmt.Println(m)

	// Output:
	// {"key1":"val1","key2":"val2","key3":"val3"}
}
```

## `Search`

- 说明：`Search` 使用参数 `key` 搜索 `map`。如果找到 `key`，则返回其对应的键值，并且返回参数 `found` 为 `true`，否则为 `false`。
- 格式：

```go
Search(key interface{}) (value interface{}, found bool)
```

- 示例：

```go
func ExampleAnyAnyMap_Search() {
	m := gmap.New()

	m.Set("key1", "val1")

	value, found := m.Search("key1")
	if found {
		fmt.Println("find key1 value:", value)
	}

	value, found = m.Search("key2")
	if !found {
		fmt.Println("key2 not find")
	}

	// Output:
	// find key1 value: val1
	// key2 not find
}
```

## `Get`

- 说明：`Get` 返回参数 `key` 对应的值 `value`。如 `key` 不存在，`AnyAnyMap` 返回 `nil`（泛型 `KVMap[K, V]` 返回类型 `V` 的零值）。
- 格式：

```go
Get(key interface{}) (value interface{})
```

- 示例：

```go
func ExampleAnyAnyMap_Get() {
	m := gmap.New()

	m.Set("key1", "val1")

	fmt.Println("key1 value:", m.Get("key1"))
	fmt.Println("key2 value:", m.Get("key2"))

	// Output:
	// key1 value: val1
	// key2 value: <nil>
}
```

## `Pop`

- 说明：`Pop` 从 `map` 中随机取出返回一个键值对，并在内部删除该键值对。
- 格式：

```go
Pop() (key, value interface{})
```

- 示例：

```go
func ExampleAnyAnyMap_Pop() {
	var m gmap.Map
	m.Sets(g.MapAnyAny{
		"k1": "v1",
		"k2": "v2",
		"k3": "v3",
		"k4": "v4",
	})

	fmt.Println(m.Pop())

	// May Output:
	// k1 v1
}
```

## `Pops`

- 说明：`Pops` 从 `map` 中随机取出并删除 `size` 个键值对。如果 `size == -1`，则删除并返回所有键值对。
- 格式：

```go
Pops(size int) map[interface{}]interface{}
```

- 示例：

```go
func ExampleAnyAnyMap_Pops() {
	var m gmap.Map
	m.Sets(g.MapAnyAny{
		"k1": "v1",
		"k2": "v2",
		"k3": "v3",
		"k4": "v4",
	})
	fmt.Println(m.Pops(-1))
	fmt.Println("size:", m.Size())

	m.Sets(g.MapAnyAny{
		"k1": "v1",
		"k2": "v2",
		"k3": "v3",
		"k4": "v4",
	})
	fmt.Println(m.Pops(2))
	fmt.Println("size:", m.Size())

	// May Output:
	// map[k1:v1 k2:v2 k3:v3 k4:v4]
	// size: 0
	// map[k1:v1 k2:v2]
	// size: 2
}
```

## `GetOrSet`

- 说明：`GetOrSet` 如 `key` 存在，则返回 `value`；如 `key` 不存在，使用 `key` 和 `value` 给 `map` 设置键值，然后返回该值（若 `value` 为 `nil` 或被 `NilChecker` 判定为空，则不写入但仍返回该值）。
- 格式：

```go
GetOrSet(key interface{}, value interface{}) interface{}
```

- 示例：

```go
func ExampleAnyAnyMap_GetOrSet() {
	m := gmap.New()
	m.Set("key1", "val1")

	fmt.Println(m.GetOrSet("key1", "NotExistValue"))
	fmt.Println(m.GetOrSet("key2", "val2"))

	// Output:
	// val1
	// val2
}
```

## `GetOrSetFunc`

- 说明：`GetOrSetFunc` 如 `key` 存在，则返回 `value`；如 `key` 不存在，使用 `key` 和 `func f` 的返回值给 `map` 设置键值，然后返回该值（若返回值被判定为 `nil` 则不写入）。
- 格式：

```go
GetOrSetFunc(key interface{}, f func() interface{}) interface{}
```

- 示例：

```go
func ExampleAnyAnyMap_GetOrSetFunc() {
	m := gmap.New()
	m.Set("key1", "val1")

	fmt.Println(m.GetOrSetFunc("key1", func() interface{} {
		return "NotExistValue"
	}))
	fmt.Println(m.GetOrSetFunc("key2", func() interface{} {
		return "NotExistValue"
	}))

	// Output:
	// val1
	// NotExistValue
}
```

## `GetOrSetFuncLock`

- 说明：`GetOrSetFuncLock` 如 `key` 存在，则返回 `value`；如 `key` 不存在，使用 `key` 和 `func f` 的返回值给 `map` 设置键值，然后返回该值。
- 注意：`GetOrSetFuncLock` 与 `GetOrSetFunc` 函数的不同之处在于它在写锁中执行函数 `f`。
- 格式：

```go
GetOrSetFuncLock(key interface{}, f func() interface{}) interface{}
```

- 示例：

```go
func ExampleAnyAnyMap_GetOrSetFuncLock() {
	m := gmap.New()
	m.Set("key1", "val1")

	fmt.Println(m.GetOrSetFuncLock("key1", func() interface{} {
		return "NotExistValue"
	}))
	fmt.Println(m.GetOrSetFuncLock("key2", func() interface{} {
		return "NotExistValue"
	}))

	// Output:
	// val1
	// NotExistValue
}
```

## `GetVar`

- 说明：`GetVar` 根据键名 `key` 查询并返回对应的键值，键值使用通用类型 `*gvar.Var` 返回。
- 格式：

```go
GetVar(key interface{}) *gvar.Var
```

- 示例：

```go
func ExampleAnyAnyMap_GetVar() {
	m := gmap.New()
	m.Set("key1", "val1")

	fmt.Println(m.GetVar("key1"))
	fmt.Println(m.GetVar("key2").IsNil())

	// Output:
	// val1
	// true
}
```

## `GetVarOrSet`

- 说明：`GetVarOrSet` 根据键名 `key` 查询并返回对应的键值。当对应的键值不存在时，使用 `value` 设置该键值，并返回查询/设置的键值。键值使用通用类型 `*gvar.Var` 返回。
- 格式：

```go
GetVarOrSet(key interface{}, value interface{}) *gvar.Var
```

- 示例：

```go
func ExampleAnyAnyMap_GetVarOrSet() {
	m := gmap.New()
	m.Set("key1", "val1")

	fmt.Println(m.GetVarOrSet("key1", "NotExistValue"))
	fmt.Println(m.GetVarOrSet("key2", "val2"))

	// Output:
	// val1
	// val2
}
```

## `GetVarOrSetFunc`

- 说明：`GetVarOrSetFunc` 根据键名 `key` 查询并返回对应的键值。当对应的键值不存在时，使用 `func f` 的返回值设置该键值，并返回查询/设置的键值。键值使用通用类型 `*gvar.Var` 返回。
- 格式：

```go
GetVarOrSetFunc(key interface{}, f func() interface{}) *gvar.Var
```

- 示例：

```go
func ExampleAnyAnyMap_GetVarOrSetFunc() {
	m := gmap.New()
	m.Set("key1", "val1")

	fmt.Println(m.GetVarOrSetFunc("key1", func() interface{} {
		return "NotExistValue"
	}))
	fmt.Println(m.GetVarOrSetFunc("key2", func() interface{} {
		return "NotExistValue"
	}))

	// Output:
	// val1
	// NotExistValue
}
```

## `GetVarOrSetFuncLock`

- 说明：`GetVarOrSetFuncLock` 根据键名 `key` 查询并返回对应的键值。当对应的键值不存在时，使用 `func f` 的返回值设置该键值，并返回查询/设置的键值。键值使用通用类型 `*gvar.Var` 返回。
- 注意：`GetVarOrSetFuncLock` 与 `GetVarOrSetFunc` 函数的不同之处在于它在写锁中执行函数 `f`。即当有多个 `goroutine` 同时调用该方法时，函数 `f` 将会在执行之前被阻塞。
- 格式：

```go
GetVarOrSetFuncLock(key interface{}, f func() interface{}) *gvar.Var
```

- 示例：

```go
func ExampleAnyAnyMap_GetVarOrSetFuncLock() {
	m := gmap.New()
	m.Set("key1", "val1")

	fmt.Println(m.GetVarOrSetFuncLock("key1", func() interface{} {
		return "NotExistValue"
	}))
	fmt.Println(m.GetVarOrSetFuncLock("key2", func() interface{} {
		return "NotExistValue"
	}))

	// Output:
	// val1
	// NotExistValue
}
```

## `SetIfNotExist`

- 说明：如果 `key` 不存在，则 `SetIfNotExist` 为 `map` 设置键值对 `key/value`，并且返回 `true`。如果 `key` 存在，则返回 `false`，而 `value` 将被忽略。
- 格式：

```go
SetIfNotExist(key interface{}, value interface{}) bool
```

- 示例：

```go
func ExampleAnyAnyMap_SetIfNotExist() {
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

## `SetIfNotExistFunc`

- 说明：如果 `key` 不存在，则 `SetIfNotExistFunc` 为 `map` 设置值为函数 `f` 的返回值，并且返回 `true`。如果 `key` 存在，则返回 `false`，并且不会调用 `f`。
- 格式：

```go
SetIfNotExistFunc(key interface{}, f func() interface{}) bool
```

- 示例：

```go
func ExampleAnyAnyMap_SetIfNotExistFunc() {
	var m gmap.Map
	fmt.Println(m.SetIfNotExistFunc("k1", func() interface{} {
		return "v1"
	}))
	fmt.Println(m.SetIfNotExistFunc("k1", func() interface{} {
		return "v1"
	}))
	fmt.Println(m.Map())

	// Output:
	// true
	// false
	// map[k1:v1]
}
```

## `SetIfNotExistFuncLock`

- 说明：如果 `key` 不存在，则 `SetIfNotExistFuncLock` 为 `map` 设置值为函数 `f` 的返回值，然后返回 `true`。如果 `key` 存在，则返回 `false`，并且不会调用 `f`。
- 注意：`SetIfNotExistFuncLock` 与 `SetIfNotExistFunc` 函数的不同之处在于它在写锁（`mutex.Lock`）中执行函数 `f`。
- 格式：

```go
SetIfNotExistFuncLock(key interface{}, f func() interface{}) bool
```

- 示例：

```go
func ExampleAnyAnyMap_SetIfNotExistFuncLock() {
	var m gmap.Map
	fmt.Println(m.SetIfNotExistFuncLock("k1", func() interface{} {
		return "v1"
	}))
	fmt.Println(m.SetIfNotExistFuncLock("k1", func() interface{} {
		return "v1"
	}))
	fmt.Println(m.Map())

	// Output:
	// true
	// false
	// map[k1:v1]
}
```

## `Remove`

- 说明：按给定的 `key` 从 `map` 中删除 `value`，并返回此删除的 `value`。
- 格式：

```go
Remove(key interface{}) (value interface{})
```

- 示例：

```go
func ExampleAnyAnyMap_Remove() {
	var m gmap.Map
	m.Set("k1", "v1")

	fmt.Println(m.Remove("k1"))
	fmt.Println(m.Remove("k2"))

	// Output:
	// v1
	// <nil>
}
```

## `Removes`

- 说明：`Removes` 按给定的 `keys` 批量删除 `map` 中的键值对。
- 格式：

```go
Removes(keys []interface{})
```

- 示例：

```go
func ExampleAnyAnyMap_Removes() {
	var m gmap.Map
	m.Sets(g.MapAnyAny{
		"k1": "v1",
		"k2": "v2",
		"k3": "v3",
		"k4": "v4",
	})

	removeList := []interface{}{"k1", "k2"}
	m.Removes(removeList)

	fmt.Println(m.Map())

	// Output:
	// map[k3:v3 k4:v4]
}
```

## `Keys`

- 说明：`Keys` 将 `map` 的所有 `key` 作为 `slice` 返回。
- 格式：

```go
Keys() []interface{}
```

- 示例：

```go
func ExampleAnyAnyMap_Keys() {
	var m gmap.Map
	m.Sets(g.MapAnyAny{
		"k1": "v1",
		"k2": "v2",
		"k3": "v3",
		"k4": "v4",
	})
	fmt.Println(m.Keys())

	// May Output:
	// [k1 k2 k3 k4]
}
```

## `Values`

- 说明：`Values` 将 `map` 的所有 `value` 作为 `slice` 返回。
- 格式：

```go
Values() []interface{}
```

- 示例：

```go
func ExampleAnyAnyMap_Values() {
	var m gmap.Map
	m.Sets(g.MapAnyAny{
		"k1": "v1",
		"k2": "v2",
		"k3": "v3",
		"k4": "v4",
	})
	fmt.Println(m.Values())

	// May Output:
	// [v1 v2 v3 v4]
}
```

## `Contains`

- 说明：`Contains` 检查 `key` 是否存在。如果 `key` 存在，则返回 `true`，否则返回 `false`。
- 注意：对于 `AnyAnyMap`，键名类型为 `interface{}`，因此匹配判断需要保证类型和数值一致。
- 格式：

```go
Contains(key interface{}) bool
```

- 示例：

```go
func ExampleAnyAnyMap_Contains() {
	var m gmap.Map
	m.Sets(g.MapAnyAny{
		"k1": "v1",
		"k2": "v2",
		"k3": "v3",
		"k4": "v4",
	})
	fmt.Println(m.Contains("k1"))
	fmt.Println(m.Contains("k5"))

	// Output:
	// true
	// false
}
```

## `Size`

- 说明：`Size` 返回 `map` 的大小。
- 格式：

```go
Size() int
```

- 示例：

```go
func ExampleAnyAnyMap_Size() {
	var m gmap.Map
	m.Sets(g.MapAnyAny{
		"k1": "v1",
		"k2": "v2",
		"k3": "v3",
		"k4": "v4",
	})

	fmt.Println(m.Size())

	// Output:
	// 4
}
```

## `IsEmpty`

- 说明：`IsEmpty` 检查 `map` 是否为空。如果 `map` 为空，则返回 `true`，否则返回 `false`。
- 格式：

```go
IsEmpty() bool
```

- 示例：

```go
func ExampleAnyAnyMap_IsEmpty() {
	var m gmap.Map
	fmt.Println(m.IsEmpty())

	m.Set("k1", "v1")
	fmt.Println(m.IsEmpty())

	// Output:
	// true
	// false
}
```

## `IsSubOf`

- 说明：`IsSubOf` 检查当前 `map` 是否为 `other` 的子映射（即当前 `map` 中每个键都存在于 `other` 中，且对应值满足 `reflect.DeepEqual`）。适用于 `KVMap`、`AnyAnyMap` 及其他哈希映射类型。
- 格式：

```go
func (m *KVMap[K, V]) IsSubOf(other *KVMap[K, V]) bool
func (m *AnyAnyMap) IsSubOf(other *AnyAnyMap) bool
```

- 示例：

```go
func ExampleKVMap_IsSubOf() {
	m1 := gmap.NewKVMapFrom(map[string]int{"k1": 1, "k2": 2})
	m2 := gmap.NewKVMapFrom(map[string]int{"k1": 1, "k2": 2, "k3": 3})

	fmt.Println(m1.IsSubOf(m2))
	fmt.Println(m2.IsSubOf(m1))

	// Output:
	// true
	// false
}
```

## `Diff`

- 说明：`Diff` 比较当前 `map`（`m`）与目标 `map`（`other`）的差异，返回三组键切片（适用于 `KVMap`、`AnyAnyMap` 及其他哈希映射类型）：
  - `addedKeys`：存在于 `other` 中但不存在于 `m` 中的键（从 `m` 变更到 `other` 新增的键）。
  - `removedKeys`：存在于 `m` 中但不存在于 `other` 中的键（从 `m` 变更到 `other` 删除的键）。
  - `updatedKeys`：同时存在于 `m` 和 `other` 中，但值不相等（`!reflect.DeepEqual`）的键。
- 格式：

```go
func (m *KVMap[K, V]) Diff(other *KVMap[K, V]) (addedKeys, removedKeys, updatedKeys []K)
func (m *AnyAnyMap) Diff(other *AnyAnyMap) (addedKeys, removedKeys, updatedKeys []any)
```

- 示例：

```go
func ExampleKVMap_Diff() {
	m1 := gmap.NewKVMapFrom(map[string]string{"a": "1", "b": "2", "c": "3"})
	m2 := gmap.NewKVMapFrom(map[string]string{"a": "10", "b": "2", "d": "4"})

	added, removed, updated := m1.Diff(m2)
	fmt.Println("added:", added)
	fmt.Println("removed:", removed)
	fmt.Println("updated:", updated)

	// Output:
	// added: [d]
	// removed: [c]
	// updated: [a]
}
```

## `Clear`

- 说明：`Clear` 删除 `map` 的所有数据。
- 格式：

```go
Clear()
```

- 示例：

```go
func ExampleAnyAnyMap_Clear() {
	var m gmap.Map
	m.Sets(g.MapAnyAny{
		"k1": "v1",
		"k2": "v2",
		"k3": "v3",
		"k4": "v4",
	})

	m.Clear()

	fmt.Println(m.Map())

	// Output:
	// map[]
}
```

## `Replace`

- 说明：`Replace` 用给定的 `data` 完整替换 `map` 的底层数据。
- 格式：

```go
Replace(data map[interface{}]interface{})
```

- 示例：

```go
func ExampleAnyAnyMap_Replace() {
	var m gmap.Map
	m.Sets(g.MapAnyAny{
		"k1": "v1",
	})

	var n gmap.Map
	n.Sets(g.MapAnyAny{
		"k2": "v2",
	})

	fmt.Println(m.Map())

	m.Replace(n.Map())
	fmt.Println(m.Map())

	n.Set("k2", "v1")
	fmt.Println(m.Map())

	// Output:
	// map[k1:v1]
	// map[k2:v2]
	// map[k2:v1]
}
```

## `LockFunc`

- 说明：`LockFunc` 在写锁中执行函数 `f`（适用于哈希映射 `KVMap` / `AnyAnyMap` 等）。
- 格式：

```go
LockFunc(f func(m map[interface{}]interface{}))
```

- 示例：

```go
func ExampleAnyAnyMap_LockFunc() {
	var m gmap.Map
	m.Sets(g.MapAnyAny{
		"k1": 1,
		"k2": 2,
		"k3": 3,
		"k4": 4,
	})

	m.LockFunc(func(m map[interface{}]interface{}) {
		totalValue := 0
		for _, v := range m {
			totalValue += v.(int)
		}
		fmt.Println("totalValue:", totalValue)
	})

	// Output:
	// totalValue: 10
}
```

## `RLockFunc`

- 说明：`RLockFunc` 在读锁中执行函数 `f`（适用于哈希映射 `KVMap` / `AnyAnyMap` 等）。
- 格式：

```go
RLockFunc(f func(m map[interface{}]interface{}))
```

- 示例：

```go
func ExampleAnyAnyMap_RLockFunc() {
	var m gmap.Map
	m.Sets(g.MapAnyAny{
		"k1": 1,
		"k2": 2,
		"k3": 3,
		"k4": 4,
	})

	m.RLockFunc(func(m map[interface{}]interface{}) {
		totalValue := 0
		for _, v := range m {
			totalValue += v.(int)
		}
		fmt.Println("totalValue:", totalValue)
	})

	// Output:
	// totalValue: 10
}
```

## `Flip`

- 说明：`Flip` 将 `map` 的 `key` 与 `value` 进行交换。
- 注意：`AnyAnyMap.Flip()`、`KVMap.Flip()` 及 `ListMap.Flip()` 无返回值（`KVMap.Flip()` 在键值类型转换失败时会跳过该项）；而 **`ListKVMap.Flip() error` 返回 `error`**，当值无法转换为键类型 `K` 或键无法转换为值类型 `V` 时立即返回错误。`TreeKVMap.Flip(comparator ...func(v1, v2 K) int)` 支持传入可选的新比较器。
- 格式：

```go
func (m *AnyAnyMap) Flip()
func (m *KVMap[K, V]) Flip()
func (m *ListKVMap[K, V]) Flip() error
```

- 示例：

```go
func ExampleAnyAnyMap_Flip() {
	var m gmap.Map
	m.Sets(g.MapAnyAny{
		"k1": "v1",
	})
	m.Flip()
	fmt.Println(m.Map())

	// Output:
	// map[v1:k1]
}
```

## `Merge`

- 说明：`Merge` 合并两个相同类型的 `map`，入参 `other` 将合并到当前 `map` 中。
- 格式：

```go
Merge(other *AnyAnyMap)
```

- 示例：

```go
func ExampleAnyAnyMap_Merge() {
	var m1, m2 gmap.Map
	m1.Set("key1", "val1")
	m2.Set("key2", "val2")
	m1.Merge(&m2)
	fmt.Println(m1.Map())

	// Output:
	// map[key1:val1 key2:val2]
}
```

## `String`

- 说明：`String` 以 `JSON` 字符串形式返回 `map`。
- 格式：

```go
String() string
```

- 示例：

```go
func ExampleAnyAnyMap_String() {
	var m gmap.Map
	m.Sets(g.MapAnyAny{
		"k1": "v1",
	})

	fmt.Println(m.String())

	// Output:
	// {"k1":"v1"}
}
```

## `MarshalJSON`

- 说明：`MarshalJSON` 实现 `json.Marshal` 的接口。
- 格式：

```go
MarshalJSON() ([]byte, error)
```

- 示例：

```go
func ExampleAnyAnyMap_MarshalJSON() {
	var m gmap.Map
	m.Sets(g.MapAnyAny{
		"k1": "v1",
		"k2": "v2",
		"k3": "v3",
		"k4": "v4",
	})

	bytes, err := m.MarshalJSON()
	if err == nil {
		fmt.Println(gconv.String(bytes))
	}

	// Output:
	// {"k1":"v1","k2":"v2","k3":"v3","k4":"v4"}
}
```

## `UnmarshalJSON`

- 说明：`UnmarshalJSON` 实现了 `json.Unmarshal` 的接口。
- 格式：

```go
UnmarshalJSON(b []byte) error
```

- 示例：

```go
func ExampleAnyAnyMap_UnmarshalJSON() {
	var m gmap.Map
	m.Sets(g.MapAnyAny{
		"k1": "v1",
		"k2": "v2",
		"k3": "v3",
		"k4": "v4",
	})

	var n gmap.Map

	err := n.UnmarshalJSON(gconv.Bytes(m.String()))
	if err == nil {
		fmt.Println(n.Map())
	}

	// Output:
	// map[k1:v1 k2:v2 k3:v3 k4:v4]
}
```

## `UnmarshalValue`

- 说明：`UnmarshalValue` 是一个接口实现，它通过任意类型的变量初始化当前 `map`。
- 格式：

```go
UnmarshalValue(value interface{}) (err error)
```

- 示例：

```go
func ExampleAnyAnyMap_UnmarshalValue() {
	var m gmap.Map
	m.Sets(g.MapAnyAny{
		"k1": "v1",
		"k2": "v2",
		"k3": "v3",
		"k4": "v4",
	})

	var n gmap.Map
	err := n.UnmarshalValue(m.String())
	if err == nil {
		fmt.Println(n.Map())
	}

	// Output:
	// map[k1:v1 k2:v2 k3:v3 k4:v4]
}
```
