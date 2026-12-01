---
title: "1.1.写作约定"
url: "https://goframe.org/course/proxima-book/about-convention"
markdown_url: "https://goframe.org/course/proxima-book/about-convention.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "实战教程"
category: "实战教程 / proxima-book / 第一章-基础信息"
published: "2024-12-17"
updated: "2024-12-17"
description: "本章介绍了 GoFrame 微服务教程的写作约定，包括代码示例的简化原则、命令行使用规范和代码省略说明，帮助读者更好地理解教程内容。"
keywords: ["GoFrame", "proxima-book", "writing convention", "code examples", "command line usage", "code simplification", "microservices development"]
---

# 1.1.写作约定

## 代码从简
---
能看到本书，就说明您已经是代码江湖上颇具水平的老鸟了。所以，我也会减少不必要的啰嗦，跳过不必要的代码细节，**只着重展示微服务的开发流程与特性。**

## 命令行
---
本书会在一些地方使用命令行，我将使用 `$` 符号作为提示符，您不需要输入这个符号。比如，如果我写了 `$ echo "Hello, GoFrame!" `，您只需要输入 `echo "Hello, GoFrame!" ` 即可。

```bash
$ echo "Hello, GoFrame!"
Hello, GoFrame!
```

## 代码省略
---
为了保证篇幅的整洁，在不必要的竖版代码中，我会使用`...`来省略代码。

```go
package main

import "fmt"

...

func main() {
    fmt.Println("Hello GoFrame")
}

...
