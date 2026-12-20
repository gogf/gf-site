---
title: "Pagination"
url: "https://goframe.org/en/docs/web/paging"
markdown_url: "https://goframe.org/en/docs/web/paging.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Web Server"
category: "Web Server / Pagination"
published: "2024-11-24"
updated: "2026-12-18"
description: "Overview of pagination management in the GoFrame framework implemented through util/gpage and ghttp.Request.GetPage, covering dynamic pagination, static pagination, Ajax pagination, URL templates, and custom pagination styles. Note that gpage and Request.GetPage have been marked Deprecated since v2.10.0 and are scheduled for removal in v3.0, with recommended gdb ORM and structured API pagination alternatives."
keywords: ["GoFrame", "GoFrame Framework", "Pagination", "Pagination Management", "gpage", "util/gpage", "Request.GetPage", "Dynamic Pagination", "Static Pagination", "HTML Pagination", "MVC Development", "Ajax Pagination", "URL Template", "Custom Pagination", "Pagination Style", "Deprecated", "Pagination Alternatives"]
---

# Pagination

:::warning Deprecation Notice
Starting from `v2.10.0`, the `util/gpage` package and the `ghttp.Request.GetPage` method are marked as **Deprecated** and are scheduled to be removed in `v3.0`.

**Recommended Alternatives:**
1. **Use ORM pagination**: GoFrame's `gdb` ORM component provides comprehensive pagination support (such as `Page`, `Limit`, `Offset`, and `ScanAndCount`).
2. **Custom pagination logic**: Implement pagination in the business layer according to your requirements and render pagination with a modern frontend UI component library.
3. **Structured API pagination**: Return standard pagination data structures (such as current page, page size, total count, and item list) from backend APIs and let the frontend framework handle pagination display.
:::

## Introduction

Pagination management is implemented by the `gpage` module. `gpage` offers powerful dynamic and static pagination functionalities and provides developers with high flexibility in customizing pagination styles.

:::tip
The `gpage` module is primarily used for generating `HTML` code for pagination, commonly used in `MVC` development scenarios.
:::

**Usage:**

```go
import "github.com/gogf/gf/v2/util/gpage"
```

**API Documentation:**

[https://pkg.go.dev/github.com/gogf/gf/v2/util/gpage](https://pkg.go.dev/github.com/gogf/gf/v2/util/gpage)

**Pagination Object:**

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

## Creating Pagination Objects

Since pagination objects are often used in `Web` services, starting from framework version `v1.12`, GoFrame provides a more convenient way to create pagination objects. Pagination objects are integrated into the `ghttp.Request` object, allowing you to obtain a pagination object via the `Request.GetPage` method. The method is defined as follows:

```go
// Deprecated: wrap this pagination html content in business layer.
func (r *Request) GetPage(totalSize, pageSize int) *gpage.Page
```

:::note
Starting from `v2.10.0`, `ghttp.Request.GetPage` is marked as `Deprecated` alongside `util/gpage`. Wrap pagination logic in your business layer and avoid using it in new projects.
:::

As you can see, obtaining a pagination object only requires passing the total item count and page size. Of course, pagination objects can also be used independently via `gpage.New`; due to space limitations, we focus on the most common and convenient usage here.

Please refer to the subsequent chapters for specific usage examples.

## Predefined Pagination Styles

The `GetContent` method provides predefined common pagination styles for developers to use quickly. When predefined styles do not meet your requirements, you can use the public methods to customize pagination styles (or override methods for customization), or use string or regular expression replacement on parts of the predefined output.

Please refer to the subsequent chapters for specific usage examples.

## Using `Ajax` Pagination Feature

The `AjaxActionName` attribute of the pagination object specifies a `JavaScript` `Ajax` function name for implementing `Ajax` pagination. Note that this `Ajax` function name must be agreed upon between the frontend and backend, and it accepts only a single `URL` parameter. Below is an example of a client-side `Ajax` function definition:

```javascript
function DoAjax(url) {
    // Fetch the content from the URL and display it according to business logic
}
```

Please refer to the subsequent chapters for specific usage examples.

## Documentation

## Directory Index

- [Pagination - Dynamic Paging](https://goframe.org/en/docs/web/paging-dynamic.md): This document introduces how to use dynamic paging with util/gpage in the GoFrame framework by passing pagination…
- [Pagination - Static Paging](https://goframe.org/en/docs/web/paging-static.md): Guide to implementing static paging management in the GoFrame framework using route parameters. Complete examples…
- [Pagination - Ajax Paging](https://goframe.org/en/docs/web/paging-ajax.md): Technical details on implementing Ajax pagination in the GoFrame framework with util/gpage. By configuring…
- [Pagination - URL Template](https://goframe.org/en/docs/web/paging-template.md): Guide to configuring custom pagination URL templates in GoFrame's util/gpage module via the UrlTemplate property and…
- [Pagination - Custom Paging](https://goframe.org/en/docs/web/paging-customization.md): Guide to customizing pagination styles and tag labels with util/gpage in the GoFrame framework. Because all fields and…
