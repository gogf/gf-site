---
title: "Interface and Generic"
url: "https://goframe.org/en/docs/design/interface-generic"
markdown_url: "https://goframe.org/en/docs/design/interface-generic.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Framework Design"
category: "Framework Design"
published: "2024-11-24"
updated: "2024-11-24"
description: "The basic concepts and applications of interface and generic design in the GoFrame framework, emphasizing the flexibility and extensibility brought by interface design, using generics to enhance parameter flexibility while simplifying usage complexity. In practical applications, flexible component interface layer design is achieved through Adapter with multiple default implementations to choose from."
keywords: ["GoFrame", "Interface", "Generic Design", "Framework Components", "Flexibility", "Extensibility", "Adapter", "gsession", "Storage Implementation", "Data Type Conversion"]
---

# Interface and Generic

## 1. Introduction

Interface is a higher level of abstraction. The framework components are designed using interfaces as much as possible instead of providing specific implementations. The biggest advantage of interface design is that it allows users to customize implementations to replace the component's underlying interface layer, achieving strong flexibility and extensibility.

## 2. Component Interface Design

The core components of the `GoFrame` framework adopt an interface design. For example, the following image shows an overview of the interface implementation for some components:

![](https://goframe.org/markdown/f7c64eb343963d83adee0800a7774045.png)

Most components use `Adapter` as the name of their interface layer. The current interface implementation can be set using the `SetAdapter` method and obtained using the `GetAdapter` method. Additionally, to enhance usability, components provide some default `Adapter` implementations for users to choose from. Taking the `gsession` component as an example:

![](https://goframe.org/markdown/5b6e3ff29277e5e5bd32707d9a29bf4c.png)

The underlying interface is defined using `Storage`, with four implementations available: `File/Memory/Redis/RedisHashTable`. The default implementation is `File`.

## 3. Interface and Generics

The interface design of components offers high extensibility but needs to be combined with generics for more flexible usage. Again, taking the `gsession` component as an example, parameters are returned using generics, which allows for conversion to the corresponding data types as needed in business applications.

### Increasing Parameter Flexibility, Simplifying Usage Complexity

Without generics, interfaces would either need to provide methods for various types or return `interface{}` types, both of which can be complex. By uniformly returning through generic data types, parameter type flexibility is enhanced, significantly reducing usage complexity.

![](https://goframe.org/markdown/b8a2950b795cf7cb987cbfa7a305ff72.png)

Generics support conversion to various types:

![](https://goframe.org/markdown/76fcb2211bfb4d98a88bdb9d1288b574.png)

Convert to the corresponding data type according to business scenario needs. Type conversion utilizes the framework’s unified type conversion component, which prioritizes using assertions for type recognition to ensure conversion efficiency.

![](https://goframe.org/markdown/4605ec6822024dd52fe79ea75d6497d9.png)

### Unified Usage Method, Shielding Underlying Impact

For some complex type interface scenarios, the underlying implementation of the interface may involve external storage situations, generating serialization/deserialization operations, which may change/lose data types. Using generics can shield the impact of the underlying implementation through a unified usage method. For example, in the following example, no matter how the underlying `Session` implementation changes, the upper layer uses generics to convert to the target object through the `Scan` method.

![](https://goframe.org/markdown/de4f942e624d5e30a40f7d9d087c35fc.png)

## 4. Notes

Although the framework provides generic design, it is not recommended to widely use generics in business applications. The data structure design in the business layer, including interfaces and business model data structures, should be accurate and definite.
