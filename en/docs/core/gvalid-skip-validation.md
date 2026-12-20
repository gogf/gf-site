---
title: "Data Validation - Skip Validation"
url: "https://goframe.org/en/docs/core/gvalid-skip-validation"
markdown_url: "https://goframe.org/en/docs/core/gvalid-skip-validation.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Core Components"
category: "Core Components / Data Validation"
published: "2026-12-18"
updated: "2026-12-18"
description: "A comprehensive guide to the two built-in mechanisms for skipping recursive validation in the GoFrame gvalid component: the struct field tag nv (gtag.NoValidation) and the NoValidation() method interface (iNoValidation). Covers use cases, execution boundaries, value vs. pointer receiver behavior, the built-in *gtime.Time example, and runnable Go code samples."
keywords: ["GoFrame", "GoFrame framework", "data validation", "gvalid", "skip validation", "nv tag", "NoValidation", "iNoValidation", "recursive validation", "nested struct", "struct validation", "gtag", "gtime", "complex field", "validation optimization", "parameter validation"]
---

# Data Validation - Skip Validation

During struct data validation, `gvalid` automatically performs recursive validation on nested `struct`, `slice`, `array`, `map`, and embedded struct fields (see [Data Validation - Recursive](https://goframe.org/en/docs/core/gvalid-recursive-validating)). However, in many real-world scenarios, you may want to skip recursive validation for specific complex fields, such as:

- Fields holding third-party library types, value objects (e.g., time, currency, big integers), or internal pass-through metadata whose inner fields do not need recursive checks;
- Complex nested blocks that serve only as contextual payloads or optional extensions where only outer struct fields (or outer presence checks) should be validated;
- Avoiding unnecessary reflection traversal over deeply nested structs or large slices/maps to improve validation performance.

To address these scenarios, `gvalid` provides two built-in mechanisms to skip recursive validation:

1. **The `nv` struct field tag** (defined as `gtag.NoValidation = "nv"`): skips recursive validation on a per-field basis;
2. **The `NoValidation()` interface** (unexported `iNoValidation` interface): skips recursive validation on a per-type basis whenever that type appears as a struct field.

:::info
Both mechanisms take effect during the recursive traversal phase of struct validation (`doCheckStruct`). If you explicitly declare a `v`/`valid` tag on the same field (for example, `v:"required"`), that direct rule on the outer field itself is still evaluated; only recursive validation into the field's inner attributes is skipped.
:::

## Approach 1: Skip Field Recursive Validation with the `nv` Tag

### How It Works

The `util/gtag` package defines the tag constant for skipping validation:

```go
const NoValidation = "nv" // No validation for specified struct/field.
```

During recursive struct validation, `gvalid` checks each field with `field.TagLookup("nv")`. As long as the `nv` tag is present on the field (conventionally written as `` `nv:""` ``), regardless of its tag value, `gvalid` skips recursive validation for that field.

### Example 1: Skip Recursive Validation on a Nested Struct Field

In the following example, `ExtraInfo` defines a `v:"required"` rule. By adding `` `nv:""` `` to the `Extra` field on `UserReq`, recursive validation skips all rules inside `ExtraInfo`:

```go
package main

import (
	"fmt"

	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/os/gctx"
)

type ExtraInfo struct {
	Code string `v:"required#Extra code is required"`
	Note string `v:"length:2,50"`
}

type UserReq struct {
	Name  string    `v:"required#Name is required"`
	Extra ExtraInfo `nv:""`
}

func main() {
	var (
		ctx = gctx.New()
		req = UserReq{
			Name:  "john",
			Extra: ExtraInfo{}, // Code is empty, but nv:"" skips recursive validation
		}
	)
	err := g.Validator().Data(req).Run(ctx)
	fmt.Println("err:", err)
}
```

Output:

```text
err: <nil>
```

Without the `` `nv:""` `` tag, `gvalid` would recursively validate `Extra` and return `Extra code is required`.

### Example 2: Skip Recursive Validation on Slice and Map Fields

The `nv:""` tag also applies to `slice`, `array`, and `map` fields. If the outer field itself has a `v:"required"` tag, that outer rule still runs while recursive validation on the elements inside the slice or map is skipped:

```go
package main

import (
	"fmt"

	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/os/gctx"
)

type Item struct {
	Title string `v:"required#Item title is required"`
}

type OrderReq struct {
	OrderNo string          `v:"required"`
	Items   []Item          `v:"required" nv:""` // Validates Items is non-empty, but skips inner Item fields
	MetaMap map[string]Item `nv:""`              // Skips recursive validation on map values
}

func main() {
	ctx := gctx.New()

	// 1. When Items is empty, the outer v:"required" rule still triggers
	err1 := g.Validator().Data(OrderReq{
		OrderNo: "ORD-001",
	}).Run(ctx)
	fmt.Println("err1:", err1)

	// 2. When Items is non-empty with empty inner Title, nv:"" skips recursive validation
	err2 := g.Validator().Data(OrderReq{
		OrderNo: "ORD-001",
		Items:   []Item{{Title: ""}},
		MetaMap: map[string]Item{"k1": {Title: ""}},
	}).Run(ctx)
	fmt.Println("err2:", err2)
}
```

Output:

```text
err1: The Items field is required
err2: <nil>
```

## Approach 2: Implement the `NoValidation()` Interface

### Interface Definition

`gvalid` defines an internal interface `iNoValidation` (in `util/gvalid/gvalid.go`) to mark types that should be excluded from recursive validation:

```go
// iNoValidation is an interface that marks current struct not validated by package `gvalid`.
type iNoValidation interface {
	NoValidation()
}
```

Because Go uses implicit interface satisfaction, you do not need to import any interface definition—simply implement a `NoValidation()` method on your custom type. Whenever that type is used as a field inside another struct, `gvalid` automatically skips recursive validation for it.

:::tip Built-in Framework Practice: `*gtime.Time`
GoFrame's own `gtime.Time` type (in `os/gtime/gtime_time.go`) implements this method:

```go
// NoValidation marks this struct object will not be validated by package gvalid.
func (t *Time) NoValidation() {}
```

When a request struct contains a `*gtime.Time` field, `gvalid` detects `NoValidation()` and skips recursive inspection of `gtime.Time`'s internal structure, avoiding unnecessary reflection overhead.
:::

### Example 3: Implement `NoValidation()` on a Custom Type

When a custom type is reused across many structs and should never be recursively validated by `gvalid`, implementing `NoValidation()` is cleaner and less error-prone than repeating `nv:""` on every field:

```go
package main

import (
	"fmt"

	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/os/gctx"
)

// RawPayload is a pass-through payload object that skips gvalid recursive validation.
type RawPayload struct {
	Source string `v:"required#Source is required"`
	Data   string `v:"required#Data is required"`
}

// Using a value receiver makes NoValidation() work for both value and pointer fields.
func (RawPayload) NoValidation() {}

type EventReq struct {
	EventID    string      `v:"required"`
	Payload    RawPayload  // Value field: recursive validation skipped
	PayloadPtr *RawPayload // Pointer field: recursive validation also skipped
}

func main() {
	var (
		ctx = gctx.New()
		req = EventReq{
			EventID:    "evt-1001",
			Payload:    RawPayload{},
			PayloadPtr: &RawPayload{},
		}
	)
	err := g.Validator().Data(req).Run(ctx)
	fmt.Println("err:", err)
}
```

Output:

```text
err: <nil>
```

## Comparison and Guidelines

| Dimension | `nv:""` Struct Tag | `NoValidation()` Interface |
| --- | --- | --- |
| Granularity | **Field-level**: applies only to the specific struct field annotated with `nv` | **Type-level**: applies wherever the type is used as a struct field |
| Applicable Types | `struct`, `*struct`, `slice`, `array`, `map` (including third-party types) | Custom types whose source code you control (value or pointer types) |
| Typical Use Cases | Same type needs validation in some APIs and skipping in others; or third-party types you cannot add methods to | Common value/pass-through objects (e.g., `*gtime.Time`, metadata wrappers) that should always skip recursive validation |
| Effect on Outer `v` Tag | Does not affect direct `v`/`valid` rules declared on the outer field itself | Does not affect direct `v`/`valid` rules declared on the outer field itself |

## Notes and Caveats

1. **Value Receiver vs. Pointer Receiver**:
   - `gvalid` checks `field.Value.Interface().(iNoValidation)` against the actual Go type of the struct field.
   - With a **value receiver** (`func (t MyType) NoValidation() {}`), both `MyType` and `*MyType` fields satisfy the interface and skip recursive validation.
   - With a **pointer receiver** (`func (t *MyType) NoValidation() {}`, like `*gtime.Time`), only `*MyType` pointer fields match; a non-pointer `MyType` value field does not satisfy `iNoValidation`.
   - For your own custom types, prefer a **value receiver** when implementing `NoValidation()`.
2. **Applies to Field-Level Recursive Validation**:
   - If you pass an object implementing `NoValidation()` directly as the top-level target to `g.Validator().Data(obj).Run(ctx)`, the top-level struct's own `v` tags are still validated. Both `NoValidation()` and `nv` control recursive validation of **member fields** inside a parent struct.
3. **Anonymous Embedded Structs**:
   - During struct validation, `gvalid` first collects `v`/`valid` tags from the struct and its anonymous embedded structs via `gstructs.TagFields`, before running the recursive `fieldMap` loop. If you want to completely ignore all rules inside a reused struct, declare it as a **named nested field** with `nv:""` or `NoValidation()` rather than embedding it anonymously.
4. **Difference from Optional Validation**:
   - If you want a field to be skipped only when empty and validated when non-empty, see [Data Validation - Optional Rule](https://goframe.org/en/docs/core/gvalid-optional-rule). Use `nv` or `NoValidation()` only when you explicitly want to bypass recursive validation of nested fields altogether.
