---
title: "定时任务-基本使用"
url: "https://goframe.org/docs/components/os-gcron-example"
markdown_url: "https://goframe.org/docs/components/os-gcron-example.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "组件列表"
category: "组件列表 / 系统相关 / 定时任务-gcron"
published: "2024-10-21"
updated: "2026-12-18"
description: "详细演示GoFrame框架中gcron定时任务组件的基本使用与进阶控制，包括任务添加、单例任务、单次与限次任务、DelayAdd延迟注册、Entries列表遍历与RegisterTime字段、任务搜索、启停与删除、StopGracefully与StopGracefullyNonBlocking优雅停止，以及*Entry对象控制方法。"
keywords: ["定时任务", "GoFrame", "GoFrame框架", "gcron", "单例定时任务", "单次定时任务", "指定次数任务", "延迟添加", "DelayAdd", "任务搜索", "任务停止", "优雅停止", "StopGracefully", "StopGracefullyNonBlocking", "Entry控制", "RegisterTime"]
---

# 定时任务-基本使用

## 基本使用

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

执行后，输出类似如下结果（省略 `*Entry` 内部非导出字段）：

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

## `AddSingleton` 添加单例定时任务

单例定时任务即同时只能有一个该任务实例正在运行。当第二次定时触发时，如果发现上一次任务仍在执行中，本次触发将会直接跳过，定时器继续等待下一次定时检测，以此类推。可以使用 `AddSingleton` 添加单例定时任务。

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

执行后，输出类似如下结果：

```text
2026-12-18 15:46:54.073 {189cwi9nmm0cfp7niz319fc100zrw0ig} doing
2026-12-18 15:46:57.072 {189cwi9nmm0cfp7niz319fc100zrw0ig} doing
2026-12-18 15:47:00.072 {189cwi9nmm0cfp7niz319fc100zrw0ig} doing
2026-12-18 15:47:03.071 {189cwi9nmm0cfp7niz319fc100zrw0ig} doing
...
```

## `AddOnce` 添加单次定时任务

`AddOnce` 方法用于添加只运行一次的定时任务，当运行一次后该定时任务自动销毁，可以通过 `Size` 方法查看当前已注册的任务数量：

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

执行后，输出结果为：

```text
1 0
0 1
```

## `AddTimes` 添加指定次数的定时任务

`AddTimes` 方法用于添加运行指定次数的定时任务，当运行达到 `times` 次数后该定时任务自动销毁：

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

执行后，输出结果为：

```text
1 0
1 1
0 2
```

## `DelayAdd*` 延迟添加定时任务

`gcron` 提供了延迟注册系列方法，用于在等待指定的 `delay` 时长后再向定时任务管理器注册任务：

- `DelayAdd(ctx, delay, pattern, job, name...)`：延迟添加普通定时任务。
- `DelayAddSingleton(ctx, delay, pattern, job, name...)`：延迟添加单例定时任务。
- `DelayAddOnce(ctx, delay, pattern, job, name...)`：延迟添加单次定时任务。
- `DelayAddTimes(ctx, delay, pattern, times, job, name...)`：延迟添加指定次数的定时任务。
- `(*Cron).DelayAddEntry(ctx, delay, pattern, job, times, isSingleton, name...)`：自定义 `*Cron` 实例的底层延迟注册方法，可同时指定运行次数上限和单例模式。

:::tip
`DelayAdd*` 系列方法底层通过 `gtimer.AddOnce` 异步执行注册逻辑，因此无返回值；如果延迟到期后注册失败（例如 `pattern` 非法或任务 `name` 重复），会在延迟回调内部触发 `panic`。
:::

使用示例：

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

	// 延迟 1 秒后注册一个每 1 秒执行一次、共执行 2 次的定时任务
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

执行后，输出结果为：

```text
before delay: 0 0
after delay: 1 0
after done: 0 2
```

## `Entries` 获取注册的定时任务列表

`Entries` 方法用于获取当前所有已注册的定时任务信息，以 `[]*gcron.Entry` 切片形式返回（按注册时间升序排列）。每个 `*gcron.Entry` 包含导出字段 `Name`（任务名称）、`RegisterTime`（注册时间，`time.Time` 类型）和 `Job`（回调函数）：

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

执行后，输出类似如下结果：

```text
0 cron1 2026-12-18 15:48:10.242134 +0800 CST m=+0.001116501
1 cron2 2026-12-18 15:48:10.242210 +0800 CST m=+0.001192310
3
```

## `Search` 搜索定时任务

`Search` 用于按名称搜索已注册的定时任务，找到则返回对应的 `*gcron.Entry` 指针，未找到则返回 `nil`：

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

执行后，输出类似如下结果：

```text
2026-12-18 15:48:30.011 {18a909957cfed11680c1b145da1ef096} {"Name":"cron2","RegisterTime":"2026-12-18T15:48:30.010284+08:00"}
3
```

## `Stop` 暂停定时任务

`Stop` 方法用于暂停定时任务（仅暂停，不会从任务列表中删除）。可通过 `name` 参数指定需要暂停的一个或多个任务名称；如果不传 `name`，则会暂停整个 `cron` 管理对象：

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

执行后，输出结果为：

```text
0 2
0 2
1 1
```

:::info
`Stop` 方法仅会对定时任务做暂停标记并立即返回，不会等待当前正在执行中的定时任务结束。在服务退出或平滑重启等场景下，若需要等待正在执行中的任务全部完成，请使用下方介绍的 `StopGracefully` 或 `StopGracefullyNonBlocking` 方法。
:::

### `StopGracefully` 与 `StopGracefullyNonBlocking` 优雅停止

从 `v2.8` 版本开始，`gcron` 提供了两种优雅停止方法（同时提供包级函数与 `*Cron` 实例方法），均用于停止整个 `Cron` 实例并等待正在执行中的任务结束：

- `StopGracefully()`：**阻塞**等待所有当前正在运行的定时任务执行完成后再返回。
- `StopGracefullyNonBlocking() context.Context`：**非阻塞**停止定时任务并立即返回一个 `context.Context`；后台 goroutine 会在所有正在运行的任务完成后取消该 `context`（关闭其 `Done()` 通道），方便调用方通过 `select` 结合超时控制或其他关闭流程协同等待。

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

	// 等待任务至少触发一次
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

执行后，输出结果为：

```text
job started
calling StopGracefullyNonBlocking...
job finished
all running jobs completed gracefully
```

如果无需自定义超时或其他并发等待逻辑，也可以直接调用阻塞版本 `cron.StopGracefully()`（或针对默认调度器调用 `gcron.StopGracefully()`）。

## `Remove` 停止并删除任务

`Remove` 方法用于根据名称 `name` 停止并删除指定的定时任务：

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

执行后，输出结果为：

```text
0 2
0 1
1 0
```

## `Start` 启动定时任务

`Start` 方法用于启动定时任务（调用 `Add*` 添加后默认已自动启动）。可通过 `name` 参数指定需要启动的一个或多个任务名称；如果不传 `name`，则会启动整个 `cron` 管理对象：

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

执行后，输出结果为：

```text
0 1
1 0
```

## `*Entry` 任务对象控制

`Add*` 系列方法或 `Search` 返回的 `*gcron.Entry` 对象支持直接对单个定时任务进行精细化控制，无需每次通过任务名称查找。`*gcron.Entry` 提供的常用导出字段与方法如下：

| 成员 / 方法 | 说明 |
| --- | --- |
| `Name string` | 任务名称 |
| `RegisterTime time.Time` | 任务注册时间 |
| `Job JobFunc` | 任务回调函数 |
| `IsSingleton() bool` | 查询当前任务是否为单例模式 |
| `SetSingleton(enabled bool)` | 动态开启或关闭单例模式 |
| `SetTimes(times int)` | 动态设置任务的剩余可执行次数上限 |
| `Status() int` | 获取任务当前状态（`StatusReady`/`StatusRunning`/`StatusStopped`/`StatusClosed`） |
| `SetStatus(status int) int` | 自定义设置任务状态，并返回设置前的旧状态 |
| `Start()` | 启动该任务 |
| `Stop()` | 暂停该任务（不移除） |
| `Close()` | 停止并从所属 `Cron` 中移除该任务 |

使用示例：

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

	// 暂停任务，期间不会触发执行
	entry.Stop()
	fmt.Println("status after Stop:", entry.Status() == gcron.StatusStopped)
	time.Sleep(1500 * time.Millisecond)
	fmt.Println("runs while stopped:", array.Len())

	// 设置最多运行 1 次后重新启动
	entry.SetTimes(1)
	entry.Start()
	fmt.Println("status after Start:", entry.Status() == gcron.StatusReady)
	time.Sleep(2500 * time.Millisecond)
	fmt.Println("runs after SetTimes(1):", array.Len(), "cron size:", cron.Size())

	// 若任务尚未销毁，也可通过 entry.Close() 主动停止并移除
	entry.Close()
}
```

执行后，输出结果为：

```text
name: demo-entry registered: true
isSingleton before: false
isSingleton after: true
status after Stop: true
runs while stopped: 0
status after Start: true
runs after SetTimes(1): 1 cron size: 0
```
