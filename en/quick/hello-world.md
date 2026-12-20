---
title: "Hello World"
url: "https://goframe.org/en/quick/hello-world"
markdown_url: "https://goframe.org/en/quick/hello-world.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Quick Start"
category: "Quick Start"
published: "2024-11-24"
updated: "2026-12-18"
description: "Build a simple Hello World Web Server using the GoFrame framework. GoFrame is a modular Go framework that makes constructing web servers straightforward. This guide walks through the code example in detail—including Server creation, route binding, port configuration, Go module setup, and interpreting the runtime output—providing a quick-start path for beginners."
keywords: ["GoFrame framework", "Web Server", "Go language", "modular framework", "route binding", "automatic API documentation", "g.Server", "network request", "Server object", "GoFrame tutorial"]
---

# Hello World

`GoFrame` is a modular framework with well-established foundational components. The `Web Server` module is one of its core modules, so we'll start our journey with `Web` service development to make learning and understanding the framework as easy as possible.

## Hello World

Let's build a simple `Web Server` program first.

- Create a `main.go` file:
  ```go title="main.go"
  package main

  import (
      "github.com/gogf/gf/v2/frame/g"
      "github.com/gogf/gf/v2/net/ghttp"
  )

  func main() {
      s := g.Server()
      s.BindHandler("/", func(r *ghttp.Request) {
          r.Response.Write("Hello World!")
      })
      s.SetPort(8000)
      s.Run()
  }
  ```
- Initialize `go mod` and install dependencies:
  ```shell
  go mod init main
  go mod tidy
  ```

Let's examine this code:
- At any time, you can obtain a default `Server` object via `g.Server()`. This method follows the **singleton pattern**, meaning repeated calls return the same `Server` instance. The `g` package is a convenience coupling package provided by the framework that wraps and initializes commonly used component objects for quick access in business projects.
- The `BindHandler` method on the `Server` object binds a route path to a route handler function. In this example, we bind the `/` route and configure its handler to return `Hello World!`.
- Inside the route handler, the input parameter `r *ghttp.Request` represents the current request object and carries the request context. Here, we call `r.Response.Write` directly to send the response back to the client.
- The `SetPort` method configures the listening port for the `Server`. In this example, it listens on port `8000`; if no port is specified, the server binds to a random available port by default.
- The `Run()` method starts the `Server` and blocks while listening for incoming requests.

## Execution Result

Run the program, and you will see log output similar to the following in your terminal:
```html
$ go run main.go
2024-10-27 21:30:39.412 [INFO] pid[58889]: http server started listening on [:8000]
2024-10-27 21:30:39.412 [INFO] {08a0b0086e5202184111100658330800} openapi specification is disabled

  ADDRESS | METHOD | ROUTE |     HANDLER     | MIDDLEWARE  
----------|--------|-------|-----------------|-------------
  :8000   | ALL    | /     | main.main.func1 |             
----------|--------|-------|-----------------|-------------
```

The default startup logs include the following information:
- The current process ID (`58889`) and the listening address (`:8000`, which means listening on port `8000` across all local IP addresses).
- Because the framework includes automatic API documentation generation—which is not enabled in this example—it logs `openapi specification is disabled`. Automatic API documentation generation is covered in detail in the corresponding chapter of the development manual and is omitted here.
- Finally, the server prints its route table. Since we only registered the `/` route, only a single route entry is displayed. In the route table:

  | Route Field | Description |
  |-------------|-------------|
  | `ADDRESS` | The listening address of the route. A single process can run multiple `Server` instances simultaneously, each listening on a different address. |
  | `METHOD` | The `HTTP Method` handled by the route, such as `GET/POST/PUT/DELETE`. Here `ALL` indicates that all `HTTP` methods are matched. |
  | `ROUTE` | The specific URL route path being listened on. |
  | `HANDLER` | The name of the route handler function. Because this example uses an anonymous closure, a temporary function name `main.main.func1` is shown. |
  | `MIDDLEWARE` | The names of middleware functions bound to this route. Middleware is a classic interceptor mechanism in `Server` that will be covered in detail in subsequent chapters. |

Once the server is running, visit http://127.0.0.1:8000/ in your browser to see the output:

![img_1.png](https://goframe.org/en/assets/images/img_1-fe8c5867deb423d0.png)

## Learning Summary

Awesome! You have built your first `Web Server` application with the `GoFrame` framework!

In the next chapter, we will learn how to retrieve parameter data submitted by clients in a `Web Server`.
