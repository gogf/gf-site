---
title: "Preface"
url: "https://goframe.org/en/preface"
markdown_url: "https://goframe.org/en/preface.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Quick Start"
category: "Quick Start / preface"
published: "2025-05-06"
updated: "2026-12-21"
description: "Official onboarding guide and learning roadmap for GoFrame. Covers recommended Go language learning resources, framework comparisons, Hello World quick start, standalone modules, project scaffolding, the AI Vibe Coding ecosystem (GoFrame Skills, gf agents, and llms.txt), and AI-powered Q&A channels including DeepWiki and community support."
keywords: ["GoFrame", "GoFrame Preface", "Getting Started", "Go Learning Resources", "Quick Start", "Project Scaffold", "AI Vibe Coding", "GoFrame Skills", "gf agents", "llms.txt", "DeepWiki", "Web Service Development", "Microservices", "Database ORM", "Community Cases", "Contribution Guide"]
---

# Preface

Friend, you're a bit late, but that's okay. Our story begins now, and we've prepared some guides to help you quickly understand `GoFrame`.

## First Encounter

### Language Basics

For `Go` language beginners, we strongly recommend learning the basics of the `Go` language first. As the saying goes, a thousand-mile journey begins with a single step. Only with a solid foundation can you avoid detours and achieve twice the result with half the effort.

Here we recommend some learning resources. Before development, you can refer to [Prepare Development Environment](https://goframe.org/en/docs/install-go):

- [Go Official Website](https://go.dev/) ([China Mirror](https://golang.google.cn/))
  - [A Tour of Go](https://tour.go-zh.org/) — Interactive tutorial, quick to get started
- Book Recommendations
  - [The Go Programming Language](http://books.studygolang.com/gopl-zh/) — Must-read
  - [Design and Implementation of Go](https://draven.co/golang/)
  - [High Performance Go Programming](https://geektutu.com/post/high-performance-go.html)
  - [Advanced Go Programming](https://chai2010.cn/advanced-go-programming-book/)
  - [Go 101](https://gfw.go101.org/)
  - [Go Standard Library](https://books.studygolang.com/The-Golang-Standard-Library-by-Example/)
  - [Data Structures and Algorithms](https://github.com/yezihack/algo)
  - [Go Design Patterns - senghoo](https://github.com/senghoo/golang-design-pattern)
  - [Go Design Patterns - lee501](https://github.com/lee501/go-patterns)

### Technology Selection

Still hesitating? We recommend reading the user-contributed [Framework Comparison: GoFrame, Beego, Iris, Gin](https://goframe.org/en/articles/framework-comparison-goframe-beego-iris-gin), and we've also collected some [Community Cases](https://goframe.org/en/showcase).

## Getting Started

From here, we assume you've already mastered the basics of the `Go` language. Although getting started with `GoFrame` is incredibly easy, frankly, our documentation is very extensive and detailed, and reading it all at once might be overwhelming.

So we suggest you read the following documents first, and then selectively read corresponding documents based on your needs. Let's begin the development journey with `GoFrame`!

### Introduction

Everyone starts learning programming with `Hello World`, and `GoFrame` is no exception. Let's start with [Hello World](https://goframe.org/en/quick/install).

Next, we'll further understand the use of `GoFrame` through an example of a [web service](https://goframe.org/en/quick/hello-world).

### Module Usage

`GoFrame` provides many independent modules that can also be used separately without using the framework. You can learn more through the [Module List](https://goframe.org/en/docs/components).

:::info Note
The `Go` language compiles on demand, so modules that are not used will not be compiled into the target file.
:::

### Tools

To improve development efficiency, we've also developed a [scaffold tool](https://goframe.org/en/quick/scaffold) that can help you quickly generate project templates.

### AI-Assisted Development

If you build `GoFrame` projects with `AI` coding assistants such as `Claude Code`, `Cursor`, `Codex`, `GitHub Copilot`, `Gemini CLI`, `Windsurf`, or `Antigravity`, check out our [AI Vibe Coding](https://goframe.org/en/ai/vibe-coding) section:

- **[GoFrame Skills](https://goframe.org/en/ai/goframe-skills)**: Official `goframe-v2` skill set (`npx skills add github.com/gogf/skills`) so your `AI` editor deeply understands `GoFrame` conventions and best practices;
- **[Local Agent Setup (`gf agents`)](https://goframe.org/en/ai/local-agents)**: Built-in `gf CLI` command that maps your project's canonical `AGENTS.md` and `.agents/` directory to 67 local `AI` coding tools via relative symlinks;
- **[AI Docs Index & LLMs Support (`llms.txt`)](https://goframe.org/en/ai/llms-txt)**: Machine-readable `/en/llms.txt`, hierarchical per-section `.llms.txt` indexes, and per-page `.md` endpoints for `AI` editors and custom `Agent` / `RAG` workflows.

### Advanced

After getting started, selectively read the following documents based on your development needs:

- [WEB Service Development](https://goframe.org/en/docs/web)
- [Microservice Development](https://goframe.org/en/docs/micro-service)
- [Database ORM](https://goframe.org/en/docs/core/gdb)
- [Feature Examples](https://goframe.org/en/examples/grpc)

At the same time, the community has contributed some [Community Tutorials](https://goframe.org/en/course) for complete projects, and we've collected some [Community Cases](https://goframe.org/en/showcase).

## Getting Help

If you run into questions while using `GoFrame`, you can get help through the following channels:

1. Ask AI
   1. [DeepWiki](https://deepwiki.com/gogf/gf) (`AI` Q&A and architecture explorer backed by the `GoFrame` source repository)
   2. [Tencent Yuanqi](https://yuanqi.tencent.com/webim/#/chat/jfHhOV?appid=1961322209885207296)
   3. [codewiki.google](https://codewiki.google/github.com/gogf/gf)
   4. Point your local `AI` editor to [en/llms.txt](https://goframe.org/en/llms.txt) or install [GoFrame Skills](https://goframe.org/en/ai/goframe-skills)
2. Search the documentation using the search bar in the top-right corner, or leave a comment at the bottom of any page.
3. [Community Discussion](https://goframe.org/en/share/group)
4. [Browse Source Code](https://github.com/gogf/gf)

## Participate in Improvement

### Feature Suggestions and Bug Reports

If you encounter problems or have better suggestions during use, you're welcome to [submit them](https://github.com/gogf/gf/issues).

### Joint Development

Want to develop the `GoFrame` framework with us? Welcome to join! Before you start, read the [Contribution Guide](https://goframe.org/en/supportus/pr).
