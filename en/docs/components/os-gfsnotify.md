---
title: "File Watching"
url: "https://goframe.org/en/docs/components/os-gfsnotify"
markdown_url: "https://goframe.org/en/docs/components/os-gfsnotify.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Components"
category: "Components / OS & System / 文件监控-gfsnotify"
published: "2024-11-24"
updated: "2024-11-27"
description: "Use the gfsnotify module in the GoFrame framework to implement the watching of files and directories. gfsnotify can detect changes such as addition, deletion, modification, and renaming of files, and provides convenient interface functions like Add and Remove for watching and unwatching operations. Applicable to the inotify mechanism of *nix systems, and usage may be limited by system kernel parameters. Through example code, it demonstrates how to set, remove watching, and perform file operation watching."
keywords: ["GoFrame", "GoFrame framework", "gfsnotify", "file watching", "Go framework", "file operations", "watching module", "Go development", "system watching", "directory watching"]
---

# File Watching

## Introduction

`gfsnotify` can watch changes in specified files/directories, such as additions, deletions, modifications, and renaming of files.

**Usage:**

```go
import "github.com/gogf/gf/v2/os/gfsnotify"
```

**API Documentation:**

[https://pkg.go.dev/github.com/gogf/gf/v2/os/gfsnotify](https://pkg.go.dev/github.com/gogf/gf/v2/os/gfsnotify)

It is recommended to use the `Add` and `Remove` module methods provided by the `gfsnotify` module for adding and canceling watching. The reasons for this recommendation are explained in the following sections.

Additionally, you can also create a watching management object using the `New` method and then perform watching management. When adding watching, you need to provide a callback function that triggers during watching, with the parameter type being a `*gfsnotify.Event` object pointer.

## Documentation

## Directory Index

- [File Watching - Add](https://goframe.org/en/docs/components/os-gfsnotify-add.md): Detailed guide to adding file and directory watches in GoFrame with os/gfsnotify. Covers basic Add usage, CREATE/WRITE/…
- [File Watching - Remove](https://goframe.org/en/docs/components/os-gfsnotify-remove.md): Complete guide to removing file and directory watches in GoFrame with os/gfsnotify using Remove, RemoveCallback, and…
- [File Watching - System Vars](https://goframe.org/en/docs/components/os-gfsnotify-system-variables.md): In the Linux system, the gfsnotify module implements file and directory watching through the inotify feature, limited…
