---
title: "Resource"
url: "https://goframe.org/en/docs/core/gres"
markdown_url: "https://goframe.org/en/docs/core/gres.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Core Components"
category: "Core Components / Resource Management"
published: "2024-11-24"
updated: "2024-11-27"
description: "Resource management through the GoFrame framework, which packages any file or directory into a Golang source file for efficient memory operations. Resource files support custom encryption, decryption, and compression, making file operations quicker as they can serve as standalone binary resource files."
keywords: ["Resource Management", "GoFrame", "GoFrame Framework", "Golang", "File Management", "Memory Operations", "Binary Resources", "IO Efficiency", "embed.FS", "Engineering Management"]
---

# Resource

## Introduction

`Resource Management` refers to the ability to package any file/directory into a `Golang` source file and compile it into an executable file, which is then released with the executable file.

When the program starts, resource files will be decompressed and released into memory for read-only access by the program. You can consider it as a memory-based file manager. Additionally, the `GoFrame` resource management feature supports packaging files/directories for use as standalone binary resource files. Since resource file operations are memory-based during program execution, there is no disk `IO` overhead, resulting in very high file operation efficiency.

**Usage:**

```go
import "github.com/gogf/gf/v2/os/gres"
```

**API Documentation:**

[https://pkg.go.dev/github.com/gogf/gf/v2/os/gres](https://pkg.go.dev/github.com/gogf/gf/v2/os/gres)

## Features

The `gres` resource management component has the following notable features:

1. It can package any file/directory as a `Go` file, supporting custom encryption and decryption.
2. The packaged `Go` file/resource file is automatically compressed, with common `css/js` files achieving a compression rate of `50~90%`.
3. It supports easily exporting resource content packaged in `Go` files to the local file system.
4. Resource manager content is entirely memory-based and read-only, with no dynamic modification possible.
5. The resource manager is integrated by default with the `WebServer`, configuration management, and template engine modules.
6. Any file, such as website static files or configuration files, can be compiled into a binary file and also into the released executable file.
7. Developers can publish just one executable file, making software distribution easier and protecting software intellectual property possible.

## Comparison with `embed.FS`

Starting from `Golang v1.16`, the official release provides a static file embedding feature `embed.FS`. The overall underlying design is similar to the `gres` component, with comparable compression rates and execution efficiency, although there are significant differences in usage design and engineering management. The `GoFrame` resource management component is more feature-rich, and the core components of the framework have been fully integrated with the `gres` resource management component. Under GoFrame's standard engineering management, developers can seamlessly use the resource management features without being aware of them. For details, see the chapter [Resource - Best Practices](https://goframe.org/en/docs/core/gres-practice).

In the future, the GoFrame base framework will not consider built-in support for the `embed.FS` component. `embed.FS` and the `gres` component can be independently used without affecting each other.

## Documentation

## Directory Index

- [Resource - Packing With Tool](https://goframe.org/en/docs/core/gres-pack-using-cli.md): Use the gf command line tool in the GoFrame framework for resource packaging. The gf pack command can package the…
- [Resource - Packing With Method](https://goframe.org/en/docs/core/gres-pack-using-funcs.md): Resource management and method packing using the GoFrame framework. Implement custom methods for packaging and…
- [Resource - Methods](https://goframe.org/en/docs/core/gres-funcs.md): Methods for resource management in the GoFrame framework, including how to add resources, load resource files, get…
- [Resource - Examples](https://goframe.org/en/docs/core/gres-example.md): An example of resource management using the GoFrame framework, demonstrating its application in the static service of a…
- [Resource - Best Practices](https://goframe.org/en/docs/core/gres-practice.md): Best practices for resource management in the GoFrame framework. By using the engineering directory structure and CLI…
