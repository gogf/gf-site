---
title: "分页管理-gpage"
url: "https://goframe.org/docs/components/util-gpage"
markdown_url: "https://goframe.org/docs/components/util-gpage.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "组件列表"
category: "组件列表 / 实用工具"
published: "2024-10-21"
updated: "2026-12-18"
description: "介绍GoFrame框架实用工具中的分页管理组件util/gpage，涵盖动态分页、静态分页、Ajax异步分页、自定义URL模板与分页样式定制等核心能力说明，适用于传统服务端模板渲染开发场景。同时明确提示自v2.10.0起gpage组件与ghttp.Request.GetPage方法已标记为废弃并计划在v3.0版本移除，推荐改用gdb ORM分页、业务层自定义分页或结构化API分页替代方案。"
keywords: ["GoFrame", "GoFrame框架", "gpage", "gpage模块", "util/gpage", "分页管理", "WEB服务开发", "Request.GetPage", "动态分页", "静态分页", "Ajax分页", "Deprecated", "实用工具", "分页替代方案", "ORM分页"]
---

# 分页管理-gpage

:::warning 废弃提示
从版本 `v2.10.0` 开始，`util/gpage` 组件及 `ghttp.Request.GetPage` 方法已被标记为**废弃（`Deprecated`）**，计划在 `v3.0` 版本中移除。

**推荐替代方案**：
1. **使用 ORM 分页功能**：`GoFrame` 的 `gdb` ORM 组件提供了完善的分页支持（如 `Page`、`Limit`、`Offset` 与 `ScanAndCount`）。
2. **自定义分页逻辑**：根据业务需求在业务层自行实现分页，前端使用现代化的 `UI` 组件库。
3. **API 结构化分页**：返回分页数据结构，由前端框架处理分页显示。
:::

分页管理由 `gpage` 模块实现，具体请参考 [分页管理](https://goframe.org/docs/web/paging) 章节。
