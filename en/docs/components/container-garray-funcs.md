---
title: "Array - Methods"
url: "https://goframe.org/en/docs/components/container-garray-funcs"
markdown_url: "https://goframe.org/en/docs/components/container-garray-funcs.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Components"
category: "Components / Data Structures / 数组类型-garray"
published: "2024-11-24"
updated: "2026-12-21"
description: "Comprehensive method reference for GoFrame's garray package, covering common array operations (illustrated with StrArray), v2.10+ generic array constructors (TArray[T comparable] and SortedTArray[T comparable]), and sorted-array-specific methods (Add, SetUnique, SetComparator, SetSorter). Includes verified signatures and runnable examples for Append, InsertBefore/InsertAfter, Filter/FilterNil/FilterEmpty, RemoveValues, Range (including negative and omitted end), SubSlice, Sort, DeepCopy, and more."
keywords: ["GoFrame", "GoFrame Framework", "garray", "array manipulation", "method reference", "StrArray", "TArray", "SortedTArray", "Filter", "FilterNil", "RemoveValues", "DeepCopy", "Range", "SubSlice", "SetUnique", "SetComparator", "SetSorter"]
---

# Array - Methods

:::tip
The common array methods below are illustrated primarily using `StrArray`, followed by dedicated sections for v2.10+ generic array constructors (`TArray[T comparable]` / `SortedTArray[T comparable]`) and sorted-array-specific methods. For the complete API, refer to the code documentation: [https://pkg.go.dev/github.com/gogf/gf/v2/container/garray](https://pkg.go.dev/github.com/gogf/gf/v2/container/garray)
:::

## `Append`

- Description: Append one or more items to the end of the array. `Append` is an alias for `PushRight`.
- Format:

```go
Append(value ...string) *StrArray
```

- Example: Create an empty array, set initial data, and append new items to the end.

```go
func ExampleStrArray_Append() {
	s := garray.NewStrArray()
	s.SetArray(g.SliceStr{"We", "are", "GF", "fans"})
	s.Append("a", "b", "c")
	fmt.Println(s)

	// Output:
	// ["We","are","GF","fans","a","b","c"]
}
```

## `At`

- Description: Return the element at the specified index; returns the element type's zero value (`""` for `StrArray`) if the index is out of bounds.
- Format:

```go
At(index int) (value string)
```

- Example: Create an array and retrieve the element at `index` `2`.

```go
func ExampleStrArray_At() {
	s := garray.NewStrArrayFrom(g.SliceStr{"We", "are", "GF", "fans", "!"})
	sAt := s.At(2)
	fmt.Println(sAt)

	// Output:
	// GF
}
```

## `Chunk`

- Description: Split the array into multiple sub-slices of the specified `size`, returning `[][]string`. The last chunk may contain fewer elements than `size`.
- Format:

```go
Chunk(size int) [][]string
```

- Example: Create an array and split it into chunks of 3 elements.

```go
func ExampleStrArray_Chunk() {
	s := garray.NewStrArrayFrom(g.SliceStr{"a", "b", "c", "d", "e", "f", "g", "h"})
	r := s.Chunk(3)
	fmt.Println(r)

	// Output:
	// [[a b c] [d e f] [g h]]
}
```

## `Clear`

- Description: Remove all elements from the current array.
- Format:

```go
Clear() *StrArray
```

- Example: Create an array, populate it, and clear all its elements.

```go
func ExampleStrArray_Clear() {
	s := garray.NewStrArray()
	s.SetArray(g.SliceStr{"a", "b", "c", "d", "e", "f", "g", "h"})
	fmt.Println(s)
	fmt.Println(s.Clear())
	fmt.Println(s)

	// Output:
	// ["a","b","c","d","e","f","g","h"]
	// []
	// []
}
```

## `Clone`

- Description: Clone the current array and return a new array with identical elements and concurrency-safety setting (shallow copy of slice elements). For sorted arrays (`SortedTArray` / `Sorted*Array`), starting from `v2.10.7`, the cloned instance also preserves the uniqueness flag (`SetUnique`) and custom sorter (`SetSorter`).
- Format:

```go
Clone() (newArray *StrArray)
```

- Example: Create an array, populate it, and clone it into a new array.

```go
func ExampleStrArray_Clone() {
	s := garray.NewStrArray()
	s.SetArray(g.SliceStr{"a", "b", "c", "d", "e", "f", "g", "h"})
	r := s.Clone()
	fmt.Println(r)
	fmt.Println(s)

	// Output:
	// ["a","b","c","d","e","f","g","h"]
	// ["a","b","c","d","e","f","g","h"]
}
```

## `Contains`

- Description: Check whether the array contains the given string value (case-sensitive). Returns `bool`.
- Format:

```go
Contains(value string) bool
```

- Example: Check whether the array contains `"e"` and `"z"`.

```go
func ExampleStrArray_Contains() {
	s := garray.NewStrArray()
	s.SetArray(g.SliceStr{"a", "b", "c", "d", "e", "f", "g", "h"})
	fmt.Println(s.Contains("e"))
	fmt.Println(s.Contains("z"))

	// Output:
	// true
	// false
}
```

## `ContainsI`

- Description: Check whether the array contains the given string value (case-insensitive; available on string arrays). Returns `bool`.
- Format:

```go
ContainsI(value string) bool
```

- Example: Check whether the array contains `"E"` and `"z"` ignoring case.

```go
func ExampleStrArray_ContainsI() {
	s := garray.NewStrArray()
	s.SetArray(g.SliceStr{"a", "b", "c", "d", "e", "f", "g", "h"})
	fmt.Println(s.ContainsI("E"))
	fmt.Println(s.ContainsI("z"))

	// Output:
	// true
	// false
}
```

## `CountValues`

- Description: Count the number of occurrences of each value in the array, returning `map[string]int`.
- Format:

```go
CountValues() map[string]int
```

- Example: Count the occurrences of each string in the array.

```go
func ExampleStrArray_CountValues() {
	s := garray.NewStrArrayFrom(g.SliceStr{"a", "b", "c", "c", "c", "d", "d"})
	fmt.Println(s.CountValues())

	// Output:
	// map[a:1 b:1 c:3 d:2]
}
```

## `DeepCopy`

- Description: Perform a deep copy of the array and every element inside it, returning the copied instance as `any` (assert to the concrete type when using; returns `nil` if the receiver is `nil`). Implemented by all array types including `TArray[T]` and `SortedTArray[T]`; for sorted arrays, starting from `v2.10.7`, `DeepCopy` also preserves the uniqueness flag (`SetUnique`) and custom sorter (`SetSorter`).
- Format:

```go
DeepCopy() any
```

- Example: Deep copy a generic array of struct pointers and verify mutations are isolated.

```go
func ExampleTArray_DeepCopy() {
	type Item struct {
		Name string
	}
	a := garray.NewTArrayFrom([]*Item{{Name: "go"}, {Name: "gf"}})
	copied := a.DeepCopy().(*garray.TArray[*Item])
	copied.At(0).Name = "goframe"

	fmt.Println(a.At(0).Name)
	fmt.Println(copied.At(0).Name)

	// Output:
	// go
	// goframe
}
```

## `Fill`

- Description: Fill `num` elements with `value` starting at `startIndex`. Returns an `error` if `startIndex < 0` or out of bounds.
- Format:

```go
Fill(startIndex int, num int, value string) error
```

- Example: Fill 3 entries starting at `index` `2` with `"here"`.

```go
func ExampleStrArray_Fill() {
	s := garray.NewStrArrayFrom(g.SliceStr{"a", "b", "c", "d", "e", "f", "g", "h"})
	_ = s.Fill(2, 3, "here")
	fmt.Println(s)

	// Output:
	// ["a","b","here","here","here","f","g","h"]
}
```

## `Filter`

- Description: Iterate through the array and filter elements using a custom callback `filter`. Elements for which `filter(index, value)` returns **`true`** are **removed**; returning `false` keeps the element.
- Format:

```go
Filter(filter func(index int, value string) bool) *StrArray
```

- Example: Remove elements equal to `"b"` or `"d"`.

```go
func ExampleStrArray_Filter() {
	s := garray.NewStrArrayFrom(g.SliceStr{"a", "b", "c", "d", "e"})
	s.Filter(func(index int, value string) bool {
		return value == "b" || value == "d"
	})
	fmt.Println(s)

	// Output:
	// ["a","c","e"]
}
```

## `FilterEmpty`

- Description: Remove all empty elements from the array (e.g., `0`, `nil`, `false`, `""`, empty slices/maps; for `StrArray`, empty strings `""`).
- Format:

```go
FilterEmpty() *StrArray
```

- Example: Filter out empty strings from the array.

```go
func ExampleStrArray_FilterEmpty() {
	s := garray.NewStrArrayFrom(g.SliceStr{"a", "b", "", "c", "", "", "d"})
	fmt.Println(s.FilterEmpty())

	// Output:
	// ["a","b","c","d"]
}
```

## `FilterNil`

- Description: Remove all `nil` elements from the array (uses `empty.IsNil` internally, which detects `typed nil` pointers as well).
  - Note: Available on `Array`, `TArray[T comparable]`, `SortedArray`, and `SortedTArray[T comparable]`. Not present on `IntArray`, `StrArray`, `SortedIntArray`, or `SortedStrArray` because `int` and `string` cannot be `nil`.
- Format:

```go
// TArray[T comparable]
FilterNil() *TArray[T]

// Array
FilterNil() *Array
```

- Example: Filter out `nil` pointer elements from a `TArray[*string]`.

```go
func ExampleTArray_FilterNil() {
	s1, s2 := "go", "gf"
	arr := garray.NewTArrayFrom([]*string{&s1, nil, &s2, nil})
	arr.FilterNil()
	fmt.Println(arr.Len())
	arr.Iterator(func(k int, v *string) bool {
		fmt.Println(k, *v)
		return true
	})

	// Output:
	// 2
	// 0 go
	// 1 gf
}
```

## `Get`

- Description: Return the element at `index` along with a boolean `found` indicating whether the index is within bounds (`true` if found, `false` otherwise).
- Format:

```go
Get(index int) (value string, found bool)
```

- Example: Retrieve the element at `index` `3`.

```go
func ExampleStrArray_Get() {
	s := garray.NewStrArrayFrom(g.SliceStr{"We", "are", "GF", "fans", "!"})
	sGet, sBool := s.Get(3)
	fmt.Println(sGet, sBool)

	// Output:
	// fans true
}
```

## `InsertAfter`

- Description: Insert one or more `values` immediately after the specified `index`. Returns an `error` if `index` is out of bounds.
- Format:

```go
InsertAfter(index int, values ...string) error
```

- Example: Insert multiple strings after `index` `1`.

```go
func ExampleStrArray_InsertAfter() {
	s := garray.NewStrArray()
	s.SetArray(g.SliceStr{"a", "b", "c", "d"})
	_ = s.InsertAfter(1, "here", "too")
	fmt.Println(s.Slice())

	// Output:
	// [a b here too c d]
}
```

## `InsertBefore`

- Description: Insert one or more `values` immediately before the specified `index`. Returns an `error` if `index` is out of bounds.
- Format:

```go
InsertBefore(index int, values ...string) error
```

- Example: Insert multiple strings before `index` `1`.

```go
func ExampleStrArray_InsertBefore() {
	s := garray.NewStrArray()
	s.SetArray(g.SliceStr{"a", "b", "c", "d"})
	_ = s.InsertBefore(1, "here", "first")
	fmt.Println(s.Slice())

	// Output:
	// [a here first b c d]
}
```

## `Interfaces`

- Description: Return the current array elements as `[]any` (`[]interface{}`).
- Format:

```go
Interfaces() []any
```

- Example: Convert the array to `[]any` and print it.

```go
func ExampleStrArray_Interfaces() {
	s := garray.NewStrArray()
	s.SetArray(g.SliceStr{"a", "b", "c", "d", "e", "f", "g", "h"})
	r := s.Interfaces()
	fmt.Println(r)

	// Output:
	// [a b c d e f g h]
}
```

## `IsEmpty`

- Description: Check whether the array is empty. Returns `true` if empty, `false` otherwise.
- Format:

```go
IsEmpty() bool
```

- Example: Check whether two arrays are empty.

```go
func ExampleStrArray_IsEmpty() {
	s := garray.NewStrArrayFrom(g.SliceStr{"a", "b", "", "c", "", "", "d"})
	fmt.Println(s.IsEmpty())
	s1 := garray.NewStrArray()
	fmt.Println(s1.IsEmpty())

	// Output:
	// false
	// true
}
```

## `Iterator`

- Description: Iterate over the array in ascending index order (read-only). Alias of `IteratorAsc`. Returning `true` from `f` continues iteration; returning `false` stops it.
- Format:

```go
Iterator(f func(k int, v string) bool)
```

- Example: Create an array and traverse it.

```go
func ExampleStrArray_Iterator() {
	s := garray.NewStrArrayFrom(g.SliceStr{"a", "b", "c"})
	s.Iterator(func(k int, v string) bool {
		fmt.Println(k, v)
		return true
	})

	// Output:
	// 0 a
	// 1 b
	// 2 c
}
```

## `IteratorAsc`

- Description: Iterate over the array in ascending index order (read-only) with callback `f`. Returning `true` continues iteration; returning `false` stops it.
- Format:

```go
IteratorAsc(f func(k int, v string) bool)
```

- Example: Create an array and traverse it in ascending order.

```go
func ExampleStrArray_IteratorAsc() {
	s := garray.NewStrArrayFrom(g.SliceStr{"a", "b", "c"})
	s.IteratorAsc(func(k int, v string) bool {
		fmt.Println(k, v)
		return true
	})

	// Output:
	// 0 a
	// 1 b
	// 2 c
}
```

## `IteratorDesc`

- Description: Iterate over the array in descending index order (read-only) with callback `f`. Returning `true` continues iteration; returning `false` stops it.
- Format:

```go
IteratorDesc(f func(k int, v string) bool)
```

- Example: Create an array and traverse it in descending order.

```go
func ExampleStrArray_IteratorDesc() {
	s := garray.NewStrArrayFrom(g.SliceStr{"a", "b", "c"})
	s.IteratorDesc(func(k int, v string) bool {
		fmt.Println(k, v)
		return true
	})

	// Output:
	// 2 c
	// 1 b
	// 0 a
}
```

## `Join`

- Description: Concatenate all array elements into a single string separated by `glue`.
- Format:

```go
Join(glue string) string
```

- Example: Join the strings in the array using `","`.

```go
func ExampleStrArray_Join() {
	s := garray.NewStrArrayFrom(g.SliceStr{"a", "b", "c"})
	fmt.Println(s.Join(","))

	// Output:
	// a,b,c
}
```

## `Len`

- Description: Return the current length of the array.
- Format:

```go
Len() int
```

- Example: Initialize an array and print its length.

```go
func ExampleStrArray_Len() {
	s := garray.NewStrArray()
	s.SetArray(g.SliceStr{"a", "b", "c", "d", "e", "f", "g", "h"})
	fmt.Println(s.Len())

	// Output:
	// 8
}
```

## `LockFunc`

- Description: Execute callback `f` under a write lock, allowing safe batch modifications directly on the underlying slice.
- Format:

```go
LockFunc(f func(array []string)) *StrArray
```

- Example: Modify the last element of the array under a write lock.

```go
func ExampleStrArray_LockFunc() {
	s := garray.NewStrArrayFrom(g.SliceStr{"a", "b", "c"})
	s.LockFunc(func(array []string) {
		array[len(array)-1] = "GF fans"
	})
	fmt.Println(s)

	// Output:
	// ["a","b","GF fans"]
}
```

## `MarshalJSON`

- Description: Implement the standard library `json.Marshaler` interface so the array serializes directly as a JSON array via `json.Marshal`.
- Format:

```go
MarshalJSON() ([]byte, error)
```

- Example: Marshal a struct containing a `*garray.StrArray` field into JSON.

```go
func ExampleStrArray_MarshalJSON() {
	type Student struct {
		Id      int
		Name    string
		Lessons *garray.StrArray
	}
	s := Student{
		Id:      1,
		Name:    "john",
		Lessons: garray.NewStrArrayFrom([]string{"Math", "English", "Music"}),
	}
	b, _ := json.Marshal(s)
	fmt.Println(string(b))

	// Output:
	// {"Id":1,"Name":"john","Lessons":["Math","English","Music"]}
}
```

## `Merge`

- Description: Merge the contents of `array` into the current array. `array` can be any `garray` container or any Go slice type (elements are converted automatically). Unlike `Append`, which takes variadic elements of the array's element type, `Merge` accepts other container or slice types.
- Format:

```go
Merge(array any) *StrArray
```

- Example: Create two arrays `s1` and `s2`, and merge `s2` into `s1`.

```go
func ExampleStrArray_Merge() {
	s1 := garray.NewStrArray()
	s2 := garray.NewStrArray()
	s1.SetArray(g.SliceStr{"a", "b", "c"})
	s2.SetArray(g.SliceStr{"d", "e", "f"})
	s1.Merge(s2)
	fmt.Println(s1)

	// Output:
	// ["a","b","c","d","e","f"]
}
```

## `NewStrArray`

- Description: Create a new empty string array. The optional boolean parameter `safe` enables concurrency safety (`false` by default).
- Format:

```go
NewStrArray(safe ...bool) *StrArray
```

- Example: Create an empty array (non-concurrent-safe by default) and append elements.

```go
func ExampleNewStrArray() {
	s := garray.NewStrArray()
	s.Append("We")
	s.Append("are")
	s.Append("GF")
	s.Append("Fans")
	fmt.Println(s.Slice())

	// Output:
	// [We are GF Fans]
}
```

## `NewStrArrayFrom`

- Description: Create a new string array backed directly by the given slice (without copying). The optional `safe` parameter controls concurrency safety (`false` by default).
- Format:

```go
NewStrArrayFrom(array []string, safe ...bool) *StrArray
```

- Example: Create a string array from an existing slice.

```go
func ExampleNewStrArrayFrom() {
	s := garray.NewStrArrayFrom(g.SliceStr{"We", "are", "GF", "fans", "!"})
	fmt.Println(s.Slice(), s.Len(), cap(s.Slice()))

	// Output:
	// [We are GF fans !] 5 5
}
```

## `NewStrArrayFromCopy`

- Description: Create a new string array from a copy of the given slice so it is isolated from external slice mutations. The optional `safe` parameter controls concurrency safety (`false` by default).
- Format:

```go
NewStrArrayFromCopy(array []string, safe ...bool) *StrArray
```

- Example: Create a string array from a copy of an existing slice.

```go
func ExampleNewStrArrayFromCopy() {
	s := garray.NewStrArrayFromCopy(g.SliceStr{"We", "are", "GF", "fans", "!"})
	fmt.Println(s.Slice(), s.Len(), cap(s.Slice()))

	// Output:
	// [We are GF fans !] 5 5
}
```

## `NewStrArraySize`

- Description: Create a new string array with the specified initial `size` and `cap`. The optional `safe` parameter controls concurrency safety (`false` by default).
- Format:

```go
NewStrArraySize(size int, cap int, safe ...bool) *StrArray
```

- Example: Create an array with length `3` and capacity `5`, then set elements (setting index `3` fails because it exceeds the current length).

```go
func ExampleNewStrArraySize() {
	s := garray.NewStrArraySize(3, 5)
	_ = s.Set(0, "We")
	_ = s.Set(1, "are")
	_ = s.Set(2, "GF")
	_ = s.Set(3, "fans")
	fmt.Println(s.Slice(), s.Len(), cap(s.Slice()))

	// Output:
	// [We are GF] 3 5
}
```

## `Pad`

- Description: Pad the array to length `|size|` using `value`. If `size` is positive, padding is added to the right; if `size` is negative, padding is added to the left; if `|size|` is less than or equal to the current length, no padding occurs.
- Format:

```go
Pad(size int, value string) *StrArray
```

- Example: Pad to length `7` on the right with `"here"`, then pad to length `10` on the left with `"there"`.

```go
func ExampleStrArray_Pad() {
	s := garray.NewStrArrayFrom(g.SliceStr{"a", "b", "c"})
	s.Pad(7, "here")
	fmt.Println(s)
	s.Pad(-10, "there")
	fmt.Println(s)

	// Output:
	// ["a","b","c","here","here","here","here"]
	// ["there","there","there","a","b","c","here","here","here","here"]
}
```

## `PopLeft`

- Description: Pop and return one item from the left side of the array. When the array is empty, `found` is `false`.
- Format:

```go
PopLeft() (value string, found bool)
```

- Example: Pop the leftmost item and print the remaining array.

```go
func ExampleStrArray_PopLeft() {
	s := garray.NewStrArray()
	s.SetArray(g.SliceStr{"a", "b", "c", "d"})
	s.PopLeft()
	fmt.Println(s.Slice())

	// Output:
	// [b c d]
}
```

## `PopLefts`

- Description: Pop and return `size` items from the left side of the array. If `size` exceeds the array length, all items are popped and returned. If `size <= 0` or the array is empty, returns `nil`. Starting from `v2.10.7`, the returned slice no longer shares writable backing memory with the array (its capacity is capped or the array's backing slice is reallocated), so subsequent appends cannot overwrite each other.
- Format:

```go
PopLefts(size int) []string
```

- Example: Pop the leftmost 2 items and print both the popped slice and remaining array.

```go
func ExampleStrArray_PopLefts() {
	s := garray.NewStrArray()
	s.SetArray(g.SliceStr{"a", "b", "c", "d", "e", "f", "g", "h"})
	r := s.PopLefts(2)
	fmt.Println(r)
	fmt.Println(s)

	// Output:
	// [a b]
	// ["c","d","e","f","g","h"]
}
```

## `PopRand`

- Description: Randomly pop and return one item from the array. When the array is empty, `found` is `false`.
- Format:

```go
PopRand() (value string, found bool)
```

- Example: Randomly pop 1 item and print it.

```go
func ExampleStrArray_PopRand() {
	s := garray.NewStrArray()
	s.SetArray(g.SliceStr{"a", "b", "c", "d", "e", "f", "g", "h"})
	r, _ := s.PopRand()
	fmt.Println(r)

	// May Output:
	// e
}
```

## `PopRands`

- Description: Randomly pop and return `size` items from the array. If `size <= 0` or the array is empty, returns `nil`.
- Format:

```go
PopRands(size int) []string
```

- Example: Randomly pop 2 items and print them.

```go
func ExampleStrArray_PopRands() {
	s := garray.NewStrArray()
	s.SetArray(g.SliceStr{"a", "b", "c", "d", "e", "f", "g", "h"})
	r := s.PopRands(2)
	fmt.Println(r)

	// May Output:
	// [e c]
}
```

## `PopRight`

- Description: Pop and return one item from the right side of the array. When the array is empty, `found` is `false`.
- Format:

```go
PopRight() (value string, found bool)
```

- Example: Pop the rightmost item and print the remaining array.

```go
func ExampleStrArray_PopRight() {
	s := garray.NewStrArray()
	s.SetArray(g.SliceStr{"a", "b", "c", "d"})
	s.PopRight()
	fmt.Println(s.Slice())

	// Output:
	// [a b c]
}
```

## `PopRights`

- Description: Pop and return `size` items from the right side of the array. If `size` exceeds the array length, all items are popped and returned. If `size <= 0` or the array is empty, returns `nil`. Starting from `v2.10.7`, the returned slice no longer shares writable backing memory with the array (cloned on partial pops, or reallocated on full pops), preventing subsequent appends from overwriting popped items.
- Format:

```go
PopRights(size int) []string
```

- Example: Pop the rightmost 2 items and print both the popped slice and remaining array.

```go
func ExampleStrArray_PopRights() {
	s := garray.NewStrArray()
	s.SetArray(g.SliceStr{"a", "b", "c", "d", "e", "f", "g", "h"})
	r := s.PopRights(2)
	fmt.Println(r)
	fmt.Println(s)

	// Output:
	// [g h]
	// ["a","b","c","d","e","f"]
}
```

## `PushLeft`

- Description: Push one or more items onto the left side (beginning) of the array.
- Format:

```go
PushLeft(value ...string) *StrArray
```

- Example: Push multiple strings onto the left side and print the result.

```go
func ExampleStrArray_PushLeft() {
	s := garray.NewStrArray()
	s.SetArray(g.SliceStr{"a", "b", "c", "d"})
	s.PushLeft("We", "are", "GF", "fans")
	fmt.Println(s.Slice())

	// Output:
	// [We are GF fans a b c d]
}
```

## `PushRight`

- Description: Push one or more items onto the right side (end) of the array. Equivalent to `Append`.
- Format:

```go
PushRight(value ...string) *StrArray
```

- Example: Push multiple strings onto the right side and print the result.

```go
func ExampleStrArray_PushRight() {
	s := garray.NewStrArray()
	s.SetArray(g.SliceStr{"a", "b", "c", "d"})
	s.PushRight("We", "are", "GF", "fans")
	fmt.Println(s.Slice())

	// Output:
	// [a b c d We are GF fans]
}
```

## `Rand`

- Description: Randomly select and return one item from the array without removing it. Returns `found = false` if the array is empty.
- Format:

```go
Rand() (value string, found bool)
```

- Example: Randomly select one string from the array.

```go
func ExampleStrArray_Rand() {
	s := garray.NewStrArrayFrom(g.SliceStr{"a", "b", "c", "d", "e", "f", "g", "h"})
	fmt.Println(s.Rand())

	// May Output:
	// c true
}
```

## `Rands`

- Description: Randomly select and return `size` items from the array (with replacement, without deleting them).
- Format:

```go
Rands(size int) []string
```

- Example: Randomly select 3 strings from the array.

```go
func ExampleStrArray_Rands() {
	s := garray.NewStrArrayFrom(g.SliceStr{"a", "b", "c", "d", "e", "f", "g", "h"})
	fmt.Println(s.Rands(3))

	// May Output:
	// [e h e]
}
```

## `Range`

- Description: Retrieve items within the specified index range `[start:end]`, similar to `array[start:end]`. Returns a slice copy in concurrent-safe mode, or a view of the underlying slice otherwise.
  - If `start < 0`, it is clamped to `0`.
  - If `end` is omitted (e.g., `Range(start)`), all elements from `start` through the end of the array are returned.
  - If `end` is negative (e.g., `Range(2, -1)`), it counts backward from the end of the array (`end + len(array)`, fixed and fully supported in `v2.10.6`).
  - If the resolved `start > offsetEnd`, returns `nil`.
- Format:

```go
Range(start int, end ...int) []string
```

- Example: Retrieve a standard range, a negative-`end` range, and an open-ended range.

```go
func ExampleStrArray_Range() {
	s := garray.NewStrArrayFrom(g.SliceStr{"a", "b", "c", "d", "e", "f", "g", "h"})
	fmt.Println(s.Range(2, 5))  // indices [2, 5)
	fmt.Println(s.Range(2, -1)) // indices [2, len-1), excluding the last element
	fmt.Println(s.Range(5))     // omitted end: from index 5 to the end

	// Output:
	// [c d e]
	// [c d e f g]
	// [f g h]
}
```

## `Remove`

- Description: Remove and return the item at `index`. If `index` is out of bounds, `found` returns `false`.
- Format:

```go
Remove(index int) (value string, found bool)
```

- Example: Remove the element at `index` `1`.

```go
func ExampleStrArray_Remove() {
	s := garray.NewStrArray()
	s.SetArray(g.SliceStr{"a", "b", "c", "d"})
	s.Remove(1)
	fmt.Println(s.Slice())

	// Output:
	// [a c d]
}
```

## `RemoveValue`

- Description: Remove the first occurrence of `value` from the array. Returns `true` if found and removed, otherwise `false`.
- Format:

```go
RemoveValue(value string) bool
```

- Example: Remove `"b"` from the array.

```go
func ExampleStrArray_RemoveValue() {
	s := garray.NewStrArray()
	s.SetArray(g.SliceStr{"a", "b", "c", "d"})
	s.RemoveValue("b")
	fmt.Println(s.Slice())

	// Output:
	// [a c d]
}
```

## `RemoveValues`

- Description: Remove multiple specified values from the array (removes one matching occurrence for each passed value).
- Format:

```go
RemoveValues(values ...string)
```

- Example: Remove `"b"` and `"d"` in a single call.

```go
func ExampleStrArray_RemoveValues() {
	s := garray.NewStrArrayFrom(g.SliceStr{"a", "b", "c", "d", "e"})
	s.RemoveValues("b", "d")
	fmt.Println(s.Slice())

	// Output:
	// [a c e]
}
```

## `Replace`

- Description: Replace elements of the current array from the beginning using the specified slice `array` (trailing elements beyond `len(array)` remain unchanged).
- Format:

```go
Replace(array []string) *StrArray
```

- Example: Replace the first two elements of the array.

```go
func ExampleStrArray_Replace() {
	s := garray.NewStrArray()
	s.SetArray(g.SliceStr{"We", "are", "GF", "fans", "!"})
	fmt.Println(s.Slice())
	s.Replace(g.SliceStr{"Happy", "coding"})
	fmt.Println(s.Slice())

	// Output:
	// [We are GF fans !]
	// [Happy coding GF fans !]
}
```

## `Reverse`

- Description: Reverse all elements in the array in place, e.g., `["a","m","c"]` becomes `["c","m","a"]`.
- Format:

```go
Reverse() *StrArray
```

- Example: Initialize an array, reverse it, and print the result.

```go
func ExampleStrArray_Reverse() {
	s := garray.NewStrArrayFrom(g.SliceStr{"a", "m", "c"})
	fmt.Println(s.Reverse())

	// Output:
	// ["c","m","a"]
}
```

## `RLockFunc`

- Description: Execute callback `f` under a read lock, allowing concurrency-safe read access to the underlying slice.
- Format:

```go
RLockFunc(f func(array []string)) *StrArray
```

- Example: Traverse and print elements inside a read lock.

```go
func ExampleStrArray_RLockFunc() {
	s := garray.NewStrArrayFrom(g.SliceStr{"a", "b", "c", "d", "e"})
	s.RLockFunc(func(array []string) {
		for i := 0; i < len(array); i++ {
			fmt.Println(array[i])
		}
	})

	// Output:
	// a
	// b
	// c
	// d
	// e
}
```

## `Search`

- Description: Search for `value` in the array and return its index, or `-1` if not found.
- Format:

```go
Search(value string) int
```

- Example: Search for `"e"` and `"z"` in the array.

```go
func ExampleStrArray_Search() {
	s := garray.NewStrArray()
	s.SetArray(g.SliceStr{"a", "b", "c", "d", "e", "f", "g", "h"})
	fmt.Println(s.Search("e"))
	fmt.Println(s.Search("z"))

	// Output:
	// 4
	// -1
}
```

## `Set`

- Description: Set the element at `index` to `value`. Returns an `error` if `index < 0` or out of bounds.
- Format:

```go
Set(index int, value string) error
```

- Example: Create an array of length `3` and capacity `5`, then set elements (setting index `3` fails due to length constraint).

```go
func ExampleStrArray_Set() {
	s := garray.NewStrArraySize(3, 5)
	_ = s.Set(0, "We")
	_ = s.Set(1, "are")
	_ = s.Set(2, "GF")
	_ = s.Set(3, "fans")
	fmt.Println(s.Slice())

	// Output:
	// [We are GF]
}
```

## `SetArray`

- Description: Replace the underlying slice with the given `array`.
- Format:

```go
SetArray(array []string) *StrArray
```

- Example: Set the underlying slice and print the result.

```go
func ExampleStrArray_SetArray() {
	s := garray.NewStrArray()
	s.SetArray(g.SliceStr{"We", "are", "GF", "fans", "!"})
	fmt.Println(s.Slice())

	// Output:
	// [We are GF fans !]
}
```

## `Shuffle`

- Description: Randomly shuffle the elements of the array in place.
- Format:

```go
Shuffle() *StrArray
```

- Example: Shuffle the array and print the result.

```go
func ExampleStrArray_Shuffle() {
	s := garray.NewStrArrayFrom(g.SliceStr{"a", "b", "c", "d", "e", "f", "g", "h"})
	fmt.Println(s.Shuffle())

	// May Output:
	// ["a","c","e","d","b","g","f","h"]
}
```

## `Slice`

- Description: Return the slice data of the array. In concurrent-safe mode, returns a copy of the underlying slice; otherwise returns a reference to the underlying slice.
- Format:

```go
Slice() []string
```

- Example: Retrieve and print the slice data of the array.

```go
func ExampleStrArray_Slice() {
	s := garray.NewStrArray()
	s.SetArray(g.SliceStr{"a", "b", "c", "d", "e", "f", "g", "h"})
	fmt.Println(s.Slice())

	// Output:
	// [a b c d e f g h]
}
```

## `Sort`

- Description: Sort the array elements. The optional `reverse` parameter controls the sort direction: default (`false` or omitted) sorts in **ascending** order, while `true` sorts in **descending** order.
- Format:

```go
Sort(reverse ...bool) *StrArray
```

- Example: Sort an array in ascending order by default, then in descending order by passing `true`.

```go
func ExampleStrArray_Sort() {
	s := garray.NewStrArrayFrom(g.SliceStr{"b", "d", "a", "c"})
	fmt.Println(s.Sort())
	fmt.Println(s.Sort(true))

	// Output:
	// ["a","b","c","d"]
	// ["d","c","b","a"]
}
```

## `SortFunc`

- Description: Sort the array using a custom comparator function `less`. Returning `true` from `less(v1, v2)` places `v1` before `v2`.
- Format:

```go
SortFunc(less func(v1, v2 string) bool) *StrArray
```

- Example: Sort an array in descending order and then in ascending order using custom functions.

```go
func ExampleStrArray_SortFunc() {
	s := garray.NewStrArrayFrom(g.SliceStr{"b", "c", "a"})
	fmt.Println(s)
	s.SortFunc(func(v1, v2 string) bool {
		return gstr.Compare(v1, v2) > 0
	})
	fmt.Println(s)
	s.SortFunc(func(v1, v2 string) bool {
		return gstr.Compare(v1, v2) < 0
	})
	fmt.Println(s)

	// Output:
	// ["b","c","a"]
	// ["c","b","a"]
	// ["a","b","c"]
}
```

## `String`

- Description: Return a JSON-array-like string representation of the current array.
- Format:

```go
String() string
```

- Example: Convert the array to `string` and print it.

```go
func ExampleStrArray_String() {
	s := garray.NewStrArrayFrom(g.SliceStr{"a", "b", "c"})
	fmt.Println(s.String())

	// Output:
	// ["a","b","c"]
}
```

## `SubSlice`

- Description: Return a sub-slice of the array according to `offset` and optional `length`. Returns a copy in concurrent-safe mode, or a view of the underlying slice otherwise.
  - When `offset >= 0`, starts from the beginning of the array; when `offset < 0`, counts backward from the end.
  - When `length` is omitted, takes all elements from `offset` to the end; when `length > 0`, takes up to `length` elements; when `length < 0`, takes `|length|` elements preceding `offset` (returns `nil` if crossing the left boundary).
- Format:

```go
SubSlice(offset int, length ...int) []string
```

- Example: Extract a sub-slice of length `4` starting at `index` `3` and print it.

```go
func ExampleStrArray_SubSlice() {
	s := garray.NewStrArray()
	s.SetArray(g.SliceStr{"a", "b", "c", "d", "e", "f", "g", "h"})
	r := s.SubSlice(3, 4)
	fmt.Println(r)

	// Output:
	// [d e f g]
}
```

## `Sum`

- Description: Convert elements to integers and return their sum.
- Format:

```go
Sum() (sum int)
```

- Example: Sum numeric string values stored in the array.

```go
func ExampleStrArray_Sum() {
	s := garray.NewStrArray()
	s.SetArray(g.SliceStr{"3", "5", "10"})
	a := s.Sum()
	fmt.Println(a)

	// Output:
	// 18
}
```

## `Unique`

- Description: Remove duplicate elements from the array while preserving the order of first appearance.
- Format:

```go
Unique() *StrArray
```

- Example: Create an array with duplicates, deduplicate it, and print the result.

```go
func ExampleStrArray_Unique() {
	s := garray.NewStrArray()
	s.SetArray(g.SliceStr{"a", "b", "c", "c", "c", "d", "d"})
	fmt.Println(s.Unique())

	// Output:
	// ["a","b","c","d"]
}
```

## `UnmarshalJSON`

- Description: Implement the standard library `json.Unmarshaler` interface so JSON arrays can be unmarshaled via `json.Unmarshal`.
- Format:

```go
UnmarshalJSON(b []byte) error
```

- Example: Unmarshal JSON bytes into a struct containing a `*garray.StrArray` field.

```go
func ExampleStrArray_UnmarshalJSON() {
	b := []byte(`{"Id":1,"Name":"john","Lessons":["Math","English","Sport"]}`)
	type Student struct {
		Id      int
		Name    string
		Lessons *garray.StrArray
	}
	s := Student{}
	_ = json.Unmarshal(b, &s)
	fmt.Println(s)

	// Output:
	// {1 john ["Math","English","Sport"]}
}
```

## `UnmarshalValue`

- Description: Implement the `gconv` unmarshaling interface to populate the array from JSON strings/bytes or arbitrary slice values.
- Format:

```go
UnmarshalValue(value any) error
```

- Example: Unmarshal fields of different source types into `*garray.StrArray` via `gconv.Struct`.

```go
func ExampleStrArray_UnmarshalValue() {
	type Student struct {
		Name    string
		Lessons *garray.StrArray
	}
	var s *Student
	_ = gconv.Struct(g.Map{
		"name":    "john",
		"lessons": []byte(`["Math","English","Sport"]`),
	}, &s)
	fmt.Println(s)

	var s1 *Student
	_ = gconv.Struct(g.Map{
		"name":    "john",
		"lessons": g.SliceStr{"Math", "English", "Sport"},
	}, &s1)
	fmt.Println(s1)

	// Output:
	// &{john ["Math","English","Sport"]}
	// &{john ["Math","English","Sport"]}
}
```

## `Walk`

- Description: Iterate through the array and transform each element in place with callback `f`.
- Format:

```go
Walk(f func(value string) string) *StrArray
```

- Example: Add a table prefix to every string in the array.

```go
func ExampleStrArray_Walk() {
	var array garray.StrArray
	tables := g.SliceStr{"user", "user_detail"}
	prefix := "gf_"
	array.Append(tables...)
	// Add prefix for given table names.
	array.Walk(func(value string) string {
		return prefix + value
	})
	fmt.Println(array.Slice())

	// Output:
	// [gf_user gf_user_detail]
}
```

---

## Generic Array Constructors (`TArray` & `SortedTArray`)

Starting from `v2.10`, `garray` provides generic normal array `TArray[T comparable]` and generic sorted array `SortedTArray[T comparable]`, offering the full set of methods corresponding to `*Array` and `Sorted*Array` (including `SortFunc` and `FilterNil` on `TArray[T]`, and `Add`, `SetUnique`, `SetComparator`, `SetSorter`, and `FilterNil` on `SortedTArray[T]`).

### `TArray[T comparable]` Constructors

```go
func NewTArray[T comparable](safe ...bool) *TArray[T]
func NewTArraySize[T comparable](size int, cap int, safe ...bool) *TArray[T]
func NewTArrayFrom[T comparable](array []T, safe ...bool) *TArray[T]
func NewTArrayFromCopy[T comparable](array []T, safe ...bool) *TArray[T]
```

### `SortedTArray[T comparable]` Constructors

```go
func NewSortedTArray[T comparable](comparator func(a, b T) int, safe ...bool) *SortedTArray[T]
func NewSortedTArraySize[T comparable](cap int, comparator func(a, b T) int, safe ...bool) *SortedTArray[T]
func NewSortedTArrayFrom[T comparable](array []T, comparator func(a, b T) int, safe ...bool) *SortedTArray[T]
func NewSortedTArrayFromCopy[T comparable](array []T, comparator func(a, b T) int, safe ...bool) *SortedTArray[T]
```

- Description:
  - `comparator` returns `< 0` if `a < b` (`a` precedes `b`), `0` if `a == b`, and `> 0` if `a > b` (`a` follows `b`). If `nil` is passed, it defaults to `gutil.ComparatorTStr`.
  - `NewSortedTArrayFrom` sorts the provided slice in place and keeps a reference to it; `NewSortedTArrayFromCopy` copies the slice first before sorting.

---

## Sorted-Array-Specific Methods (`SortedTArray` / `Sorted*Array`)

The following methods are specific to sorted arrays (illustrated with `SortedTArray[T comparable]`; `SortedArray`, `SortedIntArray`, and `SortedStrArray` offer the corresponding methods):

### `Add`

- Description: Insert one or more values into the sorted array while automatically maintaining sort order (alias of `SortedTArray.Append`). When `SetUnique(true)` is enabled, duplicate values are ignored.
- Format:

```go
Add(values ...T) *SortedTArray[T]
```

- Example: Add multiple integers to a generic sorted array and maintain ascending order.

```go
func ExampleSortedTArray_Add() {
	s := garray.NewSortedTArray[int](gutil.ComparatorT)
	s.Add(30, 10, 20, 10)
	fmt.Println(s.Slice())

	// Output:
	// [10 10 20 30]
}
```

### `SetUnique`

- Description: Enable or disable uniqueness enforcement on the sorted array. Switching from `false` to `true` immediately deduplicates existing items and prevents duplicate insertions thereafter.
- Format:

```go
SetUnique(unique bool) *SortedTArray[T]
```

- Example: Enable uniqueness to deduplicate existing elements and ignore subsequent duplicates.

```go
func ExampleSortedTArray_SetUnique() {
	s := garray.NewSortedTArrayFrom([]string{"b", "d", "a", "c", "c", "a"}, gutil.ComparatorT)
	s.SetUnique(true)
	s.Add("b", "e")
	fmt.Println(s.Slice())

	// Output:
	// [a b c d e]
}
```

### `SetComparator`

- Description: Dynamically change the comparator used by the sorted array and immediately re-sort existing elements. Passing `nil` falls back to `gutil.ComparatorTStr`.
- Format:

```go
SetComparator(comparator func(a, b T) int)
```

- Example: Switch a sorted array from ascending to descending order at runtime.

```go
func ExampleSortedTArray_SetComparator() {
	s := garray.NewSortedTArrayFrom([]int{3, 1, 4, 2}, gutil.ComparatorT)
	fmt.Println("Asc:", s.Slice())

	s.SetComparator(func(a, b int) int {
		return gutil.ComparatorT(b, a)
	})
	fmt.Println("Desc:", s.Slice())

	// Output:
	// Asc: [1 2 3 4]
	// Desc: [4 3 2 1]
}
```

### `SetSorter`

- Description: Set a custom sorting algorithm for the sorted array and immediately re-sort existing elements. Passing `nil` restores the default `slices.SortFunc` sorter.
- Format:

```go
SetSorter(sorter func(values []T, comparator func(a, b T) int))
```

- Example: Configure the standard library's `slices.SortStableFunc` as a custom stable sorter.

```go
func ExampleSortedTArray_SetSorter() {
	s := garray.NewSortedTArrayFrom([]int{3, 1, 2}, gutil.ComparatorT)
	s.SetSorter(func(values []int, comparator func(a, b int) int) {
		slices.SortStableFunc(values, comparator)
	})
	fmt.Println(s.Slice())

	// Output:
	// [1 2 3]
}
```
