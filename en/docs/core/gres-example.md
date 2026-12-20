---
title: "Resource - Examples"
url: "https://goframe.org/en/docs/core/gres-example"
markdown_url: "https://goframe.org/en/docs/core/gres-example.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Core Components"
category: "Core Components / Resource Management"
published: "2024-11-24"
updated: "2026-12-18"
description: "Demonstrates practical usage of the GoFrame framework's resource management component through a complete example integrating static file serving, configuration management, and the template engine in WebServer. Shows how resource files—including config.toml, static asset index.html, and template index.tpl—are organized and packed, and how a simple package import enables automatic loading without extra code configuration."
keywords: ["GoFrame", "GoFrame Framework", "Resource Management", "WebServer", "Static Service", "Configuration Management", "Template Engine", "Resource Files", "Example", "Programming"]
---

# Resource - Examples

Let's look at a usage example that demonstrates resource management integrated with `WebServer` static file serving, configuration management, and the template engine.

### Resource Files

Resource files source: [https://github.com/gogf/gf/tree/master/os/gres/testdata/example/files](https://github.com/gogf/gf/tree/master/os/gres/testdata/example/files)

Packed resource files: [https://github.com/gogf/gf/tree/master/os/gres/testdata/example/boot](https://github.com/gogf/gf/tree/master/os/gres/testdata/example/boot)

List of resource files:

```
2020-03-28T13:04:10+00:00   0.00B config
2020-03-28T13:03:06+00:00 135.00B config/config.toml
2020-03-28T13:04:10+00:00   0.00B public
2020-03-28T12:57:54+00:00   6.00B public/index.html
2020-03-28T13:04:10+00:00   0.00B template
2020-03-28T13:03:17+00:00  15.00B template/index.tpl
TOTAL FILES: 6
```

The contents of the three files are as follows:

1. `config.toml`

```toml
    [server]
        Address    = ":8888"
        ServerRoot = "public"

    [viewer]
        DefaultFile = "index.tpl"
        Delimiters  = ["${", "}"]
```

This file is the configuration file for the application.

2. `index.html`

```html
    Hello!
```

This file is used for static resource requests.

3. `index.tpl`

```html
    Hello ${.name}!
```

This file is used for template parsing and rendering.

### Creating the Application

```go
package main

import (
    _ "github.com/gogf/gf/v2/os/gres/testdata/example/boot"

    "github.com/gogf/gf/v2/frame/g"
    "github.com/gogf/gf/v2/net/ghttp"
)

func main() {
    s := g.Server()
    s.Group("/", func(group *ghttp.RouterGroup) {
        group.GET("/template", func(r *ghttp.Request) {
            r.Response.WriteTplDefault(g.Map{
                "name": "GoFrame",
            })
        })
    })
    s.Run()
}
```

As you can see, aside from adding the package import `_ "github.com/gogf/gf/v2/os/gres/testdata/example/boot"`, no other configuration is required in the code. This is what makes resource management in the `GoFrame` framework so convenient: no special setup is needed during development—simply pack the resource files before deploying the application and include them via `import`.

After running, the terminal outputs:

```html
2020-03-28 21:36:19.828 75892: http server started listening on [:8888]

  SERVER  | DOMAIN  | ADDRESS | METHOD |   ROUTE   |      HANDLER      | MIDDLEWARE
|---------|---------|---------|--------|-----------|-------------------|------------|
  default | default | :8888   | GET    | /template | main.main.func1.1 |
|---------|---------|---------|--------|-----------|-------------------|------------|
```

As shown above, the configuration file is automatically loaded and applied to the `WebServer`.

Let's use the `curl` command to test accessing the static file and the template engine.

```bash
$ curl http://127.0.0.1:8888/
Hello!

$ curl http://127.0.0.1:8888/template
Hello GoFrame!
```

As you can see, both the `index.html` static file and the `index.tpl` template file are accessed successfully.
