---
title: "Error Handling - Best Practices"
url: "https://goframe.org/en/docs/core/gerror-practice"
markdown_url: "https://goframe.org/en/docs/core/gerror-practice.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Core Components"
category: "Core Components / Error Handling"
published: "2024-11-24"
updated: "2026-12-18"
description: "Summarizes key best practices for error handling with GoFrame gerror, focusing on printing stack traces with %+v, understanding the output difference between the default brief stack mode and GF_GERROR_STACK_MODE=detail mode, and avoiding duplicate error messages when wrapping errors with Wrap/Wrapf."
keywords: ["GoFrame", "GoFrame Framework", "Error Handling", "Best Practices", "gerror", "Error Stack", "Wrap", "Wrapf", "Error Object", "Golang", "Print Error", "Error Message", "Stack Mode", "GF_GERROR_STACK_MODE", "brief", "detail"]
---

# Error Handling - Best Practices

## Print Stack Information in Error Objects

When printing error objects via `fmt` / `glog` or other packages, stack information is not output by default. For example:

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

After execution, the terminal outputs:

```text
err: json.Marshal failed: json: unsupported type: func()
```

To print stack trace information from an error object, use the `%+v` formatting verb. For example:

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

In the default brief stack mode (`brief`), internal `GoFrame` framework stack frames are automatically filtered out, leaving only user business frames. After execution, the terminal output looks like:

```text
err: json.Marshal failed: json: unsupported type: func()
1. json.Marshal failed
   1).  main.main
        /path/to/project/main.go:10
2. json: unsupported type: func()
```

:::tip Stack Printing Mode
Since `v2.6.0`, error stack printing defaults to `brief` mode, which hides internal framework frames (`github.com/gogf/gf/`) so you can focus on business code. If you want to inspect the complete call stack including internal framework frames, switch to `detail` mode via the environment variable `GF_GERROR_STACK_MODE=detail` or command-line argument `--gf.gerror.stack.mode=detail` (see [Error Handling - Other Features](https://goframe.org/en/docs/core/gerror-other)).

With `GF_GERROR_STACK_MODE=detail`, the example above prints internal framework frames as well:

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

## Avoid Repeated Error Message Printing When Using the `Wrap` Method

Do not format the original error object into the wrapper message when calling `Wrap`, because `Wrap` already encapsulates the target error inside the newly created error object. Including the original error text again causes duplicate error messages when printing the error or its stack trace. For example (stack trace omitted for simplicity):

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

After execution, the terminal output shows duplicated error messages:

```text
err: error occurred: json.Marshal failed: json: unsupported type: func(): json.Marshal failed: json: unsupported type: func()
```

Fix the example above as follows:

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

After execution, the terminal outputs:

```text
err: error occurred: json.Marshal failed: json: unsupported type: func()
```

## Related Documentation

- [Error Handling - Methods](https://goframe.org/en/docs/core/gerror-funcs)
- [Error Handling - Stack](https://goframe.org/en/docs/core/gerror-stack)
- [Error Handling - Other Features](https://goframe.org/en/docs/core/gerror-other)
- [Error Handling - Interface Design](https://goframe.org/en/docs/core/gerror-interface)
