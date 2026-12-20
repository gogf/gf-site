---
title: "树形类型-方法介绍"
url: "https://goframe.org/docs/components/container-gtree-funcs"
markdown_url: "https://goframe.org/docs/components/container-gtree-funcs.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "组件列表"
category: "组件列表 / 数据结构 / 树形类型-gtree"
published: "2024-10-21"
updated: "2026-12-18"
description: "全面介绍GoFrame框架gtree树形容器的方法与构造器，涵盖BTree、RedBlackTree、AVLTree以及v2.10+泛型树RedBlackKVTree、AVLKVTree、BKVTree与NilChecker/SetNilChecker。详细列举公共键值操作、v2.10.3红黑树原子弹出PopLeft/PopRight、Floor/Ceiling/Flip/SetComparator/UnmarshalJSON/UnmarshalValue特有方法，以及v2.10.5修复并发死锁与终止回调的Iterator*From方法。"
keywords: ["GoFrame", "GoFrame框架", "gtree", "树形结构", "BTree", "RedBlackTree", "AVLTree", "RedBlackKVTree", "AVLKVTree", "BKVTree", "NilChecker", "SetNilChecker", "PopLeft", "PopRight", "Floor", "Ceiling", "Flip", "SetComparator"]
---

# 树形类型-方法介绍

:::tip
以下首先以 `BTree` 为例展示三种树容器（`BTree`、`RedBlackTree`、`AVLTree`）的通用方法，随后补充**红黑树/AVL 树特有方法**（含 `v2.10.3` 新增的 `PopLeft` / `PopRight`）以及 **`v2.10+` 泛型树构造器、节点类型与 `NilChecker` API**。更多方法及示例请参考代码文档：[https://pkg.go.dev/github.com/gogf/gf/v2/container/gtree](https://pkg.go.dev/github.com/gogf/gf/v2/container/gtree)
:::

## `NewBTree`

- 说明：`NewBTree` 使用 `m`（最大子节点数量 / 阶数）和自定义比较方法创建 `BTree`。参数 `safe` 用于指定是否开启并发安全，默认为 `false`。
- 注意：参数 `m` 必须大于等于 `3`，否则会 `panic`。
- 格式：

```go
NewBTree(m int, comparator func(v1, v2 any) int, safe ...bool) *BTree
```

- 示例：

```go
func ExampleNewBTree() {
	bTree := gtree.NewBTree(3, gutil.ComparatorString)
	for i := 0; i < 6; i++ {
		bTree.Set("key"+gconv.String(i), "val"+gconv.String(i))
	}
	fmt.Println(bTree.Map())

	// Output:
	// map[key0:val0 key1:val1 key2:val2 key3:val3 key4:val4 key5:val5]
}
```

## `NewBTreeFrom`

- 说明：`NewBTreeFrom` 使用 `m`（最大子节点数量）、自定义比较方法和类型为 `map[any]any` 的初始数据 `data` 创建 `BTree`。参数 `safe` 用于指定是否开启并发安全，默认为 `false`。
- 注意：参数 `m` 必须大于等于 `3`，否则会 `panic`。
- 格式：

```go
NewBTreeFrom(m int, comparator func(v1, v2 any) int, data map[any]any, safe ...bool) *BTree
```

- 示例：

```go
func ExampleNewBTreeFrom() {
	bTree := gtree.NewBTree(3, gutil.ComparatorString)
	for i := 0; i < 6; i++ {
		bTree.Set("key"+gconv.String(i), "val"+gconv.String(i))
	}

	otherBTree := gtree.NewBTreeFrom(3, gutil.ComparatorString, bTree.Map())
	fmt.Println(otherBTree.Map())

	// Output:
	// map[key0:val0 key1:val1 key2:val2 key3:val3 key4:val4 key5:val5]
}
```

## `Clone`

- 说明：`Clone` 返回一个包含当前 `tree` 所有键值对副本的新实例（保持相同的比较器与并发安全设置；注意泛型树的 `Clone` 不会复制自定义 `NilChecker`）。
- 格式：

```go
Clone() *BTree
```

- 示例：

```go
func ExampleBTree_Clone() {
	b := gtree.NewBTree(3, gutil.ComparatorString)
	for i := 0; i < 6; i++ {
		b.Set("key"+gconv.String(i), "val"+gconv.String(i))
	}

	tree := b.Clone()

	fmt.Println(tree.Map())
	fmt.Println(tree.Size())

	// Output:
	// map[key0:val0 key1:val1 key2:val2 key3:val3 key4:val4 key5:val5]
	// 6
}
```

## `Set`

- 说明：`Set` 为 `tree` 设置键值对 `key/value`（若 `value` 为 `nil` 或被 `NilChecker` 判定为空，则静默忽略不写入）。
- 格式：

```go
Set(key any, value any)
```

- 示例：

```go
func ExampleBTree_Set() {
	tree := gtree.NewBTree(3, gutil.ComparatorString)
	for i := 0; i < 6; i++ {
		tree.Set("key"+gconv.String(i), "val"+gconv.String(i))
	}

	fmt.Println(tree.Map())
	fmt.Println(tree.Size())

	// Output:
	// map[key0:val0 key1:val1 key2:val2 key3:val3 key4:val4 key5:val5]
	// 6
}
```

## `Sets`

- 说明：`Sets` 为 `tree` 批量设置键值对 `key/value`。
- 格式：

```go
Sets(data map[any]any)
```

- 示例：

```go
func ExampleBTree_Sets() {
	tree := gtree.NewBTree(3, gutil.ComparatorString)

	tree.Sets(map[any]any{
		"key1": "val1",
		"key2": "val2",
	})

	fmt.Println(tree.Map())
	fmt.Println(tree.Size())

	// Output:
	// map[key1:val1 key2:val2]
	// 2
}
```

## `Get`

- 说明：`Get` 返回参数 `key` 对应的值 `value`；若 `key` 不存在，则返回 `nil`（泛型树返回类型 `V` 的零值）。若需区分“键不存在”与“值为零值”，请使用 `Search` 或 `Contains`。
- 格式：

```go
Get(key any) (value any)
```

- 示例：

```go
func ExampleBTree_Get() {
	tree := gtree.NewBTree(3, gutil.ComparatorString)
	for i := 0; i < 6; i++ {
		tree.Set("key"+gconv.String(i), "val"+gconv.String(i))
	}

	fmt.Println(tree.Get("key1"))
	fmt.Println(tree.Get("key10"))

	// Output:
	// val1
	// <nil>
}
```

## `GetOrSet`

- 说明：`GetOrSet` 如 `key` 存在，则返回其对应 `value`；如 `key` 不存在，则写入 `key/value` 并返回该值。
- 格式：

```go
GetOrSet(key any, value any) any
```

- 示例：

```go
func ExampleBTree_GetOrSet() {
	tree := gtree.NewBTree(3, gutil.ComparatorString)
	for i := 0; i < 6; i++ {
		tree.Set("key"+gconv.String(i), "val"+gconv.String(i))
	}

	fmt.Println(tree.GetOrSet("key1", "newVal1"))
	fmt.Println(tree.GetOrSet("key6", "val6"))

	// Output:
	// val1
	// val6
}
```

## `GetOrSetFunc`

- 说明：`GetOrSetFunc` 如 `key` 存在，则返回其对应 `value`；如 `key` 不存在，则在无锁状态下执行回调函数 `f` 并将其返回值写入 `key`，然后返回该值。
- 格式：

```go
GetOrSetFunc(key any, f func() any) any
```

- 示例：

```go
func ExampleBTree_GetOrSetFunc() {
	tree := gtree.NewBTree(3, gutil.ComparatorString)
	for i := 0; i < 6; i++ {
		tree.Set("key"+gconv.String(i), "val"+gconv.String(i))
	}

	fmt.Println(tree.GetOrSetFunc("key1", func() any {
		return "newVal1"
	}))
	fmt.Println(tree.GetOrSetFunc("key6", func() any {
		return "val6"
	}))

	// Output:
	// val1
	// val6
}
```

## `GetOrSetFuncLock`

- 说明：`GetOrSetFuncLock` 如 `key` 存在，则返回其对应 `value`；如 `key` 不存在，则使用回调函数 `f` 的返回值设置键值，然后返回该值。
- 注意：`GetOrSetFuncLock` 与 `GetOrSetFunc` 的区别在于它在写锁保护下执行函数 `f`，可防止并发场景下重复计算（但回调函数 `f` 内不要再次操作同一棵树以免死锁）。
- 格式：

```go
GetOrSetFuncLock(key any, f func() any) any
```

- 示例：

```go
func ExampleBTree_GetOrSetFuncLock() {
	tree := gtree.NewBTree(3, gutil.ComparatorString)
	for i := 0; i < 6; i++ {
		tree.Set("key"+gconv.String(i), "val"+gconv.String(i))
	}

	fmt.Println(tree.GetOrSetFuncLock("key1", func() any {
		return "newVal1"
	}))
	fmt.Println(tree.GetOrSetFuncLock("key6", func() any {
		return "val6"
	}))

	// Output:
	// val1
	// val6
}
```

## `GetVar`

- 说明：`GetVar` 根据键名 `key` 查询并返回对应的键值，类型为 `*gvar.Var`。
- 注意：返回的 `*gvar.Var` 是非并发安全的。
- 格式：

```go
GetVar(key any) *gvar.Var
```

- 示例：

```go
func ExampleBTree_GetVar() {
	tree := gtree.NewBTree(3, gutil.ComparatorString)
	for i := 0; i < 6; i++ {
		tree.Set("key"+gconv.String(i), "val"+gconv.String(i))
	}

	fmt.Println(tree.GetVar("key1").String())

	// Output:
	// val1
}
```

## `GetVarOrSet`

- 说明：`GetVarOrSet` 将 `GetOrSet` 的结果包装为 `*gvar.Var` 返回。
- 注意：返回的 `*gvar.Var` 是非并发安全的。
- 格式：

```go
GetVarOrSet(key any, value any) *gvar.Var
```

- 示例：

```go
func ExampleBTree_GetVarOrSet() {
	tree := gtree.NewBTree(3, gutil.ComparatorString)
	for i := 0; i < 6; i++ {
		tree.Set("key"+gconv.String(i), "val"+gconv.String(i))
	}

	fmt.Println(tree.GetVarOrSet("key1", "newVal1"))
	fmt.Println(tree.GetVarOrSet("key6", "val6"))

	// Output:
	// val1
	// val6
}
```

## `GetVarOrSetFunc`

- 说明：`GetVarOrSetFunc` 将 `GetOrSetFunc` 的结果包装为 `*gvar.Var` 返回。
- 注意：返回的 `*gvar.Var` 是非并发安全的。
- 格式：

```go
GetVarOrSetFunc(key any, f func() any) *gvar.Var
```

- 示例：

```go
func ExampleBTree_GetVarOrSetFunc() {
	tree := gtree.NewBTree(3, gutil.ComparatorString)
	for i := 0; i < 6; i++ {
		tree.Set("key"+gconv.String(i), "val"+gconv.String(i))
	}

	fmt.Println(tree.GetVarOrSetFunc("key1", func() any {
		return "newVal1"
	}))
	fmt.Println(tree.GetVarOrSetFunc("key6", func() any {
		return "val6"
	}))

	// Output:
	// val1
	// val6
}
```

## `GetVarOrSetFuncLock`

- 说明：`GetVarOrSetFuncLock` 将 `GetOrSetFuncLock` 的结果包装为 `*gvar.Var` 返回。
- 注意：返回的 `*gvar.Var` 是非并发安全的。
- 格式：

```go
GetVarOrSetFuncLock(key any, f func() any) *gvar.Var
```

- 示例：

```go
func ExampleBTree_GetVarOrSetFuncLock() {
	tree := gtree.NewBTree(3, gutil.ComparatorString)
	for i := 0; i < 6; i++ {
		tree.Set("key"+gconv.String(i), "val"+gconv.String(i))
	}

	fmt.Println(tree.GetVarOrSetFuncLock("key1", func() any {
		return "newVal1"
	}))
	fmt.Println(tree.GetVarOrSetFuncLock("key6", func() any {
		return "val6"
	}))

	// Output:
	// val1
	// val6
}
```

## `SetIfNotExist`

- 说明：如果 `key` 不存在，则 `SetIfNotExist` 向树中设置键值对 `key/value` 并返回 `true`；如果 `key` 已存在，则返回 `false` 且忽略本次写入。
- 格式：

```go
SetIfNotExist(key any, value any) bool
```

- 示例：

```go
func ExampleBTree_SetIfNotExist() {
	tree := gtree.NewBTree(3, gutil.ComparatorString)
	for i := 0; i < 6; i++ {
		tree.Set("key"+gconv.String(i), "val"+gconv.String(i))
	}

	fmt.Println(tree.SetIfNotExist("key1", "newVal1"))
	fmt.Println(tree.SetIfNotExist("key6", "val6"))

	// Output:
	// false
	// true
}
```

## `SetIfNotExistFunc`

- 说明：如果 `key` 不存在，则 `SetIfNotExistFunc` 将回调函数 `f` 的返回值写入 `key` 并返回 `true`；如果 `key` 已存在，则返回 `false` 且忽略本次写入。
- 格式：

```go
SetIfNotExistFunc(key any, f func() any) bool
```

- 示例：

```go
func ExampleBTree_SetIfNotExistFunc() {
	tree := gtree.NewBTree(3, gutil.ComparatorString)
	for i := 0; i < 6; i++ {
		tree.Set("key"+gconv.String(i), "val"+gconv.String(i))
	}

	fmt.Println(tree.SetIfNotExistFunc("key1", func() any {
		return "newVal1"
	}))
	fmt.Println(tree.SetIfNotExistFunc("key6", func() any {
		return "val6"
	}))

	// Output:
	// false
	// true
}
```

## `SetIfNotExistFuncLock`

- 说明：如果 `key` 不存在，则 `SetIfNotExistFuncLock` 将回调函数 `f` 的返回值写入 `key` 并返回 `true`；如果 `key` 已存在，则返回 `false` 且忽略本次写入。
- 注意：`SetIfNotExistFuncLock` 与 `SetIfNotExistFunc` 的区别在于它在写锁保护下执行回调函数 `f`。
- 格式：

```go
SetIfNotExistFuncLock(key any, f func() any) bool
```

- 示例：

```go
func ExampleBTree_SetIfNotExistFuncLock() {
	tree := gtree.NewBTree(3, gutil.ComparatorString)
	for i := 0; i < 6; i++ {
		tree.Set("key"+gconv.String(i), "val"+gconv.String(i))
	}

	fmt.Println(tree.SetIfNotExistFuncLock("key1", func() any {
		return "newVal1"
	}))
	fmt.Println(tree.SetIfNotExistFuncLock("key6", func() any {
		return "val6"
	}))

	// Output:
	// false
	// true
}
```

## `Contains`

- 说明：`Contains` 检查 `key` 在 `tree` 中是否存在。存在返回 `true`，否则返回 `false`。
- 格式：

```go
Contains(key any) bool
```

- 示例：

```go
func ExampleBTree_Contains() {
	tree := gtree.NewBTree(3, gutil.ComparatorString)
	for i := 0; i < 6; i++ {
		tree.Set("key"+gconv.String(i), "val"+gconv.String(i))
	}

	fmt.Println(tree.Contains("key1"))
	fmt.Println(tree.Contains("key6"))

	// Output:
	// true
	// false
}
```

## `Remove`

- 说明：按给定的 `key` 从 `tree` 中删除节点，并返回被删除的 `value`（若不存在则返回 `nil` / 零值）。
- 格式：

```go
Remove(key any) (value any)
```

- 示例：

```go
func ExampleBTree_Remove() {
	tree := gtree.NewBTree(3, gutil.ComparatorString)
	for i := 0; i < 6; i++ {
		tree.Set("key"+gconv.String(i), "val"+gconv.String(i))
	}

	fmt.Println(tree.Remove("key1"))
	fmt.Println(tree.Remove("key6"))
	fmt.Println(tree.Map())

	// Output:
	// val1
	// <nil>
	// map[key0:val0 key2:val2 key3:val3 key4:val4 key5:val5]
}
```

## `Removes`

- 说明：`Removes` 按给定的 `keys` 切片批量删除 `tree` 中的节点。
- 格式：

```go
Removes(keys []any)
```

- 示例：

```go
func ExampleBTree_Removes() {
	tree := gtree.NewBTree(3, gutil.ComparatorString)
	for i := 0; i < 6; i++ {
		tree.Set("key"+gconv.String(i), "val"+gconv.String(i))
	}

	removeKeys := []any{"key1", "key6"}
	tree.Removes(removeKeys)

	fmt.Println(tree.Map())

	// Output:
	// map[key0:val0 key2:val2 key3:val3 key4:val4 key5:val5]
}
```

## `IsEmpty`

- 说明：`IsEmpty` 检查 `tree` 是否为空。为空返回 `true`，否则返回 `false`。
- 格式：

```go
IsEmpty() bool
```

- 示例：

```go
func ExampleBTree_IsEmpty() {
	tree := gtree.NewBTree(3, gutil.ComparatorString)

	fmt.Println(tree.IsEmpty())

	for i := 0; i < 6; i++ {
		tree.Set("key"+gconv.String(i), "val"+gconv.String(i))
	}

	fmt.Println(tree.IsEmpty())

	// Output:
	// true
	// false
}
```

## `Size`

- 说明：`Size` 返回 `tree` 中的节点数量。
- 格式：

```go
Size() int
```

- 示例：

```go
func ExampleBTree_Size() {
	tree := gtree.NewBTree(3, gutil.ComparatorString)

	fmt.Println(tree.Size())

	for i := 0; i < 6; i++ {
		tree.Set("key"+gconv.String(i), "val"+gconv.String(i))
	}

	fmt.Println(tree.Size())

	// Output:
	// 0
	// 6
}
```

## `Keys`

- 说明：`Keys` 按比较器定义的升序返回所有 `key`。
- 格式：

```go
Keys() []any
```

- 示例：

```go
func ExampleBTree_Keys() {
	tree := gtree.NewBTree(3, gutil.ComparatorString)
	for i := 6; i > 0; i-- {
		tree.Set("key"+gconv.String(i), "val"+gconv.String(i))
	}

	fmt.Println(tree.Keys())

	// Output:
	// [key1 key2 key3 key4 key5 key6]
}
```

## `Values`

- 说明：`Values` 按对应 `key` 的升序返回所有 `value`。
- 格式：

```go
Values() []any
```

- 示例：

```go
func ExampleBTree_Values() {
	tree := gtree.NewBTree(3, gutil.ComparatorString)
	for i := 6; i > 0; i-- {
		tree.Set("key"+gconv.String(i), "val"+gconv.String(i))
	}

	fmt.Println(tree.Values())

	// Output:
	// [val1 val2 val3 val4 val5 val6]
}
```

## `Map`

- 说明：`Map` 以标准 `map` 形式返回树中的所有键值对。
- 格式：

```go
Map() map[any]any
```

- 示例：

```go
func ExampleBTree_Map() {
	tree := gtree.NewBTree(3, gutil.ComparatorString)
	for i := 0; i < 6; i++ {
		tree.Set("key"+gconv.String(i), "val"+gconv.String(i))
	}

	fmt.Println(tree.Map())

	// Output:
	// map[key0:val0 key1:val1 key2:val2 key3:val3 key4:val4 key5:val5]
}
```

## `MapStrAny`

- 说明：`MapStrAny` 以 `map[string]any` 形式返回树中的所有键值对（键自动转换为 `string`）。
- 格式：

```go
MapStrAny() map[string]any
```

- 示例：

```go
func ExampleBTree_MapStrAny() {
	tree := gtree.NewBTree(3, gutil.ComparatorInt)
	for i := 0; i < 6; i++ {
		tree.Set(1000+i, "val"+gconv.String(i))
	}

	fmt.Println(tree.MapStrAny())

	// Output:
	// map[1000:val0 1001:val1 1002:val2 1003:val3 1004:val4 1005:val5]
}
```

## `Clear`

- 说明：`Clear` 清空 `tree` 中的全部节点数据。
- 格式：

```go
Clear()
```

- 示例：

```go
func ExampleBTree_Clear() {
	tree := gtree.NewBTree(3, gutil.ComparatorInt)
	for i := 0; i < 6; i++ {
		tree.Set(1000+i, "val"+gconv.String(i))
	}
	fmt.Println(tree.Size())

	tree.Clear()
	fmt.Println(tree.Size())

	// Output:
	// 6
	// 0
}
```

## `Replace`

- 说明：`Replace` 清空当前 `tree` 并使用 `data` 中的键值对重新填充。
- 格式：

```go
Replace(data map[any]any)
```

- 示例：

```go
func ExampleBTree_Replace() {
	tree := gtree.NewBTree(3, gutil.ComparatorString)
	for i := 0; i < 6; i++ {
		tree.Set("key"+gconv.String(i), "val"+gconv.String(i))
	}

	fmt.Println(tree.Map())

	data := map[any]any{
		"newKey0": "newVal0",
		"newKey1": "newVal1",
		"newKey2": "newVal2",
	}

	tree.Replace(data)

	fmt.Println(tree.Map())

	// Output:
	// map[key0:val0 key1:val1 key2:val2 key3:val3 key4:val4 key5:val5]
	// map[newKey0:newVal0 newKey1:newVal1 newKey2:newVal2]
}
```

## `Height`

- 说明：`Height` 返回 `BTree` / `BKVTree` 的高度（仅 B 树提供）。
- 格式：

```go
Height() int
```

- 示例：

```go
func ExampleBTree_Height() {
	tree := gtree.NewBTree(3, gutil.ComparatorInt)
	for i := 0; i < 100; i++ {
		tree.Set(i, i)
	}
	fmt.Println(tree.Height())

	// Output:
	// 6
}
```

## `Left`

- 说明：`Left` 返回最左边（最小键）的节点（`BTree` 为 `*BTreeEntry`，`RedBlackTree` 为 `*RedBlackTreeNode`，`AVLTree` 为 `*AVLTreeNode`），如果树为空则返回 `nil`（只读查看，不删除节点）。
- 格式：

```go
Left() *BTreeEntry
```

- 示例：

```go
func ExampleBTree_Left() {
	tree := gtree.NewBTree(3, gutil.ComparatorInt)
	for i := 1; i < 100; i++ {
		tree.Set(i, i)
	}
	fmt.Println(tree.Left().Key, tree.Left().Value)

	emptyTree := gtree.NewBTree(3, gutil.ComparatorInt)
	fmt.Println(emptyTree.Left())

	// Output:
	// 1 1
	// <nil>
}
```

## `Right`

- 说明：`Right` 返回最右边（最大键）的节点（`BTree` 为 `*BTreeEntry`，`RedBlackTree` 为 `*RedBlackTreeNode`，`AVLTree` 为 `*AVLTreeNode`），如果树为空则返回 `nil`（只读查看，不删除节点）。
- 格式：

```go
Right() *BTreeEntry
```

- 示例：

```go
func ExampleBTree_Right() {
	tree := gtree.NewBTree(3, gutil.ComparatorInt)
	for i := 1; i < 100; i++ {
		tree.Set(i, i)
	}
	fmt.Println(tree.Right().Key, tree.Right().Value)

	emptyTree := gtree.NewBTree(3, gutil.ComparatorInt)
	fmt.Println(emptyTree.Right())

	// Output:
	// 99 99
	// <nil>
}
```

## `String`

- 说明：`String` 返回 `tree` 的文本树形表示（用于调试）。
- 格式：

```go
String() string
```

- 示例：

```go
func ExampleBTree_String() {
	tree := gtree.NewBTree(3, gutil.ComparatorString)
	for i := 0; i < 6; i++ {
		tree.Set("key"+gconv.String(i), "val"+gconv.String(i))
	}

	fmt.Println(tree.String())

	// Output:
	// key0
	// key1
	//     key2
	// key3
	//     key4
	//     key5
}
```

## `Search`

- 说明：`Search` 使用参数 `key` 搜索 `tree`。如果找到 `key`，返回对应的键值且 `found` 为 `true`，否则返回零值及 `false`。
- 格式：

```go
Search(key any) (value any, found bool)
```

- 示例：

```go
func ExampleBTree_Search() {
	tree := gtree.NewBTree(3, gutil.ComparatorString)
	for i := 0; i < 6; i++ {
		tree.Set("key"+gconv.String(i), "val"+gconv.String(i))
	}

	fmt.Println(tree.Search("key0"))
	fmt.Println(tree.Search("key6"))

	// Output:
	// val0 true
	// <nil> false
}
```

## `Print`

- 说明：`Print` 将 `tree` 的结构打印到标准输出。
- 格式：

```go
Print()
```

- 示例：

```go
func ExampleBTree_Print() {
	tree := gtree.NewBTree(3, gutil.ComparatorString)
	for i := 0; i < 6; i++ {
		tree.Set("key"+gconv.String(i), "val"+gconv.String(i))
	}

	tree.Print()

	// Output:
	// key0
	// key1
	//     key2
	// key3
	//     key4
	//     key5
}
```

## `Iterator`

- 说明：`Iterator` 等同于 `IteratorAsc`，按升序只读迭代 `tree`。回调返回 `true` 继续迭代，返回 `false` 立即停止。
- 格式：

```go
Iterator(f func(key, value any) bool)
```

- 示例：

```go
func ExampleBTree_Iterator() {
	tree := gtree.NewBTree(3, gutil.ComparatorInt)
	for i := 0; i < 10; i++ {
		tree.Set(i, 10-i)
	}

	var totalKey, totalValue int
	tree.Iterator(func(key, value any) bool {
		totalKey += key.(int)
		totalValue += value.(int)

		return totalValue < 20
	})

	fmt.Println("totalKey:", totalKey)
	fmt.Println("totalValue:", totalValue)

	// Output:
	// totalKey: 3
	// totalValue: 27
}
```

## `IteratorFrom`

- 说明：`IteratorFrom` 等同于 `IteratorAscFrom`。
- 格式：

```go
IteratorFrom(key any, match bool, f func(key, value any) bool)
```

- 示例：

```go
func ExampleBTree_IteratorFrom() {
	m := make(map[any]any)
	for i := 1; i <= 5; i++ {
		m[i] = i * 10
	}
	tree := gtree.NewBTreeFrom(3, gutil.ComparatorInt, m)

	tree.IteratorFrom(1, true, func(key, value any) bool {
		fmt.Println("key:", key, ", value:", value)
		return true
	})

	// Output:
	// key: 1 , value: 10
	// key: 2 , value: 20
	// key: 3 , value: 30
	// key: 4 , value: 40
	// key: 5 , value: 50
}
```

## `IteratorAsc`

- 说明：`IteratorAsc` 使用自定义回调函数 `f` 以只读方式按升序迭代 `tree`。如果 `f` 返回 `true` 则继续迭代，返回 `false` 则停止。
- 格式：

```go
IteratorAsc(f func(key, value any) bool)
```

- 示例：

```go
func ExampleBTree_IteratorAsc() {
	tree := gtree.NewBTree(3, gutil.ComparatorInt)
	for i := 0; i < 10; i++ {
		tree.Set(i, 10-i)
	}

	tree.IteratorAsc(func(key, value any) bool {
		fmt.Println("key:", key, ", value:", value)
		return true
	})

	// Output:
	// key: 0 , value: 10
	// key: 1 , value: 9
	// key: 2 , value: 8
	// key: 3 , value: 7
	// key: 4 , value: 6
	// key: 5 , value: 5
	// key: 6 , value: 4
	// key: 7 , value: 3
	// key: 8 , value: 2
	// key: 9 , value: 1
}
```

## `IteratorAscFrom`

- 说明：`IteratorAscFrom` 使用自定义回调函数 `f` 以只读方式按升序迭代 `tree`。
  - 参数 `key` 指定起始位置；当 `match` 为 `true` 时，仅当 `key` 在树中完全匹配时才开始迭代；当 `match` 为 `false` 时，要求 `key` 为 `int` 索引下标（在升序 `Keys()` 中的下标位置）并从该下标开始迭代。
  - 如果 `f` 返回 `true` 则继续迭代，返回 `false` 则立即停止。
- 格式：

```go
IteratorAscFrom(key any, match bool, f func(key, value any) bool)
```

:::note 版本修复提示（`v2.10.5+`）
在 `v2.10.5` 及以上版本（`#4966`），全部三种树（`RedBlack*`、`AVL*`、`B*`）的 `IteratorFrom` / `IteratorAscFrom` / `IteratorDescFrom` 均已改用内部无锁 `doGet` 读取值并正确响应 `f` 返回 `false` 的提前终止信号，彻底修复了并发安全模式下的锁重入死锁与忽略停止条件的问题。
:::

- 示例：

```go
func ExampleBTree_IteratorAscFrom_Normal() {
	m := make(map[any]any)
	for i := 1; i <= 5; i++ {
		m[i] = i * 10
	}
	tree := gtree.NewBTreeFrom(3, gutil.ComparatorInt, m, true)

	// 从 key=2 开始升序遍历，访问到 key=4 后返回 false 立即停止
	tree.IteratorAscFrom(2, true, func(key, value any) bool {
		fmt.Println("key:", key, ", value:", value)
		return key.(int) < 4
	})

	// Output:
	// key: 2 , value: 20
	// key: 3 , value: 30
	// key: 4 , value: 40
}
```

```go
func ExampleBTree_IteratorAscFrom_NoExistKey() {
	m := make(map[any]any)
	for i := 1; i <= 5; i++ {
		m[i] = i * 10
	}
	tree := gtree.NewBTreeFrom(3, gutil.ComparatorInt, m)

	tree.IteratorAscFrom(0, true, func(key, value any) bool {
		fmt.Println("key:", key, ", value:", value)
		return true
	})

	// Output:
}
```

```go
func ExampleBTree_IteratorAscFrom_NoExistKeyAndMatchFalse() {
	m := make(map[any]any)
	for i := 1; i <= 5; i++ {
		m[i] = i * 10
	}
	tree := gtree.NewBTreeFrom(3, gutil.ComparatorInt, m)

	// match=false 时按升序键切片下标 0 开始遍历
	tree.IteratorAscFrom(0, false, func(key, value any) bool {
		fmt.Println("key:", key, ", value:", value)
		return true
	})

	// Output:
	// key: 1 , value: 10
	// key: 2 , value: 20
	// key: 3 , value: 30
	// key: 4 , value: 40
	// key: 5 , value: 50
}
```

## `IteratorDesc`

- 说明：`IteratorDesc` 使用自定义回调函数 `f` 以只读方式按降序迭代 `tree`。如果 `f` 返回 `true` 则继续迭代，返回 `false` 则停止。
- 格式：

```go
IteratorDesc(f func(key, value any) bool)
```

- 示例：

```go
func ExampleBTree_IteratorDesc() {
	tree := gtree.NewBTree(3, gutil.ComparatorInt)
	for i := 0; i < 10; i++ {
		tree.Set(i, 10-i)
	}

	tree.IteratorDesc(func(key, value any) bool {
		fmt.Println("key:", key, ", value:", value)
		return true
	})

	// Output:
	// key: 9 , value: 1
	// key: 8 , value: 2
	// key: 7 , value: 3
	// key: 6 , value: 4
	// key: 5 , value: 5
	// key: 4 , value: 6
	// key: 3 , value: 7
	// key: 2 , value: 8
	// key: 1 , value: 9
	// key: 0 , value: 10
}
```

## `IteratorDescFrom`

- 说明：`IteratorDescFrom` 使用自定义回调函数 `f` 以只读方式按降序迭代 `tree`。参数 `key` 与 `match` 语义同 `IteratorAscFrom`；如果 `f` 返回 `true` 则继续迭代，返回 `false` 则立即停止（`v2.10.5+` 已修复并发安全模式下的死锁与停止判断问题）。
- 格式：

```go
IteratorDescFrom(key any, match bool, f func(key, value any) bool)
```

- 示例：

```go
func ExampleBTree_IteratorDescFrom() {
	m := make(map[any]any)
	for i := 1; i <= 5; i++ {
		m[i] = i * 10
	}
	tree := gtree.NewBTreeFrom(3, gutil.ComparatorInt, m, true)

	tree.IteratorDescFrom(5, true, func(key, value any) bool {
		fmt.Println("key:", key, ", value:", value)
		return key.(int) > 3
	})

	// Output:
	// key: 5 , value: 50
	// key: 4 , value: 40
	// key: 3 , value: 30
}
```

## `MarshalJSON`

- 说明：`MarshalJSON` 实现标准库 `json.Marshaler` 接口，支持通过 `json.Marshal` 序列化为 JSON 对象。
- 格式：

```go
MarshalJSON() ([]byte, error)
```

- 示例：

```go
func ExampleBTree_MarshalJSON() {
	tree := gtree.NewBTree(3, gutil.ComparatorString)
	for i := 0; i < 6; i++ {
		tree.Set("key"+gconv.String(i), "val"+gconv.String(i))
	}

	bytes, err := json.Marshal(tree)
	if err == nil {
		fmt.Println(gconv.String(bytes))
	}

	// Output:
	// {"key0":"val0","key1":"val1","key2":"val2","key3":"val3","key4":"val4","key5":"val5"}
}
```

---

## 红黑树与 AVL 树特有方法

除上述通用方法外，`RedBlackTree`/`RedBlackKVTree` 与 `AVLTree`/`AVLKVTree` 还提供以下扩展方法：

### `PopLeft`（`RedBlackTree` / `RedBlackKVTree`，`v2.10.3+`）

- 说明：在写锁保护下**原子地**移除并返回红黑树中最小键对应的节点；若树为空则返回 `nil`。复杂度 `O(log N)`，避免了先 `Left()` 再 `Remove()` 两步操作之间的并发竞态窗口。
- 格式：

```go
// RedBlackKVTree[K comparable, V any]
PopLeft() *RedBlackKVTreeNode[K, V]

// RedBlackTree
PopLeft() *RedBlackTreeNode
```

- 示例：

```go
func ExampleRedBlackKVTree_PopLeft() {
	tree := gtree.NewRedBlackKVTree[int, string](gutil.ComparatorT[int], true)
	tree.Set(3, "c")
	tree.Set(1, "a")
	tree.Set(2, "b")

	node := tree.PopLeft()
	fmt.Println(node.Key, node.Value)
	fmt.Println(tree.Keys())

	// Output:
	// 1 a
	// [2 3]
}
```

### `PopRight`（`RedBlackTree` / `RedBlackKVTree`，`v2.10.3+`）

- 说明：在写锁保护下**原子地**移除并返回红黑树中最大键对应的节点；若树为空则返回 `nil`。复杂度 `O(log N)`。
- 格式：

```go
// RedBlackKVTree[K comparable, V any]
PopRight() *RedBlackKVTreeNode[K, V]

// RedBlackTree
PopRight() *RedBlackTreeNode
```

- 示例：

```go
func ExampleRedBlackKVTree_PopRight() {
	tree := gtree.NewRedBlackKVTree[int, string](gutil.ComparatorT[int], true)
	tree.Set(3, "c")
	tree.Set(1, "a")
	tree.Set(2, "b")

	node := tree.PopRight()
	fmt.Println(node.Key, node.Value)
	fmt.Println(tree.Keys())

	// Output:
	// 3 c
	// [1 2]
}
```

### `Floor`（`RedBlackTree` / `RedBlackKVTree` / `AVLTree` / `AVLKVTree`）

- 说明：查找**小于或等于**指定 `key` 的最大节点（下界节点）。找到时返回对应节点指针和 `true`；若树为空或所有节点键均大于 `key`，则返回 `(nil, false)`。
- 格式：

```go
// RedBlackKVTree[K comparable, V any]
Floor(key K) (floor *RedBlackKVTreeNode[K, V], found bool)

// AVLKVTree[K comparable, V any]
Floor(key K) (floor *AVLKVTreeNode[K, V], found bool)
```

- 示例：

```go
func ExampleRedBlackKVTree_Floor() {
	tree := gtree.NewRedBlackKVTree[int, int](gutil.ComparatorT[int])
	for _, k := range []int{10, 20, 30} {
		tree.Set(k, k*10)
	}
	if node, found := tree.Floor(25); found {
		fmt.Println("Floor 25:", node.Key, node.Value)
	}
	if _, found := tree.Floor(5); !found {
		fmt.Println("Floor 5: not found")
	}

	// Output:
	// Floor 25: 20 200
	// Floor 5: not found
}
```

### `Ceiling`（`RedBlackTree` / `RedBlackKVTree` / `AVLTree` / `AVLKVTree`）

- 说明：查找**大于或等于**指定 `key` 的最小节点（上界节点）。找到时返回对应节点指针和 `true`；若树为空或所有节点键均小于 `key`，则返回 `(nil, false)`。
- 格式：

```go
// RedBlackKVTree[K comparable, V any]
Ceiling(key K) (ceiling *RedBlackKVTreeNode[K, V], found bool)

// AVLKVTree[K comparable, V any]
Ceiling(key K) (ceiling *AVLKVTreeNode[K, V], found bool)
```

- 示例：

```go
func ExampleRedBlackKVTree_Ceiling() {
	tree := gtree.NewRedBlackKVTree[int, int](gutil.ComparatorT[int])
	for _, k := range []int{10, 20, 30} {
		tree.Set(k, k*10)
	}
	if node, found := tree.Ceiling(25); found {
		fmt.Println("Ceiling 25:", node.Key, node.Value)
	}
	if _, found := tree.Ceiling(35); !found {
		fmt.Println("Ceiling 35: not found")
	}

	// Output:
	// Ceiling 25: 30 300
	// Ceiling 35: not found
}
```

### `Flip`（`RedBlackTree` / `RedBlackKVTree` / `AVLTree` / `AVLKVTree`）

- 说明：将树中的所有键值对反转为值键对（`key -> value` 变为 `value -> key`）。可选参数 `comparator` 用于指定反转后新键的比较器；使用泛型树时要求值与键可相互转换（通常 `K` 与 `V` 类型一致）。
- 格式：

```go
// RedBlackKVTree[K comparable, V any] / AVLKVTree[K comparable, V any]
Flip(comparator ...func(v1, v2 K) int)

// RedBlackTree / AVLTree
Flip(comparator ...func(v1, v2 any) int)
```

- 示例：

```go
func ExampleRedBlackKVTree_Flip() {
	tree := gtree.NewRedBlackKVTree[int, int](gutil.ComparatorT[int])
	for i := 1; i <= 3; i++ {
		tree.Set(i, i*10)
	}
	tree.Flip()
	fmt.Println(tree.Map())

	// Output:
	// map[10:1 20:2 30:3]
}
```

### `SetComparator`（`RedBlackTree` / `RedBlackKVTree`）

- 说明：设置或更换红黑树的比较器；若红黑树尚未初始化，会使用该比较器初始化底层树；若已有数据，会按新比较器重排（仅红黑树提供）。
- 格式：

```go
// RedBlackKVTree[K comparable, V any]
SetComparator(comparator func(a, b K) int)

// RedBlackTree
SetComparator(comparator func(a, b any) int)
```

- 示例：

```go
func ExampleRedBlackTree_SetComparator() {
	var tree gtree.RedBlackTree
	tree.SetComparator(gutil.ComparatorString)
	tree.Set("k2", "v2")
	tree.Set("k1", "v1")
	fmt.Println(tree.Keys())

	// Output:
	// [k1 k2]
}
```

### `UnmarshalJSON`（`RedBlackTree` / `RedBlackKVTree`）

- 说明：实现标准库 `json.Unmarshaler` 接口，支持将 JSON 对象反序列化到红黑树中。若接收者尚未设置比较器，默认使用 `gutil.ComparatorTStr` 初始化。
- 格式：

```go
UnmarshalJSON(b []byte) (err error)
```

- 示例：

```go
func ExampleRedBlackKVTree_UnmarshalJSON() {
	tree := gtree.NewRedBlackKVTree[string, string](gutil.ComparatorT[string])
	_ = json.Unmarshal([]byte(`{"k1":"v1","k2":"v2"}`), tree)
	fmt.Println(tree.Map())

	// Output:
	// map[k1:v1 k2:v2]
}
```

### `UnmarshalValue`（`RedBlackTree` / `RedBlackKVTree`）

- 说明：实现 `gconv` 反序列化接口，可将结构体、Map 或 JSON 数据转换并写入红黑树（未初始化比较器时默认使用 `gutil.ComparatorTStr`）。
- 格式：

```go
UnmarshalValue(value any) (err error)
```

- 示例：

```go
func ExampleRedBlackTree_UnmarshalValue() {
	tree := gtree.NewRedBlackTree(gutil.ComparatorString)
	type User struct {
		Uid  int
		Name string
	}
	if err := gconv.Scan(User{Uid: 1, Name: "john"}, tree); err == nil {
		fmt.Println(tree.Map())
	}

	// Output:
	// map[Name:john Uid:1]
}
```

---

## 泛型树构造器、节点类型与 `NilChecker`（`v2.10+`）

### 泛型树与节点类型定义

```go
// 红黑树
type RedBlackKVTree[K comparable, V any] struct { ... }
type RedBlackKVTreeNode[K comparable, V any] struct {
	Key   K
	Value V
}

// AVL 树
type AVLKVTree[K comparable, V any] struct { ... }
type AVLKVTreeNode[K comparable, V any] struct {
	Key   K
	Value V
}

// B 树
type BKVTree[K comparable, V any] struct { ... }
type BKVTreeEntry[K comparable, V any] struct {
	Key   K
	Value V
}
```

### 泛型构造器与初始化函数

```go
// 1. RedBlackKVTree 构造器与就地初始化函数
func NewRedBlackKVTree[K comparable, V any](comparator func(v1, v2 K) int, safe ...bool) *RedBlackKVTree[K, V]
func NewRedBlackKVTreeFrom[K comparable, V any](comparator func(v1, v2 K) int, data map[K]V, safe ...bool) *RedBlackKVTree[K, V]
func NewRedBlackKVTreeWithChecker[K comparable, V any](comparator func(v1, v2 K) int, checker NilChecker[V], safe ...bool) *RedBlackKVTree[K, V]
func NewRedBlackKVTreeWithCheckerFrom[K comparable, V any](comparator func(v1, v2 K) int, data map[K]V, checker NilChecker[V], safe ...bool) *RedBlackKVTree[K, V]
func RedBlackKVTreeInit[K comparable, V any](tree *RedBlackKVTree[K, V], comparator func(v1, v2 K) int, safe ...bool)
func RedBlackKVTreeInitFrom[K comparable, V any](tree *RedBlackKVTree[K, V], comparator func(v1, v2 K) int, data map[K]V, safe ...bool)

// 2. AVLKVTree 构造器
func NewAVLKVTree[K comparable, V any](comparator func(v1, v2 K) int, safe ...bool) *AVLKVTree[K, V]
func NewAVLKVTreeFrom[K comparable, V any](comparator func(v1, v2 K) int, data map[K]V, safe ...bool) *AVLKVTree[K, V]
func NewAVLKVTreeWithChecker[K comparable, V any](comparator func(v1, v2 K) int, checker NilChecker[V], safe ...bool) *AVLKVTree[K, V]
func NewAVLKVTreeWithCheckerFrom[K comparable, V any](comparator func(v1, v2 K) int, data map[K]V, checker NilChecker[V], safe ...bool) *AVLKVTree[K, V]

// 3. BKVTree 构造器（阶数 m 必须 >= 3）
func NewBKVTree[K comparable, V any](m int, comparator func(v1, v2 K) int, safe ...bool) *BKVTree[K, V]
func NewBKVTreeFrom[K comparable, V any](m int, comparator func(v1, v2 K) int, data map[K]V, safe ...bool) *BKVTree[K, V]
func NewBKVTreeWithChecker[K comparable, V any](m int, comparator func(v1, v2 K) int, checker NilChecker[V], safe ...bool) *BKVTree[K, V]
func NewBKVTreeWithCheckerFrom[K comparable, V any](m int, comparator func(v1, v2 K) int, data map[K]V, checker NilChecker[V], safe ...bool) *BKVTree[K, V]
```

### `NilChecker` 与 `SetNilChecker`

- 类型定义与方法签名：

```go
type NilChecker[V any] func(V) bool

// RedBlackKVTree / AVLKVTree / BKVTree 均提供：
func (tree *RedBlackKVTree[K, V]) SetNilChecker(nilChecker NilChecker[V])
func (tree *AVLKVTree[K, V]) SetNilChecker(nilChecker NilChecker[V])
func (tree *BKVTree[K, V]) SetNilChecker(nilChecker NilChecker[V])
```

- 说明：
  - 未配置 `NilChecker`（或调用 `SetNilChecker(nil)` 清除）时，默认回退至 `empty.IsNil` 自动识别 `typed nil`；提供强类型 `NilChecker` 可消除反射开销并支持自定义业务无效值过滤。
  - 在 `gtree` 的全部泛型树中，`New*WithCheckerFrom`、`Set`、`Sets`、`Replace`、`GetOrSet*`、`SetIfNotExist*` 等写入路径均经由内部 `doSet` 触发空值检查，判定为空的值会被静默忽略而不写入树中。
  - 详细触发边界与跨容器对比见：[泛型容器-NilChecker与typed nil](https://goframe.org/docs/components/container-generic-nil-checker)。
