---
title: "错误处理-最佳实践"
url: "https://goframe.org/docs/core/gerror-practice"
markdown_url: "https://goframe.org/docs/core/gerror-practice.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "核心组件"
category: "核心组件 / 错误处理"
published: "2024-10-21"
updated: "2026-02-11"
description: "总结`GoFrame`框架`gerror`组件的错误处理最佳实践，重点讲解两个核心要点：使用`%+v`格式化符号打印完整的错误堆栈信息以便调试；在使用`Wrap`方法包裹错误时避免将原错误信息再次打印到错误字符串中，防止错误信息重复显示。通过正确和错误的代码示例对比，帮助开发者掌握正确的错误处理方式。"
keywords: ["GoFrame", "GoFrame框架", "错误处理", "最佳实践", "错误堆栈", "Wrap方式", "错误对象", "Golang", "打印错误", "错误信息"]
---

# 错误处理-最佳实践

## 打印错误对象中的堆栈信息

通过`fmt/glog`或者其他包打印错误对象时，默认情况下不会输出错误堆栈信息。例如：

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

```html
err: json.Marshal failed: json: unsupported type: func()
```

打印错误对象中的错误堆栈信息，应当使用`%+v`的格式化方式。例如：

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

执行后，终端输出：

```text
err: json.Marshal failed: json: unsupported type: func()
1. json.Marshal failed
   1).  github.com/gogf/gf/v2/internal/json.Marshal
        /Users/john/Workspace/Go/GOPATH/src/github.com/gogf/gf/internal/json/json.go:30
   2).  github.com/gogf/gf/v2/encoding/gjson.Encode
        /Users/john/Workspace/Go/GOPATH/src/github.com/gogf/gf/encoding/gjson/gjson_stdlib_json_util.go:41
   3).  main.main
        /Users/john/Workspace/Go/GOPATH/src/github.com/gogf/gf/.test/main.go:10
2. json: unsupported type: func()
```

## 使用Wrap方法时，避免重复的错误信息打印

当对错误对象进行 `Wrap` 时，不要将错误对象打印到 `Wrap` 的错误信息中，因为 `Wrap` 时本身会将目标错误对象包裹到创建的新的错误对象内部。如果将错误信息再打印包含在错误字符串中，那么在打印错误堆栈的时候会出现错误信息重复。例如（为简化示例，这里没有打印堆栈信息）：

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

执行后，终端输出，可以看到，打印的错误信息出现了重复：

```text
err: error occurred: json.Marshal failed: json: unsupported type: func(): json.Marshal failed: json: unsupported type: func()
```

我们将上面的示例代码修复一下，如下：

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
