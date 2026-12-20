---
title: "Error Stack"
url: "https://goframe.org/en/docs/design/error-stack"
markdown_url: "https://goframe.org/en/docs/design/error-stack.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Framework Design"
category: "Framework Design"
published: "2024-11-24"
updated: "2026-12-18"
description: "Introduces the full error stack design of the GoFrame framework, including a unified error handling component, a unified error handling solution, full-component support for returning errors with stack traces, and built-in error stack printing in key components. Addresses common project pain points such as the lack of a unified error handling approach, scattered ad-hoc logging, missing stack traces that hinder troubleshooting, and third-party errors without stack information, lowering troubleshooting and maintenance costs."
keywords: ["GoFrame", "GoFrame Framework", "Error Handling", "Error Stack", "Unified Error Handling", "Scattered Logging", "Error Component", "Stack Trace", "Third-Party Components", "Error Return"]
---

# Error Stack

## I. Pain Points in Project Error Handling

In business projects, we often encounter the following pain points.

### 1. Lack of a Unified Error Handling Solution and Scattered Logging Everywhere

To make it easier to locate issues when an API fails, ad-hoc logging is often scattered throughout the codebase and taken for granted. However, an overwhelming volume of disorganized logs usually increases maintenance overhead without achieving its intended purpose.

### 2. Missing Error Stacks When Requests Fail, Making Troubleshooting Difficult

As shown below, when an `error`-level failure occurs in a lower layer and only a single error message surfaces at the top layer, how do you diagnose the problem?

![](https://goframe.org/markdown/d0a2ecfa83e3b3107e38a519bacf0f17.png)

A real-world production troubleshooting screenshot

### 3. Errors Returned by Third-Party Components Lack Stack Information

Not only third-party components, but also all methods in the Go standard library return `error` values without stack traces, posing a significant challenge to unified error handling in the business layer. Almost every error returned from business-layer calls must be manually wrapped with a `Wrap`-like method so the business layer can return error stacks. This creates high maintenance overhead and relies almost entirely on manual `CodeReview` to enforce—making it easy to miss a `Wrap` call by mistake.

### 4. Diverse Error Libraries Often Lead Teams to Add Yet Another Wrapper Layer

There are many third-party error handling libraries—which one should you choose? Business projects often end up wrapping yet another custom layer on top, further increasing the maintenance cost of error handling components.

## II. Full Error Stack Design in the Framework

### 1. Unified Error Component

The `GoFrame` framework provides one of the industry's most powerful error handling components, which is also widely used throughout the framework itself, reducing decision overhead for business teams.

### 2. Unified Error Handling Solution

The `GoFrame` framework provides comprehensive engineering design specifications that include an essential, unified error handling approach. By following the framework's unified engineering design, common pain points are solved through built-in components and tooling, allowing business teams to focus on core business logic and work much more efficiently.

Under this unified error handling approach, every method call in the project uses its `error` return value to determine whether execution succeeded or failed. Whenever `error` is not `nil`, it is returned promptly and propagated layer by layer to the top level for centralized handling. Moreover, the framework's key components already provide default error handling logic.

![](https://goframe.org/markdown/0237be84e57c222bd476dad67a883253.png)

### 3. Full-Component Support for Stack Errors

🔥 The `error` objects returned by **all core components** of the `GoFrame` framework carry error stacks! 🔥

🔥 The `error` objects returned by **all core components** of the `GoFrame` framework carry error stacks! 🔥

🔥 The `error` objects returned by **all core components** of the `GoFrame` framework carry error stacks! 🔥

🔥 Important things are worth saying three times! 🔥

This is a very difficult feat to accomplish because the components provided by the framework cover nearly all the needs of most business projects—yet `GoFrame` achieved it. Although implementing this feature required a substantial upfront investment (an entire dedicated release), it is a one-time investment with long-term returns. For business projects built on the unified `GoFrame` foundation, error handling becomes much simpler, the risk of losing error stacks is drastically reduced, and projects become more robust and far easier to troubleshoot.

### 4. Key Components Support Error Stack Printing

The framework's key components provide **default handling** for printing error stacks to improve usability and reduce developer burden. These key components are application entry points such as `HTTP/GRPC Server` and `Command` CLI tools.
