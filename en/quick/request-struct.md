---
title: "Parameters Structure"
url: "https://goframe.org/en/quick/request-struct"
markdown_url: "https://goframe.org/en/quick/request-struct.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Quick Start"
category: "Quick Start"
published: "2024-11-24"
updated: "2026-12-18"
description: "Resolve the issue of hardcoded parameter names by introducing structured request objects. Learn how to define request structs to receive client parameters and leverage the GoFrame framework for automatic parameter mapping and validation to improve code maintainability, while examining how to eliminate repetitive parsing and validation boilerplate."
keywords: ["GoFrame", "GoFrame framework", "request data structure", "structured request", "parameter mapping", "data validation", "Web Server", "request object", "hardcoded parameter names", "API optimization"]
---

# Parameters Structure

In this example, we solve the problem of **hardcoded parameter names** from the previous chapter by using structured request objects.

## Request Object

Let's define a request struct to receive client-submitted parameters:
```go
type HelloReq struct {
    Name string // Name
    Age  int    // Age
}
```
Great! Now we can document each parameter with comments, define explicit parameter types, and eliminate hardcoded parameter names.

## Example Code

Let's update our previous `Web Server` program as follows:
```go title="main.go"
package main

import (
    "github.com/gogf/gf/v2/frame/g"
    "github.com/gogf/gf/v2/net/ghttp"
)

type HelloReq struct {
    Name string // Name
    Age  int    // Age
}

func main() {
    s := g.Server()
    s.BindHandler("/", func(r *ghttp.Request) {
        var req HelloReq
        if err := r.Parse(&req); err != nil {
            r.Response.Write(err.Error())
            return
        }
        if req.Name == "" {
            r.Response.Write("name should not be empty")
            return
        }
        if req.Age <= 0 {
            r.Response.Write("invalid age value")
            return
        }
        r.Response.Writef(
            "Hello %s! Your Age is %d",
            req.Name,
            req.Age,
        )
    })
    s.SetPort(8000)
    s.Run()
}
```
In this example:
- We use the `r.Parse` method to map request parameters onto the request struct, allowing us to access parameters through strongly typed struct fields. `r.Parse` automatically parses client-submitted parameters and assigns them to the target object using built-in name-mapping rules, which are covered in detail in the type conversion component of the development manual.
- At the same time, we added validation logic to ensure that `Name` is not empty and `Age` has a valid positive value.

## Execution Result

After starting the server, visiting http://127.0.0.1:8000/?name=john&age=18 produces the expected output:

![img.png](https://goframe.org/en/assets/images/img-0c2fc34c17e9ca5ab24ca490b332cc85.png)

When we send an invalid request without parameters to http://127.0.0.1:8000/, the parameters are validated as expected and the page displays the validation error:

![img_2.png](https://goframe.org/en/assets/images/img_2-d1bceea3752c3a5f31dab695c6bc36ec.png)

## Learning Summary

In this chapter, we learned how to avoid hardcoded parameter names by using a structured request object, which also makes it easy to maintain parameter names, descriptions, and type definitions. At the same time, we added essential validation logic to ensure parameter integrity.

However, there is still room for improvement in this example:
- `r.Parse` is non-business boilerplate that ideally should be separated from business logic.
- When a project has many API endpoints, repeating `r.Parse` in every handler becomes redundant.
- For data validation, writing large numbers of manual `if` checks becomes cumbersome as the number of endpoint parameters grows.

Is there a better way to simplify and solve these problems? The answer is yes—we will address them in the next chapter.
