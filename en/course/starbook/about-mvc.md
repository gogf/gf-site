---
title: "1.2 MVC"
url: "https://goframe.org/en/course/starbook/about-mvc"
markdown_url: "https://goframe.org/en/course/starbook/about-mvc.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Tutorials"
category: "Tutorials / starbook / 第一章-基础信息"
published: "2024-11-24"
updated: "2024-11-24"
description: "Learn about the MVC (Model-View-Controller) design architecture, where the Model handles application data and business logic, managing data and database interactions; the View is responsible for data display and the user interface, interacting with users to present data; and the Controller processes user input and requests, acting as an intermediary between the model and the view. In a front-end and back-end separation, focus on the Controller and Model layers."
keywords: ["MVC", "Model", "View", "Controller", "GoFrame", "程序设计架构", "前后端分离", "数据管理", "用户界面", "业务逻辑"]
---

# 1.2 MVC

If you are already familiar with `MVC`, you can skip this section. If you are a beginner, you need to understand the `MVC (Model-View-Controller)` design architecture.

`MVC` divides an application into three main components: Model, View, and Controller.

![mvc](https://goframe.org/en/assets/images/mvc-e711129dcdf3430d2160d3e0361f9d31.png)

- **Model**: Responsible for the application's data and business logic. Directly manages data, logic, and rules. Interacts with the database to handle data storage and retrieval.
- **View**: Responsible for data display and the user interface. Directly interacts with the user, presenting data and receiving user input. Updates the display to reflect the latest state of the model.
- **Controller**: Responsible for processing user input and requests. Receives input from the view, processes it, and updates the model or view. Acts as an intermediary between the model and view, orchestrating their interaction.

Since we have separated the front-end and back-end, the `View` layer is actually handled by the front-end. We only need to focus on the `Controller` and `Model` layers. It should be noted that `MVC` is just a design concept, and there is no need to delve too deeply into it.
