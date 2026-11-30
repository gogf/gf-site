---
title: "Tree - Usage"
url: "https://goframe.org/en/docs/components/container-gtree-example"
markdown_url: "https://goframe.org/en/docs/components/container-gtree-example.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Components"
category: "Components / Data Structures / 树形类型-gtree"
published: "2024-11-24"
updated: "2024-11-24"
description: "Basic operations using tree-type data structures in the GoFrame framework. Demonstrates how to create and operate on RedBlackTree and AVL trees through example code, including adding, deleting, and traversing nodes, enabling developers to easily achieve efficient data storage and lookup."
keywords: ["GoFrame", "GoFrame Framework", "Tree Structure", "RedBlackTree", "AVL Tree", "gtree", "Data Structure", "Traversal", "Basic Usage", "Example"]
---

# Tree - Usage

## Basic Usage

```go
package main

import (
    "fmt"
    "github.com/gogf/gf/v2/container/gtree"
    "github.com/gogf/gf/v2/util/gutil"
)

func main() {
    m := gtree.NewRedBlackTree(gutil.ComparatorInt)

    // Set key-value pairs
    for i := 0; i < 10; i++ {
        m.Set(i, i*10)
    }
    // Query size
    fmt.Println(m.Size())
    // Batch set key-value pairs (different data type objects have different parameters)
    m.Sets(map[interface{}]interface{}{
        10: 10,
        11: 11,
    })
    fmt.Println(m.Size())

    // Check existence
    fmt.Println(m.Contains(1))

    // Query key-value
    fmt.Println(m.Get(1))

    // Remove item
    m.Remove(9)
    fmt.Println(m.Size())

    // Batch remove
    m.Removes([]interface{}{10, 11})
    fmt.Println(m.Size())

    // Current list of keys (random order)
    fmt.Println(m.Keys())
    // Current list of values (random order)
    fmt.Println(m.Values())

    // Query key, if key does not exist, write the given default value
    fmt.Println(m.GetOrSet(100, 100))

    // Remove key-value pair and return the corresponding value
    fmt.Println(m.Remove(100))

    // Iterate over map
    m.IteratorAsc(func(k interface{}, v interface{}) bool {
        fmt.Printf("%v:%v ", k, v)
        return true
    })
    fmt.Println()

    // Clear map
    m.Clear()

    // Check if map is empty
    fmt.Println(m.IsEmpty())
}
```

After execution, the output is:

```10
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

## Pre-order/Post-order Traversal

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
    // Print tree
    tree.Print()
    // Pre-order traversal
    fmt.Println("ASC:")
    tree.IteratorAsc(func(key, value interface{}) bool {
        fmt.Println(key, value)
        return true
    })
    // Post-order traversal
    fmt.Println("DESC:")
    tree.IteratorDesc(func(key, value interface{}) bool {
        fmt.Println(key, value)
        return true
    })
}
```

After execution, the output is:

```AVLTree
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
