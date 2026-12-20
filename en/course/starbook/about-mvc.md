---
title: "1.2 MVC"
url: "https://goframe.org/en/course/starbook/about-mvc"
markdown_url: "https://goframe.org/en/course/starbook/about-mvc.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Tutorials"
category: "Tutorials / starbook / 第一章-基础信息"
published: "2024-11-24"
updated: "2026-12-18"
description: "Learn about the MVC (Model-View-Controller) software design architecture: the Model handles application data, business logic, and database interactions; the View handles data presentation and user interaction; and the Controller processes user input and requests as an intermediary between Model and View. In frontend-backend separation, backend development focuses on the Controller and Model layers."
keywords: ["MVC", "Model", "View", "Controller", "GoFrame", "Software Architecture", "Frontend-Backend Separation", "Data Management", "User Interface", "Business Logic"]
---

# 1.2 MVC

If you are already familiar with `MVC`, you can skip this section. If you are a beginner, you will want to understand the `MVC (Model-View-Controller)` software design architecture.

`MVC` divides an application into three main parts: Model, View, and Controller.

![mvc](https://goframe.org/en/assets/images/mvc-e711129dcdf3430d2160d3e0361f9d31.png)

- **Model**: Responsible for the application's data and business logic. Directly manages data, logic, and rules, and interacts with the database to handle data storage and retrieval.
- **View**: Responsible for displaying data and the user interface. Directly interacts with the user, presenting data and receiving user input, and updates the display to reflect the latest state of the model.
- **Controller**: Responsible for handling user input and requests. Receives input from the view, processes it, and updates the model or view. Acts as an intermediary between the model and view to coordinate their interaction.

Because we use a frontend-backend separated architecture, the `View` layer is actually handled by the frontend. We only need to focus on the `Controller` and `Model` layers. Keep in mind that `MVC` is simply a design philosophy—there is no need to overthink it.
