---
title: "Tree - Methods"
url: "https://goframe.org/en/docs/components/container-gtree-funcs"
markdown_url: "https://goframe.org/en/docs/components/container-gtree-funcs.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Components"
category: "Components / Data Structures / 树形类型-gtree"
published: "2024-11-24"
updated: "2026-12-18"
description: "Comprehensive method reference for GoFrame's gtree package, covering BTree, RedBlackTree, AVLTree, and v2.10+ generic trees RedBlackKVTree, AVLKVTree, and BKVTree with NilChecker/SetNilChecker. Includes common key-value operations, v2.10.3 atomic PopLeft/PopRight on red-black trees, RedBlack/AVL-specific Floor/Ceiling/Flip/SetComparator/UnmarshalJSON/UnmarshalValue, and v2.10.5 deadlock/stop fixes in Iterator*From."
keywords: ["GoFrame", "GoFrame Framework", "gtree", "tree structure", "BTree", "RedBlackTree", "AVLTree", "RedBlackKVTree", "AVLKVTree", "BKVTree", "NilChecker", "SetNilChecker", "PopLeft", "PopRight", "Floor", "Ceiling", "Flip", "SetComparator"]
---

# Tree - Methods

:::tip
Common methods shared across all tree containers (`BTree`, `RedBlackTree`, `AVLTree`) are illustrated below using `BTree`, followed by **Red-Black / AVL Tree-specific methods** (including `PopLeft` / `PopRight` added in `v2.10.3`) and **`v2.10+` generic tree constructors, node types, and `NilChecker` APIs**. For the complete API reference, see: [https://pkg.go.dev/github.com/gogf/gf/v2/container/gtree](https://pkg.go.dev/github.com/gogf/gf/v2/container/gtree)
:::

## `NewBTree`

- Description: `NewBTree` creates a `BTree` using `m` (maximum number of children / order) and a custom comparator. The optional `safe` parameter enables concurrency safety (`false` by default).
- Note: `m` must be `>= 3`, otherwise it panics.
- Format:

```go
NewBTree(m int, comparator func(v1, v2 any) int, safe ...bool) *BTree
```

- Example:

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

- Description: `NewBTreeFrom` creates a `BTree` using order `m`, a custom comparator, and initial key-value pairs `data` of type `map[any]any`. The optional `safe` parameter controls concurrency safety (`false` by default).
- Note: `m` must be `>= 3`, otherwise it panics.
- Format:

```go
NewBTreeFrom(m int, comparator func(v1, v2 any) int, data map[any]any, safe ...bool) *BTree
```

- Example:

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

- Description: `Clone` returns a new tree containing a copy of all key-value pairs in the current tree (preserving the comparator and concurrency-safety setting; note that cloning a generic tree does not copy any custom `NilChecker`).
- Format:

```go
Clone() *BTree
```

- Example:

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

- Description: `Set` inserts or updates `key/value` in the tree (if `value` is `nil` or deemed empty by `NilChecker`, the write is silently ignored).
- Format:

```go
Set(key any, value any)
```

- Example:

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

- Description: `Sets` batch-inserts `key/value` pairs into the tree.
- Format:

```go
Sets(data map[any]any)
```

- Example:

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

- Description: `Get` returns the `value` associated with `key`, or `nil` (the zero value of `V` for generic trees) if `key` is not found. To distinguish a missing key from a zero value, use `Search` or `Contains`.
- Format:

```go
Get(key any) (value any)
```

- Example:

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

- Description: `GetOrSet` returns the existing `value` for `key`, or inserts `key/value` and returns `value` if `key` does not exist.
- Format:

```go
GetOrSet(key any, value any) any
```

- Example:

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

- Description: `GetOrSetFunc` returns the existing `value` for `key`, or invokes callback `f` outside the write lock, stores its return value under `key`, and returns it.
- Format:

```go
GetOrSetFunc(key any, f func() any) any
```

- Example:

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

- Description: `GetOrSetFuncLock` returns the existing `value` for `key`, or computes and stores the return value of callback `f` if `key` does not exist, then returns it.
- Note: Unlike `GetOrSetFunc`, `GetOrSetFuncLock` executes `f` while holding the write lock to avoid redundant concurrent computation (do not call methods on the same tree inside `f` to avoid deadlocks).
- Format:

```go
GetOrSetFuncLock(key any, f func() any) any
```

- Example:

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

- Description: `GetVar` looks up `key` and wraps the associated value in `*gvar.Var`.
- Note: The returned `*gvar.Var` is not concurrent-safe.
- Format:

```go
GetVar(key any) *gvar.Var
```

- Example:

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

- Description: `GetVarOrSet` returns the result of `GetOrSet` wrapped in `*gvar.Var`.
- Note: The returned `*gvar.Var` is not concurrent-safe.
- Format:

```go
GetVarOrSet(key any, value any) *gvar.Var
```

- Example:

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

- Description: `GetVarOrSetFunc` returns the result of `GetOrSetFunc` wrapped in `*gvar.Var`.
- Note: The returned `*gvar.Var` is not concurrent-safe.
- Format:

```go
GetVarOrSetFunc(key any, f func() any) *gvar.Var
```

- Example:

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

- Description: `GetVarOrSetFuncLock` returns the result of `GetOrSetFuncLock` wrapped in `*gvar.Var`.
- Note: The returned `*gvar.Var` is not concurrent-safe.
- Format:

```go
GetVarOrSetFuncLock(key any, f func() any) *gvar.Var
```

- Example:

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

- Description: If `key` does not exist, `SetIfNotExist` inserts `key/value` and returns `true`; otherwise returns `false` and ignores the write.
- Format:

```go
SetIfNotExist(key any, value any) bool
```

- Example:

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

- Description: If `key` does not exist, `SetIfNotExistFunc` stores the return value of callback `f` under `key` and returns `true`; otherwise returns `false` and ignores the write.
- Format:

```go
SetIfNotExistFunc(key any, f func() any) bool
```

- Example:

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

- Description: If `key` does not exist, `SetIfNotExistFuncLock` stores the return value of callback `f` under `key` and returns `true`; otherwise returns `false` and ignores the write.
- Note: Unlike `SetIfNotExistFunc`, `SetIfNotExistFuncLock` executes callback `f` while holding the write lock.
- Format:

```go
SetIfNotExistFuncLock(key any, f func() any) bool
```

- Example:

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

- Description: `Contains` checks whether `key` exists in the tree. Returns `true` if present, `false` otherwise.
- Format:

```go
Contains(key any) bool
```

- Example:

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

- Description: Remove the node for `key` from the tree and return its associated `value` (or `nil` / zero value if not found).
- Format:

```go
Remove(key any) (value any)
```

- Example:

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

- Description: `Removes` batch-deletes nodes matching the given `keys` slice from the tree.
- Format:

```go
Removes(keys []any)
```

- Example:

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

- Description: `IsEmpty` checks whether the tree is empty. Returns `true` if empty, `false` otherwise.
- Format:

```go
IsEmpty() bool
```

- Example:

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

- Description: `Size` returns the number of nodes in the tree.
- Format:

```go
Size() int
```

- Example:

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

- Description: `Keys` returns all keys in ascending order as defined by the comparator.
- Format:

```go
Keys() []any
```

- Example:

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

- Description: `Values` returns all values ordered by their keys in ascending order.
- Format:

```go
Values() []any
```

- Example:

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

- Description: `Map` returns all key-value pairs in the tree as a Go `map`.
- Format:

```go
Map() map[any]any
```

- Example:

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

- Description: `MapStrAny` returns all key-value pairs as `map[string]any` (converting keys to `string`).
- Format:

```go
MapStrAny() map[string]any
```

- Example:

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

- Description: `Clear` removes all nodes from the tree.
- Format:

```go
Clear()
```

- Example:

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

- Description: `Replace` clears the tree and populates it with the key-value pairs in `data`.
- Format:

```go
Replace(data map[any]any)
```

- Example:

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

- Description: `Height` returns the height of `BTree` / `BKVTree` (available on B-Trees only).
- Format:

```go
Height() int
```

- Example:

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

- Description: `Left` returns the leftmost (minimum-key) node (`*BTreeEntry` for `BTree`, `*RedBlackTreeNode` for `RedBlackTree`, `*AVLTreeNode` for `AVLTree`), or `nil` if the tree is empty (read-only peek; does not remove the node).
- Format:

```go
Left() *BTreeEntry
```

- Example:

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

- Description: `Right` returns the rightmost (maximum-key) node (`*BTreeEntry` for `BTree`, `*RedBlackTreeNode` for `RedBlackTree`, `*AVLTreeNode` for `AVLTree`), or `nil` if the tree is empty (read-only peek; does not remove the node).
- Format:

```go
Right() *BTreeEntry
```

- Example:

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

- Description: `String` returns a formatted string representation of the tree structure (useful for debugging).
- Format:

```go
String() string
```

- Example:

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

- Description: `Search` looks up `key` in the tree. If found, returns its value and `found = true`; otherwise returns the zero value and `false`.
- Format:

```go
Search(key any) (value any, found bool)
```

- Example:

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

- Description: `Print` writes the formatted tree structure to standard output.
- Format:

```go
Print()
```

- Example:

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

- Description: `Iterator` is an alias for `IteratorAsc`, iterating read-only in ascending key order. Returning `true` continues iteration; returning `false` stops immediately.
- Format:

```go
Iterator(f func(key, value any) bool)
```

- Example:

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

- Description: `IteratorFrom` is an alias for `IteratorAscFrom`.
- Format:

```go
IteratorFrom(key any, match bool, f func(key, value any) bool)
```

- Example:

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

- Description: `IteratorAsc` iterates over the tree read-only in ascending key order using callback `f`. Returning `true` continues iteration; returning `false` stops immediately.
- Format:

```go
IteratorAsc(f func(key, value any) bool)
```

- Example:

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

- Description: `IteratorAscFrom` iterates over the tree read-only in ascending order starting from `key`.
  - When `match` is `true`, iteration starts only if `key` matches an existing key exactly. When `match` is `false`, `key` is treated as an `int` slice index into the sorted `Keys()` slice.
  - Returning `true` from `f` continues iteration; returning `false` stops immediately.
- Format:

```go
IteratorAscFrom(key any, match bool, f func(key, value any) bool)
```

:::note Version Fix (`v2.10.5+`)
As of `v2.10.5` (`#4966`), `IteratorFrom`, `IteratorAscFrom`, and `IteratorDescFrom` across all three tree types (`RedBlack*`, `AVL*`, `B*`) read values using the unlocked internal `doGet` and properly honor `false` returns from `f`, fixing both concurrent-safe lock-reentry deadlocks and ignored early-stop signals.
:::

- Example:

```go
func ExampleBTree_IteratorAscFrom_Normal() {
	m := make(map[any]any)
	for i := 1; i <= 5; i++ {
		m[i] = i * 10
	}
	tree := gtree.NewBTreeFrom(3, gutil.ComparatorInt, m, true)

	// Start at key=2 and stop immediately after visiting key=4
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

	// With match=false, start at index 0 of the ascending keys slice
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

- Description: `IteratorDesc` iterates over the tree read-only in descending key order using callback `f`. Returning `true` continues iteration; returning `false` stops immediately.
- Format:

```go
IteratorDesc(f func(key, value any) bool)
```

- Example:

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

- Description: `IteratorDescFrom` iterates over the tree read-only in descending order starting from `key`. The semantics of `key` and `match` match `IteratorAscFrom`; returning `false` from `f` stops iteration immediately (deadlock and early-stop fixes landed in `v2.10.5+`).
- Format:

```go
IteratorDescFrom(key any, match bool, f func(key, value any) bool)
```

- Example:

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

- Description: `MarshalJSON` implements the standard library `json.Marshaler` interface so the tree serializes directly as a JSON object via `json.Marshal`.
- Format:

```go
MarshalJSON() ([]byte, error)
```

- Example:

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

## Red-Black Tree & AVL Tree Specific Methods

In addition to the common methods above, `RedBlackTree`/`RedBlackKVTree` and `AVLTree`/`AVLKVTree` provide the following specialized methods:

### `PopLeft` (`RedBlackTree` / `RedBlackKVTree`, `v2.10.3+`)

- Description: **Atomically** removes and returns the minimum-key node under a write lock (`nil` if empty) in `O(log N)` time. Eliminates the concurrency race window between calling `Left()` and `Remove()`.
- Format:

```go
// RedBlackKVTree[K comparable, V any]
PopLeft() *RedBlackKVTreeNode[K, V]

// RedBlackTree
PopLeft() *RedBlackTreeNode
```

- Example:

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

### `PopRight` (`RedBlackTree` / `RedBlackKVTree`, `v2.10.3+`)

- Description: **Atomically** removes and returns the maximum-key node under a write lock (`nil` if empty) in `O(log N)` time.
- Format:

```go
// RedBlackKVTree[K comparable, V any]
PopRight() *RedBlackKVTreeNode[K, V]

// RedBlackTree
PopRight() *RedBlackTreeNode
```

- Example:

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

### `Floor` (`RedBlackTree` / `RedBlackKVTree` / `AVLTree` / `AVLKVTree`)

- Description: Find the largest node whose key is **less than or equal to** `key`. Returns `(node, true)` if found, or `(nil, false)` if the tree is empty or all keys are greater than `key`.
- Format:

```go
// RedBlackKVTree[K comparable, V any]
Floor(key K) (floor *RedBlackKVTreeNode[K, V], found bool)

// AVLKVTree[K comparable, V any]
Floor(key K) (floor *AVLKVTreeNode[K, V], found bool)
```

- Example:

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

### `Ceiling` (`RedBlackTree` / `RedBlackKVTree` / `AVLTree` / `AVLKVTree`)

- Description: Find the smallest node whose key is **greater than or equal to** `key`. Returns `(node, true)` if found, or `(nil, false)` if the tree is empty or all keys are smaller than `key`.
- Format:

```go
// RedBlackKVTree[K comparable, V any]
Ceiling(key K) (ceiling *RedBlackKVTreeNode[K, V], found bool)

// AVLKVTree[K comparable, V any]
Ceiling(key K) (ceiling *AVLKVTreeNode[K, V], found bool)
```

- Example:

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

### `Flip` (`RedBlackTree` / `RedBlackKVTree` / `AVLTree` / `AVLKVTree`)

- Description: Swap all keys and values in the tree (`key -> value` becomes `value -> key`). An optional `comparator` can be passed for the new keys; on generic trees, keys and values must be convertible to each other's types (typically identical types).
- Format:

```go
// RedBlackKVTree[K comparable, V any] / AVLKVTree[K comparable, V any]
Flip(comparator ...func(v1, v2 K) int)

// RedBlackTree / AVLTree
Flip(comparator ...func(v1, v2 any) int)
```

- Example:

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

### `SetComparator` (`RedBlackTree` / `RedBlackKVTree`)

- Description: Set or update the comparator of a red-black tree. Initializes the underlying tree if needed and re-indexes any existing entries (available on red-black trees only).
- Format:

```go
// RedBlackKVTree[K comparable, V any]
SetComparator(comparator func(a, b K) int)

// RedBlackTree
SetComparator(comparator func(a, b any) int)
```

- Example:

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

### `UnmarshalJSON` (`RedBlackTree` / `RedBlackKVTree`)

- Description: Implement the standard library `json.Unmarshaler` interface to unmarshal JSON objects into a red-black tree. If no comparator has been set yet, defaults to `gutil.ComparatorTStr`.
- Format:

```go
UnmarshalJSON(b []byte) (err error)
```

- Example:

```go
func ExampleRedBlackKVTree_UnmarshalJSON() {
	tree := gtree.NewRedBlackKVTree[string, string](gutil.ComparatorT[string])
	_ = json.Unmarshal([]byte(`{"k1":"v1","k2":"v2"}`), tree)
	fmt.Println(tree.Map())

	// Output:
	// map[k1:v1 k2:v2]
}
```

### `UnmarshalValue` (`RedBlackTree` / `RedBlackKVTree`)

- Description: Implement the `gconv` unmarshaling interface to populate a red-black tree from a struct, map, or JSON payload (defaults to `gutil.ComparatorTStr` if uninitialized).
- Format:

```go
UnmarshalValue(value any) (err error)
```

- Example:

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

## Generic Tree Constructors, Node Types & `NilChecker` (`v2.10+`)

### Generic Tree & Node Types

```go
// Red-Black Tree
type RedBlackKVTree[K comparable, V any] struct { ... }
type RedBlackKVTreeNode[K comparable, V any] struct {
	Key   K
	Value V
}

// AVL Tree
type AVLKVTree[K comparable, V any] struct { ... }
type AVLKVTreeNode[K comparable, V any] struct {
	Key   K
	Value V
}

// B-Tree
type BKVTree[K comparable, V any] struct { ... }
type BKVTreeEntry[K comparable, V any] struct {
	Key   K
	Value V
}
```

### Generic Constructors & In-Place Initializers

```go
// 1. RedBlackKVTree constructors & initializers
func NewRedBlackKVTree[K comparable, V any](comparator func(v1, v2 K) int, safe ...bool) *RedBlackKVTree[K, V]
func NewRedBlackKVTreeFrom[K comparable, V any](comparator func(v1, v2 K) int, data map[K]V, safe ...bool) *RedBlackKVTree[K, V]
func NewRedBlackKVTreeWithChecker[K comparable, V any](comparator func(v1, v2 K) int, checker NilChecker[V], safe ...bool) *RedBlackKVTree[K, V]
func NewRedBlackKVTreeWithCheckerFrom[K comparable, V any](comparator func(v1, v2 K) int, data map[K]V, checker NilChecker[V], safe ...bool) *RedBlackKVTree[K, V]
func RedBlackKVTreeInit[K comparable, V any](tree *RedBlackKVTree[K, V], comparator func(v1, v2 K) int, safe ...bool)
func RedBlackKVTreeInitFrom[K comparable, V any](tree *RedBlackKVTree[K, V], comparator func(v1, v2 K) int, data map[K]V, safe ...bool)

// 2. AVLKVTree constructors
func NewAVLKVTree[K comparable, V any](comparator func(v1, v2 K) int, safe ...bool) *AVLKVTree[K, V]
func NewAVLKVTreeFrom[K comparable, V any](comparator func(v1, v2 K) int, data map[K]V, safe ...bool) *AVLKVTree[K, V]
func NewAVLKVTreeWithChecker[K comparable, V any](comparator func(v1, v2 K) int, checker NilChecker[V], safe ...bool) *AVLKVTree[K, V]
func NewAVLKVTreeWithCheckerFrom[K comparable, V any](comparator func(v1, v2 K) int, data map[K]V, checker NilChecker[V], safe ...bool) *AVLKVTree[K, V]

// 3. BKVTree constructors (order m must be >= 3)
func NewBKVTree[K comparable, V any](m int, comparator func(v1, v2 K) int, safe ...bool) *BKVTree[K, V]
func NewBKVTreeFrom[K comparable, V any](m int, comparator func(v1, v2 K) int, data map[K]V, safe ...bool) *BKVTree[K, V]
func NewBKVTreeWithChecker[K comparable, V any](m int, comparator func(v1, v2 K) int, checker NilChecker[V], safe ...bool) *BKVTree[K, V]
func NewBKVTreeWithCheckerFrom[K comparable, V any](m int, comparator func(v1, v2 K) int, data map[K]V, checker NilChecker[V], safe ...bool) *BKVTree[K, V]
```

### `NilChecker` and `SetNilChecker`

- Type definition and method signatures:

```go
type NilChecker[V any] func(V) bool

// Available on RedBlackKVTree, AVLKVTree, and BKVTree:
func (tree *RedBlackKVTree[K, V]) SetNilChecker(nilChecker NilChecker[V])
func (tree *AVLKVTree[K, V]) SetNilChecker(nilChecker NilChecker[V])
func (tree *BKVTree[K, V]) SetNilChecker(nilChecker NilChecker[V])
```

- Description:
  - When no `NilChecker` is configured (or after resetting with `SetNilChecker(nil)`), generic trees fall back to `empty.IsNil` to automatically catch `typed nil` values. Supplying a typed `NilChecker` eliminates reflection overhead and supports domain-level invalid-value filtering.
  - Across all `gtree` generic trees, every write entry point (`New*WithCheckerFrom`, `Set`, `Sets`, `Replace`, `GetOrSet*`, `SetIfNotExist*`) delegates to internal `doSet` and triggers `NilChecker`; values judged empty are silently ignored.
  - For complete trigger boundaries and cross-container comparisons, see [Generic Containers - NilChecker & typed nil](https://goframe.org/en/docs/components/container-generic-nil-checker).
