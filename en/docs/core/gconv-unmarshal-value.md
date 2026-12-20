---
title: "Type Conversion - Interface"
url: "https://goframe.org/en/docs/core/gconv-unmarshal-value"
markdown_url: "https://goframe.org/en/docs/core/gconv-unmarshal-value.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Core Components"
category: "Core Components / Type Conversion"
published: "2024-11-24"
updated: "2026-12-18"
description: "A comprehensive guide to custom unmarshalling interfaces in GoFrame gconv. Covers the exported gconv.IUnmarshalValue interface and pointer-receiver requirement, details all four automatically recognized interfaces (UnmarshalValue, UnmarshalText, UnmarshalJSON, Set) and their precedence order, explains fixed-length array field support (e.g., [16]byte UUID types), and provides complete runnable Go examples."
keywords: ["GoFrame", "GoFrame framework", "gconv", "IUnmarshalValue", "UnmarshalValue", "UnmarshalText", "UnmarshalJSON", "Set interface", "type conversion", "custom conversion", "struct conversion", "fixed-length array", "UUID", "performance optimization", "reflection"]
---

# Type Conversion - Interface

When converting complex types such as `struct`, the `gconv` module uses reflection by default to match and assign fields. While this offers great convenience, reflection introduces overhead in performance-critical paths; moreover, custom protocols or domain types (such as `UUID`, binary packets, or custom date formats) often require custom parsing logic.

To address this, `gconv` allows custom types to implement the `gconv.IUnmarshalValue` interface (or standard library unmarshalling interfaces) for **custom conversion**. Whether the custom type is the direct conversion target or a struct field (including slice elements or fixed-length array fields), `gconv` automatically recognizes and invokes the interface method instead of falling back to reflection-based field assignment.

## `gconv.IUnmarshalValue` Interface Definition

The `gconv` package exports the `IUnmarshalValue` interface (defined in `util/gconv/gconv.go`):

```go
// IUnmarshalValue is the interface for custom defined types customizing value assignment.
// Note that only pointer can implement interface IUnmarshalValue.
type IUnmarshalValue interface {
	UnmarshalValue(any) error
}
```

Custom types simply implement `UnmarshalValue(any) error` to take full control over value assignment. The input parameter has type `any`, allowing you to inspect and convert it via type assertions or `gconv` helpers.

:::warning Pointer Receiver Is Required
Because `UnmarshalValue` (as well as `UnmarshalText` and `UnmarshalJSON`) mutates the receiver's state, **the method receiver MUST be a pointer type**.

Correct implementation (pointer receiver):

```go
func (c *Receiver) UnmarshalValue(value any) error
```

**Incorrect** implementation (value receiver — will NOT be recognized by `gconv`):

```go
func (c Receiver) UnmarshalValue(value any) error
```
:::

## Automatically Recognized Unmarshalling and Assignment Interfaces

In addition to `gconv.IUnmarshalValue`, `gconv` automatically detects and invokes the following interfaces (in `bindVarToReflectValueWithInterfaceCheck`) in strict precedence order:

| Priority | Interface / Method Signature | Description & Typical Use Case |
| --- | --- | --- |
| 1 | `UnmarshalValue(any) error` (`gconv.IUnmarshalValue`) | Official GoFrame custom assignment interface accepting any source value (`any`); most flexible, ideal for `gdb.Record`, binary packets, and custom struct decoding |
| 2 | `UnmarshalText(text []byte) error` (standard `encoding.TextUnmarshaler`) | Automatically invoked when the source is a non-empty `[]byte`, `string`, or implements `String() string`; ideal for `UUID`, `netip.Addr`, `decimal`, and text-encoded types |
| 3 | `UnmarshalJSON(b []byte) error` (standard `encoding/json.Unmarshaler`) | Automatically invoked when the source is a non-empty `[]byte`, `string`, or implements `String() string`; if the bytes are not already valid JSON, `gconv` automatically wraps them in double quotes (`"..."`) before calling `UnmarshalJSON` |
| 4 | `Set(value any) (old any)` | Custom setter interface commonly implemented by GoFrame concurrent-safe types (such as `gtype.*`) and `gvar.Var` |

:::tip Fixed-Length Array Field Support
When a struct field or slice element is a **fixed-length array type** (for example, `type UUID [16]byte` from UUID libraries or other `[N]byte` types) whose **pointer receiver** implements `UnmarshalValue`, `UnmarshalText`, or `UnmarshalJSON`, `gconv` automatically takes the address of the addressable array value and invokes the unmarshalling interface directly—no wrapper struct or manual conversion is required.
:::

## Usage Examples

### 1. Custom Database Query Result `struct` Conversion

Database table schema:

```sql
CREATE TABLE `user` (
   id bigint unsigned NOT NULL AUTO_INCREMENT,
   passport varchar(45),
   password char(32) NOT NULL,
   nickname varchar(45) NOT NULL,
   create_time timestamp NOT NULL,
   PRIMARY KEY (id)
);
```

Example code:

```go
package main

import (
	"fmt"
	"reflect"

	"github.com/gogf/gf/v2/container/garray"
	"github.com/gogf/gf/v2/database/gdb"
	"github.com/gogf/gf/v2/errors/gerror"
	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/os/gtime"
)

type User struct {
	Id         int
	Passport   string
	Password   string
	Nickname   string
	CreateTime *gtime.Time
}

// Implement gconv.IUnmarshalValue for custom struct conversion
func (user *User) UnmarshalValue(value any) error {
	if record, ok := value.(gdb.Record); ok {
		*user = User{
			Id:         record["id"].Int(),
			Passport:   record["passport"].String(),
			Password:   "",
			Nickname:   record["nickname"].String(),
			CreateTime: record["create_time"].GTime(),
		}
		return nil
	}
	return gerror.Newf(`unsupported value type for UnmarshalValue: %v`, reflect.TypeOf(value))
}

func main() {
	var (
		err   error
		users []*User
	)
	array := garray.New(true)
	for i := 1; i <= 10; i++ {
		array.Append(g.Map{
			"id":          i,
			"passport":    fmt.Sprintf(`user_%d`, i),
			"password":    fmt.Sprintf(`pass_%d`, i),
			"nickname":    fmt.Sprintf(`name_%d`, i),
			"create_time": gtime.NewFromStr("2018-10-24 10:00:00").String(),
		})
	}
	// Insert records
	_, err = g.Model("user").Data(array).Insert()
	if err != nil {
		panic(err)
	}
	// Query records
	err = g.Model("user").Order("id asc").Scan(&users)
	if err != nil {
		panic(err)
	}
	g.Dump(users)
}
```

After execution, the terminal output is:

```text
[
    {
        Id:         1,
        Passport:   "user_1",
        Password:   "",
        Nickname:   "name_1",
        CreateTime: "2018-10-24 10:00:00",
    },
    ...
    {
        Id:         10,
        Passport:   "user_10",
        Password:   "",
        Nickname:   "name_10",
        CreateTime: "2018-10-24 10:00:00",
    },
]
```

:::tip
Because the custom `UnmarshalValue` method completely avoids reflection during field assignment, it delivers substantially higher conversion performance when scanning large result sets (for example, hundreds of thousands of rows).
:::

### 2. Custom Binary TCP Packet Unpacking

An example of decoding a binary TCP protocol packet:

```go
package main

import (
	"errors"
	"fmt"

	"github.com/gogf/gf/v2/crypto/gcrc32"
	"github.com/gogf/gf/v2/encoding/gbinary"
	"github.com/gogf/gf/v2/util/gconv"
)

type Pkg struct {
	Length uint16 // Total length.
	Crc32  uint32 // CRC32.
	Data   []byte
}

// NewPkg creates and returns a package with given data.
func NewPkg(data []byte) *Pkg {
	return &Pkg{
		Length: uint16(len(data) + 6),
		Crc32:  gcrc32.Encrypt(data),
		Data:   data,
	}
}

// Marshal encodes the protocol struct to bytes.
func (p *Pkg) Marshal() []byte {
	b := make([]byte, 6+len(p.Data))
	copy(b, gbinary.EncodeUint16(p.Length))
	copy(b[2:], gbinary.EncodeUint32(p.Crc32))
	copy(b[6:], p.Data)
	return b
}

// UnmarshalValue decodes bytes to protocol struct.
func (p *Pkg) UnmarshalValue(v any) error {
	b := gconv.Bytes(v)
	if len(b) < 6 {
		return errors.New("invalid package length")
	}
	p.Length = gbinary.DecodeToUint16(b[:2])
	if len(b) < int(p.Length) {
		return errors.New("invalid data length")
	}
	p.Crc32 = gbinary.DecodeToUint32(b[2:6])
	p.Data = b[6:]
	if gcrc32.Encrypt(p.Data) != p.Crc32 {
		return errors.New("crc32 validation failed")
	}
	return nil
}

func main() {
	var p1, p2 *Pkg

	// Create a demo packet p1
	p1 = NewPkg([]byte("123"))
	fmt.Println(p1)

	// Convert encoded bytes from p1 into p2 via gconv.Struct (invoking UnmarshalValue)
	err := gconv.Struct(p1.Marshal(), &p2)
	if err != nil {
		panic(err)
	}
	fmt.Println(p2)
}
```

After execution, the terminal output is:

```text
&{9 2286445522 [49 50 51]}
&{9 2286445522 [49 50 51]}
```

### 3. Fixed-Length Array Fields and Slices Implementing `UnmarshalText`

For fixed-length array types such as `type CustomToken [16]byte` (similar to `uuid.UUID`), as long as the pointer receiver implements `UnmarshalText`, `UnmarshalJSON`, or `UnmarshalValue`, `gconv.Struct` and `gconv.Scan` automatically invoke it for both direct struct fields and slice elements:

```go
package main

import (
	"fmt"
	"strings"

	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/util/gconv"
)

// Fixed-length array type (modeling a [16]byte type such as uuid.UUID)
type CustomToken [16]byte

func (t *CustomToken) UnmarshalText(text []byte) error {
	copy(t[:], text)
	return nil
}

func (t CustomToken) String() string {
	return strings.TrimRight(string(t[:]), "\x00")
}

func main() {
	type Req struct {
		Primary CustomToken   `json:"primary"`
		Tokens  []CustomToken `json:"tokens"`
	}

	var req Req
	err := gconv.Struct(g.Map{
		"primary": "token-main",
		"tokens":  []string{"token-1", "token-2"},
	}, &req)
	if err != nil {
		panic(err)
	}

	fmt.Println("Primary:", req.Primary.String())
	for i, token := range req.Tokens {
		fmt.Printf("Tokens[%d]: %s\n", i, token.String())
	}
}
```

After execution, the terminal output is:

```text
Primary: token-main
Tokens[0]: token-1
Tokens[1]: token-2
```
