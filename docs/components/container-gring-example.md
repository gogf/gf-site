---
title: "并发安全环-基本使用"
url: "https://goframe.org/docs/components/container-gring-example"
markdown_url: "https://goframe.org/docs/components/container-gring-example.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "组件列表"
category: "组件列表 / 数据结构 / 并发安全环-gring"
published: "2024-10-21"
updated: "2026-12-18"
description: "提供GoFrame框架container/gring并发安全环的完整可运行示例，涵盖约瑟夫问题、循环缓冲区、滑动窗口统计与并发写入场景，并说明传统Ring/New及整个gring包的Deprecated废弃状态以及未写满环时SliceNext与Move的正确配合方式。"
keywords: ["并发安全环", "GoFrame", "GoFrame框架", "gring", "TRing", "NewTRing", "Ring", "Deprecated", "已废弃", "约瑟夫问题", "环形队列", "循环链表", "循环缓冲区", "滑动窗口", "并发安全", "泛型", "示例代码"]
---

# 并发安全环-基本使用

:::warning 废弃提示
在 `GoFrame` 源码（`container/gring/gring.go`）中，**整个 `container/gring` 包**以及传统类型 `gring.Ring`、构造函数 `gring.New` 均已明确标记为 **废弃（`Deprecated`）**，未来不再维护。新项目请勿再引入 `gring`，建议改用 Go 标准库 `container/ring`（按需加锁）、固定容量切片循环缓冲区，或 `container/glist` / `container/gqueue` 等受维护组件；以下示例仅供维护存量代码参考。
:::

## 约瑟夫问题

我们使用 `gring` 来模拟一下 [约瑟夫问题](https://baike.baidu.com/item/%E7%BA%A6%E7%91%9F%E5%A4%AB%E9%97%AE%E9%A2%98/3857719)：

:::info
著名犹太历史学家 `Josephus` 有过以下的故事：在罗马人占领乔塔帕特后，`39` 个犹太人与 `Josephus` 及他的朋友躲到一个洞中，`39` 个犹太人决定宁愿死也不要被敌人抓到，于是决定了一个自杀方式：`41` 个人排成一个圆圈，由第 `1` 个人开始报数，每报数到第 `3` 人该人就必须自杀，然后再由下一个重新报数，直到所有人都自杀身亡为止。

然而 `Josephus` 和他的朋友并不想遵从。首先从一个人开始，越过 `k-2` 个人（因为第一个人已经被越过），并杀掉第 `k` 个人。接着，再越过 `k-1` 个人，并杀掉第 `k` 个人。这个过程沿着圆圈一直进行，直到最终只剩下一个人留下，这个人就可以继续活着。问题是，给定人数与步长，一开始要站在什么地方才能避免被处决？
:::

### 传统方式实现（`Ring` / `New` 已废弃）

以下示例为非并发安全场景（注意 `gring.New` 与 `gring.Ring` 已标记为 `Deprecated`）。

```go
package main

import (
    "fmt"
    "github.com/gogf/gf/v2/container/gring"
)

type Player struct {
    position int  // 位置
    alive    bool // 是否存活
}

const (
    playerCount = 41 // 玩家人数
    startPos    = 1  // 开始报数位置
)

var (
    deadline = 3
)

func main() {
    // 注意：gring.New 与 gring.Ring 已在源码中标记为 Deprecated
    r := gring.New(playerCount)

    // 设置所有玩家初始值
    for i := 1; i <= playerCount; i++ {
        r.Put(&Player{i, true})
    }

    // 如果开始报数的位置不为1，则设置开始位置
    if startPos > 1 {
        r.Move(startPos - 1)
    }

    counter := 1   // 报数从1开始，因为下面的循环从第二个开始计算
    deadCount := 0 // 死亡人数，初始值为0

    // 直到所有人都死亡，否则循环一直执行
    for deadCount < playerCount {
        // 跳到下一个人
        r.Next()

        // 如果是活着的人，则报数
        if r.Val().(*Player).alive {
            counter++
        }

        // 如果报数为deadline，则此人淘汰出局
        if counter == deadline {
            r.Val().(*Player).alive = false
            fmt.Printf("Player %d died!\n", r.Val().(*Player).position)
            deadCount++
            counter = 0
        }
    }
}
```

执行后，输出结果为（最后留下的两个位置为经典约瑟夫解 `16` 与 `31`）：

```text
Player 3 died!
Player 6 died!
Player 9 died!
Player 12 died!
Player 15 died!
Player 18 died!
Player 21 died!
Player 24 died!
Player 27 died!
Player 30 died!
Player 33 died!
Player 36 died!
Player 39 died!
Player 1 died!
Player 5 died!
Player 10 died!
Player 14 died!
Player 19 died!
Player 23 died!
Player 28 died!
Player 32 died!
Player 37 died!
Player 41 died!
Player 7 died!
Player 13 died!
Player 20 died!
Player 26 died!
Player 34 died!
Player 40 died!
Player 8 died!
Player 17 died!
Player 29 died!
Player 38 died!
Player 11 died!
Player 25 died!
Player 2 died!
Player 22 died!
Player 4 died!
Player 35 died!
Player 16 died!
Player 31 died!
```

## 泛型版本实现

:::tip
版本要求：`v2.10.0`（注意：`container/gring` 包整体已标记为 `Deprecated`）
:::

从 `v2.10.0` 版本开始，可以使用泛型版本的 `TRing[T]` 实现相同功能，代码更简洁且具备编译期类型安全。

### 约瑟夫问题泛型实现

```go
package main

import (
    "fmt"
    "github.com/gogf/gf/v2/container/gring"
)

type Player struct {
    Position int  // 位置
    Alive    bool // 是否存活
}

const (
    playerCount = 41 // 玩家人数
    startPos    = 1  // 开始报数位置
    deadline    = 3  // 报数阈值
)

func main() {
    // 创建泛型环，类型安全
    r := gring.NewTRing[*Player](playerCount)

    // 设置所有玩家初始值
    for i := 1; i <= playerCount; i++ {
        r.Put(&Player{
            Position: i,
            Alive:    true,
        })
    }

    // 如果开始报数的位置不为1，则设置开始位置
    if startPos > 1 {
        r.Move(startPos - 1)
    }

    counter := 1   // 报数从1开始
    deadCount := 0 // 死亡人数

    // 直到所有人都死亡，否则循环一直执行
    for deadCount < playerCount {
        // 跳到下一个人
        r.Next()

        // 无需类型断言，直接使用
        player := r.Val()

        // 如果是活着的人，则报数
        if player.Alive {
            counter++
        }

        // 如果报数为deadline，则此人淘汰出局
        if counter == deadline {
            player.Alive = false
            fmt.Printf("Player %d died!\n", player.Position)
            deadCount++
            counter = 0
        }
    }
}
```

### 循环缓冲区示例

使用泛型环实现固定大小的循环缓冲区：

```go
package main

import (
    "fmt"
    "github.com/gogf/gf/v2/container/gring"
)

type LogEntry struct {
    Timestamp int64
    Message   string
    Level     string
}

func main() {
    // 创建容量为 5 的日志缓冲环
    logBuffer := gring.NewTRing[*LogEntry](5)

    // 添加 10 条日志（超过容量，旧的会被覆盖）
    for i := 1; i <= 10; i++ {
        logBuffer.Put(&LogEntry{
            Timestamp: int64(i),
            Message:   fmt.Sprintf("Log message %d", i),
            Level:     "INFO",
        })
    }

    fmt.Printf("Buffer capacity: %d\n", logBuffer.Cap())
    fmt.Printf("Buffer length: %d\n", logBuffer.Len())

    // 获取所有日志（只有最新的 5 条）
    logBuffer.Move(-5)
    logBuffer.RLockIteratorNext(func(entry *LogEntry) bool {
        fmt.Printf("Timestamp: %d, Level: %s, Message: %s\n",
            entry.Timestamp, entry.Level, entry.Message)
        return true
    })
}
```

执行后，输出结果为：

```text
Buffer capacity: 5
Buffer length: 5
Timestamp: 6, Level: INFO, Message: Log message 6
Timestamp: 7, Level: INFO, Message: Log message 7
Timestamp: 8, Level: INFO, Message: Log message 8
Timestamp: 9, Level: INFO, Message: Log message 9
Timestamp: 10, Level: INFO, Message: Log message 10
```

### 滑动窗口统计示例

使用泛型环实现滑动窗口统计。需要特别注意：`Put` 写入后会将指针前移到下一个槽位，而 `SliceNext()` 在遍历中**遇到未赋值的空槽位（`nil`）会立即停止**；因此在环未写满阶段读取窗口数据时，需要先将指针向回移动 `window.Len()` 步到达最早的有效元素位置，读取后再恢复写指针位置：

```go
package main

import (
    "fmt"
    "github.com/gogf/gf/v2/container/gring"
)

func main() {
    // 创建一个窗口大小为 5 的统计环
    window := gring.NewTRing[int](5)

    // 模拟数据流
    dataStream := []int{10, 20, 30, 40, 50, 60, 70, 80, 90, 100}

    for _, value := range dataStream {
        // 添加新数据（Put 写入后会将指针前移到下一个槽位）
        window.Put(value)

        // 先回移到窗口起始有效元素位置，再读取切片，最后恢复写指针
        n := window.Len()
        window.Move(-n)
        values := window.SliceNext()
        window.Move(n)

        // 计算当前窗口的和
        sum := 0
        for _, v := range values {
            sum += v
        }

        // 计算平均值
        count := len(values)
        if count > 0 {
            avg := float64(sum) / float64(count)
            fmt.Printf("Value: %d, Window: %v, Sum: %d, Avg: %.2f\n",
                value, values, sum, avg)
        }
    }
}
```

执行后，输出结果为：

```text
Value: 10, Window: [10], Sum: 10, Avg: 10.00
Value: 20, Window: [10 20], Sum: 30, Avg: 15.00
Value: 30, Window: [10 20 30], Sum: 60, Avg: 20.00
Value: 40, Window: [10 20 30 40], Sum: 100, Avg: 25.00
Value: 50, Window: [10 20 30 40 50], Sum: 150, Avg: 30.00
Value: 60, Window: [20 30 40 50 60], Sum: 200, Avg: 40.00
Value: 70, Window: [30 40 50 60 70], Sum: 250, Avg: 50.00
Value: 80, Window: [40 50 60 70 80], Sum: 300, Avg: 60.00
Value: 90, Window: [50 60 70 80 90], Sum: 350, Avg: 70.00
Value: 100, Window: [60 70 80 90 100], Sum: 400, Avg: 80.00
```

## 并发安全使用

### 并发写入示例

```go
package main

import (
    "fmt"
    "sync"
    "time"
    "github.com/gogf/gf/v2/container/gring"
)

type Task struct {
    ID        int
    Name      string
    CreatedAt time.Time
}

func main() {
    // 创建并发安全的任务环（容量为 10）
    taskRing := gring.NewTRing[*Task](10, true)

    var wg sync.WaitGroup

    // 并发添加 20 个任务（已写满全部 10 个槽位，无 nil 空槽位）
    for i := 0; i < 20; i++ {
        wg.Add(1)
        go func(id int) {
            defer wg.Done()
            taskRing.Put(&Task{
                ID:        id,
                Name:      fmt.Sprintf("Task-%d", id),
                CreatedAt: time.Now(),
            })
        }(i)
    }

    wg.Wait()

    // 读取环中保留的最新 10 个任务（若写入总数小于容量，遍历前需先 Move(-taskRing.Len())）
    fmt.Printf("Total tasks in ring: %d\n", taskRing.Len())
    taskRing.RLockIteratorNext(func(task *Task) bool {
        fmt.Printf("Task ID: %d, Name: %s\n", task.ID, task.Name)
        return true
    })
}
```

## 类型安全对比

### 传统方式（已废弃） vs 泛型方式

```go
package main

import (
    "fmt"
    "github.com/gogf/gf/v2/container/gring"
)

type User struct {
    ID   int
    Name string
}

func main() {
    // 传统方式（已废弃）- 需要类型断言
    r1 := gring.New(5)
    r1.Set(&User{ID: 1, Name: "Alice"})

    // 需要类型断言，运行时可能 panic
    user1 := r1.Val().(*User)
    fmt.Printf("User1: %+v\n", user1)

    // 泛型方式 - 类型安全
    r2 := gring.NewTRing[*User](5)
    r2.Set(&User{ID: 2, Name: "Bob"})

    // 无需类型断言，编译时检查
    user2 := r2.Val()
    fmt.Printf("User2: %+v\n", user2)
}
```

## 性能与使用建议

- 泛型版本 `TRing[T]` 与传统版本 `Ring` 性能基本一致，且在编译期完成类型检查，避免了运行时的类型断言开销。
- 环形结构在固定容量下复用节点，不产生额外的节点内存分配。
- **废弃提示**：由于 `container/gring` 包整体已被标记为 **`Deprecated`** 不再维护，新项目请优先使用 Go 标准库 `container/ring`（按需自行加锁）或其他受维护容器；仅在维护存量 `gring` 代码时建议改用 `TRing[T]` 提升类型安全性。完整方法说明请参考 [并发安全环-方法介绍](https://goframe.org/docs/components/container-gring-funcs)。
