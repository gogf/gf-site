---
title: "树形类型-gtree"
url: "https://goframe.org/docs/components/container-gtree"
markdown_url: "https://goframe.org/docs/components/container-gtree.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "组件列表"
category: "组件列表 / 数据结构 / 树形类型-gtree"
published: "2024-10-21"
updated: "2026-12-18"
description: "全面介绍GoFrame框架gtree树形容器组件，涵盖传统非泛型与v2.10+编译期泛型树形数据结构：红黑树（RedBlackTree/RedBlackKVTree）、高度平衡树（AVLTree/AVLKVTree）及B树（BTree/BKVTree）。详述[K comparable, V any]泛型类型约束、gutil.ComparatorT/ComparatorTStr比较器、NilChecker与SetNilChecker空值判定、v2.10.3红黑树原子PopLeft/PopRight及有序遍历特性。"
keywords: ["GoFrame", "GoFrame框架", "树形容器", "gtree", "并发安全", "红黑树", "AVL树", "BTree", "RedBlackKVTree", "AVLKVTree", "BKVTree", "泛型树", "NilChecker", "SetNilChecker", "PopLeft", "PopRight", "ComparatorT"]
---

# 树形类型-gtree

## 基本介绍

支持并发安全开关特性的树形容器。树形数据结构的特点是支持有序遍历、内存占用低、操作复杂度稳定、适合大数据量存储。该模块包含三种数据结构的树形容器（均同时提供传统非泛型版本与 `v2.10+` 泛型版本）：

| 传统类型 | 泛型类型（`v2.10+`） | 数据结构 | 平均复杂度 | 支持排序 | 有序遍历 | 说明 |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `RedBlackTree` | `RedBlackKVTree[K, V]` | 红黑树 | `O(log N)` | 是 | 是 | 写入性能较好，支持 `Floor`/`Ceiling`/`Flip`/`PopLeft`/`PopRight`（`v2.10.3+`）与 `UnmarshalJSON`/`UnmarshalValue` |
| `AVLTree` | `AVLKVTree[K, V]` | 高度平衡树 | `O(log N)` | 是 | 是 | 严格平衡，查找性能较好，支持 `Floor`/`Ceiling`/`Flip` |
| `BTree` | `BKVTree[K, V]` | B 树 / B-树 | `O(log N)` | 是 | 是 | 多路平衡搜索树，常用于索引与大节点存储，支持 `Height` |

> 参考链接：[https://en.wikipedia.org/wiki/Binary\_tree](https://en.wikipedia.org/wiki/Binary_tree)

**使用场景**：

关联数组、有序键值对、范围检索、内存索引、大数据量内存 CRUD，以及利用红黑树 `PopLeft`/`PopRight` 构建并发安全优先级队列等场景。

**使用方式**：

```go
import "github.com/gogf/gf/v2/container/gtree"
```

**接口文档**：

[https://pkg.go.dev/github.com/gogf/gf/v2/container/gtree](https://pkg.go.dev/github.com/gogf/gf/v2/container/gtree)

几种容器的 API 方法非常类似，特点是需要在初始化时提供用于键排序的比较函数 `comparator`。在 `gutil` 模块中提供了常用的比较方法，可直接传入使用：

```go
// 1. 泛型比较方法（适用于泛型树 RedBlackKVTree / AVLKVTree / BKVTree）
func ComparatorT[T cmp.Ordered](a, b T) int // 适用于 int/float/string 等内置有序类型
func ComparatorTStr[T any](a, b T) int      // 将任意类型转换为字符串后按字典序比较

// 2. 传统比较方法（适用于非泛型树 RedBlackTree / AVLTree / BTree）
func ComparatorByte(a, b any) int
func ComparatorFloat32(a, b any) int
func ComparatorFloat64(a, b any) int
func ComparatorInt(a, b any) int
func ComparatorInt16(a, b any) int
func ComparatorInt32(a, b any) int
func ComparatorInt64(a, b any) int
func ComparatorInt8(a, b any) int
func ComparatorRune(a, b any) int
func ComparatorString(a, b any) int
func ComparatorTime(a, b any) int
func ComparatorUint(a, b any) int
func ComparatorUint16(a, b any) int
func ComparatorUint32(a, b any) int
func ComparatorUint64(a, b any) int
func ComparatorUint8(a, b any) int
```

:::warning 比较器类型区分
传统树接收 `func(v1, v2 any) int`，应传入 `gutil.ComparatorInt`、`gutil.ComparatorString` 等；泛型树接收 `func(v1, v2 K) int`，必须传入 `gutil.ComparatorT`（或 `gutil.ComparatorTStr`、标准库 `cmp.Compare` 或自定义强类型比较函数），**不能**直接传入 `gutil.ComparatorInt` 等 `any` 参数比较器。
:::

## 泛型支持

:::tip
版本要求：`v2.10.0`（`RedBlackKVTree.PopLeft`/`PopRight` 需 `v2.10.3+`；`Iterator*From` 并发读写与回调终止修复需 `v2.10.5+`）
:::

从 `v2.10.0` 版本开始，`gtree` 提供了泛型版本的树形容器：`RedBlackKVTree[K comparable, V any]`、`AVLKVTree[K comparable, V any]` 和 `BKVTree[K comparable, V any]`。其中类型参数约束为：

- `K comparable`：键类型必须支持 `==` / `!=` 比较。
- `V any`：值类型可为任意 Go 类型。

### 基本使用

使用泛型版本创建红黑树并进行读写与查找（注意：`Get(key)` 返回单值 `V`，需要区分键是否存在时请使用双返回值方法 `Search(key)`）：

```go
package main

import (
	"fmt"

	"github.com/gogf/gf/v2/container/gtree"
	"github.com/gogf/gf/v2/util/gutil"
)

func main() {
	// 创建泛型红黑树（传入泛型比较函数 gutil.ComparatorT）
	tree := gtree.NewRedBlackKVTree[int, string](gutil.ComparatorT[int])
	tree.Set(1, "value1")
	tree.Set(2, "value2")

	// 方式 1：Get 直接返回强类型值 V（不存在时返回类型零值）
	fmt.Println(tree.Get(1))

	// 方式 2：Search 返回 (value V, found bool)，无需类型断言即可判断键是否存在
	if value, found := tree.Search(2); found {
		fmt.Println(value)
	}
}
```

### 类型安全的优势

泛型版本提供编译期类型检查，彻底避免运行时类型断言带来的 `panic` 风险：

```go
// 传统方式（需要类型断言）
oldTree := gtree.NewRedBlackTree(gutil.ComparatorInt)
oldTree.Set(1, "value")
oldVal := oldTree.Get(1).(string) // 需要类型断言，类型不匹配时运行时可能 panic

// 泛型方式（编译期类型安全）
kvTree := gtree.NewRedBlackKVTree[int, string](gutil.ComparatorT[int])
kvTree.Set(1, "value")
val := kvTree.Get(1)              // val 直接是 string 类型
val2, found := kvTree.Search(1)   // 双返回值查找，同样完全类型安全
fmt.Println(oldVal, val, val2, found)
```

### `NilChecker` 支持

:::tip
`NilChecker` 为可选配置，默认情况下容器会回退至 `empty.IsNil`（基于反射自动识别 `typed nil`）。自定义 `NilChecker` 既能消除高频写入路径上的反射开销，也能定义业务级“空/无效对象”判定规则。详见专题文档：[泛型容器-NilChecker与typed nil](https://goframe.org/docs/components/container-generic-nil-checker)。
:::

对于指针、接口或自定义业务对象，既可以通过 `New*KVTreeWithChecker` 在构造时指定判定器，也可以随时通过 `SetNilChecker(checker)` 动态注册（传入 `nil` 可恢复默认反射检查）：

```go
package main

import (
	"fmt"

	"github.com/gogf/gf/v2/container/gtree"
	"github.com/gogf/gf/v2/util/gutil"
)

type Student struct {
	ID   int
	Name string
}

func main() {
	// 1. 构造时通过 WithChecker 指定自定义 nil 检查器
	tree := gtree.NewRedBlackKVTreeWithChecker[int, *Student](
		gutil.ComparatorT[int],
		func(s *Student) bool {
			return s == nil || s.ID == 0 // 自定义空/无效对象判定
		},
	)

	tree.Set(1, &Student{ID: 1, Name: "Alice"})
	tree.Set(2, &Student{ID: 0, Name: ""}) // 判定为空，静默忽略不写入

	_, found := tree.Search(2)
	fmt.Println("found invalid student:", found) // false

	// 2. 也可通过 SetNilChecker 动态修改或清空自定义检查器
	tree.SetNilChecker(func(s *Student) bool {
		return s == nil
	})
	tree.Set(2, &Student{ID: 0, Name: "Guest"})
	s, found := tree.Search(2)
	fmt.Println("after updating checker:", found, s.Name) // true Guest
}
```

### 三种泛型树类型

三种泛型树容器的创建方式类似（注意均使用泛型比较器 `gutil.ComparatorT`）：

```go
// 红黑树（写入性能好，支持 PopLeft / PopRight）
rbTree := gtree.NewRedBlackKVTree[int, string](gutil.ComparatorT[int])

// AVL 树（严格平衡，查找性能好）
avlTree := gtree.NewAVLKVTree[int, string](gutil.ComparatorT[int])

// B 树（阶数 m 必须 >= 3）
bTree := gtree.NewBKVTree[int, string](3, gutil.ComparatorT[int])
```

## 相关文档

- [泛型容器-NilChecker与typed nil](https://goframe.org/docs/components/container-generic-nil-checker)

## 目录导航

- [树形类型-基本使用](https://goframe.org/docs/components/container-gtree-example.md)：详细介绍GoFrame框架gtree树形容器的基本使用，包含传统RedBlackTree与AVLTree的增删查改及升序/降序中序遍历，以及v2.10+泛型红黑树RedBlackKVTree、泛型AVL树AVLKVTree、自定义类型配合…
- [树形类型-方法介绍](https://goframe.org/docs/components/container-gtree-funcs.md)：全面介绍GoFrame框架gtree树形容器的方法与构造器，涵盖BTree、RedBlackTree、AVLTree以及v2.10+泛型树RedBlackKVTree、AVLKVTree、BKVTree与NilChecker/SetNil…
