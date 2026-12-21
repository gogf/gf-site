---
title: "时间管理-方法介绍"
url: "https://goframe.org/docs/components/os-gtime-funcs"
markdown_url: "https://goframe.org/docs/components/os-gtime-funcs.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "组件列表"
category: "组件列表 / 系统相关 / 时间管理-gtime"
published: "2024-10-21"
updated: "2026-12-21"
description: "全面介绍 GoFrame 框架中 os/gtime 时间管理组件的核心公开方法与实用示例，系统涵盖时间对象构造系列、自定义与标准库时间格式化及原地转换、多精度时间戳获取与跨时区转换、时间加减与四舍五入截断运算、时间差值与深拷贝克隆、周期起止时间与纳秒精度控制、时间大小比较、闰年与 ISO 周数等日历统计，以及结构体 JSON 序列化和数据库读写接口实现。"
keywords: ["GoFrame", "GoFrame框架", "gtime", "时间管理", "方法介绍", "NewFromStr", "FormatNew", "LayoutNew", "EndOfDay", "StartOfDay", "AddStr", "Round", "Truncate", "Sub", "Clone", "MarshalJSON", "UnmarshalJSON", "WeeksOfYear", "Scan", "Value"]
---

# 时间管理-方法介绍

:::tip
以下为常用方法列表，更多方法及完整签名请参考接口文档：[https://pkg.go.dev/github.com/gogf/gf/v2/os/gtime](https://pkg.go.dev/github.com/gogf/gf/v2/os/gtime)
:::

## `New`

- 说明：`New` 根据给定参数创建并返回一个 `*Time` 对象，支持 `time.Time`、`*time.Time`、`Time`、`*Time`、`string`（可附带自定义格式参数）、`[]byte`、`int`/`int64` 时间戳（秒至纳秒）以及实现 `UnixNano() int64` 的自定义类型；不传参时返回零值 `*Time`。
- 格式：

```go
func New(param ...any) *Time
```

- 示例：创建时间对象。

```go
func ExampleNew() {
	t1 := gtime.New(time.Now())
	t2 := gtime.New("2018-08-08 08:08:08")
	t3 := gtime.New(1533686888)

	fmt.Println(t1)
	fmt.Println(t2)
	fmt.Println(t3)

	// May Output:
	// 2021-11-18 14:18:27
	// 2018-08-08 08:08:08
	// 2018-08-08 08:08:08
}
```

## `Now`

- 说明：`Now` 创建并返回当前时间对象。
- 格式：

```go
func Now() *Time
```

- 示例：获取当前时间对象。

```go
func ExampleNow() {
	t := gtime.Now()
	fmt.Println(t)

	// May Output:
	// 2021-11-06 13:41:08
}
```

## `NewFrom*` 构造系列

- 说明：按明确输入类型构造 `*Time` 对象。其中 `NewFromStr*` 系列在解析失败时返回 `nil`（不返回 `error`）；`NewFromTimeStamp` 自动兼容秒、毫秒、微秒与纳秒级时间戳（传入 `0` 时返回零值 `*Time`）。
- 格式：

```go
func NewFromTime(t time.Time) *Time
func NewFromStr(str string) *Time
func NewFromStrFormat(str string, format string) *Time
func NewFromStrLayout(str string, layout string) *Time
func NewFromTimeStamp(timestamp int64) *Time
```

- 示例：使用不同构造方法创建时间对象。

```go
func ExampleNewFromStr() {
	t1 := gtime.NewFromTime(time.Date(2018, 8, 8, 8, 8, 8, 0, time.Local))
	t2 := gtime.NewFromStr("2018-08-08 08:08:08")
	t3 := gtime.NewFromStrFormat("2018/08/08 08:08:08", "Y/m/d H:i:s")
	t4 := gtime.NewFromStrLayout("2018-08-08", "2006-01-02")
	t5 := gtime.NewFromTimeStamp(1533686888)

	fmt.Println(t1)
	fmt.Println(t2)
	fmt.Println(t3)
	fmt.Println(t4)
	fmt.Println(t5)

	// May Output:
	// 2018-08-08 08:08:08
	// 2018-08-08 08:08:08
	// 2018-08-08 08:08:08
	// 2018-08-08 00:00:00
	// 2018-08-08 08:08:08
}
```

## `Format`

- 说明：使用自定义格式语法（类似 PHP `date`）格式化输出时间字符串。完整的时间格式语法可查阅 [时间管理-时间格式](https://goframe.org/docs/components/os-gtime-format)。
- 格式：

```go
func (t *Time) Format(format string) string
```

- 示例：格式化输出时间。

```go
func ExampleTime_Format() {
	gt1 := gtime.New("2018-08-08 08:08:08")

	fmt.Println(gt1.Format("Y-m-d"))
	fmt.Println(gt1.Format("l"))
	fmt.Println(gt1.Format("F j, Y, g:i a"))
	fmt.Println(gt1.Format("j, n, Y"))
	fmt.Println(gt1.Format("h-i-s, j-m-y, it is w Day z"))
	fmt.Println(gt1.Format("D M j G:i:s T Y"))

	// May Output:
	// 2018-08-08
	// Wednesday
	// August 8, 2018, 8:08 am
	// 8, 8, 2018
	// 08-08-08, 8-08-18, 0831 0808 3 Wedam18 219
	// Wed Aug 8 8:08:08 CST 2018
}
```

## `FormatNew` / `FormatTo`

- 说明：按自定义格式裁剪或转换时间对象。`FormatNew` 返回一个新的 `*Time` 对象（不修改原对象）；`FormatTo` 直接在原对象 `t` 上原地修改并返回 `t`。
- 格式：

```go
func (t *Time) FormatNew(format string) *Time
func (t *Time) FormatTo(format string) *Time
```

- 示例：按自定义格式生成新时间对象或原地转换。

```go
func ExampleTime_FormatNew() {
	gt := gtime.New("2018-08-08 08:08:08")

	fmt.Println(gt.FormatNew("Y-m-d"))
	fmt.Println(gt.FormatNew("Y-m-d H:i"))
	fmt.Println(gt) // 原对象未改变

	fmt.Println(gt.FormatTo("Y-m-d"))
	fmt.Println(gt) // 原对象已修改

	// Output:
	// 2018-08-08 00:00:00
	// 2018-08-08 08:08:00
	// 2018-08-08 08:08:08
	// 2018-08-08 00:00:00
	// 2018-08-08 00:00:00
}
```

## `Layout`

- 说明：使用 Go 标准库 `time` 的 `layout` 语法格式化输出时间字符串。
- 格式：

```go
func (t *Time) Layout(layout string) string
```

- 示例：使用标准库 `layout` 格式化输出时间。

```go
func ExampleTime_Layout() {
	gt1 := gtime.New("2018-08-08 08:08:08")

	fmt.Println(gt1.Layout("2006-01-02"))

	// Output:
	// 2018-08-08
}
```

## `LayoutNew` / `LayoutTo`

- 说明：使用 Go 标准库 `layout` 语法格式化并重新解析为 `*Time` 对象。`LayoutNew` 返回新对象（不修改原对象）；`LayoutTo` 原地修改 `t` 并返回 `t`。
- 格式：

```go
func (t *Time) LayoutNew(layout string) *Time
func (t *Time) LayoutTo(layout string) *Time
```

- 示例：使用标准库 `layout` 转换时间对象。

```go
func ExampleTime_LayoutNew() {
	gt := gtime.New("2018-08-08 08:08:08")

	fmt.Println(gt.LayoutNew("2006-01-02"))
	fmt.Println(gt) // 原对象未改变

	fmt.Println(gt.LayoutTo("2006-01-02"))
	fmt.Println(gt) // 原对象已修改

	// Output:
	// 2018-08-08 00:00:00
	// 2018-08-08 08:08:08
	// 2018-08-08 00:00:00
	// 2018-08-08 00:00:00
}
```

## `String`

- 说明：将时间对象转换为标准字符串输出（格式为 `2006-01-02 15:04:05`；仅含时间时为 `15:04:05`；零值时间返回空字符串 `""`）。
- 格式：

```go
func (t *Time) String() string
```

- 示例：输出字符串类型。

```go
func ExampleTime_String() {
	gt := gtime.New("2018-08-08 08:08:08")
	t1 := gt.String()

	fmt.Println(t1)
	fmt.Println(reflect.TypeOf(t1))

	// Output:
	// 2018-08-08 08:08:08
	// string
}
```

## `Timestamp`

- 说明：获取当前时间对象的 Unix 秒级时间戳。相应的精度方法还有 `TimestampMilli`（毫秒）、`TimestampMicro`（微秒）、`TimestampNano`（纳秒），以及返回字符串类型的 `TimestampStr`、`TimestampMilliStr`、`TimestampMicroStr`、`TimestampNanoStr`。
- 格式：

```go
func (t *Time) Timestamp() int64
func (t *Time) TimestampMilli() int64
func (t *Time) TimestampMicro() int64
func (t *Time) TimestampNano() int64
func Timestamp() int64
```

- 示例：获取秒、毫秒、微秒和纳秒时间戳。

```go
func ExampleTime_Timestamp() {
	t := gtime.New("2018-08-08 08:08:08")

	fmt.Println(t.Timestamp())
	fmt.Println(t.TimestampMilli())
	fmt.Println(t.TimestampMicro())
	fmt.Println(t.TimestampNano())

	// May Output:
	// 1533686888
	// 1533686888000
	// 1533686888000000
	// 1533686888000000000
}
```

## `ToZone`

- 说明：将当前时间对象转换到指定的 IANA 时区（如 `"Asia/Shanghai"`、`"Asia/Tokyo"`）并返回新对象（不修改原对象）。
- 格式：

```go
func (t *Time) ToZone(zone string) (*Time, error)
```

- 示例：转换时间对象的时区。

```go
func ExampleTime_ToZone() {
	gt1 := gtime.Now()
	gt2, _ := gt1.ToZone("Asia/Shanghai")
	gt3, _ := gt1.ToZone("Asia/Tokyo")

	fmt.Println(gt2)
	fmt.Println(gt3)

	// May Output:
	// 2021-11-11 17:10:10
	// 2021-11-11 18:10:10
}
```

## `ToLocation` / `Local` / `UTC`

- 说明：对单个时间对象执行时区转换并克隆返回新对象（不修改原对象）：
  - `ToLocation`：转换到指定的 `*time.Location`。
  - `Local`：转换到当前进程本地时区。
  - `UTC`：转换到 `UTC` 时区。
- 格式：

```go
func (t *Time) ToLocation(location *time.Location) *Time
func (t *Time) Local() *Time
func (t *Time) UTC() *Time
```

- 示例：在指定 `*time.Location`、`UTC` 与本地时区之间转换。

```go
func ExampleTime_ToLocation() {
	shanghai, _ := time.LoadLocation("Asia/Shanghai")
	tokyo, _ := time.LoadLocation("Asia/Tokyo")

	gt := gtime.NewFromTime(time.Date(2018, 8, 8, 8, 8, 8, 0, shanghai))
	fmt.Println(gt.ToLocation(tokyo))
	fmt.Println(gt.UTC())
	fmt.Println(gt.UTC().Local())

	// May Output:
	// 2018-08-08 09:08:08
	// 2018-08-08 00:08:08
	// 2018-08-08 08:08:08
}
```

## `SetTimeZone`

- 说明：设置当前进程的全局时区。注意该函数仅允许全局设置一次（重复设置不同时区会返回错误），更多说明请参考 [时间管理-时区设置](https://goframe.org/docs/components/os-gtime-timezone)。
- 格式：

```go
func SetTimeZone(zone string) error
```

- 示例：设置进程全局时区。

```go
func ExampleSetTimeZone() {
	if err := gtime.SetTimeZone("Asia/Shanghai"); err != nil {
		panic(err)
	}
	fmt.Println(gtime.Datetime())

	// May Output:
	// 2018-08-08 08:08:08
}
```

## `StrToTime`

- 说明：将常见时间字符串（或纯时间戳字符串）转换为 `*Time` 对象；传入可选参数 `format` 时等价于调用 `StrToTimeFormat`。
- 格式：

```go
func StrToTime(str string, format ...string) (*Time, error)
```

- 示例：时间字符串转成时间对象。

```go
func ExampleStrToTime() {
	res, _ := gtime.StrToTime("2006-01-02T15:04:05-07:00")
	fmt.Println(res)

	// May Output:
	// 2006-01-02 15:04:05
}
```

## `StrToTimeFormat`

- 说明：`StrToTimeFormat` 根据传入的时间字符串以及自定义格式（如 `Y-m-d H:i:s`）解析并返回 `*Time` 对象。
- 格式：

```go
func StrToTimeFormat(str string, format string) (*Time, error)
```

- 示例：

```go
func ExampleStrToTimeFormat() {
	res, _ := gtime.StrToTimeFormat("2006-01-02 15:04:05", "Y-m-d H:i:s")
	fmt.Println(res)

	// Output:
	// 2006-01-02 15:04:05
}
```

## `StrToTimeLayout`

- 说明：`StrToTimeLayout` 根据传入的时间字符串以及 Go 标准库 `layout`（如 `2006-01-02`）解析并返回 `*Time` 对象。
- 格式：

```go
func StrToTimeLayout(str string, layout string) (*Time, error)
```

- 示例：

```go
func ExampleStrToTimeLayout() {
	res, _ := gtime.StrToTimeLayout("2018-08-08", "2006-01-02")
	fmt.Println(res)

	// Output:
	// 2018-08-08 00:00:00
}
```

## `Add`

- 说明：在当前时间对象上增加指定 `time.Duration` 时长，克隆并返回新的 `*Time` 对象（不修改原对象）。
- 格式：

```go
func (t *Time) Add(d time.Duration) *Time
```

- 示例：在当前时间对象上增加时间。

```go
func ExampleTime_Add() {
	gt := gtime.New("2018-08-08 08:08:08")
	gt1 := gt.Add(10 * time.Second)

	fmt.Println(gt1)

	// Output:
	// 2018-08-08 08:08:18
}
```

## `AddStr`

- 说明：解析时长字符串 `duration` 并增加到当前时间对象上，返回新的 `*Time` 对象。注意 `AddStr` 底层调用标准库 `time.ParseDuration`（支持 `ns`、`us`/`µs`、`ms`、`s`、`m`、`h` 单位）；如需支持天单位 `d`，可先调用 `gtime.ParseDuration` 再传入 `Add`。
- 格式：

```go
func (t *Time) AddStr(duration string) (*Time, error)
```

- 示例：按时长字符串增加时间。

```go
func ExampleTime_AddStr() {
	gt := gtime.New("2018-08-08 08:08:08")
	gt1, _ := gt.AddStr("1h30m")

	fmt.Println(gt1)

	// Output:
	// 2018-08-08 09:38:08
}
```

## `AddDate`

- 说明：在当前时间对象上增加指定的年、月、日数，克隆并返回新的 `*Time` 对象。
- 格式：

```go
func (t *Time) AddDate(years int, months int, days int) *Time
```

- 示例：在当前时间对象上增加指定年月日。

```go
func ExampleTime_AddDate() {
	var (
		year  = 1
		month = 2
		day   = 3
	)
	gt := gtime.New("2018-08-08 08:08:08")
	gt = gt.AddDate(year, month, day)

	fmt.Println(gt)

	// Output:
	// 2019-10-11 08:08:08
}
```

## `Round` / `Truncate`

- 说明：对时间对象按给定间隔 `d` 执行四舍五入（`Round`）或向下截断（`Truncate`），均克隆返回新的 `*Time` 对象（不修改原对象）。
- 格式：

```go
func (t *Time) Round(d time.Duration) *Time
func (t *Time) Truncate(d time.Duration) *Time
```

- 示例：对时间执行四舍五入与向下截断。

```go
func ExampleTime_Round() {
	gt := gtime.New("2018-08-08 08:08:08")

	fmt.Println(gt.Round(10 * time.Second))
	fmt.Println(gt.Truncate(10 * time.Second))

	// Output:
	// 2018-08-08 08:08:10
	// 2018-08-08 08:08:00
}
```

## `Sub`

- 说明：计算两个时间对象的差值 `t - u` 并返回 `time.Duration`；若 `t` 或 `u` 为 `nil` 则返回 `0`。
- 格式：

```go
func (t *Time) Sub(u *Time) time.Duration
```

- 示例：计算两个时间点之间的时间差。

```go
func ExampleTime_Sub() {
	gt1 := gtime.New("2018-08-08 08:08:08")
	gt2 := gtime.New("2018-08-08 08:08:10")

	fmt.Println(gt2.Sub(gt1))

	// Output:
	// 2s
}
```

## `Clone`

- 说明：克隆并返回一个与当前时间对象值相同的新 `*Time` 实例，避免原地修改（如 `FormatTo`、`LayoutTo`）影响原对象。
- 格式：

```go
func (t *Time) Clone() *Time
```

- 示例：克隆时间对象。

```go
func ExampleTime_Clone() {
	gt1 := gtime.New("2018-08-08 08:08:08")
	gt2 := gt1.Clone()
	gt2.FormatTo("Y-m-d")

	fmt.Println(gt1)
	fmt.Println(gt2)

	// Output:
	// 2018-08-08 08:08:08
	// 2018-08-08 00:00:00
}
```

## `StartOfDay`

- 说明：返回当天最开始的时间对象（`00:00:00`）。同系列方法包括：`StartOfMinute`、`StartOfHour`、`StartOfDay`、`StartOfWeek`、`StartOfMonth`、`StartOfQuarter`、`StartOfHalf`、`StartOfYear`。
- 格式：

```go
func (t *Time) StartOfDay() *Time
```

- 示例：返回当天最开始的时间对象。

```go
func ExampleTime_StartOfDay() {
	gt1 := gtime.New("2018-08-08 08:08:08")

	fmt.Println(gt1.StartOfDay())

	// Output:
	// 2018-08-08 00:00:00
}
```

## `EndOfDay`

- 说明：返回当天结束的时间对象。同系列方法包括：`EndOfMinute`、`EndOfHour`、`EndOfDay`、`EndOfWeek`、`EndOfMonth`、`EndOfQuarter`、`EndOfHalf`、`EndOfYear`，**均支持可选参数 `withNanoPrecision ...bool`**：
  - 默认（不传或 `false`）：精确到秒（如 `23:59:59`）。
  - 传入 `true`：精确到纳秒（如 `23:59:59.999999999`）。
- 格式：

```go
func (t *Time) EndOfMinute(withNanoPrecision ...bool) *Time
func (t *Time) EndOfHour(withNanoPrecision ...bool) *Time
func (t *Time) EndOfDay(withNanoPrecision ...bool) *Time
func (t *Time) EndOfWeek(withNanoPrecision ...bool) *Time
func (t *Time) EndOfMonth(withNanoPrecision ...bool) *Time
func (t *Time) EndOfQuarter(withNanoPrecision ...bool) *Time
func (t *Time) EndOfHalf(withNanoPrecision ...bool) *Time
func (t *Time) EndOfYear(withNanoPrecision ...bool) *Time
```

- 示例：获取当天结束时间（默认秒级精度与纳秒级精度）。

```go
func ExampleTime_EndOfDay() {
	gt1 := gtime.New("2018-08-08 08:08:08")

	fmt.Println(gt1.EndOfDay())
	fmt.Println(gt1.EndOfDay(true).Layout("2006-01-02 15:04:05.999999999"))

	// Output:
	// 2018-08-08 23:59:59
	// 2018-08-08 23:59:59.999999999
}
```

## `Month`

- 说明：返回这个月处于全年的月份数字（`1`~`12`），例如 1 月对应 `1`；若为零值时间则返回 `0`。
- 格式：

```go
func (t *Time) Month() int
```

- 示例：返回月份数字。

```go
func ExampleTime_Month() {
	gt := gtime.New("2018-08-08 08:08:08")
	t1 := gt.Month()

	fmt.Println(t1)

	// Output:
	// 8
}
```

## `Second`

- 说明：返回当前分钟内的秒数（`0`~`59`），例如 `08:08:08` 对应的秒数为 `8`。同系列还提供 `Millisecond() int`、`Microsecond() int` 与 `Nanosecond() int`。
- 格式：

```go
func (t *Time) Second() int
```

- 示例：返回当前分钟的秒数。

```go
func ExampleTime_Second() {
	gt := gtime.New("2018-08-08 08:08:08")
	t1 := gt.Second()

	fmt.Println(t1)

	// Output:
	// 8
}
```

## `IsZero`

- 说明：判断时间对象是否为 `nil` 或零值时间（`0001-01-01 00:00:00 UTC`）。注意这并不等同于 Unix 时间戳为 `0`（时间戳 `0` 对应 `1970-01-01 00:00:00 UTC`，东八区为 `1970-01-01 08:00:00`）。
- 格式：

```go
func (t *Time) IsZero() bool
```

- 示例：判断时间对象是否为零值。

```go
func ExampleTime_IsZero() {
	gt1 := gtime.New()
	gt2 := gtime.New("2018-08-08 08:08:08")

	fmt.Println(gt1.IsZero())
	fmt.Println(gt2.IsZero())

	// Output:
	// true
	// false
}
```

## `Equal`

- 说明：判断两个时间对象是否代表同一时刻（支持跨时区比较，也安全处理 `nil` 指针）。
- 格式：

```go
func (t *Time) Equal(u *Time) bool
```

- 示例：判断两个时间对象是否相等。

```go
func ExampleTime_Equal() {
	gt1 := gtime.New("2018-08-08 08:08:08")
	gt2 := gtime.New("2018-08-08 08:08:08")

	fmt.Println(gt1.Equal(gt2))

	// Output:
	// true
}
```

## `Before`

- 说明：判断当前时间对象 `t` 是否早于 `u`。
- 格式：

```go
func (t *Time) Before(u *Time) bool
```

- 示例：判断两个时间对象前后顺序。

```go
func ExampleTime_Before() {
	gt1 := gtime.New("2018-08-07 08:08:08")
	gt2 := gtime.New("2018-08-08 08:08:08")

	fmt.Println(gt1.Before(gt2))

	// Output:
	// true
}
```

## `After`

- 说明：判断当前时间对象 `t` 是否晚于 `u`。
- 格式：

```go
func (t *Time) After(u *Time) bool
```

- 示例：判断两个时间对象前后顺序。

```go
func ExampleTime_After() {
	gt1 := gtime.New("2018-08-07 08:08:08")
	gt2 := gtime.New("2018-08-08 08:08:08")

	fmt.Println(gt1.After(gt2))

	// Output:
	// false
}
```

## `IsLeapYear`

- 说明：判断当前时间所在年份是否为闰年。
- 格式：

```go
func (t *Time) IsLeapYear() bool
```

- 示例：判断是否闰年。

```go
func ExampleTime_IsLeapYear() {
	gt1 := gtime.New("2018-08-08 08:08:08")

	fmt.Println(gt1.IsLeapYear())

	// Output:
	// false
}
```

## `WeeksOfYear`

- 说明：`WeeksOfYear` 返回当前日期处于全年的 ISO 8601 第几周（从 `1` 开始计算，基于 `ISOWeek()`）。同系列日历统计方法还有 `DayOfYear() int`（全年中的第几天，从 `0` 开始）和 `DaysInMonth() int`（当月总天数）。
- 格式：

```go
func (t *Time) WeeksOfYear() int
```

- 示例：获取当前日期所在周数。

```go
func ExampleTime_WeeksOfYear() {
	gt1 := gtime.New("2018-01-08 08:08:08")

	fmt.Println(gt1.WeeksOfYear())

	// Output:
	// 2
}
```

## `Date`

- 说明：获取当前日期字符串（格式 `2006-01-02`）。
- 格式：

```go
func Date() string
```

- 示例：获取当前日期。

```go
func ExampleDate() {
	fmt.Println(gtime.Date())

	// May Output:
	// 2006-01-02
}
```

## `Datetime`

- 说明：获取当前日期时间字符串（格式 `2006-01-02 15:04:05`）。
- 格式：

```go
func Datetime() string
```

- 示例：获取当前日期时间。

```go
func ExampleDatetime() {
	fmt.Println(gtime.Datetime())

	// May Output:
	// 2006-01-02 15:04:05
}
```

## `ISO8601`

- 说明：以 `ISO8601` 格式返回当前时间（也提供实例方法 `(t *Time) ISO8601() string`）。
- 格式：

```go
func ISO8601() string
```

- 示例：

```go
func ExampleISO8601() {
	fmt.Println(gtime.ISO8601())

	// May Output:
	// 2006-01-02T15:04:05-07:00
}
```

## `RFC822`

- 说明：以 `RFC822` 格式返回当前时间（也提供实例方法 `(t *Time) RFC822() string`）。
- 格式：

```go
func RFC822() string
```

- 示例：

```go
func ExampleRFC822() {
	fmt.Println(gtime.RFC822())

	// May Output:
	// Mon, 02 Jan 06 15:04 MST
}
```

## `MarshalJSON`

- 说明：`MarshalJSON` 实现 `json.Marshaler` 接口，用于 `json.Marshal` 序列化。注意该方法采用**值接收者** `(t Time)`，从而同时支持 `gtime.Time` 值字段和 `*gtime.Time` 指针字段。
- 格式：

```go
func (t Time) MarshalJSON() ([]byte, error)
```

- 示例：将包含 `*gtime.Time` 字段的结构体序列化为 JSON。

```go
func ExampleTime_MarshalJSON() {
	type Person struct {
		Name     string      `json:"name"`
		Birthday *gtime.Time `json:"birthday"`
	}
	p := new(Person)
	p.Name = "goframe"
	p.Birthday = gtime.New("2018-08-08 08:08:08")
	j, _ := json.Marshal(p)
	fmt.Println(string(j))

	// Output:
	// {"name":"goframe","birthday":"2018-08-08 08:08:08"}
}
```

## `UnmarshalJSON`

- 说明：`UnmarshalJSON` 实现 `json.Unmarshaler` 接口，用于 `json.Unmarshal` 反序列化：空字节切片会重置为零值时间；自 `v2.10.7` 起，遇到 `JSON` 字面量 `null` 时与标准库 `time.Time` 保持一致，作为无操作（no-op）直接返回 `nil`；其余输入调用 `StrToTime` 解析。
- 格式：

```go
func (t *Time) UnmarshalJSON(b []byte) error
```

- 示例：将 JSON 字符串反序列化为包含 `*gtime.Time` 字段的结构体。

```go
func ExampleTime_UnmarshalJSON() {
	type Person struct {
		Name     string      `json:"name"`
		Birthday *gtime.Time `json:"birthday"`
	}
	p := new(Person)
	src := `{"name":"goframe","birthday":"2018-08-08 08:08:08"}`
	_ = json.Unmarshal([]byte(src), p)

	fmt.Println(p)

	// Output:
	// &{goframe 2018-08-08 08:08:08}
}
```

## `Scan` / `Value`

- 说明：实现标准库 `database/sql.Scanner` 与 `database/sql/driver.Valuer` 接口，支持 `*gtime.Time` 直接作为 ORM / SQL 结构体字段进行数据库读写：
  - `Scan(value any) error`：通过 `New(value)` 将数据库扫描结果转换为 `*Time`。
  - `Value() (driver.Value, error)`：若 `t == nil` 或 `t.IsZero()` 返回 `nil, nil`（对应数据库 `NULL`）；若年份为 `0`（仅时间类型）返回 `15:04:05` 格式字符串；否则返回底层 `t.Time`。
- 格式：

```go
func (t *Time) Scan(value any) error
func (t *Time) Value() (driver.Value, error)
```

- 示例：演示 `Scan` 与 `Value` 接口行为。

```go
func ExampleTime_Scan() {
	var t gtime.Time
	_ = t.Scan("2018-08-08 08:08:08")
	fmt.Println(t.String())

	v, _ := t.Value()
	fmt.Println(v.(time.Time).Format("2006-01-02 15:04:05"))

	// Output:
	// 2018-08-08 08:08:08
	// 2018-08-08 08:08:08
}
```
