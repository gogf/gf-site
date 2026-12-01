---
title: "Implicit and Explicit Init"
url: "https://goframe.org/en/docs/design/initialization"
markdown_url: "https://goframe.org/en/docs/design/initialization.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Framework Design"
category: "Framework Design"
published: "2024-11-24"
updated: "2024-11-24"
description: "Initialization operations that need to be performed when the program starts, including implicit and explicit initialization in the GoFrame framework. Implicit initialization is implemented through the package's init method, but may cause the program to fail to start. It is recommended to call for complex initialization explicitly. Explicit initialization is preferable in business development to ensure maintainability of the program."
keywords: ["GoFrame", "GoFrame Framework", "Implicit Initialization", "Explicit Initialization", "Golang", "Server Configuration", "Database Configuration", "Module Initialization", "Error Localization", "Initialization Logic"]
---

# Implicit and Explicit Init

We know that some "initialization" logical operations need to be executed when the program starts, such as: `Server` configuration, various database (`MySQL`, `Redis`, `Kafka`, etc.) configurations, business object configurations, etc. In most scenarios, we have two initialization methods: implicit initialization and explicit initialization.

## 1. Implicit Initialization
:::warning
Special Note: In `Golang v1.21` and later versions, the execution order of the `init` initialization has changed and may cause problems for packages that rely on `init` to execute initialization logic. Therefore, it is not recommended to execute **complex initialization logic** in `init`. **It is recommended to implement complex module initialization logic through explicit invocation.**
:::
Implicit initialization is generally executed through the package initialization method `init`. It should be noted that if there is a possibility of errors in the initialization logic, since errors in the `init` method cannot be caught by the upper layer, if initialization fails, the program startup is often directly terminated. For example:

![](https://goframe.org/markdown/9190e5a8e2acf34a70442c6814a52327.png)

When implicit initialization fails, it often directly terminates the program startup.

The advantage of implicit initialization is that it does not require manually calling the initialization method, hiding initialization details from developers, and thus developers have no cognitive burden. However, the downside is also the same: developers do not know the initialization details, so once an error occurs, it is difficult to quickly pinpoint the cause. Therefore, when using implicit initialization, it is often required to print detailed errors and stack information when initialization errors occur to facilitate error localization.

Many modules in the `GoFrame` framework use implicit initialization to hide module initialization details and reduce developers' cognitive burden. For example:

![](https://goframe.org/markdown/d019031d40a93f6318a933271d63c503.png)

Implicit initialization design is common in modules of `GoFrame`.

![](https://goframe.org/markdown/b0b839a86595ee57f2c5a1b39c559df0.png)

The `main` package using the `GoFrame` framework implicitly `imports`.

The initialization process of the package's `init` method:

![](https://goframe.org/markdown/40b3b7c2b75dcb36be348c840ca0eb3e.png)

## 2. Explicit Initialization

Explicit initialization requires the developer to call specific methods to perform initialization operations when the program starts, such as in the `main` or `boot` module. Generally speaking, the initialization of basic components tends to use implicit initialization more, because users do not care about the initialization logic of underlying basic modules, while the initialization of business modules is mostly done using explicit initialization. For example:

![](https://goframe.org/markdown/0124c249f03cd1f9fd78fe0970ffbda6.png) Explicit initialization executed sequentially in the `boot` package.

![](https://goframe.org/markdown/8417caae0e203d44d43c6bca369b3023.png) In the `main` package, the `boot.Boot()` method is called to execute initialization.

## 3. How to Choose

In business scenarios, unless specially necessary, we recommend using **explicit initialization** to ensure better maintainability.
