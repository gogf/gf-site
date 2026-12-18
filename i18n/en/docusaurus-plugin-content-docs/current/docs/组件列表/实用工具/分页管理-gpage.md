---
slug: '/docs/components/util-gpage'
title: 'Pagination'
sidebar_position: 5
hide_title: true
description: "Overview of GoFrame's util/gpage utility package for web pagination management, covering dynamic, static, Ajax, and custom pagination styles. Note that util/gpage and ghttp.Request.GetPage have been marked Deprecated since v2.10.0 and are scheduled for removal in v3.0; use gdb ORM pagination or structured API pagination instead."
keywords: [GoFrame, GoFrame framework, gpage, gpage module, util/gpage, pagination management, web service development, Request.GetPage, dynamic pagination, static pagination, Ajax pagination, Deprecated, utility package, pagination alternatives, ORM pagination]
---

:::warning Deprecation Notice
Starting from `v2.10.0`, the `util/gpage` package and the `ghttp.Request.GetPage` method are marked as **Deprecated** and are scheduled to be removed in `v3.0`.

**Recommended Alternatives:**
1. **Use ORM pagination**: GoFrame's `gdb` ORM component provides comprehensive pagination support (such as `Page`, `Limit`, `Offset`, and `ScanAndCount`).
2. **Custom pagination logic**: Implement pagination in the business layer according to your requirements and use a modern frontend `UI` component library.
3. **Structured API pagination**: Return structured pagination data from backend APIs and let the frontend framework handle pagination display.
:::

Pagination management is implemented by the `gpage` module. For more details, please refer to the [Pagination](../../WEB服务开发/分页管理/分页管理.md) section.
