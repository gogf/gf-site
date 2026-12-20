---
title: "唯一数-guid"
url: "https://goframe.org/docs/components/util-guid"
markdown_url: "https://goframe.org/docs/components/util-guid.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "组件列表"
category: "组件列表 / 实用工具"
published: "2024-10-21"
updated: "2026-12-18"
description: "详细介绍GoFrame框架实用工具中的全局唯一数生成模块util/guid。说明guid.S生成32字节仅含数字与小写英文字母的高性能唯一字符串机制、默认与自定义参数两种字节组成结构、传入超过2个自定义切片参数触发panic的强约束以及基准测试和SessionId生成等完整可编译示例。"
keywords: ["GoFrame", "GoFrame框架", "guid", "GUID", "util/guid", "guid.S", "全局唯一数", "唯一ID", "唯一识别", "性能高效", "32字节", "纳秒时间戳", "并发安全序列号", "SessionId", "TraceId", "实用工具"]
---

# 唯一数-guid

## 基本介绍

`guid` 模块（`github.com/gogf/gf/v2/util/guid`）提供了简便、高性能的全局唯一数生成功能。生成的 `uid` 字符串仅包含**数字及小写英文字符**，长度固定为 `32` 字节。

- **优点**：性能高效、使用简便、并发安全。
- **缺点**：字符范围有限（36 进制字符集）、长度固定 `32` 字节（非严格 `UUID` 算法）。

> `guid` 模块的设计目的在于提供一种使用更简便、性能更高效且能满足绝大多数业务场景的唯一数生成方式。`guid` 的设计非常简洁，详情可参考实现源码 `util/guid/guid.go`。

**字符列表**：

```text
字符类型  字符列表
数字字符  0123456789
英文字符  abcdefghijklmnopqrstuvwxyz
```

**使用方式**：

```go
import "github.com/gogf/gf/v2/util/guid"
```

**接口文档**：

[https://pkg.go.dev/github.com/gogf/gf/v2/util/guid](https://pkg.go.dev/github.com/gogf/gf/v2/util/guid)

## 生成机制

`guid` 通过 `S` 方法生成 `32` 字节的唯一数，该方法定义如下：

```go
func S(data ...[]byte) string
```

1. **不带任何参数调用（默认生成规则）**，生成的唯一数由以下部分构成：

   `MACHash(7) + PID(4) + TimestampNano(12) + Sequence(3) + RandomString(6)`

   其中：
   - `MACHash`：当前机器 `MAC` 地址的 `SDBM` 哈希值（36 进制），占 `7` 字节；
   - `PID`：当前机器的进程 ID（36 进制），占 `4` 字节；
   - `TimestampNano`：当前纳秒时间戳（36 进制），占 `12` 字节；
   - `Sequence`：当前进程内并发安全的递增序列号（36 进制，最大 `zzz` 即 `46655`），占 `3` 字节；
   - `RandomString`：随机字符串，占 `6` 字节。

2. **传入自定义参数调用**，生成的唯一数由以下部分构成：

   `DataHash(7/14) + TimestampNano(12) + Sequence(3) + RandomString(3/10)`

   主要说明：
   - `Data`：自定义参数，类型为 `[]byte`，**最多支持 `2` 个参数输入**，合计占 `7` 或 `14` 字节；
   - 输入的自定义参数应在业务上具有一定的唯一识别性，使生成的唯一数更具业务防碰撞价值；
   - 无论单个非空 `[]byte` 参数长度为多少，都会通过哈希转换为 `7` 字节的 36 进制哈希值；
   - `TimestampNano`：当前纳秒时间戳，占 `12` 字节；
   - `Sequence`：当前进程内并发安全的序列号，占 `3` 字节；
   - `RandomString`：剩余字节使用随机字符串补齐，占 `3` 或 `10` 字节：
     - 给定 `1` 个非空自定义参数时，随机字符串占 `10` 字节；
     - 给定 `2` 个非空自定义参数时，随机字符串占 `3` 字节。

:::warning 参数数量强约束
向 `guid.S(data ...[]byte)` 传入**超过 `2` 个**自定义切片参数时，源码会直接触发 `panic`（错误码为 `gcode.CodeInvalidParameter`，错误信息为 `"too many data parts, it should be no more than 2 parts"`）。调用时请务必确保参数个数不超过 `2` 个；如需混入更多维度信息，请先在外部拼接为不超过 `2` 个 `[]byte` 切片后再传入。
:::

## 基准测试

```text
goos: darwin
goarch: amd64
pkg: github.com/gogf/gf/v2/util/guid
cpu: Intel(R) Core(TM) i7-9750H CPU @ 2.60GHz
Benchmark_S
Benchmark_S-12                2665587           423.8 ns/op
Benchmark_S_Data_1
Benchmark_S_Data_1-12         2027568           568.2 ns/op
Benchmark_S_Data_2
Benchmark_S_Data_2-12         4352824           275.5 ns/op
PASS
```

## 使用示例

### 示例 1：基本使用

```go
package main

import (
	"fmt"

	"github.com/gogf/gf/v2/util/guid"
)

func main() {
	fmt.Printf("TraceId: %s\n", guid.S())
}
```

执行后，输出结果为：

```text
TraceId: oa9sdw03dk0c35q9bdwcnz42p00trwfr
```

### 示例 2：自定义参数

例如 `SessionId` 生成需要具备良好的唯一性并防止碰撞，可以结合客户端地址与请求头作为自定义参数（不超过 `2` 个切片）传入 `guid.S`：

```go
package main

import (
	"fmt"

	"github.com/gogf/gf/v2/net/ghttp"
	"github.com/gogf/gf/v2/util/guid"
)

func CreateSessionId(r *ghttp.Request) string {
	var (
		address = r.RemoteAddr
		header  = fmt.Sprintf("%v", r.Header)
	)
	return guid.S([]byte(address), []byte(header))
}
```

可以看到，`SessionId` 借助两个在业务上具有唯一识别特征的自定义参数 `r.RemoteAddr` 与 `r.Header` 生成，再结合 `guid.S` 内置的纳秒时间戳、并发安全序列号与随机后缀，生成的唯一数既高效又安全可靠。
