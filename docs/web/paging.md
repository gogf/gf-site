---
title: "分页管理"
url: "https://goframe.org/docs/web/paging"
markdown_url: "https://goframe.org/docs/web/paging.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "WEB 服务开发"
category: "WEB 服务开发 / 分页管理"
published: "2024-10-21"
updated: "2026-12-18"
description: "详细介绍GoFrame框架中的分页管理功能，主要通过util/gpage模块与ghttp.Request.GetPage方法实现，支持动态分页、静态分页、Ajax分页、自定义URL模板以及灵活的分页样式定制，适用于传统服务端页面渲染与MVC开发场景。同时明确提示自v2.10.0起gpage组件与Request.GetPage方法已标记为Deprecated并计划在v3.0版本移除，推荐新项目优先使用gdb ORM分页或结构化API分页方案。"
keywords: ["GoFrame", "GoFrame框架", "分页管理", "gpage", "gpage模块", "util/gpage", "Request.GetPage", "动态分页", "静态分页", "HTML分页", "MVC开发", "Ajax分页", "URL模板", "自定义分页", "分页样式", "Deprecated", "分页替代方案"]
---

# 分页管理

:::warning 废弃提示
从版本 `v2.10.0` 开始，`util/gpage` 组件及 `ghttp.Request.GetPage` 方法已被标记为**废弃（`Deprecated`）**，计划在 `v3.0` 版本中移除。

**推荐替代方案**：
1. **使用 ORM 分页功能**：`GoFrame` 的 `gdb` ORM 组件提供了完善的分页支持（如 `Page`、`Limit`、`Offset` 与 `ScanAndCount`）。
2. **自定义分页逻辑**：根据业务需求在业务层自行封装分页逻辑，前端结合现代化的 `UI` 组件库实现分页渲染。
3. **API 结构化分页**：后端接口返回标准分页数据结构（如当前页码、每页数量、总条数与列表数据），由前端框架处理分页显示。
:::

## 基本介绍

分页管理由 `gpage` 模块实现，`gpage` 提供了强大的动态分页及静态分页功能，并且为开发者自定义分页样式提供了极高的灵活度。

:::tip
`gpage` 模块主要用于生成分页的 `HTML` 代码，常用于 `MVC` 开发场景。
:::

**使用方式**：

```go
import "github.com/gogf/gf/v2/util/gpage"
```

**接口文档**：

[https://pkg.go.dev/github.com/gogf/gf/v2/util/gpage](https://pkg.go.dev/github.com/gogf/gf/v2/util/gpage)

**分页对象**：

```go
// Page is the pagination implementer.
// All the attributes are public, you can change them when necessary.
//
// Deprecated: wrap this pagination html content in business layer.
type Page struct {
    TotalSize      int    // Total size.
    TotalPage      int    // Total page, which is automatically calculated.
    CurrentPage    int    // Current page number >= 1.
    UrlTemplate    string // Custom url template for page url producing.
    LinkStyle      string // CSS style name for HTML link tag `a`.
    SpanStyle      string // CSS style name for HTML span tag `span`, which is used for first, current and last page tag.
    SelectStyle    string // CSS style name for HTML select tag `select`.
    NextPageTag    string // Tag name for next p.
    PrevPageTag    string // Tag name for prev p.
    FirstPageTag   string // Tag name for first p.
    LastPageTag    string // Tag name for last p.
    PrevBarTag     string // Tag string for prev bar.
    NextBarTag     string // Tag string for next bar.
    PageBarNum     int    // Page bar number for displaying.
    AjaxActionName string // Ajax function name. Ajax is enabled if this attribute is not empty.
}
```

## 创建分页对象

由于分页对象往往是在 `Web` 服务中使用，因此从框架 `v1.12` 版本开始，我们提供更加便捷的分页对象创建方式，分页对象集成到了 `ghttp.Request` 对象上，可以非常方便地通过 `Request.GetPage` 方法获取分页对象。该方法定义如下：

```go
// Deprecated: wrap this pagination html content in business layer.
func (r *Request) GetPage(totalSize, pageSize int) *gpage.Page
```

:::note
自 `v2.10.0` 起，`ghttp.Request.GetPage` 方法与 `util/gpage` 一并被标记为 `Deprecated`，建议在业务层自行封装分页逻辑，避免在新项目中继续使用。
:::

可以看到，获取分页对象仅需要传递总数量及分页数量即可。当然，分页对象也可以通过 `gpage.New` 独立使用，由于篇幅有限，我们这里只介绍最常用且最简便的使用方式。

具体使用示例请查看后续章节。

## 预定义分页样式

方法 `GetContent` 提供了预定义的常见分页样式，以便于开发者快速使用。当预定义的样式无法满足开发者需求时，开发者可以使用公开的方法来自定义分页样式（或者进行方法重载来实现自定义），也可以使用字符串替换或正则替换指定预定义分页样式中的部分内容来实现自定义。

具体使用示例请查看后续章节。

## 使用 `Ajax` 分页功能

分页对象的 `AjaxActionName` 属性用于给定一个 `Ajax` 方法名，用于实现 `Ajax` 分页，但是需要注意的是，该 `Ajax` 方法名称需要前后端约定统一，并且该 `Ajax` 方法只有一个 `URL` 参数。以下是一个 `Ajax` 方法的客户端定义示例：

```javascript
function DoAjax(url) {
    // 这里读取 URL 的内容并根据业务逻辑进行内容展示
}
```

具体使用示例请查看后续章节。

## 相关文档

## 目录导航

- [分页管理-动态分页](https://goframe.org/docs/web/paging-dynamic.md)：详细介绍如何在GoFrame框架中使用util/gpage组件实现动态分页功能，通过GET请求的QueryString查询字符串传递分页参数，默认参数名称为page，并结合完整可编译代码示例演示四种预定义分页样式的集成与页面渲染流程。同时…
- [分页管理-静态分页](https://goframe.org/docs/web/paging-static.md)：介绍在GoFrame框架中实现静态分页管理的方法。静态分页通过路由传参的方式传递页码，与Server路由定义具有较高的耦合性，本文通过完整示例说明如何结合模糊匹配路由、命名匹配路由以及字段匹配路由实现分页功能，并提示自v2.10.0起gp…
- [分页管理-Ajax分页](https://goframe.org/docs/web/paging-ajax.md)：详细介绍在GoFrame框架中使用util/gpage组件实现Ajax异步分页的技术细节。区别于传统整页刷新分页方式，Ajax分页通过设置AjaxActionName属性调用前端JavaScript分页处理函数，结合浏览器原生fetch接…
- [分页管理-URL模板](https://goframe.org/docs/web/paging-template.md)：详细介绍如何在GoFrame框架中使用util/gpage组件的自定义URL模板功能，通过配置分页对象的UrlTemplate属性并利用内置页码占位变量自动替换为实际页码，从而灵活生成符合业务路由规则的分页链接并完成模板页面渲染。同时明确…
- [分页管理-自定义分页](https://goframe.org/docs/web/paging-customization.md)：详细介绍如何在GoFrame框架中基于util/gpage组件实现自定义分页样式与分页标签名称。由于gpage.Page分页对象的所有属性与方法均为公开设计，开发者既可以通过字符串或正则替换方式重写预定义分页输出标签，也可以直接组合公开方…
