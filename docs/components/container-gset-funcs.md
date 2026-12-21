---
title: "集合类型-方法介绍"
url: "https://goframe.org/docs/components/container-gset-funcs"
markdown_url: "https://goframe.org/docs/components/container-gset-funcs.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "组件列表"
category: "组件列表 / 数据结构 / 集合类型-gset"
published: "2024-10-21"
updated: "2026-12-21"
description: "全面介绍GoFrame框架container/gset模块的常用方法，涵盖v2.10+泛型集合TSet[T comparable]的全部构造函数、NilChecker与SetNilChecker自定义空值检查器、DeepCopy深拷贝，以及集合增删、条件写入AddIfNotExist*、交差并补集运算、包含判断、遍历修改与JSON/UnmarshalValue序列化示例。"
keywords: ["GoFrame", "GoFrame框架", "集合类型", "gset", "TSet", "Set", "IntSet", "StrSet", "NilChecker", "NewTSet", "NewTSetFrom", "NewTSetWithChecker", "NewTSetWithCheckerFrom", "SetNilChecker", "DeepCopy", "AddIfNotExist", "IsSubsetOf", "UnmarshalValue", "并发安全"]
---

# 集合类型-方法介绍

:::tip
以下常用方法列表基于 `GoFrame v2.10.7` 源码整理，更多细节及最新更新请参考代码文档：[https://pkg.go.dev/github.com/gogf/gf/v2/container/gset](https://pkg.go.dev/github.com/gogf/gf/v2/container/gset)。新项目推荐优先使用 `v2.10+` 提供的类型安全泛型集合 `TSet[T comparable]`。
:::

## 泛型集合类型与构造函数（`v2.10+`）

从 `v2.10` 版本开始，`gset` 提供了泛型集合 `TSet[T comparable]`（要求元素类型可比较，底层为 `map[T]struct{}`），并将传统的 `Set`、`IntSet`、`StrSet` 统一重构为对 `TSet` 的封装：

| 集合类型 | 元素类型 | 构造函数 |
| :--- | :--- | :--- |
| `TSet[T comparable]`（`v2.10+` 推荐） | 任意 `comparable` 类型 `T` | `NewTSet[T](safe ...bool) *TSet[T]`<br />`NewTSetFrom[T](items []T, safe ...bool) *TSet[T]`<br />`NewTSetWithChecker[T](checker NilChecker[T], safe ...bool) *TSet[T]`<br />`NewTSetWithCheckerFrom[T](items []T, checker NilChecker[T], safe ...bool) *TSet[T]` |
| `Set` | `any` | `New(safe ...bool) *Set` / `NewSet(safe ...bool) *Set` / `NewFrom(items any, safe ...bool) *Set` |
| `IntSet` | `int` | `NewIntSet(safe ...bool) *IntSet` / `NewIntSetFrom(items []int, safe ...bool) *IntSet` |
| `StrSet` | `string` | `NewStrSet(safe ...bool) *StrSet` / `NewStrSetFrom(items []string, safe ...bool) *StrSet` |

## `NilChecker` 与 `SetNilChecker`

- 说明：`NilChecker[T]` 用于自定义判断泛型元素 `T` 是否应被视为 `nil`。未设置时默认回退到 `empty.IsNil(v)`（基于反射，自动识别 `typed nil`）。可通过 `NewTSetWithChecker` / `NewTSetWithCheckerFrom` 在构造时传入，也可通过 `SetNilChecker` 在运行时动态设置或清除（传入 `nil` 恢复默认检查）。
- 注意：
  - 在 `TSet` 中，**仅 `AddIfNotExist`、`AddIfNotExistFunc`、`AddIfNotExistFuncLock`** 会调用 `NilChecker`：当元素被判定为 `nil` 时直接返回 `false` 且不写入集合（也不调用回调 `f`）。
  - `Add` 与 `NewTSetWithCheckerFrom`（内部调用 `Add`）**不会**触发 `NilChecker`。完整行为对照表请参见 [泛型容器-NilChecker与typed nil](https://goframe.org/docs/components/container-generic-nil-checker)。
- 格式：

```go
type NilChecker[T any] func(T) bool

func NewTSet[T comparable](safe ...bool) *TSet[T]
func NewTSetFrom[T comparable](items []T, safe ...bool) *TSet[T]
func NewTSetWithChecker[T comparable](checker NilChecker[T], safe ...bool) *TSet[T]
func NewTSetWithCheckerFrom[T comparable](items []T, checker NilChecker[T], safe ...bool) *TSet[T]

func (set *TSet[T]) SetNilChecker(nilChecker NilChecker[T])
```

- 示例：

```go
func ExampleTSet_NilChecker() {
	s := gset.NewTSetWithChecker[string](func(v string) bool {
		return v == ""
	}, true)

	fmt.Println(s.AddIfNotExist("go"))
	fmt.Println(s.AddIfNotExist(""))
	fmt.Println(s.Size())

	// 运行时动态更换 NilChecker
	s.SetNilChecker(func(v string) bool {
		return v == "" || v == "skip"
	})
	fmt.Println(s.AddIfNotExist("skip"))

	// Output:
	// true
	// false
	// 1
	// false
}
```

---

:::tip
以下以 `StrSet` 类型演示通用集合方法；泛型 `TSet[T]` 以及 `Set`、`IntSet` 均具有同名方法（其中 `ContainsI` 仅由 `StrSet` 提供）。
:::

## `NewStrSet`

- 说明：`NewStrSet` 创建并返回一个空的字符串集合。参数 `safe` 用于指定是否在并发安全中使用，默认情况下是 `false`。
- 格式：

```go
func NewStrSet(safe ...bool) *StrSet
```

- 示例：

```go
func ExampleNewStrSet() {
	strSet := gset.NewStrSet(true)
	strSet.Add([]string{"str1", "str2", "str3"}...)
	fmt.Println(strSet.Slice())

	// May Output:
	// [str3 str1 str2]
}
```

## `NewStrSetFrom`

- 说明：`NewStrSetFrom` 通过给定的切片创建集合。参数 `safe` 用于指定是否在并发安全中使用，默认情况下是 `false`。
- 格式：

```go
func NewStrSetFrom(items []string, safe ...bool) *StrSet
```

- 示例：

```go
func ExampleNewStrSetFrom() {
	strSet := gset.NewStrSetFrom([]string{"str1", "str2", "str3"}, true)
	fmt.Println(strSet.Slice())

	// May Output:
	// [str1 str2 str3]
}
```

## `Add`

- 说明：`Add` 添加一个或多个元素项到集合中。注意：在 `TSet` 中，`Add` 不会触发 `NilChecker`。
- 格式：

```go
func (set *StrSet) Add(item ...string)
```

- 示例：

```go
func ExampleStrSet_Add() {
	strSet := gset.NewStrSetFrom([]string{"str1", "str2", "str3"}, true)
	strSet.Add("str")
	fmt.Println(strSet.Slice())
	fmt.Println(strSet.AddIfNotExist("str"))

	// May Output:
	// [str str1 str2 str3]
	// false
}
```

## `AddIfNotExist`

- 说明：`AddIfNotExist` 检查集合中是否存在指定元素项 `item`，如果不存在则将 `item` 添加到集合中并返回 `true`，否则什么也不做并返回 `false`。
- 注意：如果 `item` 为 `nil`（或在泛型 `TSet` 中被 `NilChecker` 判定为 `nil`），该方法不执行写入并直接返回 `false`。
- 格式：

```go
func (set *StrSet) AddIfNotExist(item string) bool
```

- 示例：

```go
func ExampleStrSet_AddIfNotExist() {
	strSet := gset.NewStrSetFrom([]string{"str1", "str2", "str3"}, true)
	strSet.Add("str")
	fmt.Println(strSet.Slice())
	fmt.Println(strSet.AddIfNotExist("str"))

	// May Output:
	// [str str1 str2 str3]
	// false
}
```

## `AddIfNotExistFunc`

- 说明：`AddIfNotExistFunc` 检查集合中是否存在指定元素项 `item`，如果不存在并且方法 `f` 返回 `true` 时，则将 `item` 设置到集合中并返回 `true`，否则什么也不做并返回 `false`。回调函数 `f` 在无写锁状态下执行。
- 注意：如果 `item` 为 `nil`（或在泛型 `TSet` 中被 `NilChecker` 判定为 `nil`），该方法直接返回 `false` 且不会调用 `f`。
- 格式：

```go
func (set *StrSet) AddIfNotExistFunc(item string, f func() bool) bool
```

- 示例：

```go
func ExampleStrSet_AddIfNotExistFunc() {
	strSet := gset.NewStrSetFrom([]string{"str1", "str2", "str3"}, true)
	strSet.Add("str")
	fmt.Println(strSet.Slice())
	fmt.Println(strSet.AddIfNotExistFunc("str5", func() bool {
		return true
	}))

	// May Output:
	// [str1 str2 str3 str]
	// true
}
```

## `AddIfNotExistFuncLock`

- 说明：`AddIfNotExistFuncLock` 与 `AddIfNotExistFunc` 类似，区别在于当多个 `goroutine` 同时调用该方法时，内部会在持有写锁期间执行回调 `f`，保证并发安全。该方法只有在创建集合时的 `safe` 参数设置为 `true` 时锁才生效，否则表现与 `AddIfNotExistFunc` 方法一致。
- 注意：如果 `item` 为 `nil`（或在泛型 `TSet` 中被 `NilChecker` 判定为 `nil`），该方法直接返回 `false` 且不会调用 `f`。
- 格式：

```go
func (set *StrSet) AddIfNotExistFuncLock(item string, f func() bool) bool
```

- 示例：

```go
func ExampleStrSet_AddIfNotExistFuncLock() {
	strSet := gset.NewStrSetFrom([]string{"str1", "str2", "str3"}, true)
	strSet.Add("str")
	fmt.Println(strSet.Slice())
	fmt.Println(strSet.AddIfNotExistFuncLock("str4", func() bool {
		return true
	}))

	// May Output:
	// [str1 str2 str3 str]
	// true
}
```

## `Clear`

- 说明：`Clear` 删除集合的所有元素项。
- 格式：

```go
func (set *StrSet) Clear()
```

- 示例：

```go
func ExampleStrSet_Clear() {
	strSet := gset.NewStrSetFrom([]string{"str1", "str2", "str3"}, true)
	fmt.Println(strSet.Size())
	strSet.Clear()
	fmt.Println(strSet.Size())

	// Output:
	// 3
	// 0
}
```

## `Intersect`

- 说明：`Intersect` 执行集合 `set` 与一个或多个 `others` 的交集，并返回一个新的集合 `newSet`，`newSet` 中的元素项同时存在于 `set` 以及所有传入的非空 `others` 集合中（`v2.10.7` 已修复传入多个集合参数时的多集合交集计算）。
- 格式：

```go
func (set *StrSet) Intersect(others ...*StrSet) (newSet *StrSet)
```

- 示例：

```go
func ExampleStrSet_Intersect() {
	s1 := gset.NewStrSet(true)
	s1.Add([]string{"a", "b", "c"}...)
	var s2 gset.StrSet
	s2.Add([]string{"a", "b", "c", "d"}...)
	fmt.Println(s2.Intersect(s1).Slice())

	// May Output:
	// [c a b]
}
```

## `Diff`

- 说明：`Diff` 执行集合 `set` 与 `others` 的差集操作，并返回一个新的集合 `newSet`。`newSet` 中的元素项存在于 `set` 且不存在于任何传入的 `others` 集合中。参数 `others` 可指定多个集合（`v2.10.7` 已修复传入多个集合参数时的连续差集剔除逻辑）。
- 格式：

```go
func (set *StrSet) Diff(others ...*StrSet) (newSet *StrSet)
```

- 示例：

```go
func ExampleStrSet_Diff() {
	s1 := gset.NewStrSetFrom([]string{"a", "b", "c"}, true)
	s2 := gset.NewStrSetFrom([]string{"a", "b", "c", "d"}, true)
	fmt.Println(s2.Diff(s1).Slice())

	// Output:
	// [d]
}
```

## `Union`

- 说明：`Union` 执行集合 `set` 与 `others` 的并集操作，并返回一个新的集合 `newSet`。
- 格式：

```go
func (set *StrSet) Union(others ...*StrSet) (newSet *StrSet)
```

- 示例：

```go
func ExampleStrSet_Union() {
	s1 := gset.NewStrSet(true)
	s1.Add([]string{"a", "b", "c", "d"}...)
	s2 := gset.NewStrSet(true)
	s2.Add([]string{"a", "b", "d"}...)
	fmt.Println(s1.Union(s2).Slice())

	// May Output:
	// [a b c d]
}
```

## `Complement`

- 说明：`Complement` 执行 `set` 与 `full` 的补集操作，并返回一个新集合 `newSet`。
- 格式：

```go
func (set *StrSet) Complement(full *StrSet) (newSet *StrSet)
```

- 示例：

```go
func ExampleStrSet_Complement() {
	strSet := gset.NewStrSetFrom([]string{"str1", "str2", "str3", "str4", "str5"}, true)
	s := gset.NewStrSetFrom([]string{"str1", "str2", "str3"}, true)
	fmt.Println(s.Complement(strSet).Slice())

	// May Output:
	// [str4 str5]
}
```

## `Contains`

- 说明：`Contains` 检查集合是否包含指定元素项 `item`。
- 格式：

```go
func (set *StrSet) Contains(item string) bool
```

- 示例：

```go
func ExampleStrSet_Contains() {
	var set gset.StrSet
	set.Add("a")
	fmt.Println(set.Contains("a"))
	fmt.Println(set.Contains("A"))

	// Output:
	// true
	// false
}
```

## `ContainsI`

- 说明：`ContainsI` 方法类似于 `Contains`，但不区分大小写判断字符串元素是否存在（仅 `StrSet` 提供）。
- 格式：

```go
func (set *StrSet) ContainsI(item string) bool
```

- 示例：

```go
func ExampleStrSet_ContainsI() {
	var set gset.StrSet
	set.Add("a")
	fmt.Println(set.ContainsI("a"))
	fmt.Println(set.ContainsI("A"))

	// Output:
	// true
	// true
}
```

## `Equal`

- 说明：`Equal` 检查两个集合是否完全相等（包括大小以及元素项）。
- 格式：

```go
func (set *StrSet) Equal(other *StrSet) bool
```

- 示例：

```go
func ExampleStrSet_Equal() {
	s1 := gset.NewStrSetFrom([]string{"a", "b", "c"}, true)
	s2 := gset.NewStrSetFrom([]string{"a", "b", "c", "d"}, true)
	fmt.Println(s2.Equal(s1))

	s3 := gset.NewStrSetFrom([]string{"a", "b", "c"}, true)
	s4 := gset.NewStrSetFrom([]string{"a", "b", "c"}, true)
	fmt.Println(s3.Equal(s4))

	// Output:
	// false
	// true
}
```

## `IsSubsetOf`

- 说明：`IsSubsetOf` 检查当前集合 `set` 是否是指定集合 `other` 的子集。
- 格式：

```go
func (set *StrSet) IsSubsetOf(other *StrSet) bool
```

- 示例：

```go
func ExampleStrSet_IsSubsetOf() {
	s1 := gset.NewStrSet(true)
	s1.Add([]string{"a", "b", "c", "d"}...)
	var s2 gset.StrSet
	s2.Add([]string{"a", "b", "d"}...)
	fmt.Println(s2.IsSubsetOf(s1))

	// Output:
	// true
}
```

## `Iterator`

- 说明：`Iterator` 通过给定的回调函数 `f` 随机遍历当前集合 `set`，如果方法 `f` 返回 `true`，则继续遍历，否则停止。
- 格式：

```go
func (set *StrSet) Iterator(f func(v string) bool)
```

- 示例：

```go
func ExampleStrSet_Iterator() {
	s1 := gset.NewStrSet(true)
	s1.Add([]string{"a", "b", "c", "d"}...)
	s1.Iterator(func(v string) bool {
		fmt.Println("Iterator", v)
		return true
	})

	// May Output:
	// Iterator a
	// Iterator b
	// Iterator c
	// Iterator d
}
```

## `Join`

- 说明：`Join` 将集合中的元素项通过字符串 `glue` 拼接成新的字符串返回。
- 格式：

```go
func (set *StrSet) Join(glue string) string
```

- 示例：

```go
func ExampleStrSet_Join() {
	s1 := gset.NewStrSet(true)
	s1.Add([]string{"a", "b", "c", "d"}...)
	fmt.Println(s1.Join(","))

	// May Output:
	// b,c,d,a
}
```

## `LockFunc`

- 说明：`LockFunc` 仅在并发安全场景下有用，该方法通过写锁锁定集合 `set`，并执行回调方法 `f`。
- 格式：

```go
func (set *StrSet) LockFunc(f func(m map[string]struct{}))
```

- 示例：

```go
func ExampleStrSet_LockFunc() {
	s1 := gset.NewStrSet(true)
	s1.Add([]string{"1", "2"}...)
	s1.LockFunc(func(m map[string]struct{}) {
		m["3"] = struct{}{}
	})
	fmt.Println(s1.Slice())

	// May Output:
	// [2 3 1]
}
```

## `RLockFunc`

- 说明：`RLockFunc` 仅在并发安全场景下有用，该方法通过读锁锁定集合 `set`，并执行回调方法 `f`。
- 格式：

```go
func (set *StrSet) RLockFunc(f func(m map[string]struct{}))
```

- 示例：

```go
func ExampleStrSet_RLockFunc() {
	s1 := gset.NewStrSet(true)
	s1.Add([]string{"a", "b", "c", "d"}...)
	s1.RLockFunc(func(m map[string]struct{}) {
		fmt.Println(m)
	})

	// Output:
	// map[a:{} b:{} c:{} d:{}]
}
```

## `Merge`

- 说明：`Merge` 将集合 `others` 中的所有元素项合并到 `set` 中。
- 格式：

```go
func (set *StrSet) Merge(others ...*StrSet) *StrSet
```

- 示例：

```go
func ExampleStrSet_Merge() {
	s1 := gset.NewStrSet(true)
	s1.Add([]string{"a", "b", "c"}...)

	s2 := gset.NewStrSetFrom([]string{"d", "e"}, true)
	fmt.Println(s1.Merge(s2).Slice())

	// May Output:
	// [a b c d e]
}
```

## `Pop`

- 说明：`Pop` 随机从集合中取出并删除一个元素项。
- 格式：

```go
func (set *StrSet) Pop() string
```

- 示例：

```go
func ExampleStrSet_Pop() {
	s1 := gset.NewStrSet(true)
	s1.Add([]string{"a", "b", "c", "d"}...)

	fmt.Println(s1.Pop())

	// May Output:
	// a
}
```

## `Pops`

- 说明：`Pops` 从集合中随机弹出并删除 `size` 个元素项。如果 `size == -1`，则返回并删除所有元素项。
- 格式：

```go
func (set *StrSet) Pops(size int) []string
```

- 示例：

```go
func ExampleStrSet_Pops() {
	s1 := gset.NewStrSet(true)
	s1.Add([]string{"a", "b", "c", "d"}...)
	for _, v := range s1.Pops(2) {
		fmt.Println(v)
	}

	// May Output:
	// a
	// b
}
```

## `Remove`

- 说明：`Remove` 从集合中删除指定的元素项 `item`。
- 格式：

```go
func (set *StrSet) Remove(item string)
```

- 示例：

```go
func ExampleStrSet_Remove() {
	s1 := gset.NewStrSet(true)
	s1.Add([]string{"a", "b", "c", "d"}...)
	s1.Remove("a")
	fmt.Println(s1.Slice())

	// May Output:
	// [b c d]
}
```

## `Size`

- 说明：`Size` 返回集合的大小。
- 格式：

```go
func (set *StrSet) Size() int
```

- 示例：

```go
func ExampleStrSet_Size() {
	s1 := gset.NewStrSet(true)
	s1.Add([]string{"a", "b", "c", "d"}...)
	fmt.Println(s1.Size())

	// Output:
	// 4
}
```

## `Slice`

- 说明：`Slice` 将集合中的元素项以 `slice` 的形式返回。
- 格式：

```go
func (set *StrSet) Slice() []string
```

- 示例：

```go
func ExampleStrSet_Slice() {
	s1 := gset.NewStrSet(true)
	s1.Add([]string{"a", "b", "c", "d"}...)
	fmt.Println(s1.Slice())

	// May Output:
	// [a b c d]
}
```

## `String`

- 说明：`String` 将集合格式化为类 `JSON` 数组形式的字符串返回（如 `["a","b","c","d"]`；对于纯数字字符串或数字元素不加双引号，如 `[100,99,98]`）。
- 格式：

```go
func (set *StrSet) String() string
```

- 示例：

```go
func ExampleStrSet_String() {
	s1 := gset.NewStrSet(true)
	s1.Add([]string{"a", "b", "c", "d"}...)
	fmt.Println(s1.String())

	// May Output:
	// ["a","b","c","d"]
}
```

## `Sum`

- 说明：`Sum` 将集合中的元素项执行求和，注意：只有元素项可转换为整数时才有效，否则将得到意想不到的结果。
- 格式：

```go
func (set *StrSet) Sum() (sum int)
```

- 示例：

```go
func ExampleStrSet_Sum() {
	s1 := gset.NewStrSet(true)
	s1.Add([]string{"1", "2", "3", "4"}...)
	fmt.Println(s1.Sum())

	// Output:
	// 10
}
```

## `Walk`

- 说明：`Walk` 按照用户给定的回调方法 `f` 遍历当前集合，并将 `f` 的返回结果重新设置到当前集合。注意，在并发安全场景中，该方法内部使用写锁来保证并发安全性。
- 格式：

```go
func (set *StrSet) Walk(f func(item string) string) *StrSet
```

- 示例：

```go
func ExampleStrSet_Walk() {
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

## `DeepCopy`

- 说明：`DeepCopy` 实现 `GoFrame` 的深拷贝接口（适用于 `TSet`、`Set`、`IntSet`、`StrSet`），返回一个包含当前集合全部元素副本的新集合实例（返回类型为 `any`，需断言回目标集合类型）。注意：新实例保留原集合的并发安全开关，但不继承自定义 `NilChecker`。
- 格式：

```go
func (set *TSet[T]) DeepCopy() any
func (set *StrSet) DeepCopy() any
```

- 示例：

```go
func ExampleTSet_DeepCopy() {
	s1 := gset.NewTSetFrom[string]([]string{"a", "b"}, true)
	s2 := s1.DeepCopy().(*gset.TSet[string])
	s2.Add("c")

	fmt.Println("s1 size:", s1.Size())
	fmt.Println("s2 size:", s2.Size())

	// Output:
	// s1 size: 2
	// s2 size: 3
}
```

## `MarshalJSON`

- 说明：`MarshalJSON` 实现了 `json.Marshal` 的 `MarshalJSON` 接口。
- 格式：

```go
func (set *StrSet) MarshalJSON() ([]byte, error)
```

- 示例：

```go
func ExampleStrSet_MarshalJSON() {
	type Student struct {
		Id     int
		Name   string
		Scores *gset.StrSet
	}
	s := Student{
		Id:     1,
		Name:   "john",
		Scores: gset.NewStrSetFrom([]string{"100", "99", "98"}, true),
	}
	b, _ := json.Marshal(s)
	fmt.Println(string(b))

	// May Output:
	// {"Id":1,"Name":"john","Scores":["100","99","98"]}
}
```

## `UnmarshalJSON`

- 说明：`UnmarshalJSON` 实现了 `json.Unmarshal` 中的 `UnmarshalJSON` 接口。
- 格式：

```go
func (set *StrSet) UnmarshalJSON(b []byte) error
```

- 示例：

```go
func ExampleStrSet_UnmarshalJSON() {
	b := []byte(`{"Id":1,"Name":"john","Scores":["100","99","98"]}`)
	type Student struct {
		Id     int
		Name   string
		Scores *gset.StrSet
	}
	s := Student{}
	json.Unmarshal(b, &s)
	fmt.Println(s)

	// May Output:
	// {1 john [100,99,98]}
}
```

## `UnmarshalValue`

- 说明：`UnmarshalValue` 实现 `GoFrame` 框架内部统一的赋值接口，支持从 `JSON` 字符串/`[]byte` 或切片等任意兼容类型初始化当前集合。
- 格式：

```go
func (set *StrSet) UnmarshalValue(value interface{}) (err error)
```

- 示例：

```go
func ExampleStrSet_UnmarshalValue() {
	s1 := gset.NewStrSet()
	_ = s1.UnmarshalValue([]string{"a", "b", "c"})
	fmt.Println(s1.String())

	s2 := gset.NewStrSet()
	_ = s2.UnmarshalValue(`["x","y","z"]`)
	fmt.Println(s2.String())

	// May Output:
	// ["a","b","c"]
	// ["x","y","z"]
}
```
