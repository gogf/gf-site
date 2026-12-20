---
title: "List - Usage"
url: "https://goframe.org/en/docs/components/container-glist-example"
markdown_url: "https://goframe.org/en/docs/components/container-glist-example.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Components"
category: "Components / Data Structures / 链表类型-glist"
published: "2024-11-24"
updated: "2026-12-18"
description: "Complete runnable examples for GoFrame's container/glist doubly linked list package, covering both v2.10+ generic TList[T] (constructed via NewT and NewTFrom) and traditional List operations: traversal with locks, Push/Pop, Move/Insert, Join, Remove, and JSON serialization/deserialization."
keywords: ["GoFrame", "GoFrame Framework", "Linked List", "Doubly Linked List", "glist", "TList", "TElement", "NewT", "NewTFrom", "Concurrent Safety", "Data Structure", "JSON Serialization", "IteratorAsc", "RLockFunc", "LockFunc", "Programming Example"]
---

# List - Usage

:::tip
For complete constructor signatures and detailed API descriptions of all 40+ exported methods, see [List - Methods](https://goframe.org/en/docs/components/container-glist-funcs).
:::

## Generic List (Recommended)

Starting from `v2.10`, `glist` provides the generic doubly linked list `TList[T]` and node type `TElement[T]`, constructed via `glist.NewT[T]` and `glist.NewTFrom[T]` for compile-time type-safe list operations.

### Basic Usage

```go
package main

import (
    "fmt"
    "github.com/gogf/gf/v2/container/glist"
)

func main() {
    // Create a generic list of int (note: constructor is NewT, not NewTList)
    l := glist.NewT[int]()

    // Append elements at the back
    l.PushBack(1)
    l.PushBack(2)
    l.PushBack(3)

    // Prepend an element at the front
    l.PushFront(0)

    // Get length
    fmt.Println("Length:", l.Len()) // Output: Length: 4

    // Access front and back elements
    fmt.Println("Front:", l.Front().Value) // Output: Front: 0
    fmt.Println("Back:", l.Back().Value)   // Output: Back: 3

    // Pop from the front
    front := l.PopFront()
    fmt.Println("PopFront:", front) // Output: PopFront: 0

    // Iterate over the list
    l.IteratorAsc(func(e *glist.TElement[int]) bool {
        fmt.Println("Element:", e.Value)
        return true
    })
}
```

### List Traversal

Generic lists support both ascending and descending read-only traversal:

```go
package main

import (
    "fmt"
    "github.com/gogf/gf/v2/container/glist"
)

func main() {
    l := glist.NewTFrom[string]([]string{"a", "b", "c", "d", "e"})

    // Ascending traversal
    fmt.Println("Ascending:")
    l.IteratorAsc(func(e *glist.TElement[string]) bool {
        fmt.Println(e.Value)
        return true
    })

    // Descending traversal
    fmt.Println("Descending:")
    l.IteratorDesc(func(e *glist.TElement[string]) bool {
        fmt.Println(e.Value)
        return true
    })
}
```

### Generic List Advantages

1. **Type Safety**: Catches type mismatches at compile time and eliminates runtime type assertion panics.
2. **Efficient Operations**: Provides `O(1)` insertions and deletions at both front and back.
3. **Better IDE Support**: Enables accurate autocompletion and static type hints.

:::tip
Prefer generic `TList[T]` in new projects for stronger type safety and better ergonomics. For all method signatures and `*container/list.List` interoperability, see [List - Methods](https://goframe.org/en/docs/components/container-glist-funcs).
:::

## Traditional List Type

The traditional `glist.List` type introduced in earlier releases remains fully supported.

### Basic Usage

```go
package main

import (
    "fmt"
    "github.com/gogf/gf/v2/container/glist"
)

func main() {
    // Not concurrent-safe by default.
    l := glist.New()

    // Push
    l.PushBack(1)       // insert value at the back
    l.PushBack(2)       // insert value at the back
    e := l.PushFront(0) // insert value at the front

    // Insert
    l.InsertBefore(e, -1) // insert value before 0
    l.InsertAfter(e, "a") // insert value after 0
    fmt.Println(l)

    // Pop removes elements from the list
    fmt.Println(l.PopFront()) // pop from the front and return its value
    fmt.Println(l.PopBack())  // pop from the back
    fmt.Println(l)

    // All
    fmt.Println(l.FrontAll()) // return a copy in front-to-back order
    fmt.Println(l.BackAll())  // return a copy in back-to-front order

    // Output:
    // [-1,0,a,1,2]
    // -1
    // 2
    // [0,a,1]
    // [0 a 1]
    // [1 a 0]
}
```

### Linked List Traversal

In this example, we traverse a concurrent-safe linked list under read and write locks using `RLockFunc` and `LockFunc`:

```go
package main

import (
    "container/list"
    "fmt"
    "github.com/gogf/gf/v2/container/garray"
    "github.com/gogf/gf/v2/container/glist"
)

func main() {
    // Concurrent-safe list.
    l := glist.NewFrom(garray.NewArrayRange(1, 9, 1).Slice(), true)
    fmt.Println(l)
    // Iterate reading from head.
    l.RLockFunc(func(list *list.List) {
        length := list.Len()
        if length > 0 {
            for i, e := 0, list.Front(); i < length; i, e = i+1, e.Next() {
                fmt.Print(e.Value)
            }
        }
    })
    fmt.Println()
    // Iterate reading from tail.
    l.RLockFunc(func(list *list.List) {
        length := list.Len()
        if length > 0 {
            for i, e := 0, list.Back(); i < length; i, e = i+1, e.Prev() {
                fmt.Print(e.Value)
            }
        }
    })

    fmt.Println()

    // Iterate reading from head using IteratorAsc.
    l.IteratorAsc(func(e *glist.Element) bool {
        fmt.Print(e.Value)
        return true
    })
    fmt.Println()
    // Iterate reading from tail using IteratorDesc.
    l.IteratorDesc(func(e *glist.Element) bool {
        fmt.Print(e.Value)
        return true
    })

    fmt.Println()

    // Iterate writing from head.
    l.LockFunc(func(list *list.List) {
        length := list.Len()
        if length > 0 {
            for i, e := 0, list.Front(); i < length; i, e = i+1, e.Next() {
                if e.Value == 6 {
                    e.Value = "M"
                    break
                }
            }
        }
    })
    fmt.Println(l)

    // Output:
    // [1,2,3,4,5,6,7,8,9]
    // 123456789
    // 987654321
    // 123456789
    // 987654321
    // [1,2,3,4,5,M,7,8,9]
}
```

### `Push*` Element Push

```go
package main

import (
    "fmt"
    "github.com/gogf/gf/v2/container/glist"
    "github.com/gogf/gf/v2/frame/g"
)

func main() {
    l := glist.NewFrom(g.Slice{1, 2, 3, 4, 5})

    l.PushBack(6)
    fmt.Println(l)

    l.PushFront(0)
    fmt.Println(l)

    // Push positive numbers at the back
    l.PushBacks(g.Slice{7, 8})
    fmt.Println(l)

    // Push negative numbers at the front
    l.PushFronts(g.Slice{-1, -2})
    fmt.Println(l)

    l.PushFrontList(glist.NewFrom(g.Slice{"a", "b", "c"}))
    l.PushBackList(glist.NewFrom(g.Slice{"d", "e", "f"}))
    fmt.Println(l)

    // Output:
    // [1,2,3,4,5,6]
    // [0,1,2,3,4,5,6]
    // [0,1,2,3,4,5,6,7,8]
    // [-2,-1,0,1,2,3,4,5,6,7,8]
    // [a,b,c,-2,-1,0,1,2,3,4,5,6,7,8,d,e,f]
}
```

### `Pop*` Element Pop

```go
package main

import (
    "fmt"
    "github.com/gogf/gf/v2/container/glist"
    "github.com/gogf/gf/v2/frame/g"
)

func main() {
    l := glist.NewFrom(g.Slice{1, 2, 3, 4, 5, 6, 7, 8, 9})

    fmt.Println(l.PopBack())
    fmt.Println(l.PopBacks(2))
    fmt.Println(l.PopFront())
    fmt.Println(l.PopFronts(2))
    fmt.Println(l)

    fmt.Println(glist.NewFrom(g.Slice{"a", "b", "c", "d"}).PopFrontAll())
    fmt.Println(glist.NewFrom(g.Slice{"a", "b", "c", "d"}).PopBackAll())

    // Output:
    // 9
    // [8 7]
    // 1
    // [2 3]
    // [4,5,6]
    // [a b c d]
    // [d c b a]
}
```

### `Move*/Insert*` Element Movement and Insertion

```go
package main

import (
    "fmt"
    "github.com/gogf/gf/v2/container/glist"
    "github.com/gogf/gf/v2/frame/g"
)

func main() {
    l := glist.NewFrom(g.Slice{1, 2, 3, 4, 5, 6, 7, 8, 9})

    l.MoveToBack(l.Front())        // move the first element (1) to the back: [2,3,4,5,6,7,8,9,1]
    l.MoveToFront(l.Back().Prev()) // move the element before the back (9) to the front: [9,2,3,4,5,6,7,8,1]
    fmt.Println(l)

    // Move 2 before the first element
    l.MoveBefore(l.Front().Next(), l.Front())
    // Move 8 after the last element
    l.MoveAfter(l.Back().Prev(), l.Back())
    fmt.Println(l)

    // Insert a new element before the last element
    l.InsertBefore(l.Back(), "a")
    // Insert a new element after the first element
    l.InsertAfter(l.Front(), "b")
    fmt.Println(l)

    // Output:
    // [9,2,3,4,5,6,7,8,1]
    // [2,9,3,4,5,6,7,1,8]
    // [2,b,9,3,4,5,6,7,1,a,8]
}
```

### `Join` Element Concatenation

```go
package main

import (
    "fmt"
    "github.com/gogf/gf/v2/container/glist"
    "github.com/gogf/gf/v2/frame/g"
)

func main() {
    var l glist.List
    l.PushBacks(g.Slice{"a", "b", "c", "d"})

    fmt.Println(l.Join(","))

    // Output:
    // a,b,c,d
}
```

### `Remove*` Element Removal

```go
package main

import (
    "fmt"
    "github.com/gogf/gf/v2/container/glist"
    "github.com/gogf/gf/v2/frame/g"
)

func main() {
    l := glist.NewFrom(g.Slice{0, 1, 2, 3, 4, 5, 6, 7, 8, 9})
    fmt.Println(l)

    fmt.Println(l.Remove(l.Front()))
    fmt.Println(l)

    l.Removes([]*glist.Element{l.Front(), l.Front().Next()})
    fmt.Println(l)

    l.RemoveAll()
    fmt.Println(l)

    // Output:
    // [0,1,2,3,4,5,6,7,8,9]
    // 0
    // [1,2,3,4,5,6,7,8,9]
    // [3,4,5,6,7,8,9]
    // []
}
```

### `JSON` Serialization/Deserialization

The `glist` container implements the standard library `json` marshaling and unmarshaling interfaces.

- `Marshal`

```go
package main

import (
    "encoding/json"
    "fmt"
    "github.com/gogf/gf/v2/container/glist"
    "github.com/gogf/gf/v2/frame/g"
)

func main() {
    type Student struct {
        Id     int
        Name   string
        Scores *glist.List
    }
    s := Student{
        Id:     1,
        Name:   "john",
        Scores: glist.NewFrom(g.Slice{100, 99, 98}),
    }
    b, _ := json.Marshal(s)
    fmt.Println(string(b))

    // Output:
    // {"Id":1,"Name":"john","Scores":[100,99,98]}
}
```

- `Unmarshal`

```go
package main

import (
    "encoding/json"
    "fmt"
    "github.com/gogf/gf/v2/container/glist"
)

func main() {
    b := []byte(`{"Id":1,"Name":"john","Scores":[100,99,98]}`)
    type Student struct {
        Id     int
        Name   string
        Scores *glist.List
    }
    s := Student{}
    json.Unmarshal(b, &s)
    fmt.Println(s)

    // Output:
    // {1 john [100,99,98]}
}
```

## Related Documentation

- [List](https://goframe.org/en/docs/components/container-glist)
- [List - Methods](https://goframe.org/en/docs/components/container-glist-funcs)
- [List - Benchmark](https://goframe.org/en/docs/components/container-glist-benchmark)
