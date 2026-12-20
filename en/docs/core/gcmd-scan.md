---
title: "Command - Interaction"
url: "https://goframe.org/en/docs/core/gcmd-scan"
markdown_url: "https://goframe.org/en/docs/core/gcmd-scan.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Core Components"
category: "Core Components / Command Line"
published: "2024-11-24"
updated: "2026-12-18"
description: "Detailed guide to terminal interaction in GoFrame gcmd component, explaining the Scan and Scanf function signatures, formatted prompt output, standard input reading, automatic whitespace and newline trimming via gstr.Trim, and complete runnable interactive CLI examples for user prompts and confirmations."
keywords: ["GoFrame", "GoFrame Framework", "Command Management", "Terminal Interaction", "gcmd Component", "User Input", "Scan Method", "Scanf Method", "Standard Input", "Terminal Reading", "Auto Trim", "Interactive CLI", "CLI Interaction", "Formatted Prompt", "Go Terminal", "Code Examples"]
---

# Command - Interaction

## Introduction

The `gcmd` component supports reading user input from standard input (`os.Stdin`), which is commonly used for interactive CLI prompts, configuration input, and confirmation dialogs.

Related methods:

```go
func Scan(info ...any) string
func Scanf(format string, info ...any) string
```

Both methods print the given prompt to standard output (`os.Stdout`), then read user input until the Enter key (`\n`) is pressed and return the input string:

- `Scan(info ...any)`: Prints the prompt via `fmt.Print` and reads user input.
- `Scanf(format string, info ...any)`: Prints a formatted prompt via `fmt.Printf` and reads user input.

:::note
When reading input, `gcmd` automatically calls `gstr.Trim` on the returned string to strip leading and trailing whitespace and line breaks (such as spaces, `\t`, `\r`, and `\n`), so callers do not need to trim newlines manually.
:::

## `Scan` Usage

```go
package main

import (
	"fmt"

	"github.com/gogf/gf/v2/os/gcmd"
)

func main() {
	name := gcmd.Scan("What's your name?\n")
	fmt.Println("Your name is:", name)
}
```

Interaction example:

```text
What's your name?
john
Your name is: john
```

## `Scanf` Usage

```go
package main

import (
	"fmt"

	"github.com/gogf/gf/v2/os/gcmd"
)

func main() {
	name := gcmd.Scan("> What's your name?\n")
	age := gcmd.Scanf("> Hello %s, how old are you?\n", name)
	fmt.Printf("> %s's age is: %s\n", name, age)
}
```

Interaction example:

```text
> What's your name?
john
> Hello john, how old are you?
18
> john's age is: 18
```
