---
title: "数组类型-方法介绍"
url: "https://goframe.org/docs/components/container-garray-funcs"
markdown_url: "https://goframe.org/docs/components/container-garray-funcs.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "组件列表"
category: "组件列表 / 数据结构 / 数组类型-garray"
published: "2024-10-21"
updated: "2026-12-21"
description: "全面介绍GoFrame框架garray数组类型的常用方法，涵盖普通数组（以StrArray为例）、v2.10+泛型数组构造器（TArray[T comparable]与SortedTArray[T comparable]）以及排序数组特有方法（Add、SetUnique、SetComparator、SetSorter）。详细列出Append、InsertBefore/InsertAfter、Filter/FilterNil/FilterEmpty、RemoveValues、Range（含负数end与省略end语义）、SubSlice、Sort、DeepCopy等完整签名与可运行示例。"
keywords: ["GoFrame", "GoFrame框架", "garray", "数组操作", "方法介绍", "StrArray", "TArray", "SortedTArray", "Filter", "FilterNil", "RemoveValues", "DeepCopy", "Range", "SubSlice", "SetUnique", "SetComparator", "SetSorter"]
---

# 数组类型-方法介绍

:::tip
以下以 `StrArray` 为主展示普通数组常用方法，文末补充泛型数组构造器（`TArray[T comparable]` / `SortedTArray[T comparable]`）及排序数组特有方法。更多方法及示例请参考代码文档：[https://pkg.go.dev/github.com/gogf/gf/v2/container/garray](https://pkg.go.dev/github.com/gogf/gf/v2/container/garray)
:::

## `Append`

- 说明：向数组的尾部追加一个或多个元素。`Append` 是 `PushRight` 的别名。
- 格式：

```go
Append(value ...string) *StrArray
```

- 示例：建立一个空数组，设置完数据后，并在数组尾部追加新的数据。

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

- 说明：返回数组指定索引处的数据；若索引越界，则返回对应元素类型的零值（`StrArray` 为 `""`）。
- 格式：

```go
At(index int) (value string)
```

- 示例：建立一个数组，获取 `index` 为 `2` 的元素。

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

- 说明：将数组按指定大小 `size` 分割为多个子切片，返回值为 `[][]string`。最后一个子切片的长度可能小于 `size`。
- 格式：

```go
Chunk(size int) [][]string
```

- 示例：建立一个数组，并将其按每组 3 个元素进行拆分。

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

- 说明：清空当前数组中的所有数据。
- 格式：

```go
Clear() *StrArray
```

- 示例：建立一个空数组，赋值后清空数组数据。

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

- 说明：克隆当前数组，返回一个与当前数组内容及并发安全属性一致的新数组（浅拷贝底层切片元素）。对于排序数组（`SortedTArray` / `Sorted*Array`），自 `v2.10.7` 起克隆实例会同时保留原数组的唯一性标记（`SetUnique`）与自定义排序器（`SetSorter`）。
- 格式：

```go
Clone() (newArray *StrArray)
```

- 示例：建立一个空数组，赋值后克隆出一个新数组。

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

- 说明：判断数组是否包含给定的字符串值（严格区分大小写），返回值为 `bool`。
- 格式：

```go
Contains(value string) bool
```

- 示例：判断是否包含指定数据 `"e"` 和 `"z"`。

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

- 说明：判断数组是否包含给定的字符串值（不区分大小写，仅字符串数组提供），返回值为 `bool`。
- 格式：

```go
ContainsI(value string) bool
```

- 示例：判断是否包含指定数据 `"E"` 和 `"z"`。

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

- 说明：统计每个值在数组中出现的次数，返回值为 `map[string]int`。
- 格式：

```go
CountValues() map[string]int
```

- 示例：统计数组中每个字符串出现的次数。

```go
func ExampleStrArray_CountValues() {
	s := garray.NewStrArrayFrom(g.SliceStr{"a", "b", "c", "c", "c", "d", "d"})
	fmt.Println(s.CountValues())

	// Output:
	// map[a:1 b:1 c:3 d:2]
}
```

## `DeepCopy`

- 说明：实现深拷贝接口，对数组本身及其中的每个元素进行深拷贝并返回新实例（返回类型为 `any`，使用时按实际类型断言；当接收者为 `nil` 时返回 `nil`）。所有数组类型（含 `TArray[T]` 与 `SortedTArray[T]`）均实现了该方法；对于排序数组，自 `v2.10.7` 起深拷贝同样会保留原数组的唯一性标记（`SetUnique`）与自定义排序器（`SetSorter`）。
- 格式：

```go
DeepCopy() any
```

- 示例：对泛型结构体指针数组进行深拷贝，验证修改新数组元素不会影响原数组。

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

- 说明：从指定的开始位置 `startIndex` 起，使用指定的 `value` 填充 `num` 个元素。若 `startIndex < 0` 或超出当前数组边界，则返回 `error`。
- 格式：

```go
Fill(startIndex int, num int, value string) error
```

- 示例：从 `index` 为 `2` 的位置起，用字符串 `"here"` 填充 3 个元素。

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

- 说明：通过自定义回调函数 `filter` 遍历并过滤数组元素。当 `filter(index, value)` 返回 **`true`** 时**移除**该元素，返回 `false` 时保留该元素并继续遍历。
- 格式：

```go
Filter(filter func(index int, value string) bool) *StrArray
```

- 示例：过滤掉数组中长度为 1 且值为 `"b"` 或 `"d"` 的元素。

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

- 说明：过滤数组中的所有空值元素（例如 `0`、`nil`、`false`、`""`、空切片/空 map 等；对于 `StrArray` 即过滤空字符串 `""`）。
- 格式：

```go
FilterEmpty() *StrArray
```

- 示例：过滤数组中的空字符串。

```go
func ExampleStrArray_FilterEmpty() {
	s := garray.NewStrArrayFrom(g.SliceStr{"a", "b", "", "c", "", "", "d"})
	fmt.Println(s.FilterEmpty())

	// Output:
	// ["a","b","c","d"]
}
```

## `FilterNil`

- 说明：移除数组中的所有 `nil` 元素（底层使用 `empty.IsNil` 判定，可识别 `typed nil` 指针）。
  - 注意：该方法提供于 `Array`、`TArray[T comparable]`、`SortedArray` 与 `SortedTArray[T comparable]`；由于 `int` 和 `string` 不存在 `nil` 值，`IntArray`、`StrArray`、`SortedIntArray`、`SortedStrArray` 不包含此方法。
- 格式：

```go
// TArray[T comparable]
FilterNil() *TArray[T]

// Array
FilterNil() *Array
```

- 示例：使用 `TArray[*string]` 过滤其中的 `nil` 指针元素。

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

- 说明：返回数组中指定 `index` 处的值及是否找到标识 `found`（索引有效为 `true`，越界为 `false`）。
- 格式：

```go
Get(index int) (value string, found bool)
```

- 示例：获取数组 `index` 为 `3` 的值。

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

- 说明：在数组中指定 `index` 的位置之后插入一个或多个值 `values`，返回值为 `error`（`index` 越界时返回错误）。
- 格式：

```go
InsertAfter(index int, values ...string) error
```

- 示例：在 `index` 为 `1` 的元素之后插入多个字符串。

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

- 说明：在数组中指定 `index` 的位置之前插入一个或多个值 `values`，返回值为 `error`（`index` 越界时返回错误）。
- 格式：

```go
InsertBefore(index int, values ...string) error
```

- 示例：在 `index` 为 `1` 的元素之前插入多个字符串。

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

- 说明：将当前数组元素转换为 `[]any`（`[]interface{}`）返回。
- 格式：

```go
Interfaces() []any
```

- 示例：将数组转换为 `[]any` 并打印。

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

- 说明：判断当前数组是否为空，为空返回 `true`，否则返回 `false`。
- 格式：

```go
IsEmpty() bool
```

- 示例：判断两个数组是否为空。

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

- 说明：按升序只读遍历数组，是 `IteratorAsc` 的别名；回调函数 `f` 返回 `true` 继续遍历，返回 `false` 立即停止。
- 格式：

```go
Iterator(f func(k int, v string) bool)
```

- 示例：建立一个数组并对其进行遍历。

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

- 说明：根据给定的回调函数 `f`，按索引升序对数组进行只读遍历；如果 `f` 返回 `true` 则继续遍历，返回 `false` 则停止遍历。
- 格式：

```go
IteratorAsc(f func(k int, v string) bool)
```

- 示例：建立一个数组并按升序遍历。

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

- 说明：根据给定的回调函数 `f`，按索引降序对数组进行只读遍历；如果 `f` 返回 `true` 则继续遍历，返回 `false` 则停止遍历。
- 格式：

```go
IteratorDesc(f func(k int, v string) bool)
```

- 示例：建立一个数组并按降序遍历。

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

- 说明：使用给定的字符串连接符 `glue` 将数组元素连接为一个字符串。
- 格式：

```go
Join(glue string) string
```

- 示例：使用连接符 `","` 将数组中的字符串连接起来。

```go
func ExampleStrArray_Join() {
	s := garray.NewStrArrayFrom(g.SliceStr{"a", "b", "c"})
	fmt.Println(s.Join(","))

	// Output:
	// a,b,c
}
```

## `Len`

- 说明：返回数组当前的元素个数。
- 格式：

```go
Len() int
```

- 示例：初始化数组并获取其长度。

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

- 说明：在写锁保护下执行回调函数 `f`，可直接安全地对底层切片执行批量读写操作。
- 格式：

```go
LockFunc(f func(array []string)) *StrArray
```

- 示例：在写锁保护下修改数组最后一个元素。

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

- 说明：实现标准库 `json.Marshaler` 接口，支持直接使用 `json.Marshal` 序列化为 JSON 数组。
- 格式：

```go
MarshalJSON() ([]byte, error)
```

- 示例：将包含 `*garray.StrArray` 字段的结构体序列化为 JSON 字符串。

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

- 说明：将指定参数 `array` 的内容合并追加到当前数组中。参数 `array` 可以是任意 `garray` 容器类型或任意 Go 切片类型（会自动转换元素类型）。`Append` 仅接收同类型的变长元素参数，而 `Merge` 支持合并其他数组容器或任意切片。
- 格式：

```go
Merge(array any) *StrArray
```

- 示例：建立两个数组 `s1` 和 `s2`，并将 `s2` 的数据合并到 `s1` 中。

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

- 说明：创建一个空字符串数组。`safe` 为可选参数，用于控制是否开启并发安全，默认为 `false`。
- 格式：

```go
NewStrArray(safe ...bool) *StrArray
```

- 示例：建立一个空数组并追加元素（默认非并发安全）。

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

- 说明：基于给定切片创建字符串数组（直接引用原底层切片，不复制）。`safe` 为可选并发安全开关，默认为 `false`。
- 格式：

```go
NewStrArrayFrom(array []string, safe ...bool) *StrArray
```

- 示例：根据指定切片创建字符串数组。

```go
func ExampleNewStrArrayFrom() {
	s := garray.NewStrArrayFrom(g.SliceStr{"We", "are", "GF", "fans", "!"})
	fmt.Println(s.Slice(), s.Len(), cap(s.Slice()))

	// Output:
	// [We are GF fans !] 5 5
}
```

## `NewStrArrayFromCopy`

- 说明：基于给定切片的副本创建字符串数组，与原切片数据隔离。`safe` 为可选并发安全开关，默认为 `false`。
- 格式：

```go
NewStrArrayFromCopy(array []string, safe ...bool) *StrArray
```

- 示例：根据指定切片的拷贝创建字符串数组。

```go
func ExampleNewStrArrayFromCopy() {
	s := garray.NewStrArrayFromCopy(g.SliceStr{"We", "are", "GF", "fans", "!"})
	fmt.Println(s.Slice(), s.Len(), cap(s.Slice()))

	// Output:
	// [We are GF fans !] 5 5
}
```

## `NewStrArraySize`

- 说明：按指定的初始长度 `size` 与容量 `cap` 创建字符串数组。`safe` 为可选并发安全开关，默认为 `false`。
- 格式：

```go
NewStrArraySize(size int, cap int, safe ...bool) *StrArray
```

- 示例：建立一个长度为 `3`、容量为 `5` 的数组并赋值（索引 `3` 超出当前长度，设置失败）。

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

- 说明：用指定值 `value` 将数组填充到目标长度 `|size|`。如果 `size` 为正数，则从数组右侧填充；如果 `size` 为负数，则从数组左侧填充；如果 `|size|` 小于等于当前数组长度，则不做任何修改。
- 格式：

```go
Pad(size int, value string) *StrArray
```

- 示例：先从右侧用 `"here"` 填充到长度为 `7`，再从左侧用 `"there"` 填充到长度为 `10`。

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

- 说明：从数组左侧弹出一个元素并返回。当数组为空时，`found` 返回 `false`。
- 格式：

```go
PopLeft() (value string, found bool)
```

- 示例：弹出最左侧的元素并打印剩余数据。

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

- 说明：从数组左侧弹出 `size` 个元素并返回。如果 `size` 大于数组长度，则弹出并返回全部元素；如果 `size <= 0` 或数组为空，则返回 `nil`。自 `v2.10.7` 起，返回的切片与原数组彻底隔离底层可写内存（限制返回切片容量或重分配原数组底层切片），向返回切片或原数组继续追加元素时不会互相覆盖数据。
- 格式：

```go
PopLefts(size int) []string
```

- 示例：弹出最左侧的 2 个元素并打印弹出结果与剩余数据。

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

- 说明：从数组中随机弹出 1 个元素并返回。如果数组为空，则 `found` 返回 `false`。
- 格式：

```go
PopRand() (value string, found bool)
```

- 示例：随机弹出 1 个元素并打印。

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

- 说明：从数组中随机弹出 `size` 个元素并返回。如果 `size <= 0` 或数组为空，则返回 `nil`。
- 格式：

```go
PopRands(size int) []string
```

- 示例：随机弹出 2 个元素并打印。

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

- 说明：从数组右侧弹出一个元素并返回。当数组为空时，`found` 返回 `false`。
- 格式：

```go
PopRight() (value string, found bool)
```

- 示例：弹出最右侧的元素并打印剩余数据。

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

- 说明：从数组右侧弹出 `size` 个元素并返回。如果 `size` 大于数组长度，则弹出并返回全部元素；如果 `size <= 0` 或数组为空，则返回 `nil`。自 `v2.10.7` 起，返回的切片与原数组彻底隔离底层可写内存（部分弹出时复制返回切片，全部弹出时重分配原数组底层切片），后续追加元素不会互相覆盖数据。
- 格式：

```go
PopRights(size int) []string
```

- 示例：弹出最右侧的 2 个元素并打印弹出结果与剩余数据。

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

- 说明：向数组左侧（头部）压入一个或多个元素。
- 格式：

```go
PushLeft(value ...string) *StrArray
```

- 示例：从左侧压入多个字符串并打印结果。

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

- 说明：向数组右侧（尾部）压入一个或多个元素，等同于 `Append`。
- 格式：

```go
PushRight(value ...string) *StrArray
```

- 示例：从右侧压入多个字符串并打印结果。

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

- 说明：从数组中随机读取 1 个元素（不删除原元素）。如果数组为空，则 `found` 为 `false`。
- 格式：

```go
Rand() (value string, found bool)
```

- 示例：随机读取一个字符串。

```go
func ExampleStrArray_Rand() {
	s := garray.NewStrArrayFrom(g.SliceStr{"a", "b", "c", "d", "e", "f", "g", "h"})
	fmt.Println(s.Rand())

	// May Output:
	// c true
}
```

## `Rands`

- 说明：从数组中随机读取 `size` 个元素（可重复抽样，不删除原元素）。
- 格式：

```go
Rands(size int) []string
```

- 示例：随机读取 3 个字符串。

```go
func ExampleStrArray_Rands() {
	s := garray.NewStrArrayFrom(g.SliceStr{"a", "b", "c", "d", "e", "f", "g", "h"})
	fmt.Println(s.Rands(3))

	// May Output:
	// [e h e]
}
```

## `Range`

- 说明：获取数组中指定索引范围 `[start:end]` 的数据，行为类似切片截取 `array[start:end]`。在并发安全模式下返回切片拷贝，非并发安全模式下返回底层切片视图。
  - 若 `start < 0`，自动修正为 `0`。
  - 若省略 `end` 参数（如 `Range(start)`），则从 `start` 一直截取到数组末尾。
  - 若 `end` 为负数（如 `Range(2, -1)`），表示从数组末尾倒数计算结束位置（`end + len(array)`，该行为在 `v2.10.6` 中已完整修复并支持）。
  - 若最终计算的 `start > offsetEnd`，返回 `nil`。
- 格式：

```go
Range(start int, end ...int) []string
```

- 示例：演示常规范围、负数 `end` 倒数截取以及省略 `end` 截取到末尾。

```go
func ExampleStrArray_Range() {
	s := garray.NewStrArrayFrom(g.SliceStr{"a", "b", "c", "d", "e", "f", "g", "h"})
	fmt.Println(s.Range(2, 5))  // 索引 [2, 5)
	fmt.Println(s.Range(2, -1)) // 索引 [2, len-1)，倒数排除最后 1 个元素
	fmt.Println(s.Range(5))     // 省略 end，从索引 5 截取到末尾

	// Output:
	// [c d e]
	// [c d e f g]
	// [f g h]
}
```

## `Remove`

- 说明：移除数组中位于 `index` 处的元素并返回该元素；如果 `index` 越界，则 `found` 返回 `false`。
- 格式：

```go
Remove(index int) (value string, found bool)
```

- 示例：移除 `index` 为 `1` 的元素。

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

- 说明：移除数组中首个匹配指定值 `value` 的元素；如果找到并成功移除则返回 `true`，否则返回 `false`。
- 格式：

```go
RemoveValue(value string) bool
```

- 示例：移除数组中值为 `"b"` 的元素。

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

- 说明：按给定的多个值 `values` 批量移除数组中的匹配元素（对每个传入值移除一个匹配项）。
- 格式：

```go
RemoveValues(values ...string)
```

- 示例：一次性移除数组中的 `"b"` 和 `"d"`。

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

- 说明：使用给定的切片 `array` 从头部起依次替换当前数组中的元素（若新切片短于原数组，原数组后续元素保持不变）。
- 格式：

```go
Replace(array []string) *StrArray
```

- 示例：替换数组前两个元素。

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

- 说明：将整个数组原地反转，例如 `["a","m","c"]` 反转为 `["c","m","a"]`。
- 格式：

```go
Reverse() *StrArray
```

- 示例：初始化数组后执行反转操作并打印。

```go
func ExampleStrArray_Reverse() {
	s := garray.NewStrArrayFrom(g.SliceStr{"a", "m", "c"})
	fmt.Println(s.Reverse())

	// Output:
	// ["c","m","a"]
}
```

## `RLockFunc`

- 说明：在读锁保护下执行回调函数 `f`，可并发安全地批量读取底层切片元素。
- 格式：

```go
RLockFunc(f func(array []string)) *StrArray
```

- 示例：在读锁保护下遍历并打印数组元素。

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

- 说明：在数组中搜索指定的元素，返回其索引位置；如果未找到则返回 `-1`。
- 格式：

```go
Search(value string) int
```

- 示例：搜索字符串 `"e"` 和 `"z"`。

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

- 说明：设置数组中指定位置 `index` 的值为 `value`；如果 `index < 0` 或超出当前数组长度，则返回 `error`。
- 格式：

```go
Set(index int, value string) error
```

- 示例：建立长度为 `3`、容量为 `5` 的数组并赋值（索引 `3` 超出当前长度，设置失败）。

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

- 说明：直接使用给定的切片 `array` 替换底层切片数据。
- 格式：

```go
SetArray(array []string) *StrArray
```

- 示例：设置数组内容并打印。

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

- 说明：将数组中的元素随机打乱排列。
- 格式：

```go
Shuffle() *StrArray
```

- 示例：将数组随机乱序后打印。

```go
func ExampleStrArray_Shuffle() {
	s := garray.NewStrArrayFrom(g.SliceStr{"a", "b", "c", "d", "e", "f", "g", "h"})
	fmt.Println(s.Shuffle())

	// May Output:
	// ["a","c","e","d","b","g","f","h"]
}
```

## `Slice`

- 说明：返回数组的底层切片数据。注意：在并发安全模式下返回一份数据拷贝，在非并发安全模式下直接返回底层切片引用。
- 格式：

```go
Slice() []string
```

- 示例：获取并打印数组的切片数据。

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

- 说明：对数组内容进行排序。可选参数 `reverse` 控制排序方向：默认（不传或传 `false`）为**升序**，传入 `true` 为**降序**。
- 格式：

```go
Sort(reverse ...bool) *StrArray
```

- 示例：分别演示默认升序排序与传入 `true` 降序排序。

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

- 说明：通过自定义比较函数 `less` 对数组内容进行排序。当 `less(v1, v2)` 返回 `true` 时，表示 `v1` 排在 `v2` 之前。
- 格式：

```go
SortFunc(less func(v1, v2 string) bool) *StrArray
```

- 示例：分别使用自定义函数按降序和升序排序。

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

- 说明：将当前数组格式化为类似 JSON 数组的字符串形式返回。
- 格式：

```go
String() string
```

- 示例：将数组转换为 `string` 并打印。

```go
func ExampleStrArray_String() {
	s := garray.NewStrArrayFrom(g.SliceStr{"a", "b", "c"})
	fmt.Println(s.String())

	// Output:
	// ["a","b","c"]
}
```

## `SubSlice`

- 说明：根据给定的偏移量 `offset` 与可选长度 `length` 截取数组的子切片。在并发安全模式下返回拷贝数据，非并发安全模式下返回底层切片视图。
  - 当 `offset >= 0` 时从数组起始位置偏移；当 `offset < 0` 时从数组末尾倒数偏移。
  - 当省略 `length` 时，截取从 `offset` 到数组末尾的全部元素；当 `length > 0` 时最多截取 `length` 个元素；当 `length < 0` 时向前截取 `|length|` 个元素（跨越左边界时返回 `nil`）。
- 格式：

```go
SubSlice(offset int, length ...int) []string
```

- 示例：从索引 `3` 开始截取长度为 `4` 的子切片并打印。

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

- 说明：将数组元素按整数转换后求和。
- 格式：

```go
Sum() (sum int)
```

- 示例：对字符串数组中的数字值进行求和。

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

- 说明：对数组中的重复元素进行去重处理（保留首次出现的顺序）。
- 格式：

```go
Unique() *StrArray
```

- 示例：建立一个包含重复元素的数组，执行去重并打印。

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

- 说明：实现标准库 `json.Unmarshaler` 接口，支持通过 `json.Unmarshal` 将 JSON 数组反序列化到容器中。
- 格式：

```go
UnmarshalJSON(b []byte) error
```

- 示例：将 JSON 字节切片反序列化到包含 `*garray.StrArray` 字段的结构体中。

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

- 说明：实现 `gconv` 反序列化接口，可将 JSON 字符串/字节切片或任意切片值赋给当前数组。
- 格式：

```go
UnmarshalValue(value any) error
```

- 示例：通过 `gconv.Struct` 将不同格式的字段反序列化为 `*garray.StrArray`。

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

- 说明：通过自定义函数 `f` 遍历并原地修改数组中的每个元素。
- 格式：

```go
Walk(f func(value string) string) *StrArray
```

- 示例：遍历数组并为每个字符串添加表前缀。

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

## 泛型数组构造器（`TArray` 与 `SortedTArray`）

从 `v2.10` 起，`garray` 提供满足 `comparable` 类型约束的泛型普通数组 `TArray[T comparable]` 与泛型排序数组 `SortedTArray[T comparable]`，两者分别对应传统 `*Array` 和 `Sorted*Array` 的全套方法（其中 `TArray[T]` 提供 `SortFunc`、`FilterNil`，`SortedTArray[T]` 提供 `Add`、`SetUnique`、`SetComparator`、`SetSorter`、`FilterNil` 等）。

### `TArray[T comparable]` 构造器

```go
func NewTArray[T comparable](safe ...bool) *TArray[T]
func NewTArraySize[T comparable](size int, cap int, safe ...bool) *TArray[T]
func NewTArrayFrom[T comparable](array []T, safe ...bool) *TArray[T]
func NewTArrayFromCopy[T comparable](array []T, safe ...bool) *TArray[T]
```

### `SortedTArray[T comparable]` 构造器

```go
func NewSortedTArray[T comparable](comparator func(a, b T) int, safe ...bool) *SortedTArray[T]
func NewSortedTArraySize[T comparable](cap int, comparator func(a, b T) int, safe ...bool) *SortedTArray[T]
func NewSortedTArrayFrom[T comparable](array []T, comparator func(a, b T) int, safe ...bool) *SortedTArray[T]
func NewSortedTArrayFromCopy[T comparable](array []T, comparator func(a, b T) int, safe ...bool) *SortedTArray[T]
```

- 说明：
  - `comparator` 约定返回值 `< 0` 表示 `a < b`（`a` 排在 `b` 前），`= 0` 表示 `a == b`，`> 0` 表示 `a > b`（`a` 排在 `b` 后）；若传入 `nil`，则默认使用 `gutil.ComparatorTStr`。
  - `NewSortedTArrayFrom` 会直接对传入切片原地排序并持有引用；`NewSortedTArrayFromCopy` 会先拷贝切片再排序。

---

## 排序数组特有方法（`SortedTArray` / `Sorted*Array`）

以下方法专属于排序数组（以 `SortedTArray[T comparable]` 为例，`SortedArray`、`SortedIntArray`、`SortedStrArray` 同样具备对应能力）：

### `Add`

- 说明：向排序数组中添加一个或多个元素，插入后自动维持有序状态（是 `SortedTArray.Append` 的别名）。若开启了 `SetUnique(true)`，已存在的等值元素会被自动忽略。
- 格式：

```go
Add(values ...T) *SortedTArray[T]
```

- 示例：向泛型排序数组添加多个元素，自动保持有序。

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

- 说明：开启或关闭排序数组的唯一性约束。当从 `false` 切换为 `true` 时，会立即对当前数组中的重复元素执行一次去重，且后续 `Add`/`Append` 将自动跳过重复项。
- 格式：

```go
SetUnique(unique bool) *SortedTArray[T]
```

- 示例：开启唯一性约束后自动去重，后续添加重复元素不会重复写入。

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

- 说明：动态设置或更换排序数组的比较函数，并立即使用新比较函数对数组重新排序。若 `comparator` 为 `nil`，则回退为 `gutil.ComparatorTStr`。
- 格式：

```go
SetComparator(comparator func(a, b T) int)
```

- 示例：将排序数组从升序动态切换为降序。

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

- 说明：自定义排序数组底层使用的排序算法函数，并立即用新排序函数重排当前数组；若传入 `nil`，则恢复默认的 `slices.SortFunc` 排序实现。
- 格式：

```go
SetSorter(sorter func(values []T, comparator func(a, b T) int))
```

- 示例：使用标准库 `slices.SortStableFunc` 作为自定义稳定排序器。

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
