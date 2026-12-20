---
title: "Parameters Retrieving"
url: "https://goframe.org/en/quick/request-input"
markdown_url: "https://goframe.org/en/quick/request-input.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Quick Start"
category: "Quick Start"
published: "2024-11-24"
updated: "2026-12-18"
description: "Learn how to retrieve client-submitted request parameters in a GoFrame Web Server using r.Get across Query String, Form, and Body inputs, including default value handling and *gvar.Var type conversion. Also covers the ServerConfig.AutoDecodingBodyDisabled option introduced in v2.10.6 for controlling automatic JSON/XML body sniffing."
keywords: ["GoFrame", "GoFrame Framework", "Request Parameters", "HTTP Parameter Retrieval", "r.Get", "gvar.Var", "AutoDecodingBodyDisabled", "ServerConfig", "Web Server Development", "Query String", "Form Parameters", "JSON Parsing", "XML Parsing", "HTTP Methods", "ghttp", "Go Programming"]
---

# Parameters Retrieving

Now that we've created a basic web server, let's learn how to handle client-submitted parameters. For simplicity, we'll focus on parameters passed via query strings.

## Handling Parameters

Let's modify our `Hello World` example to handle user input:

```go title="main.go"
package main

import (
    "github.com/gogf/gf/v2/frame/g"
    "github.com/gogf/gf/v2/net/ghttp"
)

func main() {
    s := g.Server()
    s.BindHandler("/", func(r *ghttp.Request) {
        r.Response.Writef(
            "Hello %s! Your Age is %d",
            r.Get("name", "unknown").String(),
            r.Get("age").Int(),
        )
    })
    s.SetPort(8000)
    s.Run()
}
```

The `GoFrame` framework makes parameter handling straightforward. In this example, we use the `r.Get` method, which can retrieve parameters from any `HTTP` method (`Query String`, `Form`, `Body`, etc.). It automatically detects and parses the submission format, including `json` and `xml`.

Here's the method signature:

```go
func (r *Request) Get(key string, def ...any) *gvar.Var
```

:::tip Automatic Request Body Decoding Without `Content-Type`
By default, even if the client does not explicitly send a `Content-Type` header (such as `application/json` or `application/xml`), `GoFrame` sniffs the request body and attempts to decode `json` or `xml` payloads automatically.

Starting from `GoFrame v2.10.6`, if your service requires strict `Content-Type` matching and wants to disable automatic body sniffing when `Content-Type` is omitted or non-JSON/XML, set `ServerConfig.AutoDecodingBodyDisabled` to `true` (or `server.autoDecodingBodyDisabled: true` in `config.yaml`). See [Server Configuration - Config File Template](https://goframe.org/en/docs/web/server-config-file-template) for details.
:::

The `Get` method takes two parameters:

1. The parameter name to look up.
2. An optional default value to use if the parameter is missing.

It returns a `*gvar.Var` object — a versatile runtime generic type provided by `GoFrame` that can be converted to various Go data types as needed.

## Testing the API

Let's test with parameters at http://127.0.0.1:8000/?name=john&age=18:

![img.png](https://goframe.org/en/assets/images/img-0c2fc34c17e9ca5ab24ca490b332cc85.png)

And without parameters at http://127.0.0.1:8000/:

![alt text](https://goframe.org/en/assets/images/QQ_1730178667265-2756e74c7ed56021caad46f6071172b0.png)

Notice how the default values kick in:

- When `name` is missing, it defaults to `unknown`.
- When `age` is missing, it defaults to `0` (the zero value for integers).

## Room for Improvement

While we've successfully handled parameters, there are some issues with this approach:

1. Hardcoding parameter names is error-prone — a simple typo could cause bugs that are hard to track down.
2. There's no clear way to document:
   - The business purpose of each parameter
   - Expected data types
   - Validation rules
   - Parameter descriptions

In the next section, we'll solve these problems by introducing structured parameter objects.
