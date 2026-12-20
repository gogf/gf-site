---
title: "树形类型-基本使用"
url: "https://goframe.org/docs/components/container-gtree-example"
markdown_url: "https://goframe.org/docs/components/container-gtree-example.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "组件列表"
category: "组件列表 / 数据结构 / 树形类型-gtree"
published: "2024-10-21"
updated: "2026-12-18"
description: "详细介绍GoFrame框架gtree树形容器的基本使用，包含传统RedBlackTree与AVLTree的增删查改及升序/降序中序遍历，以及v2.10+泛型红黑树RedBlackKVTree、泛型AVL树AVLKVTree、自定义类型配合NilChecker空值过滤，与v2.10.3新增的红黑树原子弹出极值节点PopLeft/PopRight完整可运行示例。"
keywords: ["GoFrame", "GoFrame框架", "树形结构", "RedBlackTree", "AVLTree", "RedBlackKVTree", "AVLKVTree", "gtree", "数据结构", "有序遍历", "PopLeft", "PopRight", "NilChecker", "ComparatorT", "基本使用", "示例"]
---

# 树形类型-基本使用

## 基本使用

```go
package main

import (
	"fmt"

	"github.com/gogf/gf/v2/container/gtree"
	"github.com/gogf/gf/v2/util/gutil"
)

func main() {
	m := gtree.NewRedBlackTree(gutil.ComparatorInt)

	// 设置键值对
	for i := 0; i < 10; i++ {
		m.Set(i, i*10)
	}
	// 查询大小
	fmt.Println(m.Size())
	// 批量设置键值对
	m.Sets(map[any]any{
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
	m.Removes([]any{10, 11})
	fmt.Println(m.Size())

	// 当前键名列表（按比较器升序排列）
	fmt.Println(m.Keys())
	// 当前键值列表（按对应键的升序排列）
	fmt.Println(m.Values())

	// 查询键名，当键值不存在时，写入给定的默认值
	fmt.Println(m.GetOrSet(100, 100))

	// 删除键值对，并返回对应的键值
	fmt.Println(m.Remove(100))

	// 按升序遍历树
	m.IteratorAsc(func(k any, v any) bool {
		fmt.Printf("%v:%v ", k, v)
		return true
	})
	fmt.Println()

	// 清空树
	m.Clear()

	// 判断树是否为空
	fmt.Println(m.IsEmpty())
}
```

执行后，输出结果为：

```text
10
12
true
10
11
9
[0 1 2 3 4 5 6 7 8]
[0 10 20 30 40 50 60 70 80]
100
100
0:0 1:10 2:20 3:30 4:40 5:50 6:60 7:70 8:80 
true
```

## 升序/降序遍历

二叉搜索树的有序遍历对应**中序遍历（升序）**与**逆中序遍历（降序）**，分别由 `IteratorAsc` 和 `IteratorDesc` 提供：

```go
package main

import (
	"fmt"

	"github.com/gogf/gf/v2/container/gtree"
	"github.com/gogf/gf/v2/util/gutil"
)

func main() {
	tree := gtree.NewAVLTree(gutil.ComparatorInt)
	for i := 0; i < 10; i++ {
		tree.Set(i, i*10)
	}
	// 打印树形结构
	tree.Print()
	// 升序遍历（中序遍历）
	fmt.Println("ASC:")
	tree.IteratorAsc(func(key, value any) bool {
		fmt.Println(key, value)
		return true
	})
	// 降序遍历（逆中序遍历）
	fmt.Println("DESC:")
	tree.IteratorDesc(func(key, value any) bool {
		fmt.Println(key, value)
		return true
	})
}
```

执行后，输出结果为：

```text
│           ┌── 9
│       ┌── 8
│   ┌── 7
│   │   │   ┌── 6
│   │   └── 5
│   │       └── 4
└── 3
    │   ┌── 2
    └── 1
        └── 0

ASC:
0 0
1 10
2 20
3 30
4 40
5 50
6 60
7 70
8 80
9 90
DESC:
9 90
8 80
7 70
6 60
5 50
4 40
3 30
2 20
1 10
0 0
```

## 泛型使用示例

:::tip
版本要求：`v2.10.0`（`PopLeft` / `PopRight` 需 `v2.10.3+`；`Iterator*From` 并发安全与回调提前终止修复需 `v2.10.5+`）
:::

从 `v2.10.0` 版本开始，`gtree` 提供了泛型版本（`RedBlackKVTree[K, V]`、`AVLKVTree[K, V]`、`BKVTree[K, V]`），无需类型断言，更加类型安全。注意泛型树须传入泛型比较器（如 `gutil.ComparatorT`），且双返回值查找应使用 `Search(key)`（`Get(key)` 仅返回单个值 `V`）。

### 泛型红黑树

```go
package main

import (
	"fmt"

	"github.com/gogf/gf/v2/container/gtree"
	"github.com/gogf/gf/v2/util/gutil"
)

func main() {
	// 创建泛型红黑树（使用泛型比较器 gutil.ComparatorT）
	tree := gtree.NewRedBlackKVTree[int, int](gutil.ComparatorT[int])

	// 设置键值对
	for i := 0; i < 10; i++ {
		tree.Set(i, i*10)
	}

	// 查询大小
	fmt.Println(tree.Size())

	// 批量设置键值对
	tree.Sets(map[int]int{
		10: 100,
		11: 110,
	})
	fmt.Println(tree.Size())

	// 查询是否存在
	fmt.Println(tree.Contains(1))

	// 查询键值：Search 返回 (value V, found bool)，无需类型断言
	if value, found := tree.Search(1); found {
		fmt.Println(value) // 直接使用，value 是 int 类型
	}

	// 删除数据项
	tree.Remove(9)
	fmt.Println(tree.Size())

	// 当前键名列表（按比较器升序排列）
	fmt.Println(tree.Keys())
	// 当前键值列表（按对应键的升序排列）
	fmt.Println(tree.Values())

	// 查询键名，当键值不存在时，写入给定的默认值
	fmt.Println(tree.GetOrSet(100, 1000))

	// 遍历树（升序）
	tree.IteratorAsc(func(key int, value int) bool {
		fmt.Printf("%v:%v ", key, value)
		return true
	})
	fmt.Println()

	// 清空树
	tree.Clear()

	// 判断树是否为空
	fmt.Println(tree.IsEmpty())
}
```

执行后，输出结果为：

```text
10
12
true
10
11
[0 1 2 3 4 5 6 7 8 10 11]
[0 10 20 30 40 50 60 70 80 100 110]
1000
0:0 1:10 2:20 3:30 4:40 5:50 6:60 7:70 8:80 10:100 11:110 100:1000 
true
```

### 红黑树原子弹出极值节点（`PopLeft` / `PopRight`）

从 `v2.10.3` 起，`RedBlackTree` 与 `RedBlackKVTree[K, V]` 新增了 `PopLeft()` 和 `PopRight()` 方法，可在锁保护下原子地取出并移除最小/最大节点（时间复杂度 `O(log N)`），避免先调用 `Left()` 再调用 `Remove()` 之间的并发竞态窗口，非常适合作为类型安全的并发优先级队列使用：

```go
package main

import (
	"fmt"

	"github.com/gogf/gf/v2/container/gtree"
	"github.com/gogf/gf/v2/util/gutil"
)

func main() {
	// 创建并发安全的泛型红黑树（按优先级整数升序排列）
	pq := gtree.NewRedBlackKVTree[int, string](gutil.ComparatorT[int], true)
	pq.Set(3, "low-task")
	pq.Set(1, "urgent-task")
	pq.Set(2, "normal-task")

	// 原子弹出最小键节点
	if minNode := pq.PopLeft(); minNode != nil {
		fmt.Printf("PopLeft:  key=%d value=%s\n", minNode.Key, minNode.Value)
	}
	// 原子弹出最大键节点
	if maxNode := pq.PopRight(); maxNode != nil {
		fmt.Printf("PopRight: key=%d value=%s\n", maxNode.Key, maxNode.Value)
	}
	// 剩余节点
	fmt.Println("Remaining keys:", pq.Keys())
}
```

执行后，输出结果为：

```text
PopLeft:  key=1 value=urgent-task
PopRight: key=3 value=low-task
Remaining keys: [2]
```

### 泛型 AVL 树

```go
package main

import (
	"fmt"

	"github.com/gogf/gf/v2/container/gtree"
	"github.com/gogf/gf/v2/util/gutil"
)

func main() {
	// 创建并发安全的泛型 AVL 树
	tree := gtree.NewAVLKVTree[string, int](gutil.ComparatorT[string], true)

	// 添加数据
	tree.Set("apple", 1)
	tree.Set("banana", 2)
	tree.Set("cherry", 3)
	tree.Set("date", 4)

	// 查找值（使用 Search 判断是否存在，Get 返回单值）
	if value, found := tree.Search("banana"); found {
		fmt.Printf("banana的值: %d\n", value)
	}

	// 按序遍历
	tree.IteratorAsc(func(key string, value int) bool {
		fmt.Printf("%s: %d\n", key, value)
		return true
	})

	// 从指定键开始升序遍历，并在回调返回 false 时立即停止（v2.10.5+ 已修复并发死锁与终止响应）
	fmt.Println("From banana (stop at cherry):")
	tree.IteratorAscFrom("banana", true, func(key string, value int) bool {
		fmt.Printf("%s: %d\n", key, value)
		return key != "cherry"
	})

	// 获取最小和最大键节点
	if left := tree.Left(); left != nil {
		fmt.Printf("最小键: %s, 值: %d\n", left.Key, left.Value)
	}
	if right := tree.Right(); right != nil {
		fmt.Printf("最大键: %s, 值: %d\n", right.Key, right.Value)
	}
}
```

执行后，输出结果为：

```text
banana的值: 2
apple: 1
banana: 2
cherry: 3
date: 4
From banana (stop at cherry):
banana: 2
cherry: 3
最小键: apple, 值: 1
最大键: date, 值: 4
```

### 自定义类型与 `NilChecker` 示例

更多关于 `typed nil` 与 `NilChecker` 在不同方法上的触发边界，请参考 [泛型容器-NilChecker与typed nil](https://goframe.org/docs/components/container-generic-nil-checker)。

```go
package main

import (
	"fmt"

	"github.com/gogf/gf/v2/container/gtree"
)

type User struct {
	ID   int
	Name string
	Age  int
}

func main() {
	// 创建以 int 为键、*User 为值的泛型红黑树
	// NilChecker 为可选参数：未配置时默认回退到 empty.IsNil 自动识别 typed nil；
	// 显式提供后可消除反射开销并定义业务级空/无效对象过滤规则。
	tree := gtree.NewRedBlackKVTreeWithChecker[int, *User](
		func(a, b int) int {
			if a < b {
				return -1
			} else if a > b {
				return 1
			}
			return 0
		},
		func(user *User) bool {
			// 自定义 nil 检查：user 为 nil 或 ID <= 0 视为无效对象，不写入树中
			return user == nil || user.ID <= 0
		},
	)

	// 添加用户
	tree.Set(1, &User{ID: 1, Name: "Alice", Age: 20})
	tree.Set(2, &User{ID: 2, Name: "Bob", Age: 25})
	tree.Set(3, &User{ID: 3, Name: "Charlie", Age: 30})

	// 查询用户（无需类型断言）
	if user, found := tree.Search(2); found {
		fmt.Printf("ID: %d, Name: %s, Age: %d\n", user.ID, user.Name, user.Age)
	}

	// 按键升序遍历所有用户
	tree.IteratorAsc(func(id int, user *User) bool {
		fmt.Printf("ID: %d, Name: %s, Age: %d\n", id, user.Name, user.Age)
		return true
	})

	// 测试 NilChecker 过滤行为
	tree.Set(4, &User{ID: 0, Name: "Invalid", Age: 0})
	_, found := tree.Search(4)
	fmt.Printf("ID=0 的用户是否存在: %v\n", found) // false，因被 NilChecker 过滤未写入
}
```

执行后，输出结果为：

```text
ID: 2, Name: Bob, Age: 25
ID: 1, Name: Alice, Age: 20
ID: 2, Name: Bob, Age: 25
ID: 3, Name: Charlie, Age: 30
ID=0 的用户是否存在: false
```
