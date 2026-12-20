---
title: "单元测试-gtest"
url: "https://goframe.org/docs/components/test-gtest"
markdown_url: "https://goframe.org/docs/components/test-gtest.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "组件列表"
category: "组件列表 / 单元测试"
published: "2024-10-21"
updated: "2026-12-18"
description: "详细介绍GoFrame框架中test/gtest单元测试模块的使用方法与全部API。gtest基于标准库testing扩展，提供gtest.C用例隔离块、gtest.T测试对象以及Assert/AssertEQ/AssertNE/AssertNQ、大小比较、切片与Map包含、AssertNil等丰富断言，并支持Error、Fatal及testdata辅助读取能力。"
keywords: ["GoFrame", "GoFrame框架", "单元测试", "gtest", "测试断言", "测试框架", "测试用例", "Assert", "AssertEQ", "AssertNE", "AssertNQ", "AssertIN", "AssertNI", "AssertNil", "DataPath", "DataContent", "Error", "Fatal", "goconvey", "testify"]
---

# 单元测试-gtest

## 基本介绍

`gtest` 模块提供了简便化的、轻量级的、常用的单元测试方法。它是基于标准库 `testing` 的功能扩展封装，主要增加了以下特性：

- 单元测试用例多测试项的隔离（通过 `gtest.C`）。
- 增加常用的一系列测试断言方法，同时提供包级函数与 `*gtest.T` 对象方法两种调用形式。
- 断言方法支持多种常见数据类型的比较与包含校验，提高测试编写效率。
- 测试失败时自动输出统一的错误信息与过滤后的调用栈信息。

:::tip
`gtest` 设计为轻量、简便易用，可以满足绝大部分的单元测试场景；如果涉及更复杂的 BDD 或 Mock 测试场景，也可以结合第三方的 `testify`、`goconvey` 等测试框架使用。
:::

**使用方式**：

```go
import "github.com/gogf/gf/v2/test/gtest"
```

**接口文档**：

本章节更新可能不及时，更全面的接口介绍请参考接口文档：
[https://pkg.go.dev/github.com/gogf/gf/v2/test/gtest](https://pkg.go.dev/github.com/gogf/gf/v2/test/gtest)

### 包级函数与 `T` 对象方法

```go
// 包级函数
func C(t *testing.T, f func(t *T))
func Assert(value, expect any)
func AssertEQ(value, expect any)
func AssertNE(value, expect any)
func AssertNQ(value, expect any)
func AssertGT(value, expect any)
func AssertGE(value, expect any)
func AssertLT(value, expect any)
func AssertLE(value, expect any)
func AssertIN(value, expect any)
func AssertNI(value, expect any)
func AssertNil(value any)
func DataPath(names ...string) string
func DataContent(names ...string) string
func Error(message ...any)
func Fatal(message ...any)

// 单元测试用例管理对象（内嵌 *testing.T）
type T struct {
    *testing.T
}
func (t *T) Assert(value, expect any)
func (t *T) AssertEQ(value, expect any)
func (t *T) AssertNE(value, expect any)
func (t *T) AssertNQ(value, expect any)
func (t *T) AssertGT(value, expect any)
func (t *T) AssertGE(value, expect any)
func (t *T) AssertLT(value, expect any)
func (t *T) AssertLE(value, expect any)
func (t *T) AssertIN(value, expect any)
func (t *T) AssertNI(value, expect any)
func (t *T) AssertNil(value any)
func (t *T) Error(message ...any)
func (t *T) Fatal(message ...any)
```

**简要说明**：

1. 使用 `C` 方法创建一个 `Case`，表示一个单元测试用例块。一个单元测试方法可以包含多个 `C`，每一个 `C` 之间通过内部 `recover` 相互隔离，单个 `C` 断言失败只会终止当前 `C` 块并标记 `t.Fail()`，不会影响后续 `C` 块和其他测试函数。
2. 断言方法 `Assert` 支持任意类型的变量比较（内部转换为字符串或按 `map` 键值对比较）；`AssertEQ` 为严格相等断言，会同时校验值与类型（`reflect.TypeOf`）；`AssertNQ` 要求类型与值**同时不相等**。
3. 使用大小比较断言方法（`AssertGT`/`AssertGE`/`AssertLT`/`AssertLE`）时，支持 `string`、有符号整数（`int`～`int64`）、无符号整数（`uint`～`uint64`）以及浮点数（`float32`/`float64`），具体比较类型以第二个参数 `expect` 的 `reflect.Kind` 为准，其中字符串比较为大小写敏感的字典序比较。
4. 包含断言方法 `AssertIN` 及 `AssertNI` 支持 `slice`、`array`、`string` 及 `map` 类型（`map` 类型支持自 `v2.9` 起引入，校验键是否存在）。

用于单元测试的包名既可以使用 `包名_test`，也可直接使用 `包名`（即与被测包同名）。两种使用方式都比较常见，且在 `Go` 官方标准库中也均有涉及。需要注意的是，当需要测试包的私有方法或私有变量时，必须使用与被测包同名的 `包名` 形式；同时，仅用于单元测试的辅助函数（非 `Test*` 函数）一般应定义为私有，避免对外暴露。

## 基本断言方法

### `Assert`

`Assert` 方法用于检查 `value` 和 `expect` 是否相等。当 `expect` 为 `map` 类型时会逐项比较键值对；否则会将两个值转换为字符串（通过 `gconv.String`）进行比较，不相等时触发 `panic`。

```go
func Assert(value, expect any)
```

示例：

```go
gtest.C(t, func(t *gtest.T) {
	t.Assert(1, 1)                                                                // 通过
	t.Assert("hello", "hello")                                                    // 通过
	t.Assert(1, "1")                                                              // 通过，转换为字符串后相等
	t.Assert(map[string]string{"name": "john"}, map[string]string{"name": "john"}) // 通过
})
```

### `AssertEQ`

`AssertEQ` 方法用于检查 `value` 和 `expect` 是否严格相等，即同时检查值相等以及类型一致（`reflect.TypeOf(value) == reflect.TypeOf(expect)`）。

```go
func AssertEQ(value, expect any)
```

示例：

```go
gtest.C(t, func(t *gtest.T) {
	t.AssertEQ(1, 1)                       // 通过
	t.AssertEQ("hello", "hello")           // 通过
	t.AssertEQ(float32(1.0), float32(1.0)) // 通过
	// 以下调用会触发断言失败（类型不同）：
	// t.AssertEQ(1, "1")
	// t.AssertEQ(float32(1.0), float64(1.0))
})
```

### `AssertNE`

`AssertNE` 方法用于检查 `value` 和 `expect` 的值是否不相等（非 `map` 类型会转换为字符串进行比较，`map` 类型则会比较长度与键值对是否完全一致）。

```go
func AssertNE(value, expect any)
```

示例：

```go
gtest.C(t, func(t *gtest.T) {
	t.AssertNE(1, 0)             // 通过
	t.AssertNE("hello", "world") // 通过
	t.AssertNE(1, "0")           // 通过
})
```

### `AssertNQ`

`AssertNQ` 方法用于检查 `value` 和 `expect` 是否**类型与值均不相等**。其内部首先校验 `reflect.TypeOf(value) != reflect.TypeOf(expect)`，随后再调用 `AssertNE(value, expect)` 校验转换后的值也不相等；两者必须同时满足才会通过。

```go
func AssertNQ(value, expect any)
```

:::warning
注意 `AssertNQ` **并非**“只要类型不同就通过”：即使 `value` 与 `expect` 类型不同，如果二者转换为字符串后的值相等（例如 `1` 与 `"1"`、或 `1.0` 与 `1`），`AssertNQ` 仍会触发 `[ASSERT] EXPECT 1 != 1` 断言失败；如果值不同但类型相同（例如 `1` 与 `2`），同样会触发类型相等的断言失败。
:::

示例：

```go
gtest.C(t, func(t *gtest.T) {
	t.AssertNQ(1, "0")                               // 通过，类型不同（int vs string）且值不同（1 != 0）
	t.AssertNQ(float32(123.456), float64(123.4567))  // 通过，类型不同（float32 vs float64）且值不同
	// 以下调用均会触发断言失败：
	// t.AssertNQ(1, "1") // 失败：[ASSERT] EXPECT 1 != 1（字符串化后的值相等）
	// t.AssertNQ(1.0, 1) // 失败：[ASSERT] EXPECT 1 != 1（字符串化后的值相等）
	// t.AssertNQ(1, 2)   // 失败：[ASSERT] EXPECT TYPE 1[int] != 2[int]（类型相同）
})
```

## 比较断言方法

`AssertGT`、`AssertGE`、`AssertLT`、`AssertLE` 四个大小比较方法均支持以下四类数据类型：

- `string`（大小写敏感的字典序比较）
- 有符号整数：`int`、`int8`、`int16`、`int32`、`int64`（统一转为 `int64` 比较）
- 无符号整数：`uint`、`uint8`、`uint16`、`uint32`、`uint64`（统一转为 `uint64` 比较）
- 浮点数：`float32`、`float64`（统一转为 `float64` 比较）

:::note
比较时采用的转换规则**以第二个参数 `expect` 的 `reflect.Kind` 为准**。若 `expect` 不属于上述类型，断言将直接失败并触发 `panic`。
:::

### `AssertGT`

`AssertGT` 方法用于检查 `value` 是否严格大于 `expect`。

```go
func AssertGT(value, expect any)
```

示例：

```go
gtest.C(t, func(t *gtest.T) {
	t.AssertGT(2, 1)                       // 通过（有符号整数）
	t.AssertGT(uint(2), uint(1))           // 通过（无符号整数）
	t.AssertGT("b", "a")                   // 通过（字符串，大小写敏感）
	t.AssertGT(2.1, 2.0)                   // 通过（浮点数）
})
```

### `AssertGE`

`AssertGE` 方法用于检查 `value` 是否大于等于 `expect`。

```go
func AssertGE(value, expect any)
```

示例：

```go
gtest.C(t, func(t *gtest.T) {
	t.AssertGE(2, 1)             // 通过
	t.AssertGE(1, 1)             // 通过
	t.AssertGE(uint(1), uint(1)) // 通过
	t.AssertGE("b", "a")         // 通过
	t.AssertGE("a", "a")         // 通过
})
```

### `AssertLT`

`AssertLT` 方法用于检查 `value` 是否严格小于 `expect`。

```go
func AssertLT(value, expect any)
```

示例：

```go
gtest.C(t, func(t *gtest.T) {
	t.AssertLT(1, 2)             // 通过
	t.AssertLT(uint(1), uint(2)) // 通过
	t.AssertLT("a", "b")         // 通过
	t.AssertLT(2.0, 2.1)         // 通过
})
```

### `AssertLE`

`AssertLE` 方法用于检查 `value` 是否小于等于 `expect`。

```go
func AssertLE(value, expect any)
```

示例：

```go
gtest.C(t, func(t *gtest.T) {
	t.AssertLE(1, 2)             // 通过
	t.AssertLE(1, 1)             // 通过
	t.AssertLE(uint(1), uint(1)) // 通过
	t.AssertLE("a", "b")         // 通过
	t.AssertLE("a", "a")         // 通过
})
```

## 包含断言方法

### `AssertIN`

`AssertIN` 方法用于检查 `value` 是否包含在 `expect` 中。`expect` 可以是切片（`slice`）、数组（`array`）、字符串（`string`）或映射（`map`）类型；当 `value` 为切片时，会校验其中所有元素是否全部包含在 `expect` 中。

```go
func AssertIN(value, expect any)
```

示例：

```go
gtest.C(t, func(t *gtest.T) {
	// 切片与数组类型
	t.AssertIN("a", []string{"a", "b", "c"}) // 通过
	t.AssertIN(1, []int{1, 2, 3})            // 通过
	t.AssertIN(1, [3]int{1, 2, 3})           // 通过

	// 多个值同时检查
	t.AssertIN([]string{"a", "b"}, []string{"a", "b", "c"}) // 通过

	// 字符串子串检查
	t.AssertIN("a", "abc") // 通过

	// Map 键存在检查（v2.9 起支持）
	t.AssertIN("k1", map[string]string{"k1": "v1", "k2": "v2"})                  // 通过
	t.AssertIN(1, map[int]string{1: "v1", 2: "v2"})                              // 通过
	t.AssertIN([]string{"k1", "k2"}, map[string]string{"k1": "v1", "k2": "v2"}) // 通过
})
```

### `AssertNI`

`AssertNI` 方法用于检查 `value` 是否不包含在 `expect` 中。`expect` 可以是切片（`slice`）、数组（`array`）、字符串（`string`）或映射（`map`）类型；当 `value` 为切片时，会校验其中所有元素均不存在于 `expect` 中。

```go
func AssertNI(value, expect any)
```

示例：

```go
gtest.C(t, func(t *gtest.T) {
	// 切片与数组类型
	t.AssertNI("d", []string{"a", "b", "c"}) // 通过
	t.AssertNI(4, []int{1, 2, 3})            // 通过
	t.AssertNI(4, [3]int{1, 2, 3})           // 通过

	// 多个值同时检查
	t.AssertNI([]string{"d", "e"}, []string{"a", "b", "c"}) // 通过

	// 字符串子串检查
	t.AssertNI("d", "abc") // 通过

	// Map 键不存在检查（v2.9 起支持）
	t.AssertNI("k3", map[string]string{"k1": "v1", "k2": "v2"})                  // 通过
	t.AssertNI(3, map[int]string{1: "v1", 2: "v2"})                              // 通过
	t.AssertNI([]string{"k3", "k4"}, map[string]string{"k1": "v1", "k2": "v2"}) // 通过
})
```

### 对 `Map` 类型包含的断言支持

当 `expect` 为 `map` 类型时，`AssertIN` 与 `AssertNI` 会先通过 `gconv.Map` 将 `expect` 转为 `map[string]any`，再检查 `value`（或其展开后的各个元素）对应的键是否存在于该 `map` 中。

#### `AssertIN` 对 `Map` 的支持

```go
package main

import (
	"testing"

	"github.com/gogf/gf/v2/test/gtest"
)

func TestAssertIN_Map(t *testing.T) {
	gtest.C(t, func(t *gtest.T) {
		// 检查单个键是否存在于 Map 中
		t.AssertIN("k1", map[string]string{"k1": "v1", "k2": "v2"})

		// 支持不同类型的键
		t.AssertIN(1, map[int]string{1: "v1", 2: "v2"})

		// 检查多个键是否都存在于 Map 中
		t.AssertIN([]string{"k1", "k2"}, map[string]string{"k1": "v1", "k2": "v2"})
	})
}
```

#### `AssertNI` 对 `Map` 的支持

```go
package main

import (
	"testing"

	"github.com/gogf/gf/v2/test/gtest"
)

func TestAssertNI_Map(t *testing.T) {
	gtest.C(t, func(t *gtest.T) {
		// 检查单个键是否不存在于 Map 中
		t.AssertNI("k3", map[string]string{"k1": "v1", "k2": "v2"})

		// 支持不同类型的键
		t.AssertNI(3, map[int]string{1: "v1", 2: "v2"})

		// 检查多个键是否都不存在于 Map 中
		t.AssertNI([]string{"k3", "k4"}, map[string]string{"k1": "v1", "k2": "v2"})
	})
}
```

## 其他断言方法

### `AssertNil`

`AssertNil` 方法用于检查 `value` 是否为 `nil`（内部基于 `empty.IsNil` 判断，因此带类型的空指针、空切片、空 `map` 等也会判定为 `nil`）。如果 `value` 不为 `nil` 且实现了 `error` 接口，会以 `%+v` 格式触发 `panic`，从而保留 `gerror` 等错误携带的完整堆栈信息。

```go
func AssertNil(value any)
```

示例：

```go
gtest.C(t, func(t *gtest.T) {
	var p *int = nil
	t.AssertNil(nil) // 通过
	t.AssertNil(p)   // 通过
})
```

## 错误处理方法

`gtest` 提供 `Error` 与 `Fatal` 两个主动报错方法，二者均支持包级调用或通过 `*gtest.T` 调用，但在中断范围上有本质区别：

| 方法 | 底层实现 | 中断范围 |
| --- | --- | --- |
| `Error(message ...any)` | 拼接 `[ERROR] ...` 后触发 `panic` | 在 `gtest.C` 中会被 `recover` 捕获，打印错误与过滤后的调用栈并调用 `t.Fail()`，**仅终止当前 `gtest.C` 用例块**，不影响后续用例与测试函数 |
| `Fatal(message ...any)` | 向 `os.Stderr` 输出 `[FATAL] ...` 及过滤后的调用栈，并调用 `os.Exit(1)` | **立即退出整个测试进程**，后续所有 `gtest.C` 块、其他 `Test*` 函数以及 `defer` 清理逻辑均不会再执行 |

### `Error`

`Error` 方法用于在单元测试中主动抛出失败并仅终止当前 `gtest.C` 用例块。

```go
func Error(message ...any)
```

示例：

```go
func Test_Error(t *testing.T) {
	gtest.C(t, func(t *gtest.T) {
		// 仅在满足异常条件时主动终止当前用例块
		if false {
			t.Error("unexpected condition occurred")
		}
	})
	gtest.C(t, func(t *gtest.T) {
		// 即使上一个 gtest.C 调用了 t.Error，本用例块仍会继续执行
		t.Assert(1, 1)
	})
}
```

### `Fatal`

`Fatal` 方法用于遇到不可恢复的致命环境异常（例如关键测试依赖不可用）时，打印错误消息与调用栈到标准错误并直接终止整个测试进程。

```go
func Fatal(message ...any)
```

:::warning
由于 `Fatal` 内部直接调用 `os.Exit(1)`，不会触发常规的 `defer` 清理函数，也不会继续运行同批次的其余单元测试，常规测试失败场景请优先使用 `Error` 或断言方法。
:::

示例：

```go
func Test_Fatal(t *testing.T) {
	gtest.C(t, func(t *gtest.T) {
		// 仅在无法继续执行整个测试套件时使用
		if false {
			t.Fatal("critical test environment missing, aborting test process")
		}
	})
}
```

## 辅助方法

### `DataPath`

`DataPath` 方法用于获取当前包所在目录下 `testdata` 目录中的测试数据文件路径，仅用于单元测试用例。可选参数 `names` 用于拼接子目录或子文件名，并自动适配当前操作系统的路径分隔符。

```go
func DataPath(names ...string) string
```

示例：

```go
gtest.C(t, func(t *gtest.T) {
	path := gtest.DataPath("test.txt") // 返回当前包 testdata 目录下的 test.txt 绝对路径
	t.AssertNE(path, "")
})
```

### `DataContent`

`DataContent` 方法用于直接读取当前包 `testdata` 目录下指定文件的内容并返回字符串（若路径无效或读取失败则返回空字符串 `""`）。

```go
func DataContent(names ...string) string
```

示例：

```go
gtest.C(t, func(t *gtest.T) {
	content := gtest.DataContent("test.txt") // 读取当前包 testdata/test.txt 文件内容
	t.AssertNE(content, "")
})
```

## 使用示例

例如 `gstr` 模块中的一个单元测试用例：

```go
package gstr_test

import (
	"testing"

	"github.com/gogf/gf/v2/test/gtest"
	"github.com/gogf/gf/v2/text/gstr"
)

func Test_Trim(t *testing.T) {
	gtest.C(t, func(t *gtest.T) {
		t.Assert(gstr.Trim(" 123456\n "), "123456")
		t.Assert(gstr.Trim("#123456#;", "#;"), "123456")
	})
}
```

也可以通过点导入的方式直接调用包级函数：

```go
package gstr_test

import (
	"testing"

	. "github.com/gogf/gf/v2/test/gtest"
	"github.com/gogf/gf/v2/text/gstr"
)

func Test_Trim(t *testing.T) {
	C(t, func(t *T) {
		Assert(gstr.Trim(" 123456\n "), "123456")
		Assert(gstr.Trim("#123456#;", "#;"), "123456")
	})
}
```

一个单元测试函数可以包含多个 `C`，一个 `C` 也可以执行多个断言。断言全部成功时测试直接 `PASS`；如果某条断言失败，会输出类似如下的错误信息与调用栈，并仅终止当前 `C` 用例块的继续执行（不会终止后续其他 `C` 块或单元测试函数）：

```text
=== RUN   Test_Trim
[ASSERT] EXPECT 123456#; == 123456
1. /Users/john/Workspace/Go/GOPATH/src/github.com/gogf/gf/v2/text/gstr/gstr_z_unit_trim_test.go:20
2. /Users/john/Workspace/Go/GOPATH/src/github.com/gogf/gf/v2/text/gstr/gstr_z_unit_trim_test.go:18
--- FAIL: Test_Trim (0.00s)
FAIL
```
