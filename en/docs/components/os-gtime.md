---
title: "Time"
url: "https://goframe.org/en/docs/components/os-gtime"
markdown_url: "https://goframe.org/en/docs/components/os-gtime.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Components"
category: "Components / OS & System / 时间管理-gtime"
published: "2024-11-24"
updated: "2024-11-27"
description: "The gtime module is a general time management module of the GoFrame framework, which extends the functionality of Golang's standard library time. It provides custom date formatting syntax and has good compatibility with PHP's date function format, making it more convenient for PHP developers to implement time management in Go."
keywords: ["GoFrame", "GoFrame Framework", "Time Management", "gtime", "Date Formatting", "PHP date", "General Time Module", "Time Extension", "Time Date Method", "Custom Format"]
---

# Time

## Introduction

The general time management module encapsulates commonly used time/date-related methods and serves as a functional extension to the standard library `time`, providing more features. It supports custom date formatting syntax, which is inspired by the `PHP` `date` function syntax ( [http://php.net/manual/zh/function.date.php](http://php.net/manual/zh/function.date.php) ).
:::tip
The `gtime` time format syntax is very friendly for developers familiar with `PHP`.
:::
**Usage**:

```go
import "github.com/gogf/gf/v2/os/gtime"
```

**API Documentation**:

[https://pkg.go.dev/github.com/gogf/gf/v2/os/gtime](https://pkg.go.dev/github.com/gogf/gf/v2/os/gtime)

## Documentation

## Directory Index

- [Time - Format](https://goframe.org/en/docs/components/os-gtime-format.md): The time management module in the GoFrame framework focuses on the custom time format feature of the gtime.Time object.…
- [Time - Object](https://goframe.org/en/docs/components/os-gtime-time.md): Create and manage time objects with GoFrame, including methods to create gtime.Time objects using standard library time…
- [Time - Utility Methods](https://goframe.org/en/docs/components/os-gtime-common-funcs.md): Guide to package-level utility functions and duration constants in GoFrame's os/gtime component. Covers duration…
- [Time - Time Zone](https://goframe.org/en/docs/components/os-gtime-timezone.md): Complete guide to setting the process-wide global time zone and converting individual time objects in GoFrame using os/…
- [Time - Methods](https://goframe.org/en/docs/components/os-gtime-funcs.md): Comprehensive reference for core public methods of GoFrame's os/gtime component. Covers New and NewFrom* constructors,…
