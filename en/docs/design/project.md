---
title: "Engineering Design 🔥"
url: "https://goframe.org/en/docs/design/project"
markdown_url: "https://goframe.org/en/docs/design/project.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Framework Design"
category: "Framework Design / 工程开发设计"
published: "2024-11-24"
updated: "2026-12-18"
description: "The GoFrame framework is a modular utility library suitable for developing business applications, especially microservices projects. This guide provides engineering development designs and practices drawn from real-world experience to help developers solve common challenges, while emphasizing the value of understanding the underlying design background and rationale to drive effective team development."
keywords: ["GoFrame", "GoFrame Framework", "Engineering Development", "Design Practice", "Microservices Project", "Modular Design", "Utility Library", "Out-of-the-Box", "Project Pitfalls", "Development Team"]
---

# Engineering Design 🔥

## Introduction

Thanks to its modular design, the `GoFrame` framework can be used either as a utility library or directly for developing complete business projects.

Considering that most developers use the framework to build business applications (microservices projects), the framework also provides engineering development designs and practices that work right out of the box.

## Notes

Engineering development design is a complex "discipline." Different teams have different design styles, and in some scenarios it is heavily influenced by the preferences of the team `leader`.

The engineering development designs presented on the framework's official website are distilled from the author's experience writing this section and lessons learned from pitfalls encountered in real-world `Go` projects. They can help you solve common engineering challenges, though we do not assume they will match the preferences of every development team.

Reading through all the design chapters here and understanding the background and rationale behind each design is far more valuable than simply using the framework's components and tools directly.

## Documentation

## Directory Index

- [Code Layering](https://goframe.org/en/docs/design/project-layer.md): The code layering design of the GoFrame framework, including the MVC design pattern and the 3-tier architecture design.…
- [Project Structure🔥](https://goframe.org/en/docs/design/project-structure.md): Comprehensive guide to project directory design in the GoFrame framework, refined from the three-tier architecture with…
- **[DAO Encapsulation](https://goframe.org/en/docs/design/project-dao.md)** (2 docs): This section explores DAO encapsulation design within the GoFrame framework, discussing various patterns and methods…
- [Structured Programming](https://goframe.org/en/docs/design/project-struct-parameter.md): Explains how structured programming improves code quality in GoFrame by contrasting unstructured controller and service…
- [Data and Business Models](https://goframe.org/en/docs/design/project-models.md): Comprehensive guide to data models and business models in the GoFrame framework, covering CLI-generated Entity models…
- [Mono-Repo Management](https://goframe.org/en/docs/design/project-mono-repo.md): Comprehensive guide to GoFrame framework's support for microservices mono-repo management, covering gf init scaffolding…
