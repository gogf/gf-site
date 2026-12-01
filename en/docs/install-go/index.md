---
title: "Installation"
url: "https://goframe.org/en/docs/install-go/index"
markdown_url: "https://goframe.org/en/docs/install-go/index.md"
locale: "en"
version: "2.10.x(Latest)"
section: "References"
category: "References / 准备开发环境"
published: "2024-11-24"
updated: "2024-11-24"
description: "Step-by-step guide for setting up Golang development environment and IDE configuration, suitable for Golang beginners. Detailed instructions on downloading and installing the Go development package, with a recommendation to use JetBrains' Goland as the development IDE, supporting GoFrame framework development. Additionally, includes installation and usage steps for VSCode to help users quickly build their first Go program."
keywords: ["GoFrame", "Go development", "Golang installation", "Go environment setup", "Goland", "VSCode", "IDE settings", "JetBrains", "Go program", "GoFrame framework"]
---

# Installation

This section is a hands-on tutorial for installing the `Golang` development environment and `IDE` configuration, specifically for Golang newbies. Experienced users may skip this.

## Go Development Environment Installation

### Step 1 - Download Go Development Package

Visit the Go domestic mirror site download page [https://golang.google.cn/dl/](https://golang.google.cn/dl/), and select your current system version from the versions at the top of the page to download the latest version of the Go development package:

![](https://goframe.org/markdown/d3ce7f0e43ebf678adea8db4c46662d5.png)

### Step 2 - Installation Guide

Visit the official installation introduction page [https://golang.google.cn/doc/install](https://golang.google.cn/doc/install), and follow the corresponding installation process according to your current system version.

For Windows (`msi`) and MacOS (`pkg`), it is recommended to install using the package. The author's current installation process for the MacOS package (`pkg`) is shown below:

![](https://goframe.org/markdown/80729ac6360ac646a39b696d32778d66.png)

![](https://goframe.org/markdown/afc21d8598a0bef86c1a53c8e6784bb6.png)

![](https://goframe.org/markdown/f3f59daf118e34e16a920bcdcf6391de.png)

The upgrade process for Go development package is the same.

## IDE Development Environment Installation

Currently, there are two popular `Go` IDEs: `VSCode+Plugins` (free) and `JetBrains`'s `Goland` (paid). As `JetBrains` is also a sponsor of the `GoFrame` framework, we recommend using `Goland` as the development IDE. For download and registration, please refer to online tutorials ([Baidu](https://www.baidu.com/s?wd=goland%20安装) or [Google](https://www.google.com/search?q=goland+安装)).

`JetBrains` official website: [https://www.jetbrains.com](https://www.jetbrains.com/?from=GoFrame)

### Using Goland

Let's create the first `Go` program, following the usual convention with `hello world`.

#### Step 1. Open IDE

![](https://goframe.org/markdown/53e952d14b92225b865b2bca6aab7cd2.png)

#### Step 2. Create Project

Note the `Go` installation file path (`SDK`), which is thoroughly explained in the [official installation documentation](https://golang.google.cn/doc/install), so please read it carefully.

The `Location` can be any local path you choose.

![](https://goframe.org/markdown/0520c06f4ba6cb8411ffe09eb0713a26.png)

#### Step 3. Create Program

Create a new `go` file named `hello.go` and input the following code:

```go
package main

import "fmt"

func main() {
    fmt.Println("hello world!")
}
```

![](https://goframe.org/markdown/c3c0ce22f357637b39e7656733d91983.png)

#### Step 4. Run Execution

Menu `Run` \- `Run` \- `go build hello.go`.

![](https://goframe.org/markdown/a4dc00babf5b34dcc081b916b83713b8.png)

![](https://goframe.org/markdown/80d5fbefe18582fcbbf6f7c34cdff35a.png)

![](https://goframe.org/markdown/ecb56b2f0bb37809e2fd11f89e667566.png)

Congratulations, your first `Go` program is successful!

### Using VSCode

#### [Step 1. Download and Install](https://code.visualstudio.com/)

#### [Step 2. Install Go Extension](https://docs.microsoft.com/zh-cn/learn/modules/go-get-started/4-install-visual-studio-code?ns-enrollment-type=learningpath&ns-enrollment-id=learn.languages.go-first-steps)

#### [Step 3. Hello World](https://docs.microsoft.com/zh-cn/learn/modules/go-get-started/5-hello-world)
