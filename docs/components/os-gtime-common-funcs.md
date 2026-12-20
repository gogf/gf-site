---
title: "时间管理-工具方法"
url: "https://goframe.org/docs/components/os-gtime-common-funcs"
markdown_url: "https://goframe.org/docs/components/os-gtime-common-funcs.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "组件列表"
category: "组件列表 / 系统相关 / 时间管理-gtime"
published: "2024-10-21"
updated: "2026-12-18"
description: "系统介绍 GoFrame 框架中 os/gtime 时间管理组件的常用包级工具方法与时间单位常量，涵盖天、小时、分钟、秒、毫秒、微秒和纳秒时长简写常量、整型与字符串形式的多精度时间戳获取、多格式时间字符串智能解析、扩展支持天单位与小数天数及前导正负号与溢出校验的时长字符串解析、跨时区时间转换、任意文本中的时间信息提取以及函数执行耗时统计方法。"
keywords: ["GoFrame", "GoFrame框架", "gtime", "时间管理", "工具方法", "时间戳", "TimestampStr", "StrToTime", "ParseDuration", "ConvertZone", "ParseTimeFromContent", "FuncCost", "时间单位常量", "时区转换", "时长解析", "日期处理"]
---

# 时间管理-工具方法

## 基本说明

**接口文档**：

[https://pkg.go.dev/github.com/gogf/gf/v2/os/gtime](https://pkg.go.dev/github.com/gogf/gf/v2/os/gtime)

`gtime` 提供了一组常用的包级工具方法与时长常量，覆盖时间戳获取、时间字符串解析、时长解析、时区转换、文本时间提取和函数执行耗时统计等高频场景。

## 时间单位常量

`gtime` 为常用 `time.Duration` 时长单位提供了简写常量：

| 常量 | 定义 | 说明 |
| --- | --- | --- |
| `gtime.D` | `24 * time.Hour` | 1 天 |
| `gtime.H` | `time.Hour` | 1 小时 |
| `gtime.M` | `time.Minute` | 1 分钟 |
| `gtime.S` | `time.Second` | 1 秒 |
| `gtime.MS` | `time.Millisecond` | 1 毫秒 |
| `gtime.US` | `time.Microsecond` | 1 微秒 |
| `gtime.NS` | `time.Nanosecond` | 1 纳秒 |

## 常用工具方法

| 方法签名 | 说明 |
| --- | --- |
| `Timestamp() int64` | 获取当前 Unix 秒级时间戳（对应毫秒/微秒/纳秒版本：`TimestampMilli`、`TimestampMicro`、`TimestampNano`）。 |
| `TimestampStr() string` | 以字符串形式获取当前 Unix 秒级时间戳（对应版本：`TimestampMilliStr`、`TimestampMicroStr`、`TimestampNanoStr`）。 |
| `Date() string` | 获取当前日期字符串，格式如 `2006-01-02`。 |
| `Datetime() string` | 获取当前日期时间字符串，格式如 `2006-01-02 15:04:05`。 |
| `ISO8601() string` | 以 `ISO8601` 格式返回当前时间字符串，如 `2006-01-02T15:04:05-07:00`。 |
| `RFC822() string` | 以 `RFC822` 格式返回当前时间字符串，如 `Mon, 02 Jan 06 15:04 MST`。 |
| `StrToTime(str string, format ...string) (*Time, error)` | 将常见时间字符串或时间戳字符串解析为 `*Time` 对象；传入 `format` 时等价于 `StrToTimeFormat`。 |
| `StrToTimeFormat(str string, format string) (*Time, error)` | 按自定义格式（如 `Y-m-d H:i:s`）将字符串解析为 `*Time` 对象。 |
| `StrToTimeLayout(str string, layout string) (*Time, error)` | 按 Go 标准库 `layout`（如 `2006-01-02 15:04:05`）将字符串解析为 `*Time` 对象。 |
| `ConvertZone(strTime string, toZone string, fromZone ...string) (*Time, error)` | 将时间字符串从源时区 `fromZone`（可选，默认当前本地时区）转换到目标时区 `toZone`。 |
| `ParseTimeFromContent(content string, format ...string) *Time` | 从任意文本内容中提取并解析出第一个匹配的时间对象，未匹配时返回 `nil`。 |
| `ParseDuration(s string) (duration time.Duration, err error)` | 扩展标准库 `time.ParseDuration`，额外支持天单位 `d`/`D`（含小数天数与前导 `+`/`-` 号）、纯数字纳秒及溢出校验。 |
| `FuncCost(f func()) time.Duration` | 执行给定函数 `f` 并返回其耗时（`time.Duration`）。 |
| `SetTimeZone(zone string) error` | 设置当前进程的全局时区（详见 [时间管理-时区设置](https://goframe.org/docs/components/os-gtime-timezone)）。 |

## 使用示例

### 示例1：基本使用与时间戳获取

获取当前日期时间以及整型/字符串形式的各精度时间戳：

```go
package main

import (
	"fmt"

	"github.com/gogf/gf/v2/os/gtime"
)

func main() {
	fmt.Println("Date             :", gtime.Date())
	fmt.Println("Datetime         :", gtime.Datetime())
	fmt.Println("Second           :", gtime.Timestamp())
	fmt.Println("Millisecond      :", gtime.TimestampMilli())
	fmt.Println("Microsecond      :", gtime.TimestampMicro())
	fmt.Println("Nanosecond       :", gtime.TimestampNano())
	fmt.Println("SecondStr        :", gtime.TimestampStr())
	fmt.Println("MillisecondStr   :", gtime.TimestampMilliStr())
	fmt.Println("MicrosecondStr   :", gtime.TimestampMicroStr())
	fmt.Println("NanosecondStr    :", gtime.TimestampNanoStr())
}
```

执行后，输出结果为：

```text
Date             : 2018-07-22
Datetime         : 2018-07-22 11:52:22
Second           : 1532231542
Millisecond      : 1532231542688
Microsecond      : 1532231542688688
Nanosecond       : 1532231542688690259
SecondStr        : 1532231542
MillisecondStr   : 1532231542688
MicrosecondStr   : 1532231542688688
NanosecondStr    : 1532231542688690259
```

### 示例2：`StrToTime` 解析常见时间字符串

除了通过 `New` 方法外，也可以通过 `StrToTime` 将常见的时间字符串（以及纯时间戳字符串、纯时间如 `11:50:28`）解析生成 `*gtime.Time` 对象，常见支持格式如下：

```text
2017-12-14 04:51:34 +0805 LMT
2006-01-02T15:04:05Z07:00
2014-01-17T01:19:15+08:00
2018-02-09T20:46:17.897Z
2018-02-09 20:46:17.897
2018-02-09T20:46:17Z
2018-02-09 20:46:17
2018/10/31 - 16:38:46
2018-02-09
2018.02.09

01-Nov-2018 11:50:28
01/Nov/2018 11:50:28
01.Nov.2018 11:50:28
01.Nov.2018:11:50:28
日期连接符号支持 '-'、'/'、'.'
```

使用示例：

```go
package main

import (
	"context"
	"fmt"
	"time"

	"github.com/gogf/gf/v2/os/glog"
	"github.com/gogf/gf/v2/os/gtime"
)

func main() {
	ctx := context.Background()
	array := []string{
		"2017-12-14 04:51:34 +0805 LMT",
		"2006-01-02T15:04:05Z07:00",
		"2014-01-17T01:19:15+08:00",
		"2018-02-09T20:46:17.897Z",
		"2018-02-09 20:46:17.897",
		"2018-02-09T20:46:17Z",
		"2018-02-09 20:46:17",
		"2018.02.09 20:46:17",
		"2018-02-09",
		"2017/12/14 04:51:34 +0805 LMT",
		"2018/02/09 12:00:15",
		"01/Nov/2018:13:28:13 +0800",
		"01-Nov-2018 11:50:28 +0805 LMT",
		"01-Nov-2018T15:04:05Z07:00",
		"01-Nov-2018T01:19:15+08:00",
		"01/Nov/2018 11:50:28",
		"01/Nov/2018:11:50:28",
		"01.Nov.2018:11:50:28",
		"01/Nov/2018",
	}
	cstLocal, _ := time.LoadLocation("Asia/Shanghai")
	for _, s := range array {
		if t, err := gtime.StrToTime(s); err == nil {
			fmt.Println(s)
			fmt.Println(t.UTC().String())
			fmt.Println(t.In(cstLocal).String())
		} else {
			glog.Error(ctx, s, err)
		}
		fmt.Println()
	}
}
```

在这个示例中，将多种时间格式字符串使用 `StrToTime` 方法转换为 `*gtime.Time` 对象，并分别输出其 `UTC` 时间和 `Asia/Shanghai` 时区时间。执行后，输出结果为：

```text
2017-12-14 04:51:34 +0805 LMT
2017-12-13 20:46:34
2017-12-14 04:46:34 +0800 CST

2006-01-02T15:04:05Z07:00
2006-01-02 22:04:05
2006-01-03 06:04:05 +0800 CST

2014-01-17T01:19:15+08:00
2014-01-16 17:19:15
2014-01-17 01:19:15 +0800 CST

2018-02-09T20:46:17.897Z
2018-02-09 20:46:17
2018-02-10 04:46:17.897 +0800 CST

2018-02-09 20:46:17.897
2018-02-09 12:46:17
2018-02-09 20:46:17.897 +0800 CST

2018-02-09T20:46:17Z
2018-02-09 20:46:17
2018-02-10 04:46:17 +0800 CST

2018-02-09 20:46:17
2018-02-09 12:46:17
2018-02-09 20:46:17 +0800 CST

2018.02.09 20:46:17
2018-02-09 12:46:17
2018-02-09 20:46:17 +0800 CST

2018-02-09
2018-02-08 16:00:00
2018-02-09 00:00:00 +0800 CST

2017/12/14 04:51:34 +0805 LMT
2017-12-13 20:46:34
2017-12-14 04:46:34 +0800 CST

2018/02/09 12:00:15
2018-02-09 04:00:15
2018-02-09 12:00:15 +0800 CST

01/Nov/2018:13:28:13 +0800
2018-11-01 05:28:13
2018-11-01 13:28:13 +0800 CST

01-Nov-2018 11:50:28 +0805 LMT
2018-11-01 03:45:28
2018-11-01 11:45:28 +0800 CST

01-Nov-2018T15:04:05Z07:00
2018-11-01 22:04:05
2018-11-02 06:04:05 +0800 CST

01-Nov-2018T01:19:15+08:00
2018-10-31 17:19:15
2018-11-01 01:19:15 +0800 CST

01/Nov/2018 11:50:28
2018-11-01 03:50:28
2018-11-01 11:50:28 +0800 CST

01/Nov/2018:11:50:28
2018-11-01 03:50:28
2018-11-01 11:50:28 +0800 CST

01.Nov.2018:11:50:28
2018-11-01 03:50:28
2018-11-01 11:50:28 +0800 CST

01/Nov/2018
2018-10-31 16:00:00
2018-11-01 00:00:00 +0800 CST
```

### 示例3：`ParseDuration` 解析时长字符串

`ParseDuration` 在标准库 `time.ParseDuration`（支持 `ns`、`us`/`µs`、`ms`、`s`、`m`、`h`）的基础上进行了增强：

- 额外支持天单位 `d` / `D`（`1d = 24h`），可与后续小时、分钟等组合使用（如 `1d2h3m`）。
- 支持小数天数（如 `1.5d` = `36h`）。
- 支持前导 `+` / `-` 符号并作用于整个时长（如 `+2d3h` = `51h`，`-1d2h3m` = `-26h3m0s`，`-0d1h` = `-1h0m0s`）。
- 支持纯数字字符串，直接按纳秒解析为 `time.Duration`（如 `"1000000000"` = `1s`）。
- 对天数乘法执行溢出边界检查，超过 `time.Duration` 可表示范围时返回参数错误而非静默溢出。

```go
package main

import (
	"fmt"

	"github.com/gogf/gf/v2/os/gtime"
)

func main() {
	cases := []string{
		"1d",
		"1.5d",
		"+2d3h",
		"-1d2h3m",
		"-0d1h",
		"300ms",
		"1000000000",
	}
	for _, s := range cases {
		d, err := gtime.ParseDuration(s)
		fmt.Printf("%-12s => %v (err=%v)\n", s, d, err)
	}

	// 溢出边界校验示例
	_, err := gtime.ParseDuration("100000000d")
	fmt.Println("overflow err:", err != nil)
}
```

执行后，输出结果为：

```text
1d           => 24h0m0s (err=<nil>)
1.5d         => 36h0m0s (err=<nil>)
+2d3h        => 51h0m0s (err=<nil>)
-1d2h3m      => -26h3m0s (err=<nil>)
-0d1h        => -1h0m0s (err=<nil>)
300ms        => 300ms (err=<nil>)
1000000000   => 1s (err=<nil>)
overflow err: true
```

### 示例4：`ConvertZone` 跨时区转换

`ConvertZone(strTime, toZone, fromZone...)` 将时间字符串 `strTime` 从 `fromZone`（可选，省略时默认为当前进程本地时区）转换为 `toZone` 时区的 `*gtime.Time` 对象：

```go
package main

import (
	"fmt"

	"github.com/gogf/gf/v2/os/gtime"
)

func main() {
	t, err := gtime.ConvertZone("2024-08-08 08:08:08", "Asia/Tokyo", "Asia/Shanghai")
	if err != nil {
		panic(err)
	}
	fmt.Println(t.String())

	tUTC, err := gtime.ConvertZone("2024-08-08 08:08:08", "UTC", "Asia/Shanghai")
	if err != nil {
		panic(err)
	}
	fmt.Println(tUTC.String())
}
```

执行后，输出结果为：

```text
2024-08-08 09:08:08
2024-08-08 00:08:08
```

### 示例5：`ParseTimeFromContent` 从文本中提取时间

`ParseTimeFromContent(content, format...)` 可从日志或任意文本中自动识别并提取第一个时间字符串解析为 `*gtime.Time`；当传入一个或多个自定义 `format` 时，按顺序匹配第一个命中的格式：

```go
package main

import (
	"fmt"

	"github.com/gogf/gf/v2/os/gtime"
)

func main() {
	// 自动识别文本中的常见日期时间
	t1 := gtime.ParseTimeFromContent("order created at 2024-08-08 08:08:08 successfully")
	fmt.Println(t1)

	// 指定自定义格式提取
	t2 := gtime.ParseTimeFromContent("release date: 2024/08/08 (v2.10)", "Y/m/d")
	fmt.Println(t2)

	// 文本中不包含有效时间时返回 nil
	t3 := gtime.ParseTimeFromContent("no timestamp here")
	fmt.Println(t3 == nil)
}
```

执行后，输出结果为：

```text
2024-08-08 08:08:08
2024-08-08 00:00:00
true
```

### 示例6：`FuncCost` 统计函数执行耗时

`FuncCost(f func()) time.Duration` 用于快速测量一段逻辑的执行耗时：

```go
package main

import (
	"fmt"
	"time"

	"github.com/gogf/gf/v2/os/gtime"
)

func main() {
	cost := gtime.FuncCost(func() {
		time.Sleep(50 * gtime.MS)
	})
	fmt.Println("cost >= 50ms:", cost >= 50*gtime.MS)
}
```

执行后，输出结果为：

```text
cost >= 50ms: true
```
