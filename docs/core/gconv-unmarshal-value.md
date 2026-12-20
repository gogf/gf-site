---
title: "类型转换-UnmarshalValue"
url: "https://goframe.org/docs/core/gconv-unmarshal-value"
markdown_url: "https://goframe.org/docs/core/gconv-unmarshal-value.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "核心组件"
category: "核心组件 / 类型转换"
published: "2024-10-21"
updated: "2026-12-18"
description: "详细介绍 `GoFrame` 框架 `gconv` 模块的自定义反序列化接口机制。展示官方导出接口 `gconv.IUnmarshalValue` 定义及指针接收者规范，全面解析 `gconv` 自动识别的四大接口（`UnmarshalValue`、`UnmarshalText`、`UnmarshalJSON`、`Set`）及其匹配优先级，说明结构体定长数组字段（如 `[16]byte` `UUID` 类型）自动调用指针接收者反序列化接口的特性，并提供完整可运行的代码示例。"
keywords: ["GoFrame", "GoFrame框架", "gconv", "IUnmarshalValue", "UnmarshalValue", "UnmarshalText", "UnmarshalJSON", "Set接口", "类型转换", "自定义转换", "结构体转换", "定长数组", "UUID", "性能优化", "反射"]
---

# 类型转换-UnmarshalValue

在对一些复杂类型（如 `struct`）执行转换时，`gconv` 模块内部默认会使用反射特性来实现字段匹配与赋值。这为开发者带来了极大便捷，但在高性能敏感场景下会引入一定反射开销；此外，部分自定义协议或特殊格式类型（如 `UUID`、二进制数据包、自定义时间格式等）也需要定制化的解析逻辑。

为此，`gconv` 支持通过为自定义类型实现 `gconv.IUnmarshalValue` 接口（或标准库常用反序列化接口）来实现 **自定义转换**。当 `gconv` 对该类型进行转换时，无论该类型是直接作为转换目标，还是作为结构体的字段（包括切片元素或定长数组字段），`gconv` 都会自动识别并调用其实现的接口方法，从而绕过通用反射赋值逻辑。

## `gconv.IUnmarshalValue` 接口定义

`gconv` 包已正式导出 `IUnmarshalValue` 接口（源码位于 `util/gconv/gconv.go`）：

```go
// IUnmarshalValue is the interface for custom defined types customizing value assignment.
// Note that only pointer can implement interface IUnmarshalValue.
type IUnmarshalValue interface {
	UnmarshalValue(any) error
}
```

可以看到，自定义类型只需实现 `UnmarshalValue(any) error` 方法即可定制赋值行为。输入参数为 `any` 类型，开发者可以在方法内部通过类型断言或 `gconv` 工具函数完成解析。

:::warning 必须使用指针接收者
由于 `UnmarshalValue`（以及 `UnmarshalText`、`UnmarshalJSON`）需要修改当前接收对象的内部状态，因此 **必须使用指针类型作为方法接收者（`Receiver`）**。

正确的接口实现示例（指针接收者）：

```go
func (c *Receiver) UnmarshalValue(value any) error
```

**错误的** 接口实现示例（值接收者，不会被 `gconv` 识别生效）：

```go
func (c Receiver) UnmarshalValue(value any) error
```
:::

## 自动识别的反序列化与赋值接口

除 `gconv.IUnmarshalValue` 外，`gconv` 在结构体字段与复杂类型赋值时（`bindVarToReflectValueWithInterfaceCheck`），会按以下优先级自动识别并调用自定义接口：

| 优先级 | 接口 / 方法签名 | 说明与适用场景 |
| --- | --- | --- |
| 1 | `UnmarshalValue(any) error`（`gconv.IUnmarshalValue`） | `GoFrame` 官方自定义赋值接口，接收任意类型源值 `any`，灵活性最高，适合 `gdb.Record`、二进制包、自定义结构体转换等场景 |
| 2 | `UnmarshalText(text []byte) error`（标准库 `encoding.TextUnmarshaler`） | 当源值为非空 `[]byte`、`string` 或实现了 `String() string` 接口的类型时自动调用，适合 `UUID`、`netip.Addr`、`decimal` 等文本序列化类型 |
| 3 | `UnmarshalJSON(b []byte) error`（标准库 `encoding/json.Unmarshaler`） | 当源值为非空 `[]byte`、`string` 或实现了 `String() string` 接口的类型时自动调用；若源内容不是合法 `JSON` 字面量，`gconv` 会自动在两侧补全双引号 `"` 后再传入 |
| 4 | `Set(value any) (old any)` | 自定义赋值接口，常见于 `GoFrame` 内置并发安全容器（如 `gtype.*`）或 `gvar.Var` 等类型 |

:::tip 定长数组类型字段的接口支持
当结构体字段或其切片元素是 **定长数组类型**（例如常见 `UUID` 库定义的 `type UUID [16]byte` 或其他 `[N]byte` 类型），且其 **指针接收者** 实现了 `UnmarshalValue`、`UnmarshalText` 或 `UnmarshalJSON` 接口时，`gconv` 会自动对该可寻址数组字段取地址并调用对应的反序列化接口，无需再额外包裹一层结构体或手动转换。
:::

## 使用示例

### 1. 自定义数据表查询结果 `struct` 转换

数据表结构：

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

示例代码：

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

// 实现 gconv.IUnmarshalValue 接口，用于自定义结构体转换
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
	// 写入数据
	_, err = g.Model("user").Data(array).Insert()
	if err != nil {
		panic(err)
	}
	// 查询数据
	err = g.Model("user").Order("id asc").Scan(&users)
	if err != nil {
		panic(err)
	}
	g.Dump(users)
}
```

执行后，终端输出：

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
可以看到，自定义的 `UnmarshalValue` 方法完全避免了结构体字段反射赋值，在大数据量批量转换场景（例如数十万级记录）下能够显著提升转换性能。
:::

### 2. 自定义二进制 `TCP` 数据解包

一个 `TCP` 通信协议数据包的解包示例：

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

	// 创建示例数据包 p1
	p1 = NewPkg([]byte("123"))
	fmt.Println(p1)

	// 使用 gconv.Struct 自动调用 UnmarshalValue 将字节流解包为 p2
	err := gconv.Struct(p1.Marshal(), &p2)
	if err != nil {
		panic(err)
	}
	fmt.Println(p2)
}
```

执行后，终端输出：

```text
&{9 2286445522 [49 50 51]}
&{9 2286445522 [49 50 51]}
```

### 3. 定长数组字段与切片实现 `UnmarshalText`

对于形如 `type CustomUUID [16]byte` 的定长数组类型（例如标准 `UUID` 类型），只要其指针接收者实现了 `UnmarshalText` / `UnmarshalJSON` / `UnmarshalValue`，即可在结构体字段或切片字段中直接由 `gconv.Struct` / `gconv.Scan` 自动完成反序列化：

```go
package main

import (
	"fmt"
	"strings"

	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/util/gconv"
)

// 定长数组类型（模拟类似 uuid.UUID 的 [16]byte 类型）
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

执行后，终端输出：

```text
Primary: token-main
Tokens[0]: token-1
Tokens[1]: token-2
```
