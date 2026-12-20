---
title: "Array - Usage"
url: "https://goframe.org/en/docs/components/container-garray-example"
markdown_url: "https://goframe.org/en/docs/components/container-garray-example.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Components"
category: "Components / Data Structures / 数组类型-garray"
published: "2024-11-24"
updated: "2026-12-18"
description: "Detailed guide to using garray containers in GoFrame, covering v2.10+ generic arrays TArray[T comparable] and SortedTArray[T comparable] as well as traditional array types. Demonstrates generic constructors (NewTArrayFrom*, NewTArraySize, NewSortedTArrayFrom*, NewSortedTArraySize), the comparable type constraint, gutil.ComparatorT/ComparatorTStr comparators, and common operations including search, traversal, pop, random access, filtering, reversal, merging, and JSON serialization."
keywords: ["GoFrame", "array", "Go language", "concurrency-safe", "sorted array", "array traversal", "pop", "random access", "containment check", "null value filtering", "generic array", "TArray", "SortedTArray", "comparable", "ComparatorT", "ComparatorTStr"]
---

# Array - Usage

## Generic Arrays (Recommended)

Starting from `v2.10`, `garray` provides generic array types `TArray[T comparable]` and `SortedTArray[T comparable]`, combining rich slice utilities with compile-time type safety to avoid type assertions and runtime errors.

:::note Type Constraint (`comparable`)
Both `TArray[T comparable]` and `SortedTArray[T comparable]` require the element type `T` to satisfy Go's `comparable` constraint (supporting `==` / `!=` for `Search`, `Contains`, `RemoveValue`, `Unique`, `CountValues`, etc.):
- **Allowed for `T`**: Built-in basic types (`int`, `string`, `bool`, `float64`, etc.), pointer types (`*User`), fixed-size arrays, and structs whose fields are all comparable.
- **Not directly allowed for `T`**: Slices (`[]int`), maps (`map[string]any`), function types, or structs containing any non-comparable fields. Use a pointer type (e.g., `*MyStruct`) instead when storing such values.
:::

### Generic Normal Array `TArray`

`TArray[T comparable]` provides constructors including `NewTArray`, `NewTArraySize`, `NewTArrayFrom`, and `NewTArrayFromCopy`:

```go
package main

import (
    "fmt"

    "github.com/gogf/gf/v2/container/garray"
)

func main() {
    // 1. Create an empty array and append elements (pass true to enable concurrency safety)
    intArr := garray.NewTArray[int](true)
    intArr.Append(10, 20, 15, 30)
    fmt.Println("NewTArray:", intArr.Slice())

    // 2. Create an array with specified initial length and capacity
    sizedArr := garray.NewTArraySize[string](2, 4)
    _ = sizedArr.Set(0, "Go")
    _ = sizedArr.Set(1, "Frame")
    fmt.Println("NewTArraySize:", sizedArr.Slice(), sizedArr.Len())

    // 3. Create an array backed by an existing slice (shares underlying slice)
    src := []string{"We", "are", "GF", "fans"}
    refArr := garray.NewTArrayFrom(src)
    fmt.Println("NewTArrayFrom:", refArr.Slice())

    // 4. Create an array from a copy of an existing slice (isolated from external modifications)
    copyArr := garray.NewTArrayFromCopy(src)
    src[0] = "They"
    fmt.Println("NewTArrayFromCopy:", copyArr.Slice())
}
```

After execution, the output is:

```text
NewTArray: [10 20 15 30]
NewTArraySize: [Go Frame] 2
NewTArrayFrom: [We are GF fans]
NewTArrayFromCopy: [We are GF fans]
```

### Generic Sorted Array `SortedTArray`

`SortedTArray[T comparable]` keeps elements automatically sorted according to a comparator function, providing `NewSortedTArray`, `NewSortedTArraySize`, `NewSortedTArrayFrom`, and `NewSortedTArrayFromCopy`. The `gutil` package provides two generic comparators:

- `gutil.ComparatorT[T cmp.Ordered](a, b T) int`: Natural ascending comparison for all built-in ordered types (integers, floats, `string`).
- `gutil.ComparatorTStr[T any](a, b T) int`: Converts values to strings and compares them lexicographically. This is also the fallback default if `nil` is passed as the comparator.

```go
package main

import (
    "fmt"

    "github.com/gogf/gf/v2/container/garray"
    "github.com/gogf/gf/v2/util/gutil"
)

func main() {
    // 1. Create an ascending string sorted array with gutil.ComparatorT
    s := garray.NewSortedTArray[string](gutil.ComparatorT)
    s.Append("b", "d", "c", "a")
    fmt.Println("ComparatorT:", s.Slice())

    // 2. Create a sorted array with initial capacity
    sized := garray.NewSortedTArraySize[int](4, gutil.ComparatorT)
    sized.Add(30, 10, 20)
    fmt.Println("NewSortedTArraySize:", sized.Slice())

    // 3. Create from slice (NewSortedTArrayFrom sorts in-place; NewSortedTArrayFromCopy copies first)
    raw := []int{3, 1, 2}
    fromCopy := garray.NewSortedTArrayFromCopy(raw, gutil.ComparatorT)
    fmt.Println("NewSortedTArrayFromCopy:", fromCopy.Slice(), "raw:", raw)

    fromRef := garray.NewSortedTArrayFrom(raw, gutil.ComparatorT)
    fmt.Println("NewSortedTArrayFrom:", fromRef.Slice(), "raw:", raw)

    // 4. Sort in lexicographical string order with gutil.ComparatorTStr
    strOrder := garray.NewSortedTArrayFrom([]int{10, 2, 1}, gutil.ComparatorTStr)
    fmt.Println("ComparatorTStr:", strOrder.Slice())

    // 5. Custom descending comparator and binary search
    descArr := garray.NewSortedTArray[int](func(a, b int) int {
        if a > b {
            return -1
        }
        if a < b {
            return 1
        }
        return 0
    })
    descArr.Add(2, 3, 1)
    fmt.Println("Custom desc:", descArr.Slice(), "index of 1:", descArr.Search(1))
}
```

After execution, the output is:

```text
ComparatorT: [a b c d]
NewSortedTArraySize: [10 20 30]
NewSortedTArrayFromCopy: [1 2 3] raw: [3 1 2]
NewSortedTArrayFrom: [1 2 3] raw: [1 2 3]
ComparatorTStr: [1 10 2]
Custom desc: [3 2 1] index of 1: 2
```

### Features of Generic Arrays

Generic arrays provide the following advantages:

1. **Type Safety**: Catches type errors at compile time instead of failing on runtime type assertions.
2. **Better IDE Support**: Enables accurate auto-completion and type inference.
3. **Performance**: Avoids `any` boxing and type-assertion overhead.
4. **Backward Compatibility**: Coexists seamlessly with traditional `Array`, `IntArray`, and `StrArray` types, sharing the same underlying implementation.

:::tip
For new projects, prefer `TArray[T comparable]` and `SortedTArray[T comparable]` for stronger type safety and a cleaner developer experience.
:::

## Traditional Array Types

The traditional array types below are widely used in earlier versions and remain fully supported.

### Ordinary Array

```go
package main

import (
    "fmt"

    "github.com/gogf/gf/v2/container/garray"
)

func main() {
    // Create a concurrency-safe int array
    a := garray.NewIntArray(true)

    // Add data items
    for i := 0; i < 10; i++ {
        a.Append(i)
    }

    // Get the current array length
    fmt.Println(a.Len())

    // Get the current slice of items
    fmt.Println(a.Slice())

    // Get the item at a specified index
    fmt.Println(a.Get(6))

    // Insert a data item after a specified index
    _ = a.InsertAfter(9, 11)
    // Insert a data item before a specified index
    _ = a.InsertBefore(10, 10)
    fmt.Println(a.Slice())

    // Modify the data item at a specified index
    _ = a.Set(0, 100)
    fmt.Println(a.Slice())

    // Search for a data item and return the matched index
    fmt.Println(a.Search(5))

    // Remove the data item at a specified index
    a.Remove(0)
    fmt.Println(a.Slice())

    // Concurrency-safe write-lock operation
    a.LockFunc(func(array []int) {
        // Change the last item to 100
        array[len(array)-1] = 100
    })

    // Concurrency-safe read-lock operation
    a.RLockFunc(func(array []int) {
        fmt.Println(array[len(array)-1])
    })

    // Clear the array
    fmt.Println(a.Slice())
    a.Clear()
    fmt.Println(a.Slice())
}
```

After execution, the output is:

```text
10
[0 1 2 3 4 5 6 7 8 9]
6 true
[0 1 2 3 4 5 6 7 8 9 10 11]
[100 1 2 3 4 5 6 7 8 9 10 11]
5
[1 2 3 4 5 6 7 8 9 10 11]
100
[1 2 3 4 5 6 7 8 9 10 100]
[]
```

### Sorted Array

The methods of sorted arrays are similar to ordinary arrays, with automatic sorting and uniqueness filtering capabilities.

```go
package main

import (
    "fmt"

    "github.com/gogf/gf/v2/container/garray"
)

func main() {
    // Custom sorted array in descending order (SortedIntArray defaults to ascending order)
    a := garray.NewSortedArray(func(v1, v2 any) int {
        if v1.(int) < v2.(int) {
            return 1
        }
        if v1.(int) > v2.(int) {
            return -1
        }
        return 0
    })

    // Add data
    a.Add(2)
    a.Add(3)
    a.Add(1)
    fmt.Println(a.Slice())

    // Add duplicate data
    a.Add(3)
    fmt.Println(a.Slice())

    // Search for data, returning the matched element's index (or -1 if not found)
    fmt.Println(a.Search(1))

    // Enable uniqueness (automatically deduplicates existing items)
    a.SetUnique(true)
    fmt.Println(a.Slice())
    a.Add(1)
    fmt.Println(a.Slice())
}
```

After execution, the output is:

```text
[3 2 1]
[3 3 2 1]
3
[3 2 1]
[3 2 1]
```

### `Iterator*` Array Traversal

```go
package main

import (
    "fmt"

    "github.com/gogf/gf/v2/container/garray"
    "github.com/gogf/gf/v2/frame/g"
)

func main() {
    array := garray.NewStrArrayFrom(g.SliceStr{"a", "b", "c"})
    // Iterator is an alias of IteratorAsc, which iterates the array readonly in ascending order.
    // Returning true continues iterating; returning false stops immediately.
    array.Iterator(func(k int, v string) bool {
        fmt.Println(k, v)
        return true
    })
    // IteratorDesc iterates the array readonly in descending order.
    // Returning true continues iterating; returning false stops immediately.
    array.IteratorDesc(func(k int, v string) bool {
        fmt.Println(k, v)
        return true
    })

    // Output:
    // 0 a
    // 1 b
    // 2 c
    // 2 c
    // 1 b
    // 0 a
}
```

### `Pop*` Array Item Pop

```go
package main

import (
    "fmt"

    "github.com/gogf/gf/v2/container/garray"
)

func main() {
    array := garray.NewFrom([]any{1, 2, 3, 4, 5, 6, 7, 8, 9})

    // Any Pop* function picks, deletes, and returns items from the array.
    fmt.Println(array.PopLeft())
    fmt.Println(array.PopLefts(2))
    fmt.Println(array.PopRight())
    fmt.Println(array.PopRights(2))

    // Output:
    // 1 true
    // [2 3]
    // 9 true
    // [7 8]
}
```

### `Rand/PopRand` Random Access/Pop

```go
package main

import (
    "fmt"

    "github.com/gogf/gf/v2/container/garray"
    "github.com/gogf/gf/v2/frame/g"
)

func main() {
    array := garray.NewFrom(g.Slice{1, 2, 3, 4, 5, 6, 7, 8, 9})

    // Randomly retrieve and return 2 items from the array without deleting them.
    fmt.Println(array.Rands(2))

    // Randomly pick, delete, and return one item from the array.
    fmt.Println(array.PopRand())
}
```

### `Contains/ContainsI` Containment Check

```go
package main

import (
    "fmt"

    "github.com/gogf/gf/v2/container/garray"
)

func main() {
    var array garray.StrArray
    array.Append("a")
    fmt.Println(array.Contains("a"))
    fmt.Println(array.Contains("A"))
    fmt.Println(array.ContainsI("A"))

    // Output:
    // true
    // false
    // true
}
```

### `FilterEmpty/FilterNil` Null Value Filtering

```go
package main

import (
    "fmt"

    "github.com/gogf/gf/v2/container/garray"
    "github.com/gogf/gf/v2/frame/g"
)

func main() {
    array1 := garray.NewFrom(g.Slice{0, 1, 2, nil, "", g.Slice{}, "john"})
    array2 := garray.NewFrom(g.Slice{0, 1, 2, nil, "", g.Slice{}, "john"})
    fmt.Printf("%#v\n", array1.FilterNil().Slice())
    fmt.Printf("%#v\n", array2.FilterEmpty().Slice())

    // Output:
    // []interface {}{0, 1, 2, "", []interface {}{}, "john"}
    // []interface {}{1, 2, "john"}
}
```

### `Reverse` Array Reversal

```go
package main

import (
    "fmt"

    "github.com/gogf/gf/v2/container/garray"
    "github.com/gogf/gf/v2/frame/g"
)

func main() {
    array := garray.NewFrom(g.Slice{1, 5, 3})

    // Reverse reverses the elements of the array in place.
    fmt.Println(array.Reverse().Slice())

    // Output:
    // [3 5 1]
}
```

### `Shuffle` Random Sorting

```go
package main

import (
    "fmt"

    "github.com/gogf/gf/v2/container/garray"
    "github.com/gogf/gf/v2/frame/g"
)

func main() {
    array := garray.NewFrom(g.Slice{1, 2, 3, 4, 5, 6, 7, 8, 9})

    // Shuffle randomly shuffles the array elements.
    fmt.Println(array.Shuffle().Slice())
}
```

### `Walk` Traversal Modification

```go
package main

import (
    "fmt"

    "github.com/gogf/gf/v2/container/garray"
    "github.com/gogf/gf/v2/frame/g"
)

func main() {
    var array garray.StrArray
    tables := g.SliceStr{"user", "user_detail"}
    prefix := "gf_"
    array.Append(tables...)
    // Add prefix to each table name.
    array.Walk(func(value string) string {
        return prefix + value
    })
    fmt.Println(array.Slice())

    // Output:
    // [gf_user gf_user_detail]
}
```

### `Join` Array Item Join

```go
package main

import (
    "fmt"

    "github.com/gogf/gf/v2/container/garray"
    "github.com/gogf/gf/v2/frame/g"
)

func main() {
    array := garray.NewFrom(g.Slice{"a", "b", "c", "d"})
    fmt.Println(array.Join(","))

    // Output:
    // a,b,c,d
}
```

### `Chunk` Array Chunking

```go
package main

import (
    "fmt"

    "github.com/gogf/gf/v2/container/garray"
    "github.com/gogf/gf/v2/frame/g"
)

func main() {
    array := garray.NewFrom(g.Slice{1, 2, 3, 4, 5, 6, 7, 8, 9})

    // Chunk splits an array into multiple sub-slices of the given size.
    // The last chunk may contain fewer than size elements.
    fmt.Println(array.Chunk(2))

    // Output:
    // [[1 2] [3 4] [5 6] [7 8] [9]]
}
```

### `Merge` Array Merging

```go
package main

import (
    "fmt"

    "github.com/gogf/gf/v2/container/garray"
    "github.com/gogf/gf/v2/frame/g"
)

func main() {
    array1 := garray.NewFrom(g.Slice{1, 2})
    array2 := garray.NewFrom(g.Slice{3, 4})
    slice1 := g.Slice{5, 6}
    slice2 := []int{7, 8}
    slice3 := []string{"9", "0"}
    fmt.Println(array1.Slice())
    array1.Merge(array1)
    array1.Merge(array2)
    array1.Merge(slice1)
    array1.Merge(slice2)
    array1.Merge(slice3)
    fmt.Println(array1.Slice())

    // Output:
    // [1 2]
    // [1 2 1 2 3 4 5 6 7 8 9 0]
}
```

### `JSON` Serialization/Deserialization

All container types under the `garray` module (including generic `TArray[T]` and `SortedTArray[T]`) implement the standard library `encoding/json` serialization and deserialization interfaces.

1. `Marshal`

```go
package main

import (
    "encoding/json"
    "fmt"

    "github.com/gogf/gf/v2/container/garray"
)

func main() {
    type Student struct {
        Id     int
        Name   string
        Scores *garray.IntArray
    }
    s := Student{
        Id:     1,
        Name:   "john",
        Scores: garray.NewIntArrayFrom([]int{100, 99, 98}),
    }
    b, _ := json.Marshal(s)
    fmt.Println(string(b))
}
```

After execution, the output is:

```text
{"Id":1,"Name":"john","Scores":[100,99,98]}
```

2. `Unmarshal`

```go
package main

import (
    "encoding/json"
    "fmt"

    "github.com/gogf/gf/v2/container/garray"
)

func main() {
    b := []byte(`{"Id":1,"Name":"john","Scores":[100,99,98]}`)
    type Student struct {
        Id     int
        Name   string
        Scores *garray.IntArray
    }
    s := Student{}
    _ = json.Unmarshal(b, &s)
    fmt.Println(s)
}
```

After execution, the output is:

```text
{1 john [100,99,98]}
```
