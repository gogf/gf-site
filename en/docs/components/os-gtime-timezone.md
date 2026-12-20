---
title: "Time - Time Zone"
url: "https://goframe.org/en/docs/components/os-gtime-timezone"
markdown_url: "https://goframe.org/en/docs/components/os-gtime-timezone.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Components"
category: "Components / OS & System / 时间管理-gtime"
published: "2024-11-24"
updated: "2026-12-18"
description: "Complete guide to setting the process-wide global time zone and converting individual time objects in GoFrame using os/gtime. Covers SetTimeZone single-call semantics, avoiding standard library time package initialization pitfalls via an early-imported bootstrap package, and per-object time zone conversion methods ToLocation, ToZone, and Local."
keywords: ["GoFrame", "GoFrame framework", "gtime", "time zone settings", "SetTimeZone", "ToLocation", "ToZone", "Local", "time management", "global time zone", "time.Local", "time zone conversion", "TZ environment variable", "standard library time", "multi-timezone"]
---

# Time - Time Zone

## Setting the Global Time Zone with `SetTimeZone`

`gtime.SetTimeZone(zone string) error` sets the global time zone for the entire running process (updating standard `time.Local` and setting the `TZ` environment variable):

```go
package main

import (
	"fmt"
	"time"

	"github.com/gogf/gf/v2/os/gtime"
)

func main() {
	// Set the global time zone for the process
	err := gtime.SetTimeZone("Asia/Tokyo")
	if err != nil {
		panic(err)
	}

	// Use gtime to get the current time
	fmt.Println(gtime.Now().String())

	// Use standard library to get the current time
	fmt.Println(time.Now().String())
}
```

After execution, the output is:

```text
2023-01-06 15:27:38
2023-01-06 15:27:38.753909 +0900 JST m=+0.002758145
```

## Time Zone Precautions

### Calling `SetTimeZone` Multiple Times Returns an Error

`SetTimeZone` only allows setting the global time zone once. If it is called again with a different time zone name (case-insensitive), the subsequent call fails and returns an `error`. Calling it again with the same time zone name succeeds as a no-op.

### Standard `time` Package Initialization in Business Projects

Global time zone configuration should be executed as early as possible before the standard `time` package initializes. Once other components have initialized and cached the local time zone, you should convert individual time objects instead of mutating process-wide state:

- `t.ToLocation(location *time.Location) *Time`: Converts the time to the specified `*time.Location` and returns a new `*Time`.
- `t.ToZone(zone string) (*Time, error)`: Converts the time by IANA time zone name (e.g., `"Asia/Shanghai"`) using an internal location cache.
- `t.Local() *Time`: Converts the time back to the current local time zone and returns a new `*Time`.

Example of per-object time zone conversion:

```go
package main

import (
	"fmt"
	"time"

	"github.com/gogf/gf/v2/os/gtime"
)

func main() {
	// Set the global time zone for the process
	err := gtime.SetTimeZone("Asia/Tokyo")
	if err != nil {
		panic(err)
	}

	// Use gtime to get the current time
	fmt.Println(gtime.Now())

	// Use standard library to get the current time
	fmt.Println(time.Now())

	// Convert a specific time object using ToLocation
	local, err := time.LoadLocation("Asia/Shanghai")
	if err != nil {
		panic(err)
	}
	fmt.Println(gtime.Now().ToLocation(local))

	// Convert directly by time zone name using ToZone
	shanghaiTime, err := gtime.Now().ToZone("Asia/Shanghai")
	if err != nil {
		panic(err)
	}
	fmt.Println(shanghaiTime)

	// Convert back to the current local time zone
	fmt.Println(shanghaiTime.Local())
}
```

After execution, the terminal outputs:

```text
2023-01-06 15:37:38
2023-01-06 15:37:38.753909 +0900 JST m=+0.002758145
2023-01-06 14:37:38
2023-01-06 14:37:38
2023-01-06 15:37:38
```

### Initializing Early via a Dedicated Bootstrap Package

In business applications, `main` typically imports many packages that may initialize the standard `time` package first. To configure a global time zone reliably, call `gtime.SetTimeZone` inside `init()` of a dedicated bootstrap package (for example, `boot/time`) and place its blank import at the very top of `main.go`.

Reference link: [https://stackoverflow.com/questions/54363451/setting-timezone-globally-in-golang](https://stackoverflow.com/questions/54363451/setting-timezone-globally-in-golang)

`boot/time/time.go`:

```go
package time

import "github.com/gogf/gf/v2/os/gtime"

func init() {
	if err := gtime.SetTimeZone("Asia/Tokyo"); err != nil {
		panic(err)
	}
}
```

`main.go`:

```go
package main

import (
	_ "boot/time"

	"fmt"
	"time"

	"github.com/gogf/gf/v2/os/gtime"
)

func main() {
	// Use gtime to get the current time
	fmt.Println(gtime.Now().String())

	// Use standard library to get the current time
	fmt.Println(time.Now().String())
}
```
