---
title: "Cron Job - Usage"
url: "https://goframe.org/en/docs/components/os-gcron-example"
markdown_url: "https://goframe.org/en/docs/components/os-gcron-example.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Components"
category: "Components / OS & System / 定时任务-gcron"
published: "2024-11-24"
updated: "2026-12-18"
description: "Comprehensive usage examples for the GoFrame gcron cron job component, covering job registration, singleton, one-time, limited-times, and DelayAdd delayed jobs, inspecting Entries and RegisterTime, searching, starting, stopping, removing, StopGracefully and StopGracefullyNonBlocking graceful shutdown, and direct *Entry object control."
keywords: ["cron jobs", "GoFrame", "GoFrame framework", "gcron", "singleton cron job", "one-time cron job", "specified times job", "delayed registration", "DelayAdd", "job search", "job stop", "graceful shutdown", "StopGracefully", "StopGracefullyNonBlocking", "Entry control", "RegisterTime"]
---

# Cron Job - Usage

## Basic Usage

```go
package main

import (
	"context"
	"time"

	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/os/gcron"
	"github.com/gogf/gf/v2/os/gctx"
)

func main() {
	var (
		err error
		ctx = gctx.New()
	)
	_, err = gcron.Add(ctx, "* * * * * *", func(ctx context.Context) {
		g.Log().Print(ctx, "Every second")
	}, "MySecondCronJob")
	if err != nil {
		panic(err)
	}

	_, err = gcron.Add(ctx, "0 30 * * * *", func(ctx context.Context) {
		g.Log().Print(ctx, "Every hour on the half hour")
	})
	if err != nil {
		panic(err)
	}

	_, err = gcron.Add(ctx, "@hourly", func(ctx context.Context) {
		g.Log().Print(ctx, "Every hour")
	})
	if err != nil {
		panic(err)
	}

	_, err = gcron.Add(ctx, "@every 1h30m", func(ctx context.Context) {
		g.Log().Print(ctx, "Every hour thirty")
	})
	if err != nil {
		panic(err)
	}

	g.Dump(gcron.Entries())

	time.Sleep(3 * time.Second)

	g.Log().Print(ctx, `stop cronjob "MySecondCronJob"`)
	gcron.Stop("MySecondCronJob")

	time.Sleep(3 * time.Second)

	g.Log().Print(ctx, `start cronjob "MySecondCronJob"`)
	gcron.Start("MySecondCronJob")

	time.Sleep(3 * time.Second)
}
```

After execution, the output looks similar to (internal unexported `*Entry` fields omitted for brevity):

```text
[
    {
        ...
        Name:         "MySecondCronJob",
        RegisterTime: "2026-12-18 16:03:34.202700 +0800 CST m=+0.005776069",
        Job:          <func(context.Context)>,
    },
    {
        ...
        Name:         "cron-1",
        RegisterTime: "2026-12-18 16:03:34.202725 +0800 CST m=+0.005801688",
        Job:          <func(context.Context)>,
    },
    {
        ...
        Name:         "cron-2",
        RegisterTime: "2026-12-18 16:03:34.202748 +0800 CST m=+0.005824483",
        Job:          <func(context.Context)>,
    },
    {
        ...
        Name:         "cron-3",
        RegisterTime: "2026-12-18 16:03:34.202771 +0800 CST m=+0.005847917",
        Job:          <func(context.Context)>,
    },
]
2026-12-18 15:45:54.442 {189cwi9ngk0cfp7l8gcwciw100sr9cuu} Every second
2026-12-18 15:45:55.441 {189cwi9ngk0cfp7l8gcwciw100sr9cuu} Every second
2026-12-18 15:45:56.440 {189cwi9ngk0cfp7l8gcwciw100sr9cuu} Every second
2026-12-18 15:45:56.445 {189cwi9ngk0cfp7l8gcwciw100sr9cuu} stop cronjob "MySecondCronJob"
2026-12-18 15:45:59.445 {189cwi9ngk0cfp7l8gcwciw100sr9cuu} start cronjob "MySecondCronJob"
2026-12-18 15:46:00.443 {189cwi9ngk0cfp7l8gcwciw100sr9cuu} Every second
2026-12-18 15:46:01.442 {189cwi9ngk0cfp7l8gcwciw100sr9cuu} Every second
2026-12-18 15:46:02.443 {189cwi9ngk0cfp7l8gcwciw100sr9cuu} Every second
```

## `AddSingleton` Add Singleton Cron Job

A singleton cron job allows only one instance of the job to run at any time. If a subsequent trigger fires while the previous execution is still running, the new trigger is skipped and the scheduler waits for the next scheduled check. Use `AddSingleton` to register singleton cron jobs.

```go
package main

import (
	"context"
	"time"

	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/os/gcron"
	"github.com/gogf/gf/v2/os/gctx"
)

func main() {
	var (
		err error
		ctx = gctx.New()
	)
	_, err = gcron.AddSingleton(ctx, "* * * * * *", func(ctx context.Context) {
		g.Log().Print(ctx, "doing")
		time.Sleep(2 * time.Second)
	})
	if err != nil {
		panic(err)
	}
	select {}
}
```

After execution, the output looks similar to:

```text
2026-12-18 15:46:54.073 {189cwi9nmm0cfp7niz319fc100zrw0ig} doing
2026-12-18 15:46:57.072 {189cwi9nmm0cfp7niz319fc100zrw0ig} doing
2026-12-18 15:47:00.072 {189cwi9nmm0cfp7niz319fc100zrw0ig} doing
2026-12-18 15:47:03.071 {189cwi9nmm0cfp7niz319fc100zrw0ig} doing
...
```

## `AddOnce` Add One-Time Cron Job

The `AddOnce` method adds a cron job that executes only once and then automatically destroys itself. You can inspect the number of currently registered jobs with `Size`:

```go
package main

import (
	"context"
	"fmt"
	"time"

	"github.com/gogf/gf/v2/container/garray"
	"github.com/gogf/gf/v2/os/gcron"
	"github.com/gogf/gf/v2/os/gctx"
)

func main() {
	var (
		ctx   = gctx.New()
		cron  = gcron.New()
		array = garray.New(true)
	)
	defer cron.Close()

	_, err := cron.AddOnce(ctx, "@every 2s", func(ctx context.Context) {
		array.Append(1)
	})
	if err != nil {
		panic(err)
	}
	fmt.Println(cron.Size(), array.Len())
	time.Sleep(3000 * time.Millisecond)
	fmt.Println(cron.Size(), array.Len())
}
```

After execution, the output is:

```text
1 0
0 1
```

## `AddTimes` Add Specified-Times Cron Job

The `AddTimes` method registers a cron job that executes a fixed number of times and automatically destroys itself once `times` executions complete:

```go
package main

import (
	"context"
	"fmt"
	"time"

	"github.com/gogf/gf/v2/container/garray"
	"github.com/gogf/gf/v2/os/gcron"
	"github.com/gogf/gf/v2/os/gctx"
)

func main() {
	var (
		ctx   = gctx.New()
		cron  = gcron.New()
		array = garray.New(true)
	)
	defer cron.Close()

	_, err := cron.AddTimes(ctx, "@every 2s", 2, func(ctx context.Context) {
		array.Append(1)
	})
	if err != nil {
		panic(err)
	}
	fmt.Println(cron.Size(), array.Len())
	time.Sleep(3000 * time.Millisecond)
	fmt.Println(cron.Size(), array.Len())
	time.Sleep(3000 * time.Millisecond)
	fmt.Println(cron.Size(), array.Len())
}
```

After execution, the output is:

```text
1 0
1 1
0 2
```

## `DelayAdd*` Add Delayed Cron Jobs

`gcron` provides a family of delayed registration methods that wait for a specified `delay` duration before registering the job into the cron manager:

- `DelayAdd(ctx, delay, pattern, job, name...)`: Registers a standard cron job after `delay`.
- `DelayAddSingleton(ctx, delay, pattern, job, name...)`: Registers a singleton cron job after `delay`.
- `DelayAddOnce(ctx, delay, pattern, job, name...)`: Registers a one-time cron job after `delay`.
- `DelayAddTimes(ctx, delay, pattern, times, job, name...)`: Registers a limited-times cron job after `delay`.
- `(*Cron).DelayAddEntry(ctx, delay, pattern, job, times, isSingleton, name...)`: Low-level delayed registration method on a custom `*Cron` instance, accepting explicit `times` and `isSingleton` settings.

:::tip
Internally, `DelayAdd*` uses `gtimer.AddOnce` to perform registration asynchronously, so these methods have no return value. If registration fails after the delay (for example, due to an invalid `pattern` or duplicate `name`), it panics inside the delayed callback.
:::

Example:

```go
package main

import (
	"context"
	"fmt"
	"time"

	"github.com/gogf/gf/v2/container/garray"
	"github.com/gogf/gf/v2/os/gcron"
	"github.com/gogf/gf/v2/os/gctx"
)

func main() {
	var (
		ctx   = gctx.New()
		cron  = gcron.New()
		array = garray.New(true)
	)
	defer cron.Close()

	// After a 1-second delay, register a job that runs every 1 second for 2 times
	cron.DelayAddTimes(ctx, time.Second, "@every 1s", 2, func(ctx context.Context) {
		array.Append(1)
	}, "delayed-job")

	fmt.Println("before delay:", cron.Size(), array.Len())
	time.Sleep(1500 * time.Millisecond)
	fmt.Println("after delay:", cron.Size(), array.Len())
	time.Sleep(3000 * time.Millisecond)
	fmt.Println("after done:", cron.Size(), array.Len())
}
```

After execution, the output is:

```text
before delay: 0 0
after delay: 1 0
after done: 0 2
```

## `Entries` Get Registered Cron Job List

The `Entries` method returns all currently registered cron jobs as a `[]*gcron.Entry` slice (sorted by registration time in ascending order). Each `*gcron.Entry` exposes exported fields `Name` (task name), `RegisterTime` (registration timestamp of type `time.Time`), and `Job` (callback function):

```go
package main

import (
	"context"
	"fmt"
	"time"

	"github.com/gogf/gf/v2/container/garray"
	"github.com/gogf/gf/v2/os/gcron"
	"github.com/gogf/gf/v2/os/gctx"
)

func main() {
	var (
		ctx   = gctx.New()
		cron  = gcron.New()
		array = garray.New(true)
	)
	defer cron.Close()

	_, err := cron.AddTimes(ctx, "@every 1s", 2, func(ctx context.Context) {
		array.Append(1)
	}, "cron1")
	if err != nil {
		panic(err)
	}
	_, err = cron.AddOnce(ctx, "@every 1s", func(ctx context.Context) {
		array.Append(1)
	}, "cron2")
	if err != nil {
		panic(err)
	}

	entries := cron.Entries()
	for k, v := range entries {
		fmt.Println(k, v.Name, v.RegisterTime)
	}
	time.Sleep(3000 * time.Millisecond)
	fmt.Println(array.Len())
}
```

After execution, the output looks similar to:

```text
0 cron1 2026-12-18 15:48:10.242134 +0800 CST m=+0.001116501
1 cron2 2026-12-18 15:48:10.242210 +0800 CST m=+0.001192310
3
```

## `Search` Search for a Cron Job

The `Search` method finds a registered cron job by name and returns its `*gcron.Entry` pointer, or `nil` if not found:

```go
package main

import (
	"context"
	"fmt"
	"time"

	"github.com/gogf/gf/v2/container/garray"
	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/os/gcron"
	"github.com/gogf/gf/v2/os/gctx"
)

func main() {
	var (
		ctx   = gctx.New()
		cron  = gcron.New()
		array = garray.New(true)
	)
	defer cron.Close()

	_, err := cron.AddTimes(ctx, "@every 1s", 2, func(ctx context.Context) {
		array.Append(1)
	}, "cron1")
	if err != nil {
		panic(err)
	}
	_, err = cron.AddOnce(ctx, "@every 1s", func(ctx context.Context) {
		array.Append(1)
	}, "cron2")
	if err != nil {
		panic(err)
	}

	search := cron.Search("cron2")
	g.Log().Print(ctx, search)

	time.Sleep(3000 * time.Millisecond)
	fmt.Println(array.Len())
}
```

After execution, the output looks similar to:

```text
2026-12-18 15:48:30.011 {18a909957cfed11680c1b145da1ef096} {"Name":"cron2","RegisterTime":"2026-12-18T15:48:30.010284+08:00"}
3
```

## `Stop` Pause a Cron Job

The `Stop` method pauses cron jobs without deleting them from the manager. You can pass one or more `name` arguments to pause specific jobs; if no `name` is provided, the entire `cron` manager is paused:

```go
package main

import (
	"context"
	"fmt"
	"time"

	"github.com/gogf/gf/v2/container/garray"
	"github.com/gogf/gf/v2/os/gcron"
	"github.com/gogf/gf/v2/os/gctx"
)

func main() {
	var (
		ctx   = gctx.New()
		cron  = gcron.New()
		array = garray.New(true)
	)
	defer cron.Close()

	_, err := cron.AddTimes(ctx, "@every 2s", 1, func(ctx context.Context) {
		array.Append(1)
	}, "cron1")
	if err != nil {
		panic(err)
	}
	_, err = cron.AddOnce(ctx, "@every 2s", func(ctx context.Context) {
		array.Append(1)
	}, "cron2")
	if err != nil {
		panic(err)
	}

	fmt.Println(array.Len(), cron.Size())
	cron.Stop("cron2")
	fmt.Println(array.Len(), cron.Size())
	time.Sleep(3000 * time.Millisecond)
	fmt.Println(array.Len(), cron.Size())
}
```

After execution, the output is:

```text
0 2
0 2
1 1
```

:::info
The `Stop` method marks jobs as paused and returns immediately without waiting for currently executing jobs to finish. During service shutdown or graceful restarts, when you need in-flight jobs to complete before exiting, use `StopGracefully` or `StopGracefullyNonBlocking` shown below.
:::

### `StopGracefully` and `StopGracefullyNonBlocking`

Starting from `v2.8`, `gcron` provides two graceful shutdown methods (available both at the package level and on `*Cron` instances), which stop the entire `Cron` instance and wait for all in-flight jobs to complete:

- `StopGracefully()`: **Blocks** until all currently executing cron jobs finish.
- `StopGracefullyNonBlocking() context.Context`: Stops the cron manager **without blocking** and immediately returns a `context.Context`. A background goroutine cancels this context (closing its `Done()` channel) once all running jobs complete, making it easy to combine completion waiting with timeouts or other shutdown coordination via `select`.

```go
package main

import (
	"context"
	"fmt"
	"time"

	"github.com/gogf/gf/v2/os/gcron"
	"github.com/gogf/gf/v2/os/gctx"
)

func main() {
	var (
		ctx  = gctx.New()
		cron = gcron.New()
	)
	defer cron.Close()

	_, err := cron.Add(ctx, "* * * * * *", func(ctx context.Context) {
		fmt.Println("job started")
		time.Sleep(2 * time.Second)
		fmt.Println("job finished")
	})
	if err != nil {
		panic(err)
	}

	// Wait until the job has been triggered at least once
	time.Sleep(1500 * time.Millisecond)

	fmt.Println("calling StopGracefullyNonBlocking...")
	doneCtx := cron.StopGracefullyNonBlocking()

	select {
	case <-doneCtx.Done():
		fmt.Println("all running jobs completed gracefully")
	case <-time.After(5 * time.Second):
		fmt.Println("graceful stop timed out")
	}
}
```

After execution, the output is:

```text
job started
calling StopGracefullyNonBlocking...
job finished
all running jobs completed gracefully
```

If you do not need custom timeout handling or concurrent coordination, you can directly call the blocking `cron.StopGracefully()` (or `gcron.StopGracefully()` for the default cron manager).

## `Remove` Stop and Delete a Job

The `Remove` method stops and deletes the cron job matching the given `name`:

```go
package main

import (
	"context"
	"fmt"
	"time"

	"github.com/gogf/gf/v2/container/garray"
	"github.com/gogf/gf/v2/os/gcron"
	"github.com/gogf/gf/v2/os/gctx"
)

func main() {
	var (
		ctx   = gctx.New()
		cron  = gcron.New()
		array = garray.New(true)
	)
	defer cron.Close()

	_, err := cron.AddTimes(ctx, "@every 2s", 1, func(ctx context.Context) {
		array.Append(1)
	}, "cron1")
	if err != nil {
		panic(err)
	}
	_, err = cron.AddOnce(ctx, "@every 2s", func(ctx context.Context) {
		array.Append(1)
	}, "cron2")
	if err != nil {
		panic(err)
	}

	fmt.Println(array.Len(), cron.Size())
	cron.Remove("cron2")
	fmt.Println(array.Len(), cron.Size())
	time.Sleep(3000 * time.Millisecond)
	fmt.Println(array.Len(), cron.Size())
}
```

After execution, the output is:

```text
0 2
0 1
1 0
```

## `Start` Start a Cron Job

The `Start` method starts cron jobs (jobs are automatically started upon calling `Add*`). Pass one or more `name` arguments to start specific jobs; if omitted, the entire `cron` manager is started:

```go
package main

import (
	"context"
	"fmt"
	"time"

	"github.com/gogf/gf/v2/container/garray"
	"github.com/gogf/gf/v2/os/gcron"
	"github.com/gogf/gf/v2/os/gctx"
)

func main() {
	var (
		ctx   = gctx.New()
		cron  = gcron.New()
		array = garray.New(true)
	)
	defer cron.Close()

	_, err := cron.AddOnce(ctx, "@every 2s", func(ctx context.Context) {
		array.Append(1)
	}, "cron2")
	if err != nil {
		panic(err)
	}

	cron.Stop("cron2")
	time.Sleep(3000 * time.Millisecond)
	fmt.Println(array.Len(), cron.Size())

	cron.Start("cron2")
	time.Sleep(3000 * time.Millisecond)
	fmt.Println(array.Len(), cron.Size())
}
```

After execution, the output is:

```text
0 1
1 0
```

## `*Entry` Task Object Control

The `*gcron.Entry` returned by `Add*` methods or `Search` provides direct, fine-grained control over an individual cron job without looking it up by name each time. Its exported fields and control methods are:

| Field / Method | Description |
| --- | --- |
| `Name string` | Task name |
| `RegisterTime time.Time` | Registration timestamp |
| `Job JobFunc` | Callback function |
| `IsSingleton() bool` | Reports whether the job runs in singleton mode |
| `SetSingleton(enabled bool)` | Dynamically enables or disables singleton mode |
| `SetTimes(times int)` | Dynamically sets the remaining execution limit |
| `Status() int` | Returns the current status (`StatusReady`, `StatusRunning`, `StatusStopped`, `StatusClosed`) |
| `SetStatus(status int) int` | Sets a custom status and returns the previous status |
| `Start()` | Starts the job |
| `Stop()` | Pauses the job without removing it |
| `Close()` | Stops and removes the job from its `Cron` manager |

Example:

```go
package main

import (
	"context"
	"fmt"
	"time"

	"github.com/gogf/gf/v2/container/garray"
	"github.com/gogf/gf/v2/os/gcron"
	"github.com/gogf/gf/v2/os/gctx"
)

func main() {
	var (
		ctx   = gctx.New()
		cron  = gcron.New()
		array = garray.New(true)
	)
	defer cron.Close()

	entry, err := cron.Add(ctx, "* * * * * *", func(ctx context.Context) {
		array.Append(1)
	}, "demo-entry")
	if err != nil {
		panic(err)
	}

	fmt.Println("name:", entry.Name, "registered:", !entry.RegisterTime.IsZero())
	fmt.Println("isSingleton before:", entry.IsSingleton())
	entry.SetSingleton(true)
	fmt.Println("isSingleton after:", entry.IsSingleton())

	// Pause the job; no executions will occur while stopped
	entry.Stop()
	fmt.Println("status after Stop:", entry.Status() == gcron.StatusStopped)
	time.Sleep(1500 * time.Millisecond)
	fmt.Println("runs while stopped:", array.Len())

	// Limit remaining executions to 1 and restart
	entry.SetTimes(1)
	entry.Start()
	fmt.Println("status after Start:", entry.Status() == gcron.StatusReady)
	time.Sleep(2500 * time.Millisecond)
	fmt.Println("runs after SetTimes(1):", array.Len(), "cron size:", cron.Size())

	// Explicitly stop and remove if still present
	entry.Close()
}
```

After execution, the output is:

```text
name: demo-entry registered: true
isSingleton before: false
isSingleton after: true
status after Stop: true
runs while stopped: 0
status after Start: true
runs after SetTimes(1): 1 cron size: 0
```
