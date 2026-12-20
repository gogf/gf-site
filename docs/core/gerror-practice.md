---
title: "错误处理-最佳实践"
url: "https://goframe.org/docs/core/gerror-practice"
markdown_url: "https://goframe.org/docs/core/gerror-practice.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "核心组件"
category: "核心组件 / 错误处理"
published: "2024-10-21"
updated: "2026-12-18"
description: "总结 `GoFrame` 框架 `gerror` 错误处理组件的核心最佳实践，重点讲解如何通过 `%+v` 格式化输出错误堆栈、理解默认 `brief` 堆栈模式与 `GF_GERROR_STACK_MODE=detail` 详情模式的输出差异，以及使用 `Wrap` 包裹错误时避免重复拼接原错误信息的正确姿势，助力高效排错。"
keywords: ["GoFrame", "GoFrame框架", "错误处理", "最佳实践", "gerror", "错误堆栈", "Wrap", "Wrapf", "错误对象", "Golang", "打印错误", "错误信息", "堆栈模式", "GF_GERROR_STACK_MODE", "brief", "detail"]
---

# 错误处理-最佳实践

## 打印错误对象中的堆栈信息

通过 `fmt` / `glog` 或者其他包打印错误对象时，默认情况下不会输出错误堆栈信息。例如：

```go
package main

import (
    "fmt"

    "github.com/gogf/gf/v2/encoding/gjson"
)

func main() {
    _, err := gjson.Encode(func() {})
    fmt.Printf("err: %v", err)
}
```

执行后，终端输出：

```text
err: json.Marshal failed: json: unsupported type: func()
```

打印错误对象中的错误堆栈信息，应当使用 `%+v` 的格式化方式。例如：

```go
package main

import (
    "fmt"

    "github.com/gogf/gf/v2/encoding/gjson"
)

func main() {
    _, err := gjson.Encode(func() {})
    fmt.Printf("err: %+v", err)
}
```

在默认的简略堆栈模式（`brief`）下，`GoFrame` 框架内部的调用栈帧会自动过滤，仅保留业务代码堆栈。执行后，终端输出类似如下：

```text
err: json.Marshal failed: json: unsupported type: func()
1. json.Marshal failed
   1).  main.main
        /path/to/project/main.go:10
2. json: unsupported type: func()
```

:::tip 堆栈打印模式说明
自 `v2.6.0` 起，错误堆栈默认采用 `brief`（简略模式），自动隐藏框架内部（`github.com/gogf/gf/`）栈帧以聚焦业务代码。如果需要查看包含框架内部调用在内的完整堆栈，可通过环境变量 `GF_GERROR_STACK_MODE=detail` 或命令行参数 `--gf.gerror.stack.mode=detail` 切换为详情模式（详见 [错误处理-其他特性](https://goframe.org/docs/core/gerror-other)）。

在 `GF_GERROR_STACK_MODE=detail` 模式下，上述代码的输出将包含框架内部栈帧：

```text
err: json.Marshal failed: json: unsupported type: func()
1. json.Marshal failed
   1).  github.com/gogf/gf/v2/internal/json.Marshal
        /path/to/pkg/mod/github.com/gogf/gf/v2@v2.10.6/internal/json/json.go:30
   2).  github.com/gogf/gf/v2/encoding/gjson.Encode
        /path/to/pkg/mod/github.com/gogf/gf/v2@v2.10.6/encoding/gjson/gjson_stdlib_json_util.go:41
   3).  main.main
        /path/to/project/main.go:10
2. json: unsupported type: func()
```
:::

## 使用 `Wrap` 方法时，避免重复的错误信息打印

当对错误对象进行 `Wrap` 时，不要将错误对象打印到 `Wrap` 的错误信息中，因为 `Wrap` 本身会将目标错误对象包裹到新创建的错误对象内部。如果将错误信息再次拼接到错误字符串中，在打印错误或错误堆栈时就会出现错误信息重复。例如（为简化示例，这里没有打印堆栈信息）：

```go
package main

import (
    "fmt"

    "github.com/gogf/gf/v2/encoding/gjson"
    "github.com/gogf/gf/v2/errors/gerror"
)

func main() {
    _, err1 := gjson.Encode(func() {})
    err2 := gerror.Wrapf(err1, `error occurred: %v`, err1)
    fmt.Printf("err: %v", err2)
}
```

执行后，终端输出如下，可以看到打印的错误信息出现了重复：

```text
err: error occurred: json.Marshal failed: json: unsupported type: func(): json.Marshal failed: json: unsupported type: func()
```

将上面的示例代码修复如下：

```go
package main

import (
    "fmt"

    "github.com/gogf/gf/v2/encoding/gjson"
    "github.com/gogf/gf/v2/errors/gerror"
)

func main() {
    _, err1 := gjson.Encode(func() {})
    err2 := gerror.Wrap(err1, `error occurred`)
    fmt.Printf("err: %v", err2)
}
```

执行后，终端输出：

```text
err: error occurred: json.Marshal failed: json: unsupported type: func()
```

## 相关文档

- [错误处理-常用方法](https://goframe.org/docs/core/gerror-funcs)
- [错误处理-堆栈特性](https://goframe.org/docs/core/gerror-stack)
- [错误处理-其他特性](https://goframe.org/docs/core/gerror-other)
- [错误处理-接口设计](https://goframe.org/docs/core/gerror-interface)
