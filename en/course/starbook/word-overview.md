---
title: "4.1 Preface"
url: "https://goframe.org/en/course/starbook/word-overview"
markdown_url: "https://goframe.org/en/course/starbook/word-overview.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Tutorials"
category: "Tutorials / starbook / 第四章-单词管理"
published: "2024-11-24"
updated: "2026-12-18"
description: "Learn the core programmer skill of CRUD operations—Create, Read, Update, and Delete—to implement word management, along with an introduction to RESTful web service design principles using URIs and HTTP methods such as GET, POST, PUT, PATCH, and DELETE."
keywords: ["GoFrame", "CRUD Operations", "Word Management", "RESTful Architecture", "Web Services", "HTTP Methods", "Create Read Update Delete", "Resource Management", "URI", "Client Interface"]
---

# 4.1 Preface

In this chapter, you will learn one of a programmer's core skills—the well-known CRUD operations: `Create`, `Read`, `Update`, and `Delete`, abbreviated as `CRUD`. These operations form the foundation of most application features, and through them we will implement the following functionalities:
- Add a word;
- Edit a word;
- Paginated word list;
- Word details;
- Delete a word.

## Introduction to `RESTful`
---
`RESTful` is a web service design principle based on the `REST (Representational State Transfer)` architectural style. It is primarily used to create and access web resources and has the following characteristics:
- **Resources**: Every object in a `RESTful` service is treated as a resource that can be accessed via a `URI` (Uniform Resource Identifier). For example, `/words` can represent the word resource;
- **HTTP Verbs**: `RESTful` services primarily use `HTTP Method`s to perform operations:
    - `GET`: Read resources
    - `POST`: Create resources
    - `PUT`: Update resources
    - `PATCH`: Partially update resources
    - `DELETE`: Delete resources
- **Representational State Transfer**: Clients manipulate resources by requesting specific `URI`s, and the server returns the representation of those resources (typically in JSON or XML) in the response.
- **Uniform Interface**: Standardized interface design enables different systems to communicate with each other seamlessly.

Through these principles, `RESTful` architecture makes `Web` services cleaner, more flexible, and easier to scale. Take word `CRUD` operations as an example:

| Operation | Method   | URI           | Description                                        |
| --------- | -------- | ------------- | -------------------------------------------------- |
| `Create`  | `POST`   | `/words`      | Create a new word                                  |
| `Read`    | `GET`    | `/words`      | Retrieve the list of all words                     |
| `Read`    | `GET`    | `/words/{id}` | Retrieve a single word by `ID`                     |
| `Update`  | `PUT`    | `/words/{id}` | Update the word with the specified `ID`            |
| `Update`  | `PATCH`  | `/words/{id}` | Partially update fields of the word with that `ID` |
| `Delete`  | `DELETE` | `/words/{id}` | Delete the word with the specified `ID`            |
