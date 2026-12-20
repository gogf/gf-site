---
title: "Chapter 6 - Postscript"
url: "https://goframe.org/en/course/starbook/appendix"
markdown_url: "https://goframe.org/en/course/starbook/appendix.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Tutorials"
category: "Tutorials / starbook / 第六章-附言"
published: "2024-11-24"
updated: "2026-12-18"
description: "This chapter provides further learning directions and optimization suggestions for the Star English Book project, including post-middleware and custom error messages, moving Jwtkey into config.yaml, implementing JWT whitelist/blacklist mechanisms, and validating word data before writing to the database."
keywords: ["GoFrame", "GoFrame framework", "Golang", "middleware", "JWT mechanism", "configuration management", "business optimization", "custom error messages", "data validation", "blacklist and whitelist"]
---

# Chapter 6 - Postscript

First of all, thank you to every reader for patiently finishing this book! Here are some further learning directions for you as well. The author's own capabilities are limited, so please forgive any shortcomings. Wishing everyone continuous progress and great success in your careers!

## Further Learning Directions and Suggestions
---
Across all the features built in this book, the author has left some room for business optimization—why not give them a try?
- Further use of middleware: add post-middleware and customize error messages;
- Move `Jwtkey` into `config.yaml` instead of storing it directly in the source code;
- Implement a whitelist and blacklist mechanism for `JWT`;
- Validate data written to the database when adding or editing words (which is currently unvalidated), such as the word proficiency level.

While optimizing these features, you will need to consult a great deal of related documentation. Through this process, you will deepen your understanding of `GoFrame` and `Golang`.

## Buy Me a Coffee
---
**Thank you to every supporter!**

![Buy Me a Coffee](https://goframe.org/en/assets/images/coffee-404c90e017d56f8925cb27c8999d231f.jpg)
