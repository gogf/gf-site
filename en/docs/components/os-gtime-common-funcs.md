---
title: "Time - Utility Methods"
url: "https://goframe.org/en/docs/components/os-gtime-common-funcs"
markdown_url: "https://goframe.org/en/docs/components/os-gtime-common-funcs.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Components"
category: "Components / OS & System / 时间管理-gtime"
published: "2024-11-24"
updated: "2026-12-18"
description: "Guide to package-level utility functions and duration constants in GoFrame's os/gtime component. Covers duration constants (D/H/M/S/MS/US/NS), integer and string timestamps (Timestamp/TimestampStr families), flexible time parsing with StrToTime, extended ParseDuration supporting day units, fractional days, signs, and overflow checks, cross-timezone ConvertZone, text extraction with ParseTimeFromContent, and execution timing via FuncCost."
keywords: ["GoFrame", "GoFrame framework", "gtime", "time management", "utility methods", "timestamp", "TimestampStr", "StrToTime", "ParseDuration", "ConvertZone", "ParseTimeFromContent", "FuncCost", "duration constants", "timezone conversion", "duration parsing", "date processing"]
---

# Time - Utility Methods

## Overview

**API Documentation**:

[https://pkg.go.dev/github.com/gogf/gf/v2/os/gtime](https://pkg.go.dev/github.com/gogf/gf/v2/os/gtime)

`gtime` provides a set of convenient package-level utility functions and duration constants for retrieving timestamps, parsing datetime and duration strings, converting time zones, extracting timestamps from text, and measuring execution duration.

## Duration Constants

`gtime` defines shorthand constants for commonly used `time.Duration` units:

| Constant | Definition | Description |
| --- | --- | --- |
| `gtime.D` | `24 * time.Hour` | 1 day |
| `gtime.H` | `time.Hour` | 1 hour |
| `gtime.M` | `time.Minute` | 1 minute |
| `gtime.S` | `time.Second` | 1 second |
| `gtime.MS` | `time.Millisecond` | 1 millisecond |
| `gtime.US` | `time.Microsecond` | 1 microsecond |
| `gtime.NS` | `time.Nanosecond` | 1 nanosecond |

## Common Utility Methods

| Signature | Description |
| --- | --- |
| `Timestamp() int64` | Returns the current Unix timestamp in seconds (higher-precision variants: `TimestampMilli`, `TimestampMicro`, `TimestampNano`). |
| `TimestampStr() string` | Returns the current Unix timestamp in seconds as a string (variants: `TimestampMilliStr`, `TimestampMicroStr`, `TimestampNanoStr`). |
| `Date() string` | Returns the current date string formatted like `2006-01-02`. |
| `Datetime() string` | Returns the current datetime string formatted like `2006-01-02 15:04:05`. |
| `ISO8601() string` | Returns the current datetime in `ISO8601` format, e.g., `2006-01-02T15:04:05-07:00`. |
| `RFC822() string` | Returns the current datetime in `RFC822` format, e.g., `Mon, 02 Jan 06 15:04 MST`. |
| `StrToTime(str string, format ...string) (*Time, error)` | Parses a common datetime string or numeric timestamp string into a `*Time` object; passing `format` delegates to `StrToTimeFormat`. |
| `StrToTimeFormat(str string, format string) (*Time, error)` | Parses a string into `*Time` using a custom format (e.g., `Y-m-d H:i:s`). |
| `StrToTimeLayout(str string, layout string) (*Time, error)` | Parses a string into `*Time` using a Go standard library layout (e.g., `2006-01-02 15:04:05`). |
| `ConvertZone(strTime string, toZone string, fromZone ...string) (*Time, error)` | Converts `strTime` from `fromZone` (optional; defaults to current local timezone) to `toZone`. |
| `ParseTimeFromContent(content string, format ...string) *Time` | Extracts and parses the first matching time from arbitrary text `content`; returns `nil` if none is found. |
| `ParseDuration(s string) (duration time.Duration, err error)` | Extends `time.ParseDuration` with day units `d`/`D` (including fractional days and leading `+`/`-` signs), pure numeric nanoseconds, and overflow checks. |
| `FuncCost(f func()) time.Duration` | Executes `f` and returns its elapsed `time.Duration`. |
| `SetTimeZone(zone string) error` | Sets the global process time zone (see [Time - Time Zone](https://goframe.org/en/docs/components/os-gtime-timezone)). |

## Usage Examples

### Example 1: Basic Usage and Timestamps

Retrieve current date/time strings as well as integer and string timestamps at every precision level:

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

After execution, the output is:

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

### Example 2: Parsing Common Time Strings with `StrToTime`

In addition to `New`, `StrToTime` parses common datetime strings (as well as numeric timestamp strings and time-only strings like `11:50:28`) into `*gtime.Time` objects. Commonly supported formats include:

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
Date separators support '-', '/', '.'
```

Usage example:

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

In this example, various time format strings are converted to `*gtime.Time` objects using `StrToTime`, and both their `UTC` time and `Asia/Shanghai` time are printed. After execution, the output is:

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

### Example 3: Parsing Duration Strings with `ParseDuration`

`ParseDuration` extends standard `time.ParseDuration` (which supports `ns`, `us`/`µs`, `ms`, `s`, `m`, `h`) with additional capabilities:

- Supports day units `d` / `D` (`1d = 24h`), combinable with smaller units (e.g., `1d2h3m`).
- Supports fractional day values (e.g., `1.5d` = `36h`).
- Supports leading `+` / `-` signs applied to the entire duration (e.g., `+2d3h` = `51h`, `-1d2h3m` = `-26h3m0s`, `-0d1h` = `-1h0m0s`).
- Accepts pure numeric strings directly as nanoseconds (e.g., `"1000000000"` = `1s`).
- Checks overflow bounds when multiplying days by 24 hours, returning an invalid-parameter error instead of silently overflowing `time.Duration`.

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

	// Overflow boundary check example
	_, err := gtime.ParseDuration("100000000d")
	fmt.Println("overflow err:", err != nil)
}
```

After execution, the output is:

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

### Example 4: Time Zone Conversion with `ConvertZone`

`ConvertZone(strTime, toZone, fromZone...)` converts `strTime` from `fromZone` (optional; defaults to the current local time zone) to `toZone` and returns a `*gtime.Time` object:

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

After execution, the output is:

```text
2024-08-08 09:08:08
2024-08-08 00:08:08
```

### Example 5: Extracting Time from Text with `ParseTimeFromContent`

`ParseTimeFromContent(content, format...)` extracts and parses the first matching datetime from arbitrary text into a `*gtime.Time`. When one or more custom `format` patterns are provided, it returns the first matched format:

```go
package main

import (
	"fmt"

	"github.com/gogf/gf/v2/os/gtime"
)

func main() {
	// Automatically detect common datetime formats in text
	t1 := gtime.ParseTimeFromContent("order created at 2024-08-08 08:08:08 successfully")
	fmt.Println(t1)

	// Extract with a custom format
	t2 := gtime.ParseTimeFromContent("release date: 2024/08/08 (v2.10)", "Y/m/d")
	fmt.Println(t2)

	// Returns nil when no valid time is found
	t3 := gtime.ParseTimeFromContent("no timestamp here")
	fmt.Println(t3 == nil)
}
```

After execution, the output is:

```text
2024-08-08 08:08:08
2024-08-08 00:00:00
true
```

### Example 6: Measuring Function Cost with `FuncCost`

`FuncCost(f func()) time.Duration` measures the elapsed execution time of a function:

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

After execution, the output is:

```text
cost >= 50ms: true
```
