---
title: "Time - Methods"
url: "https://goframe.org/en/docs/components/os-gtime-funcs"
markdown_url: "https://goframe.org/en/docs/components/os-gtime-funcs.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Components"
category: "Components / OS & System / 时间管理-gtime"
published: "2024-11-24"
updated: "2026-12-21"
description: "Comprehensive reference for core public methods of GoFrame's os/gtime component. Covers New and NewFrom* constructors, Format/FormatNew/FormatTo and Layout/LayoutNew/LayoutTo formatting, timestamps and time zone conversions (ToZone/ToLocation/Local/UTC), time arithmetic (Add/AddStr/AddDate/Round/Truncate/Sub/Clone), StartOf*/EndOf* boundaries with nanosecond precision options, comparisons, WeeksOfYear calendar helpers, and JSON/SQL Scan and Value interfaces."
keywords: ["GoFrame", "GoFrame framework", "gtime", "time management", "methods", "NewFromStr", "FormatNew", "LayoutNew", "EndOfDay", "StartOfDay", "AddStr", "Round", "Truncate", "Sub", "Clone", "MarshalJSON", "UnmarshalJSON", "WeeksOfYear", "Scan", "Value"]
---

# Time - Methods

:::tip
The list below covers commonly used methods. For the complete API list and signatures, please refer to the API documentation: [https://pkg.go.dev/github.com/gogf/gf/v2/os/gtime](https://pkg.go.dev/github.com/gogf/gf/v2/os/gtime)
:::

## `New`

- Description: `New` creates and returns a `*Time` object from the given parameter, supporting `time.Time`, `*time.Time`, `Time`, `*Time`, `string` (with an optional custom format argument), `[]byte`, `int`/`int64` timestamps (seconds to nanoseconds), and custom types implementing `UnixNano() int64`. Returns a zero `*Time` when called with no arguments.
- Signature:

```go
func New(param ...any) *Time
```

- Example: Create time objects.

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

- Description: `Now` creates and returns a `*Time` object for the current time.
- Signature:

```go
func Now() *Time
```

- Example: Get the current time object.

```go
func ExampleNow() {
	t := gtime.Now()
	fmt.Println(t)

	// May Output:
	// 2021-11-06 13:41:08
}
```

## `NewFrom*` Constructors

- Description: Construct `*Time` objects from explicit input types. The `NewFromStr*` variants return `nil` on parse error (without returning an `error`). `NewFromTimeStamp` automatically handles timestamps in seconds, milliseconds, microseconds, or nanoseconds (returning a zero `*Time` for `0`).
- Signatures:

```go
func NewFromTime(t time.Time) *Time
func NewFromStr(str string) *Time
func NewFromStrFormat(str string, format string) *Time
func NewFromStrLayout(str string, layout string) *Time
func NewFromTimeStamp(timestamp int64) *Time
```

- Example: Create time objects using explicit constructors.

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

- Description: Formats the time into a string using custom PHP `date`-style format syntax. See [Time - Format](https://goframe.org/en/docs/components/os-gtime-format) for the complete format specification.
- Signature:

```go
func (t *Time) Format(format string) string
```

- Example: Format time as string.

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

- Description: Formats and re-parses the time using a custom format. `FormatNew` returns a new `*Time` without modifying the receiver; `FormatTo` mutates `t` in place and returns `t`.
- Signatures:

```go
func (t *Time) FormatNew(format string) *Time
func (t *Time) FormatTo(format string) *Time
```

- Example: Create a formatted `*Time` or update in place.

```go
func ExampleTime_FormatNew() {
	gt := gtime.New("2018-08-08 08:08:08")

	fmt.Println(gt.FormatNew("Y-m-d"))
	fmt.Println(gt.FormatNew("Y-m-d H:i"))
	fmt.Println(gt) // Original object is unchanged

	fmt.Println(gt.FormatTo("Y-m-d"))
	fmt.Println(gt) // Original object is modified

	// Output:
	// 2018-08-08 00:00:00
	// 2018-08-08 08:08:00
	// 2018-08-08 08:08:08
	// 2018-08-08 00:00:00
	// 2018-08-08 00:00:00
}
```

## `Layout`

- Description: Formats the time into a string using Go standard library `time` layout syntax.
- Signature:

```go
func (t *Time) Layout(layout string) string
```

- Example: Format time using standard library layout.

```go
func ExampleTime_Layout() {
	gt1 := gtime.New("2018-08-08 08:08:08")

	fmt.Println(gt1.Layout("2006-01-02"))

	// Output:
	// 2018-08-08
}
```

## `LayoutNew` / `LayoutTo`

- Description: Formats and re-parses the time using a Go standard library `layout`. `LayoutNew` returns a new `*Time` without modifying the receiver; `LayoutTo` mutates `t` in place and returns `t`.
- Signatures:

```go
func (t *Time) LayoutNew(layout string) *Time
func (t *Time) LayoutTo(layout string) *Time
```

- Example: Convert a time object with standard library layout.

```go
func ExampleTime_LayoutNew() {
	gt := gtime.New("2018-08-08 08:08:08")

	fmt.Println(gt.LayoutNew("2006-01-02"))
	fmt.Println(gt) // Original object is unchanged

	fmt.Println(gt.LayoutTo("2006-01-02"))
	fmt.Println(gt) // Original object is modified

	// Output:
	// 2018-08-08 00:00:00
	// 2018-08-08 08:08:08
	// 2018-08-08 00:00:00
	// 2018-08-08 00:00:00
}
```

## `String`

- Description: Converts the time object to its default string representation (`2006-01-02 15:04:05`, `15:04:05` for time-only values, or `""` for zero time).
- Signature:

```go
func (t *Time) String() string
```

- Example: Output as a string.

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

- Description: Returns the Unix timestamp in seconds. Companion methods include `TimestampMilli` (milliseconds), `TimestampMicro` (microseconds), and `TimestampNano` (nanoseconds), as well as string variants `TimestampStr`, `TimestampMilliStr`, `TimestampMicroStr`, and `TimestampNanoStr`.
- Signatures:

```go
func (t *Time) Timestamp() int64
func (t *Time) TimestampMilli() int64
func (t *Time) TimestampMicro() int64
func (t *Time) TimestampNano() int64
func Timestamp() int64
```

- Example: Get second, millisecond, microsecond, and nanosecond timestamps.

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

- Description: Converts the time object to the specified IANA time zone (e.g., `"Asia/Shanghai"`, `"Asia/Tokyo"`) and returns a cloned `*Time` without mutating the receiver.
- Signature:

```go
func (t *Time) ToZone(zone string) (*Time, error)
```

- Example: Convert a time object to different time zones.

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

- Description: Convert an individual time object to another location and return a new cloned `*Time` (leaving the original unchanged):
  - `ToLocation`: Converts to the given `*time.Location`.
  - `Local`: Converts to the current process local time zone.
  - `UTC`: Converts to `UTC`.
- Signatures:

```go
func (t *Time) ToLocation(location *time.Location) *Time
func (t *Time) Local() *Time
func (t *Time) UTC() *Time
```

- Example: Convert between a specific `*time.Location`, `UTC`, and local time.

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

- Description: Sets the global time zone for the current process. Note that it may only be set once (calling again with a different time zone returns an error); see [Time - Time Zone](https://goframe.org/en/docs/components/os-gtime-timezone) for details.
- Signature:

```go
func SetTimeZone(zone string) error
```

- Example: Set the global process time zone.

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

- Description: Parses a common datetime string (or numeric timestamp string) into a `*Time` object. Passing the optional `format` argument delegates to `StrToTimeFormat`.
- Signature:

```go
func StrToTime(str string, format ...string) (*Time, error)
```

- Example: Convert a datetime string to a `*Time` object.

```go
func ExampleStrToTime() {
	res, _ := gtime.StrToTime("2006-01-02T15:04:05-07:00")
	fmt.Println(res)

	// May Output:
	// 2006-01-02 15:04:05
}
```

## `StrToTimeFormat`

- Description: `StrToTimeFormat` parses `str` into a `*Time` object using a custom format (e.g., `Y-m-d H:i:s`).
- Signature:

```go
func StrToTimeFormat(str string, format string) (*Time, error)
```

- Example:

```go
func ExampleStrToTimeFormat() {
	res, _ := gtime.StrToTimeFormat("2006-01-02 15:04:05", "Y-m-d H:i:s")
	fmt.Println(res)

	// Output:
	// 2006-01-02 15:04:05
}
```

## `StrToTimeLayout`

- Description: `StrToTimeLayout` parses `str` into a `*Time` object using a Go standard library `layout` (e.g., `2006-01-02`).
- Signature:

```go
func StrToTimeLayout(str string, layout string) (*Time, error)
```

- Example:

```go
func ExampleStrToTimeLayout() {
	res, _ := gtime.StrToTimeLayout("2018-08-08", "2006-01-02")
	fmt.Println(res)

	// Output:
	// 2018-08-08 00:00:00
}
```

## `Add`

- Description: Adds a `time.Duration` to the time object and returns a new cloned `*Time` (without modifying the original).
- Signature:

```go
func (t *Time) Add(d time.Duration) *Time
```

- Example: Add a duration to a time object.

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

- Description: Parses `duration` as a duration string and adds it to the time object, returning a new `*Time`. Internally calls standard `time.ParseDuration` (supporting `ns`, `us`/`µs`, `ms`, `s`, `m`, `h`). For day units (`d`), parse with `gtime.ParseDuration` first and pass the result to `Add`.
- Signature:

```go
func (t *Time) AddStr(duration string) (*Time, error)
```

- Example: Add duration from a string.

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

- Description: Adds the specified number of years, months, and days and returns a new cloned `*Time`.
- Signature:

```go
func (t *Time) AddDate(years int, months int, days int) *Time
```

- Example: Add years, months, and days.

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

- Description: Rounds (`Round`) or truncates downward (`Truncate`) to a multiple of `d`, returning a new cloned `*Time` (without modifying the original).
- Signatures:

```go
func (t *Time) Round(d time.Duration) *Time
func (t *Time) Truncate(d time.Duration) *Time
```

- Example: Round and truncate a time object.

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

- Description: Returns the duration `t - u`. Returns `0` if either `t` or `u` is `nil`.
- Signature:

```go
func (t *Time) Sub(u *Time) time.Duration
```

- Example: Calculate the duration between two times.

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

- Description: Returns a new `*Time` clone with the same instant, preventing in-place methods (such as `FormatTo` or `LayoutTo`) from mutating the original object.
- Signature:

```go
func (t *Time) Clone() *Time
```

- Example: Clone a time object.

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

- Description: Returns the start of the day (`00:00:00`). Related boundary methods include `StartOfMinute`, `StartOfHour`, `StartOfDay`, `StartOfWeek`, `StartOfMonth`, `StartOfQuarter`, `StartOfHalf`, and `StartOfYear`.
- Signature:

```go
func (t *Time) StartOfDay() *Time
```

- Example: Get the start of the day.

```go
func ExampleTime_StartOfDay() {
	gt1 := gtime.New("2018-08-08 08:08:08")

	fmt.Println(gt1.StartOfDay())

	// Output:
	// 2018-08-08 00:00:00
}
```

## `EndOfDay`

- Description: Returns the end of the day. The entire family—`EndOfMinute`, `EndOfHour`, `EndOfDay`, `EndOfWeek`, `EndOfMonth`, `EndOfQuarter`, `EndOfHalf`, and `EndOfYear`—accepts an optional `withNanoPrecision ...bool` parameter:
  - Default (omitted or `false`): second precision (e.g., `23:59:59`).
  - Passing `true`: nanosecond precision (e.g., `23:59:59.999999999`).
- Signatures:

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

- Example: Get the end of the day with default second precision and with nanosecond precision.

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

- Description: Returns the month of the year (`1`–`12`, e.g., `1` for January). Returns `0` for zero time.
- Signature:

```go
func (t *Time) Month() int
```

- Example: Get the month number.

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

- Description: Returns the second offset within the minute (`0`–`59`, e.g., `8` for `08:08:08`). Sub-second helpers `Millisecond() int`, `Microsecond() int`, and `Nanosecond() int` are also available.
- Signature:

```go
func (t *Time) Second() int
```

- Example: Get the seconds within the current minute.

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

- Description: Reports whether `t` is `nil` or represents the zero time instant (`0001-01-01 00:00:00 UTC`). Note that this is distinct from Unix timestamp `0` (`1970-01-01 00:00:00 UTC`, or `1970-01-01 08:00:00` in UTC+8).
- Signature:

```go
func (t *Time) IsZero() bool
```

- Example: Check whether a time object is zero.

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

- Description: Reports whether two time objects represent the same instant (works across time zones and handles `nil` safely).
- Signature:

```go
func (t *Time) Equal(u *Time) bool
```

- Example: Check if two time objects are equal.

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

- Description: Reports whether `t` is before `u`.
- Signature:

```go
func (t *Time) Before(u *Time) bool
```

- Example: Compare the order of two time objects.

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

- Description: Reports whether `t` is after `u`.
- Signature:

```go
func (t *Time) After(u *Time) bool
```

- Example: Compare the order of two time objects.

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

- Description: Reports whether the year of `t` is a leap year.
- Signature:

```go
func (t *Time) IsLeapYear() bool
```

- Example: Check whether a year is a leap year.

```go
func ExampleTime_IsLeapYear() {
	gt1 := gtime.New("2018-08-08 08:08:08")

	fmt.Println(gt1.IsLeapYear())

	// Output:
	// false
}
```

## `WeeksOfYear`

- Description: `WeeksOfYear` returns the ISO 8601 week number of the year (starting from `1`, via `ISOWeek()`). Related calendar helpers include `DayOfYear() int` (0-based day index in the year) and `DaysInMonth() int` (number of days in the month).
- Signature:

```go
func (t *Time) WeeksOfYear() int
```

- Example: Get the ISO week number of the year.

```go
func ExampleTime_WeeksOfYear() {
	gt1 := gtime.New("2018-01-08 08:08:08")

	fmt.Println(gt1.WeeksOfYear())

	// Output:
	// 2
}
```

## `Date`

- Description: Returns the current date string (`2006-01-02`).
- Signature:

```go
func Date() string
```

- Example: Get the current date.

```go
func ExampleDate() {
	fmt.Println(gtime.Date())

	// May Output:
	// 2006-01-02
}
```

## `Datetime`

- Description: Returns the current datetime string (`2006-01-02 15:04:05`).
- Signature:

```go
func Datetime() string
```

- Example: Get the current datetime.

```go
func ExampleDatetime() {
	fmt.Println(gtime.Datetime())

	// May Output:
	// 2006-01-02 15:04:05
}
```

## `ISO8601`

- Description: Returns the current time in `ISO8601` format (instance method `(t *Time) ISO8601() string` is also provided).
- Signature:

```go
func ISO8601() string
```

- Example:

```go
func ExampleISO8601() {
	fmt.Println(gtime.ISO8601())

	// May Output:
	// 2006-01-02T15:04:05-07:00
}
```

## `RFC822`

- Description: Returns the current time in `RFC822` format (instance method `(t *Time) RFC822() string` is also provided).
- Signature:

```go
func RFC822() string
```

- Example:

```go
func ExampleRFC822() {
	fmt.Println(gtime.RFC822())

	// May Output:
	// Mon, 02 Jan 06 15:04 MST
}
```

## `MarshalJSON`

- Description: Implements `json.Marshaler` for `json.Marshal`. Uses a **value receiver** `(t Time)` so both `gtime.Time` struct fields and `*gtime.Time` pointer fields satisfy `json.Marshaler`.
- Signature:

```go
func (t Time) MarshalJSON() ([]byte, error)
```

- Example: Marshal a struct containing `*gtime.Time` into JSON.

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

- Description: Implements `json.Unmarshaler` for `json.Unmarshal`. Resets to zero time on empty input; starting from `v2.10.7`, treats the `JSON` literal `null` as a no-op returning `nil` (consistent with `time.Time`); otherwise parses the trimmed string via `StrToTime`.
- Signature:

```go
func (t *Time) UnmarshalJSON(b []byte) error
```

- Example: Unmarshal a JSON string into a struct containing `*gtime.Time`.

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

- Description: Implements `database/sql.Scanner` and `database/sql/driver.Valuer` so `*gtime.Time` fields can be read from and written to SQL databases directly:
  - `Scan(value any) error`: Converts the scanned database value into `*Time` via `New(value)`.
  - `Value() (driver.Value, error)`: Returns `nil, nil` (`NULL`) if `t == nil` or `t.IsZero()`; returns a `15:04:05` string if `t.Year() == 0` (time-only); otherwise returns the underlying `t.Time`.
- Signatures:

```go
func (t *Time) Scan(value any) error
func (t *Time) Value() (driver.Value, error)
```

- Example: Using `Scan` and `Value`.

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
