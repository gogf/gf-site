---
title: "Timer - Usage"
url: "https://goframe.org/en/docs/components/os-gtimer-example"
markdown_url: "https://goframe.org/en/docs/components/os-gtimer-example.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Components"
category: "Components / OS & System / 定时器-gtimer"
published: "2024-11-24"
updated: "2026-12-18"
description: "Practical usage examples for the GoFrame gtimer component, covering limited-times jobs, singleton tasks, DelayAdd delayed tasks, SetTimeout and SetInterval, in-job Exit, custom timers with TimerOptions and Quick mode, and per-job control via *Entry including Stop, Start, Reset, SetTimes, and Close."
keywords: ["Timer", "Basic Usage", "Singleton Task", "Delayed Task", "SetTimeout", "SetInterval", "Task Exit", "Exit", "Custom Timer", "TimerOptions", "Quick Mode", "Entry Control", "Reset", "SetTimes", "GoFrame", "GoFrame Framework", "gtimer"]
---

# Timer - Usage

## Basic Example

```go
package main

import (
	"context"
	"fmt"
	"time"

	"github.com/gogf/gf/v2/os/gctx"
	"github.com/gogf/gf/v2/os/gtime"
	"github.com/gogf/gf/v2/os/gtimer"
)

func main() {
	var (
		ctx = gctx.New()
		now = time.Now()
	)
	gtimer.AddTimes(ctx, time.Second, 10, func(ctx context.Context) {
		fmt.Println(gtime.Now(), time.Since(now))
		now = time.Now()
	})

	select {}
}
```

After execution, the output is:

```text
2026-12-18 15:28:19 1.004516s
2026-12-18 15:28:20 997.262ms
2026-12-18 15:28:21 999.972ms
2026-12-18 15:28:22 1.00112s
2026-12-18 15:28:23 998.773ms
2026-12-18 15:28:24 999.957ms
2026-12-18 15:28:25 1.002468s
2026-12-18 15:28:26 997.468ms
2026-12-18 15:28:27 999.981ms
2026-12-18 15:28:28 1.002504s
```

## Singleton Task

```go
package main

import (
	"context"
	"time"

	"github.com/gogf/gf/v2/os/gctx"
	"github.com/gogf/gf/v2/os/glog"
	"github.com/gogf/gf/v2/os/gtimer"
)

func main() {
	var (
		ctx      = gctx.New()
		interval = time.Second
	)

	gtimer.AddSingleton(ctx, interval, func(ctx context.Context) {
		glog.Print(ctx, "doing")
		time.Sleep(5 * time.Second)
	})

	select {}
}
```

After execution, the output is:

```text
2026-12-18 15:50:42.192 {189cwi9mo40cfp73guzhugo100tnuedg} doing
2026-12-18 15:50:48.190 {189cwi9mo40cfp73guzhugo100tnuedg} doing
2026-12-18 15:50:54.192 {189cwi9mo40cfp73guzhugo100tnuedg} doing
2026-12-18 15:51:00.189 {189cwi9mo40cfp73guzhugo100tnuedg} doing
...
```

## Delayed Task

Delayed tasks are scheduled tasks that take effect after a specified delay duration. You can create them using the `DelayAdd*` methods.

```go
package main

import (
	"context"
	"fmt"
	"time"

	"github.com/gogf/gf/v2/os/gctx"
	"github.com/gogf/gf/v2/os/gtime"
	"github.com/gogf/gf/v2/os/gtimer"
)

func main() {
	var (
		ctx      = gctx.New()
		delay    = time.Second
		interval = time.Second
	)
	fmt.Println("Start:", gtime.Now())
	gtimer.DelayAdd(
		ctx,
		delay,
		interval,
		func(ctx context.Context) {
			fmt.Println("Running:", gtime.Now())
		},
	)
	select {}
}
```

After execution, the terminal output is:

```text
Start: 2026-12-18 15:26:02
Running: 2026-12-18 15:26:04
Running: 2026-12-18 15:26:05
Running: 2026-12-18 15:26:06
Running: 2026-12-18 15:26:07
Running: 2026-12-18 15:26:08
...
```

## `SetTimeout` and `SetInterval`

These two methods are inspired by common scheduling functions in `JavaScript`. `SetTimeout` creates a one-time scheduled task (which can also achieve repeated interval execution via recursive calls), while `SetInterval` creates a repeating scheduled task that runs continuously at the specified interval.

```go
package main

import (
	"context"
	"fmt"
	"time"

	"github.com/gogf/gf/v2/os/gctx"
	"github.com/gogf/gf/v2/os/gtime"
	"github.com/gogf/gf/v2/os/gtimer"
)

func main() {
	var (
		ctx      = gctx.New()
		timeout  = time.Second
		interval = time.Second
	)
	gtimer.SetTimeout(ctx, timeout, func(ctx context.Context) {
		fmt.Println("SetTimeout:", gtime.Now())
	})
	gtimer.SetInterval(ctx, interval, func(ctx context.Context) {
		fmt.Println("SetInterval:", gtime.Now())
	})
	select {}
}
```

After execution, the terminal output is:

```text
SetInterval: 2026-12-18 15:20:50
SetTimeout: 2026-12-18 15:20:50
SetInterval: 2026-12-18 15:20:51
SetInterval: 2026-12-18 15:20:52
SetInterval: 2026-12-18 15:20:53
...
```

## `Exit` Method to Exit

You can call `Exit` inside a scheduled job callback to forcefully stop further executions and remove the job from the timer.

```go
package main

import (
	"context"
	"fmt"
	"time"

	"github.com/gogf/gf/v2/os/gctx"
	"github.com/gogf/gf/v2/os/gtime"
	"github.com/gogf/gf/v2/os/gtimer"
)

func main() {
	var (
		ctx = gctx.New()
	)
	gtimer.SetInterval(ctx, time.Second, func(ctx context.Context) {
		fmt.Println("exit:", gtime.Now())
		gtimer.Exit()
	})
	select {}
}
```

After execution, the terminal output is:

```text
exit: 2026-12-18 15:31:24
```

## Custom Timer (`TimerOptions` and `Quick` Mode)

When you need a custom tick precision, an isolated lifecycle, or immediate execution on the next tick without waiting for the first interval to elapse, create a custom timer via `gtimer.New(gtimer.TimerOptions{...})`:

```go
package main

import (
	"context"
	"fmt"
	"time"

	"github.com/gogf/gf/v2/os/gctx"
	"github.com/gogf/gf/v2/os/gtimer"
)

func main() {
	var (
		ctx   = gctx.New()
		start = time.Now()
		timer = gtimer.New(gtimer.TimerOptions{
			Interval: 100 * time.Millisecond,
			Quick:    true, // Trigger on the next tick without waiting for the first interval
		})
	)
	defer timer.Close()

	timer.Add(ctx, time.Second, func(ctx context.Context) {
		fmt.Printf("quick job triggered after %dms\n", time.Since(start).Milliseconds())
	})

	time.Sleep(1500 * time.Millisecond)

	// Pause the custom timer
	timer.Stop()
	fmt.Println("timer stopped")
	time.Sleep(1500 * time.Millisecond)

	// Resume the custom timer
	timer.Start()
	fmt.Println("timer restarted")
	time.Sleep(1200 * time.Millisecond)
}
```

After execution, the terminal output looks similar to (note the first trigger happens without waiting `1s`):

```text
quick job triggered after 100ms
quick job triggered after 1100ms
timer stopped
timer restarted
quick job triggered after 3600ms
```

## Controlling Individual Jobs via `*Entry`

`Add`, `AddSingleton`, `AddOnce`, `AddTimes`, and `AddEntry` all return a `*gtimer.Entry` pointer. You can use `*Entry` to pause (`Stop`), resume (`Start`), reset the next execution countdown (`Reset`), limit remaining executions (`SetTimes`), toggle singleton mode (`SetSingleton`), and close/remove (`Close`) an individual job:

```go
package main

import (
	"context"
	"fmt"
	"time"

	"github.com/gogf/gf/v2/container/gtype"
	"github.com/gogf/gf/v2/os/gctx"
	"github.com/gogf/gf/v2/os/gtimer"
)

func main() {
	var (
		ctx   = gctx.New()
		count = gtype.NewInt()
		timer = gtimer.New(gtimer.TimerOptions{
			Interval: 50 * time.Millisecond,
		})
	)
	defer timer.Close()

	entry := timer.Add(ctx, 500*time.Millisecond, func(ctx context.Context) {
		fmt.Println("job run:", count.Add(1))
	})

	// 1. Pause the individual job
	entry.Stop()
	fmt.Println("status after Stop:", entry.Status() == gtimer.StatusStopped)
	time.Sleep(700 * time.Millisecond)
	fmt.Println("count while stopped:", count.Val())

	// 2. Limit to 2 executions, reset countdown, and restart
	entry.SetSingleton(true)
	entry.SetTimes(2)
	entry.Reset()
	entry.Start()
	time.Sleep(1300 * time.Millisecond)
	fmt.Println("count after SetTimes(2):", count.Val())

	// 3. Explicitly close and remove the job from the queue
	entry.Close()
	fmt.Println("status after Close:", entry.Status() == gtimer.StatusClosed)
}
```

After execution, the output is:

```text
status after Stop: true
count while stopped: 0
job run: 1
job run: 2
count after SetTimes(2): 2
status after Close: true
```
