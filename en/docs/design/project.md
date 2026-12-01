---
title: "Engineering Design 🔥"
url: "https://goframe.org/en/docs/design/project"
markdown_url: "https://goframe.org/en/docs/design/project.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Framework Design"
category: "Framework Design / 工程开发设计"
published: "2024-11-24"
updated: "2024-11-27"
description: "The GoFrame framework is a modular design utility library suitable for developing business projects, especially microservices projects. This documentation provides engineering development design and practice, helping developers solve common problems with rich experience, emphasizing the understanding of design background and ideas to promote the value of the team development."
keywords: ["GoFrame", "GoFrame Framework", "Engineering Development", "Design Practice", "Microservices Project", "Modular Design", "Utility Library", "Out-of-the-box", "Project Pitfalls", "Development Team"]
---

# Engineering Design 🔥

## Introduction

Due to its modular design, the `GoFrame` framework can be used as a utility library or for complete business project development.

Considering that most scenarios for using the framework are for developing business projects (microservices projects), the framework also provides some design and practices for engineering development for direct out-of-the-box use.

## Precautions

Engineering development design is a complex "discipline." Different teams have different design styles, and in some scenarios, it is often influenced by the preferences of the team `leader`.

The engineering development design provided on the framework's official website is based on the author's experience in writing this section and through project pitfalls encountered in `Go` practice. It can help solve common engineering development problems, but we do not believe it can meet the preferences of all development teams.

Reviewing all the design sections here and understanding the background and ideas of each piece of design itself is more valuable than directly using framework components and tools.

## Documentation

## Directory Index

- [Code Layering](https://goframe.org/en/docs/design/project-layer.md): The code layering design of the GoFrame framework, including the MVC design pattern and the 3-tier architecture design.…
- [Project Structure🔥](https://goframe.org/en/docs/design/project-structure.md): The method of project directory design in the GoFrame framework, based on the three-layer architecture model and…
- **[DAO Encapsulation](https://goframe.org/en/docs/design/project-dao.md)** (2 docs): This section explores DAO encapsulation design within the GoFrame framework, discussing various patterns and methods…
- [Structured Programming](https://goframe.org/en/docs/design/project-struct-parameter.md): How to improve code design through structured programming in the GoFrame framework, detailed analysis of unstructured…
- [Data and Business Models](https://goframe.org/en/docs/design/project-models.md): Data models and business models in the GoFrame framework, including data models for databases like MySQL, Redis, and…
- [Mono-Repo Management](https://goframe.org/en/docs/design/project-mono-repo.md): GoFrame framework's support for microservices-mono-repo management mode, detailing how to conduct code development and…
